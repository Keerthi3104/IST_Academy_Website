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
            'INSTITUTE_ADMIN_PASSWORD': self.password
        })
        config.start()
        self.addCleanup(config.stop)
        self.cookie = ''

    def request(self, path, method='GET', data=None):
        body = json.dumps(data).encode('utf-8') if data is not None else b''
        env = {
            'PATH_INFO': path,
            'REQUEST_METHOD': method,
            'CONTENT_LENGTH': str(len(body)),
            'CONTENT_TYPE': 'application/json',
            'wsgi.input': io.BytesIO(body),
            'HTTP_COOKIE': self.cookie
        }
        received = []
        payload = b''.join(app.application(env, lambda s, h: received.extend((s, dict(h)))))
        headers_dict = received[1] if len(received) > 1 else {}
        if 'Set-Cookie' in headers_dict:
            self.cookie = headers_dict['Set-Cookie'].split(';')[0]
        status_code = int(received[0][:3])
        if path.startswith('/api/'):
            return status_code, json.loads(payload.decode('utf-8'))
        return status_code, payload, headers_dict

    def login(self):
        status, res = self.request('/api/login', 'POST', {'password': self.password})
        self.assertEqual(status, 200)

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
        status, session = self.request('/api/admin/session')
        self.assertEqual(status, 401)

if __name__ == '__main__':
    unittest.main()
