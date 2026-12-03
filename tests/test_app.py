import copy
import io
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import app

class WebsiteTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.password = os.urandom(16).hex()
        config = patch.dict(os.environ, {
            'INSTITUTE_DB': os.path.join(temp.name, 'site.sqlite3'),
            'INSTITUTE_UPLOADS': os.path.join(temp.name, 'uploads'),
            'INSTITUTE_ADMIN_PASSWORD': self.password
        })
        config.start()
        self.addCleanup(config.stop)
        self.cookie = ''
        self.csrf_token = ''

    def request(self, path, method='GET', data=None, include_csrf=True):
        body = json.dumps(data).encode('utf-8') if data is not None else b''
        env = {
            'PATH_INFO': path,
            'REQUEST_METHOD': method,
            'CONTENT_LENGTH': str(len(body)),
            'CONTENT_TYPE': 'application/json',
            'wsgi.input': io.BytesIO(body),
            'HTTP_COOKIE': self.cookie
        }
        if include_csrf and self.csrf_token:
            env['HTTP_X_CSRF_TOKEN'] = self.csrf_token
        received = []
        payload = b''.join(app.application(env, lambda s, h: received.extend((s, dict(h)))))
        headers_dict = received[1] if len(received) > 1 else {}
        if 'Set-Cookie' in headers_dict:
            self.cookie = headers_dict['Set-Cookie'].split(';')[0]
        status_code = int(received[0][:3])
        ctype = headers_dict.get('Content-Type', '')
        if path.startswith('/api/') and 'application/json' in ctype:
            parsed = json.loads(payload.decode('utf-8'))
            if isinstance(parsed, dict) and parsed.get('csrfToken'):
                self.csrf_token = parsed['csrfToken']
            return status_code, parsed
        return status_code, payload, headers_dict

    def login(self, username='', password=None):
        payload = {'password': password or self.password}
        if username:
            payload['username'] = username
        status, res = self.request('/api/login', 'POST', payload, include_csrf=False)
        self.assertEqual(status, 200)
        return res

    def test_assets_and_catalogue(self):
        # Legacy static assets
        for path in ['/', '/site.js', '/admin.js', '/style.css', '/favicon.svg']:
            status, payload, headers = self.request(path)
            self.assertEqual(status, 200, f"Path {path} returned {status}")
            self.assertIn('utf-8', headers.get('Content-Type', '').lower())

        # Modular CSS and JS assets
        for path in [
            '/static/css/tokens.css',
            '/static/css/base.css',
            '/static/css/layout.css',
            '/static/css/components.css',
            '/static/js/app.js',
            '/static/js/api.js',
            '/static/js/nav.js',
            '/static/js/router.js',
            '/static/js/animations.js'
        ]:
            status, payload, headers = self.request(path)
            self.assertEqual(status, 200, f"Path {path} returned {status}")
            self.assertIn('utf-8', headers.get('Content-Type', '').lower())

        # Public Content API
        status, public = self.request('/api/content')
        self.assertEqual(status, 200)
        self.assertEqual(len(public['data']['courses']), 12)
        self.assertEqual(len(public['data']['programs']), 4)
        self.assertEqual(public['data']['site']['name'], 'Inovate Institute of Technology')
        
        for key, value in public['data'].items():
            app.validate(value, app.DEFAULTS[key])
            
        # Raw json file should not be publicly accessible via /content.json
        status, _, _ = self.request('/content.json')
        self.assertEqual(status, 404)

    def test_history_api_routes_and_seo(self):
        for path in [
            '/about',
            '/courses',
            '/contact',
            '/verify-certificate',
            '/privacy-policy',
            '/terms',
            '/admin',
            '/courses/full-stack-web-development',
            '/programs/full-stack-career-track'
        ]:
            status, payload, headers = self.request(path)
            self.assertEqual(status, 200, f"Route {path} failed with {status}")
            self.assertIn('text/html', headers.get('Content-Type', ''))
            self.assertIn('utf-8', headers.get('Content-Type', '').lower())
            html_text = payload.decode('utf-8')
            self.assertIn('<title>', html_text)
            self.assertIn('IST Academy', html_text)

        # SEO files
        status, sitemap, s_headers = self.request('/sitemap.xml')
        self.assertEqual(status, 200)
        self.assertIn('application/xml', s_headers.get('Content-Type', ''))
        self.assertIn('<loc>', sitemap.decode('utf-8'))

        status, robots, r_headers = self.request('/robots.txt')
        self.assertEqual(status, 200)
        self.assertIn('User-agent:', robots.decode('utf-8'))

    def test_admissions_and_session(self):
        entry = dict(
            name='Test learner',
            email='student@example.com',
            phone='+91 99000 00001',
            interest='Sample',
            intent='College partnership',
            mode='Hybrid',
            batch='Weekend',
            callback='Morning',
            notes='A question',
            consent=True,
            requestId='c' * 32
        )
        for changes in ({'email': 'invalid'}, {'consent': False}, {'phone': '       '}):
            self.assertEqual(self.request('/api/enquiries', 'POST', entry | changes)[0], 400)
            
        status, result = self.request('/api/enquiries', 'POST', entry)
        self.assertEqual(status, 200)
        self.assertTrue(result['reference'].startswith('IST-'), "Reference must start with IST-")
        
        # Idempotency check: same requestId returns exact same reference
        status2, result2 = self.request('/api/enquiries', 'POST', entry)
        self.assertEqual(status2, 200)
        self.assertEqual(result2['reference'], result['reference'])
        
        self.assertEqual(self.request('/api/inbox')[0], 401)
        self.assertEqual(self.request('/api/login', 'POST', {'password': 'wrong'})[0], 401)
        
        self.login()
        items = self.request('/api/inbox')[1]
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]['id'], result['reference'])
        
        for st in ('Contacted', 'Closed'):
            self.assertEqual(self.request('/api/status', 'PUT', {'id': result['reference'], 'status': st})[0], 200)
            self.assertEqual(self.request('/api/inbox')[1][0]['status'], st)
            
        self.request('/api/logout', 'POST', {})
        self.assertEqual(self.request('/api/inbox')[0], 401)

    def test_publish_and_conflict(self):
        content = self.request('/api/content')[1]
        courses = copy.deepcopy(content['data']['courses'])
        record = copy.deepcopy(courses[0])
        record.update(id='test-track', title='Test track')
        courses.append(record)
        draft = dict(section='courses', version=content['version'], value=courses)
        
        self.assertEqual(self.request('/api/content', 'PUT', draft)[0], 401)
        self.login()
        self.assertEqual(self.request('/api/content', 'PUT', draft)[0], 200)
        # Optimistic concurrency conflict check
        self.assertEqual(self.request('/api/content', 'PUT', draft)[0], 409)
        
        updated = self.request('/api/content')[1]
        self.assertEqual(updated['data']['courses'][-1]['title'], 'Test track')
        draft['version'] = updated['version']
        draft['value'].pop()
        self.assertEqual(self.request('/api/content', 'PUT', draft)[0], 200)
        self.assertEqual(len(self.request('/api/content')[1]['data']['courses']), 12)

    def test_invalid_content(self):
        self.login()
        for k, v in [
            ('courses', []),
            ('home', {'heading': 'missing intro'}),
            ('site', dict(app.DEFAULTS['site'], mapUrl='javascript:0'))
        ]:
            self.assertEqual(self.request('/api/content', 'PUT', dict(section=k, value=v, version=1))[0], 400)
        self.assertEqual(self.request('/api/content')[1]['version'], 1)

    def test_env_loader_and_password_validation(self):
        with tempfile.NamedTemporaryFile('w', encoding='utf-8', delete=False, suffix='.env') as tmp_env:
            tmp_env.write(
                "# Sample comment\n"
                "\n"
                "TEST_CUSTOM_KEY=IST_TEST_VALUE_123\n"
                "TEST_QUOTED_KEY=\"Quoted Value\"\n"
                "INSTITUTE_ADMIN_USERNAME=custom_admin\n"
            )
            tmp_env_path = tmp_env.name

        try:
            # Pre-set an environment variable to verify it is NOT overridden
            with patch.dict(os.environ, {'TEST_CUSTOM_KEY': 'EXISTING_VALUE'}, clear=False):
                os.environ.pop('INSTITUTE_ADMIN_USERNAME', None)
                os.environ.pop('TEST_QUOTED_KEY', None)
                loaded = app.load_env(tmp_env_path)
                self.assertIsNotNone(loaded)
                self.assertEqual(os.environ.get('TEST_CUSTOM_KEY'), 'EXISTING_VALUE')
                self.assertEqual(os.environ.get('TEST_QUOTED_KEY'), 'Quoted Value')
                self.assertEqual(os.environ.get('INSTITUTE_ADMIN_USERNAME'), 'custom_admin')
        finally:
            if os.path.exists(tmp_env_path):
                os.remove(tmp_env_path)

        # Verify password validation logic
        with patch.dict(os.environ, {'INSTITUTE_ADMIN_PASSWORD': ''}):
            self.assertFalse(app.validate_admin_password_config(verbose=False))
        with patch.dict(os.environ, {'INSTITUTE_ADMIN_PASSWORD': 'short'}):
            self.assertFalse(app.validate_admin_password_config(verbose=False))
        with patch.dict(os.environ, {'INSTITUTE_ADMIN_PASSWORD': 'valid-secret-password-2026'}):
            self.assertTrue(app.validate_admin_password_config(verbose=False))

    def test_admin_auth_and_session_regression(self):
        # 1. Without cookie, /api/admin/session returns 401
        status, res = self.request('/api/admin/session')
        self.assertEqual(status, 401)
        self.assertFalse(res.get('authenticated', False))
        self.assertIn('error', res)

        # 2. Login with wrong password returns 401
        status, res = self.request('/api/login', 'POST', {'password': 'incorrect-password'})
        self.assertEqual(status, 401)
        self.assertIn('Incorrect', res.get('error', ''))

        # 3. Plain HTTP environment: Set-Cookie must NOT have Secure flag
        login_body = json.dumps({'password': self.password}).encode('utf-8')
        env = {
            'PATH_INFO': '/api/login',
            'REQUEST_METHOD': 'POST',
            'CONTENT_LENGTH': str(len(login_body)),
            'CONTENT_TYPE': 'application/json',
            'wsgi.input': io.BytesIO(login_body),
            'wsgi.url_scheme': 'http'
        }
        received = []
        app.application(env, lambda s, h: received.extend((s, dict(h))))
        self.assertEqual(int(received[0][:3]), 200)
        set_cookie = received[1].get('Set-Cookie', '')
        self.assertIn('institute_session=', set_cookie)
        self.assertIn('HttpOnly', set_cookie)
        self.assertIn('SameSite=Strict', set_cookie)
        self.assertNotIn('Secure', set_cookie, "Secure flag must NOT be present over plain HTTP")

        # 4. HTTPS environment with INSTITUTE_HTTPS=1: Set-Cookie MUST have Secure flag
        with patch.dict(os.environ, {'INSTITUTE_HTTPS': '1'}):
            env_https = {
                'PATH_INFO': '/api/login',
                'REQUEST_METHOD': 'POST',
                'CONTENT_LENGTH': str(len(login_body)),
                'CONTENT_TYPE': 'application/json',
                'wsgi.input': io.BytesIO(login_body),
                'wsgi.url_scheme': 'https'
            }
            received_https = []
            app.application(env_https, lambda s, h: received_https.extend((s, dict(h))))
            self.assertEqual(int(received_https[0][:3]), 200)
            set_cookie_https = received_https[1].get('Set-Cookie', '')
            self.assertIn('Secure', set_cookie_https, "Secure flag MUST be present when HTTPS is enabled")

        # 5. Login with correct password returns user and cookie
        status, res = self.request('/api/login', 'POST', {'password': self.password})
        self.assertEqual(status, 200)
        self.assertTrue(res.get('ok'))
        self.assertIn('user', res)
        self.assertEqual(res['user']['role'], 'admin')

        # 6. Session endpoint /api/admin/session returns 200 with user
        status, session = self.request('/api/admin/session')
        self.assertEqual(status, 200)
        self.assertTrue(session.get('authenticated'))
        self.assertEqual(session.get('user', {}).get('role'), 'admin')

        # 7. Admin inbox returns 200 with valid session
        status, inbox = self.request('/api/inbox')
        self.assertEqual(status, 200)
        self.assertIsInstance(inbox, list)

        # 8. Direct admin SPA routes (/admin, /admin/enquiries, /admin/content) serve HTML shell
        for p in ['/admin', '/admin/enquiries', '/admin/content']:
            s, body, h = self.request(p)
            self.assertEqual(s, 200, f"Direct route {p} should return 200")
            self.assertIn('text/html', h.get('Content-Type', ''))
            self.assertIn('IST Academy', body.decode('utf-8'))

        # 9. Logout clears session and removes cookie
        status, res = self.request('/api/logout', 'POST', {})
        self.assertEqual(status, 200)
        self.csrf_token = ''
        status, session = self.request('/api/admin/session')
        self.assertEqual(status, 401)

    def test_crud_csrf_rbac_media_trash_and_backup(self):
        self.login()
        content = self.request('/api/content')[1]
        ver = content['version']

        # 1. CSRF check: admin mutation without CSRF header must fail with 403
        st_nocsrf, res_nocsrf = self.request('/api/admin/users', 'POST', {
            'username': 'shouldfail', 'name': 'No CSRF', 'role': 'counselor', 'password': 'ValidPassword-2026'
        }, include_csrf=False)
        self.assertEqual(st_nocsrf, 403)

        # 2. Course Create -> Read -> Update -> Soft Delete -> Restore
        new_course = copy.deepcopy(content['data']['courses'][0])
        new_course.update(id='rust-systems', title='Rust Systems Track', shortDesc='Build fast systems software in Rust.')
        st, res = self.request('/api/admin/content/item', 'POST', {'section': 'courses', 'item': new_course, 'version': ver})
        self.assertEqual(st, 200)
        ver = res['version']
        self.assertTrue(any(c['id'] == 'rust-systems' for c in res['data']['courses']))

        # Update
        new_course['title'] = 'Rust Systems Updated'
        st, res = self.request('/api/admin/content/item', 'PUT', {'section': 'courses', 'item': new_course, 'version': ver})
        self.assertEqual(st, 200)
        ver = res['version']
        self.assertEqual([c['title'] for c in res['data']['courses'] if c['id'] == 'rust-systems'][0], 'Rust Systems Updated')

        # Soft Delete -> Trash + Undo Restore
        st, res = self.request('/api/admin/content/item', 'DELETE', {'section': 'courses', 'id': 'rust-systems', 'version': ver})
        self.assertEqual(st, 200)
        ver = res['version']
        trash_id = res['trashId']
        self.assertFalse(any(c['id'] == 'rust-systems' for c in res['data']['courses']))

        st, res = self.request('/api/admin/restore', 'POST', {'trashId': trash_id})
        self.assertEqual(st, 200)
        ver = res['version']
        self.assertTrue(any(c['id'] == 'rust-systems' for c in res['data']['courses']))

        # Services, Testimonials, Team, FAQs create/delete checks
        st, res = self.request('/api/admin/content/item', 'POST', {
            'section': 'faqs',
            'item': {'q': 'Test FAQ?', 'a': 'Yes, verified answer.', 'faqCategory': 'General'},
            'version': ver
        })
        self.assertEqual(st, 200)
        ver = res['version']

        # 3. Media Upload -> Serving -> Delete
        import base64
        tiny_png = base64.b64encode(b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR').decode('ascii')
        st, m_res = self.request('/api/admin/media', 'POST', {
            'filename': 'flyer.png', 'title': 'Workshop Flyer', 'altText': 'Flyer image', 'contentBase64': tiny_png
        })
        self.assertEqual(st, 200)
        up_url = m_res['item']['url']
        st_up, body_up, h_up = self.request(up_url)
        self.assertEqual(st_up, 200)
        self.assertIn('image/png', h_up.get('Content-Type', ''))

        st, _ = self.request('/api/admin/media', 'DELETE', {'id': m_res['item']['id']})
        self.assertEqual(st, 200)

        # 4. Enquiries CSV & Backups (Admin)
        self.request('/api/enquiries', 'POST', {
            'name': 'CSV Student', 'email': 'csv@example.com', 'phone': '+91 98421 55555',
            'interest': 'Python', 'intent': 'Course', 'mode': 'Hybrid', 'batch': 'Weekend',
            'callback': 'Morning', 'notes': 'CSV note', 'consent': True, 'requestId': 'a' * 32
        })
        st_csv, csv_body, csv_hdrs = self.request('/api/admin/enquiries/csv')
        self.assertEqual(st_csv, 200)
        self.assertIn('text/csv', csv_hdrs.get('Content-Type', ''))
        self.assertIn('CSV Student', csv_body.decode('utf-8'))

        st_jb, jb_data = self.request('/api/admin/backup/json')
        self.assertEqual(st_jb, 200)
        self.assertIn('contentVersion', jb_data)

        st_db, db_body, _ = self.request('/api/admin/backup/db')
        self.assertEqual(st_db, 200)
        self.assertTrue(db_body.startswith(b'SQLite format 3'))

        # 5. Create Counselor & Editor Users + RBAC Enforcement (403 checks)
        st, _ = self.request('/api/admin/users', 'POST', {
            'username': 'counselor1', 'name': 'Ravi Counselor', 'role': 'counselor', 'password': 'Counselor-Pass-2026'
        })
        self.assertEqual(st, 200)
        st, _ = self.request('/api/admin/users', 'POST', {
            'username': 'editor1', 'name': 'Meena Editor', 'role': 'editor', 'password': 'Editor-Pass-2026'
        })
        self.assertEqual(st, 200)

        # Sign in as Counselor -> Allowed: inbox & CSV; Forbidden (403): content edit, users, DB backup, delete enquiry
        self.request('/api/logout', 'POST', {})
        self.login(username='counselor1', password='Counselor-Pass-2026')
        self.assertEqual(self.request('/api/inbox')[0], 200)
        self.assertEqual(self.request('/api/admin/enquiries/csv')[0], 200)
        self.assertEqual(self.request('/api/admin/users')[0], 403)
        self.assertEqual(self.request('/api/admin/backup/db')[0], 403)
        self.assertEqual(self.request('/api/admin/content/item', 'POST', {'section': 'courses', 'item': new_course, 'version': ver})[0], 403)

        # Sign in as Editor -> Allowed: courses CRUD; Forbidden (403): inbox, users, site settings, DB backup
        self.request('/api/logout', 'POST', {})
        self.login(username='editor1', password='Editor-Pass-2026')
        self.assertEqual(self.request('/api/inbox')[0], 403)
        self.assertEqual(self.request('/api/admin/users')[0], 403)
        self.assertEqual(self.request('/api/admin/backup/db')[0], 403)
        self.assertEqual(self.request('/api/content', 'PUT', {'section': 'site', 'value': content['data']['site'], 'version': ver})[0], 403)
        self.assertEqual(self.request('/api/admin/media')[0], 200)

        # 6. Cache-busting verification: BUILD_ID in HTML shell, stamped JS modules, & no-store headers
        st_shell, html_bytes, shell_hdrs = self.request('/')
        self.assertEqual(st_shell, 200)
        html_str = html_bytes.decode('utf-8')
        self.assertIn('ist-build-id', html_str)
        self.assertIn('no-store', shell_hdrs.get('Cache-Control', ''))
        self.assertIn('no-cache', shell_hdrs.get('Cache-Control', ''))
        self.assertIn('Engineering Excellence.', html_str)
        self.assertIn('MK Complex, 2nd Floor, K.Pudur, Madurai, Tamil Nadu 625007, India', html_str)
        self.assertNotIn('topUtilityBar', html_str)
        self.assertNotIn('Chennai Hot ' + 'Puffs', html_str)

        _, js_bytes, js_hdrs = self.request('/static/js/app.js')
        js_str = js_bytes.decode('utf-8')
        build_id = app.get_build_id()
        self.assertIn(f'./api.js?v={build_id}', js_str)

    def test_idempotent_migration_preserves_admin_edits(self):
        # 1. Verify fresh DB has new enterprise content and migration recorded
        status, fresh = self.request('/api/content')
        self.assertEqual(status, 200)
        self.assertEqual(fresh['data']['home']['heading'], 'Engineering Excellence. Built for Production.')
        self.assertEqual(fresh['data']['site']['hours'], 'Monday to Saturday, 09:00 to 18:00 IST')
        self.assertEqual(fresh['data']['pageCopy']['coursesTitle'], 'Technical Curriculum & Specializations')
        self.assertEqual(len(fresh['data']['contactFAQs']), 4)

        # Verify all 12 courses and 10 services use the 5 ordered stages
        expected_stages = [
            '1. Foundations & Tooling',
            '2. Core Engineering',
            '3. Integration & Security',
            '4. Deployment & Observability',
            '5. Production Capstone',
        ]
        for crs in fresh['data']['courses']:
            self.assertEqual([s.get('stage') for s in crs['syllabus']], expected_stages)
        for srv in fresh['data']['services']:
            self.assertEqual([s.get('stage') for s in srv['syllabus']], expected_stages)
            self.assertTrue(len(srv.get('outcomes', [])) >= 4)

        # 2. Simulate an existing pre-migration DB with 1 admin-customized field (home.intro)
        import base64
        import sqlite3
        legacy_vec = json.loads(base64.b64decode(
            'eyJzaXRlX3RhZ2xpbmUiOiAiVGVjaG5vbG9neSBmb3IgdGhlIHdheSB5b3Ugd29yaywgYnVpbGQgYW5kIGxlYXJuLiIsICJzaXRlX2FkZHJlc3MiOiAiTUsgQ29tcGxleCwgMm5kIEZsb29yLCBDaGVubmFpIEhvdCBQdWZmcyB1cHN0YWlycywgSy5QdWR1ciwgTWFkdXJhaSwgVGFtaWwgTmFkdSA2MjUwMDciLCAiaG9tZV9oZWFkaW5nIjogIkJ1aWxkIHNraWxscy4gU2hpcCByZWFsIHByb2plY3RzLiIsICJjb3Vyc2VzX3RpdGxlIjogIkNvdXJzZSBjYXRhbG9ndWUifQ=='
        ).decode('utf-8'))
        with tempfile.TemporaryDirectory() as td:
            old_db_path = os.path.join(td, 'legacy.sqlite3')
            con = sqlite3.connect(old_db_path)
            con.executescript('''
                CREATE TABLE content (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, data TEXT NOT NULL);
            ''')
            legacy_data = copy.deepcopy(app.DEFAULTS)
            legacy_data['site']['tagline'] = legacy_vec['site_tagline']
            legacy_data['site']['address'] = legacy_vec['site_address']
            legacy_data['home']['heading'] = legacy_vec['home_heading']
            legacy_data['home']['intro'] = 'Custom admin intro edited manually.'
            legacy_data['pageCopy']['coursesTitle'] = legacy_vec['courses_title']
            con.execute('INSERT INTO content VALUES (1, 3, ?)', (json.dumps(legacy_data, ensure_ascii=False),))
            con.commit()
            con.close()

            with patch.dict(os.environ, {'INSTITUTE_DB': old_db_path}):
                with app.closing(app.get_db()) as db1:
                    ver_after_1 = db1.execute('SELECT version FROM content WHERE id=1').fetchone()['version']
                    cur_data = app.get_current_content(db1)['data']
                    self.assertEqual(ver_after_1, 4)
                    self.assertEqual(cur_data['site']['tagline'], 'Production-Grade Engineering Education & Enterprise Talent Enablement.')
                    self.assertEqual(cur_data['site']['address'], 'MK Complex, 2nd Floor, K.Pudur, Madurai, Tamil Nadu 625007, India')
                    self.assertEqual(cur_data['home']['heading'], 'Engineering Excellence. Built for Production.')
                    self.assertEqual(cur_data['pageCopy']['coursesTitle'], 'Technical Curriculum & Specializations')
                    # Admin customization MUST be preserved
                    self.assertEqual(cur_data['home']['intro'], 'Custom admin intro edited manually.')
                    mig_row = db1.execute('SELECT name, applied_at FROM content_migrations WHERE name=?', (app.MIGRATION_NAME_R5,)).fetchone()
                    self.assertIsNotNone(mig_row)

                # Re-running migration a second time must change nothing
                with app.closing(app.get_db()) as db2:
                    recs2 = app.run_content_migrations(db2)
                    self.assertEqual(recs2, [])
                    ver_after_2 = db2.execute('SELECT version FROM content WHERE id=1').fetchone()['version']
                    self.assertEqual(ver_after_2, 4)

if __name__ == '__main__':
    unittest.main()
