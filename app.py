"""Inovate Institute of Technology (IST Academy) - Production WSGI Application.

Strictly Python standard library (3.11+). No external dependencies.
Passenger WSGI compatible for cPanel deployments.
"""
import datetime as dt
import gzip
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from http.cookies import SimpleCookie
from pathlib import Path
from urllib.parse import urlsplit
from wsgiref.simple_server import make_server

ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / 'static'
CONTENT_PATH = ROOT / 'content.json'

def load_env(env_path=None):
    """Load key-value pairs from a .env file into os.environ using only Python standard library.

    Lines like KEY=value are read, ignoring blank lines and # comments.
    Variables already set in the environment are NOT overridden.
    Searches candidate paths (e.g. 1_Website_Code/.env or project root .env).
    """
    candidates = []
    if env_path:
        candidates.append(Path(env_path))
    else:
        candidates.append(ROOT / '1_Website_Code' / '.env')
        candidates.append(ROOT / '.env')
        candidates.append(Path.cwd() / '1_Website_Code' / '.env')
        candidates.append(Path.cwd() / '.env')

    loaded_from = None
    for candidate in candidates:
        if candidate.is_file():
            loaded_from = candidate
            break

    if not loaded_from:
        return None

    try:
        with open(loaded_from, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                if '=' in line:
                    key, val = line.split('=', 1)
                    key = key.strip()
                    val = val.strip()
                    # Strip outer quotes if present
                    if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
                        val = val[1:-1]
                    # Do not override variables already set in the environment
                    if key and key not in os.environ:
                        os.environ[key] = val
        return loaded_from
    except Exception as e:
        print(f"[WARN] Failed reading .env from {loaded_from}: {e}")
        return None

# Load .env on application startup
ENV_FILE_LOADED = load_env()

def validate_admin_password_config(verbose=True):
    """Verify INSTITUTE_ADMIN_PASSWORD meets security requirements (minimum 12 characters).

    If missing or shorter than 12 characters, prints a clear instructional message
    in the terminal telling the user exactly how to fix it.
    """
    password = os.environ.get('INSTITUTE_ADMIN_PASSWORD', '')
    if len(password) >= 12:
        return True

    if verbose:
        reason = "is missing" if not password else f"is only {len(password)} characters (minimum 12 required)"
        print(
            "\n"
            "======================================================================\n"
            " [CONFIGURATION REQUIRED] INSTITUTE_ADMIN_PASSWORD is not set properly!\n"
            f" Reason: Password {reason}.\n"
            "----------------------------------------------------------------------\n"
            " How to fix this:\n"
            "   1. Create a .env file from the example template:\n"
            "        - Windows (PowerShell): Copy-Item .env.example .env\n"
            "        - Linux / macOS (bash): cp .env.example .env\n"
            "   2. Open .env and set INSTITUTE_ADMIN_PASSWORD (at least 12 characters):\n"
            "        INSTITUTE_ADMIN_PASSWORD=ChangeMe-Local-2026\n"
            "   3. Alternatively, export the environment variable directly:\n"
            "        - Windows PowerShell:  $env:INSTITUTE_ADMIN_PASSWORD=\"ChangeMe-Local-2026\"\n"
            "        - Linux / macOS bash:  export INSTITUTE_ADMIN_PASSWORD=\"ChangeMe-Local-2026\"\n"
            "======================================================================\n",
            flush=True
        )
    return False

with open(CONTENT_PATH, 'r', encoding='utf-8') as f:
    DEFAULTS = json.load(f)

SECTIONS = set(DEFAULTS)
STATUS = ('New', 'Contacted', 'Closed')

# Public web page routes that serve the single-page application shell
APP_ROUTES = {
    '/',
    '/about',
    '/courses',
    '/services',
    '/faq',
    '/why-ist',
    '/contact',
    '/verify-certificate',
    '/privacy-policy',
    '/terms',
    '/admin'
}

class HTTPError(Exception):
    def __init__(self, status, message):
        self.status = status
        self.message = message

def check(condition, message, status='400 Bad Request'):
    if not condition:
        raise HTTPError(status, message)

def validate(value, model):
    check(type(value) is type(model), 'Check field types.')
    if isinstance(model, dict):
        check(value.keys() == model.keys(), 'Required fields are missing.')
        for k, v in model.items():
            validate(value[k], v)
    elif isinstance(model, list):
        check(0 < len(value) <= 1000, 'Each list needs 1-1000 items.')
        if model:
            for item in value:
                validate(item, model[0])
    elif isinstance(model, str):
        check(len(value) <= 20000, 'Text fields must contain at most 20000 characters.')

def get_db():
    db_env = os.environ.get('INSTITUTE_DB')
    if db_env:
        path = Path(db_env)
    else:
        path = ROOT / 'data' / 'site.sqlite3'

    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    db = sqlite3.connect(path, timeout=15)
    db.row_factory = sqlite3.Row
    db.executescript('''
        CREATE TABLE IF NOT EXISTS content (
            id INTEGER PRIMARY KEY,
            version INTEGER NOT NULL,
            data TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            expires INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS enquiries (
            id TEXT PRIMARY KEY,
            created TEXT NOT NULL,
            status TEXT NOT NULL,
            data TEXT NOT NULL,
            notes TEXT DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS receipts (
            request_id TEXT PRIMARY KEY,
            reference TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS attempts (
            ip TEXT NOT NULL,
            timestamp INTEGER NOT NULL
        );
    ''')
    db.execute('INSERT OR IGNORE INTO content VALUES (1, 1, ?)', (json.dumps(DEFAULTS, ensure_ascii=False),))
    db.commit()
    return db

def get_current_content(db):
    row = db.execute('SELECT version, data FROM content WHERE id=1').fetchone()
    if not row:
        return {'version': 1, 'data': DEFAULTS}
    return {'version': row['version'], 'data': json.loads(row['data'])}

def get_seo_metadata(path, content_data):
    site_info = content_data.get('site', {})
    site_name = site_info.get('name', 'Inovate Institute of Technology')
    site_url = 'https://www.inovatesolutiontechnology.in'
    
    title = f"{site_name} | Software Development, Engineering & Tech Training"
    description = (
        "Practical engineering training and career tracks by Inovate Solution Technology, Madurai. "
        "Learn on real software products with mentorship, code sprints and placement preparation."
    )
    og_type = "website"

    if path == '/about':
        title = f"About Us | {site_name} Madurai"
        description = "Learn about the mission, engineering philosophy, facilities and mentors behind Inovate Institute of Technology."
    elif path == '/courses':
        title = f"Courses & Engineering Tracks | {site_name}"
        description = "Browse modular courses in Full Stack Web, Python, Cloud DevOps, AI/Data and Mobile Development."
    elif path.startswith('/courses/'):
        slug = path.split('/')[-1]
        course = next((c for c in content_data.get('courses', []) if c.get('id') == slug), None)
        if course:
            title = f"{course.get('title')} | Course Syllabus | {site_name}"
            description = course.get('shortDescription', course.get('subtitle', description))
            og_type = "article"
    elif path.startswith('/programs/'):
        slug = path.split('/')[-1]
        program = next((p for p in content_data.get('programs', []) if p.get('id') == slug), None)
        if program:
            title = f"{program.get('title')} | Career Roadmap | {site_name}"
            description = program.get('shortDescription', program.get('subtitle', description))
            og_type = "article"
    elif path == '/services':
        title = f"Education Offerings & Services | {site_name}"
        description = "Explore practical education services: Internships, Technical Training, Workshops, Subject Takeover, Student Projects, and College Collaborations."
    elif path.startswith('/services/'):
        slug = path.split('/')[-1]
        service = next((s for s in content_data.get('services', []) if s.get('id') == slug), None)
        if service:
            title = f"{service.get('title')} | Education Offering | {site_name}"
            description = service.get('shortDesc', description)
            og_type = "article"
    elif path == '/faq':
        title = f"Frequently Asked Questions | {site_name}"
        description = "Find answers to common questions about courses, admissions, internships, learning modes, fees, and campus visits."
    elif path == '/why-ist':
        title = f"Why Choose IST Academy | {site_name}"
        description = "Learn why students and colleges choose Inovate Institute of Technology for project-first engineering education."
    elif path == '/contact':
        title = f"Contact Admissions & Campus Visit | {site_name}"
        description = "Visit our campus at MK Complex, K.Pudur, Madurai or speak with our admissions advisors."
    elif path == '/verify-certificate':
        title = f"Certificate Verification | {site_name}"
        description = "Verify certificates issued by Inovate Solution Technology for course completion and internships."
    elif path == '/privacy-policy':
        title = f"Privacy Policy | {site_name}"
        description = "Privacy and personal data handling policy of Inovate Solution Technology."
    elif path == '/terms':
        title = f"Terms & Conditions | {site_name}"
        description = "Terms of service and enrollment conditions for Inovate Institute of Technology."
    elif path == '/admin':
        title = f"Staff Sign In | {site_name}"
        description = "Staff administration workspace for admissions and curriculum management."

    schema_org = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "EducationalOrganization",
                "@id": f"{site_url}/#organization",
                "name": site_name,
                "url": site_url,
                "logo": f"{site_url}/static/ist-logo.png",
                "description": description,
                "address": {
                    "@type": "PostalAddress",
                    "streetAddress": site_info.get("address", "MK Complex, 2nd Floor, Chennai Hot Puffs upstairs, K.Pudur"),
                    "addressLocality": "Madurai",
                    "addressRegion": "Tamil Nadu",
                    "postalCode": "625007",
                    "addressCountry": "IN"
                },
                "contactPoint": {
                    "@type": "ContactPoint",
                    "telephone": site_info.get("phone", "+91 77086 97677"),
                    "contactType": "admissions",
                    "availableLanguage": ["English", "Tamil"]
                }
            }
        ]
    }

    return {
        'title': title,
        'description': description,
        'og_type': og_type,
        'schema_json': json.dumps(schema_org, ensure_ascii=False)
    }

def render_html_shell(path, content_data):
    index_file = STATIC_DIR / 'index.html'
    if not index_file.exists():
        return b"App shell not found"
    
    html = index_file.read_text(encoding='utf-8')
    seo = get_seo_metadata(path, content_data)

    html = re.sub(r'<title>.*?</title>', f"<title>{seo['title']}</title>", html, count=1)
    
    meta_tags = (
        f'<meta name="description" content="{seo["description"]}">\n'
        f'  <meta property="og:title" content="{seo["title"]}">\n'
        f'  <meta property="og:description" content="{seo["description"]}">\n'
        f'  <meta property="og:type" content="{seo["og_type"]}">\n'
        f'  <meta property="og:image" content="/static/ist-logo.png">\n'
        f'  <script type="application/ld+json">{seo["schema_json"]}</script>'
    )
    
    if '<!-- SEO_TAGS -->' in html:
        html = html.replace('<!-- SEO_TAGS -->', meta_tags)
    else:
        html = html.replace('</head>', f"  {meta_tags}\n</head>", 1)
        
    return html.encode('utf-8')

def build_sitemap(content_data):
    site_url = 'https://www.inovatesolutiontechnology.in'
    today = dt.date.today().isoformat()
    urls = [
        ('/', '1.0', 'weekly'),
        ('/about', '0.8', 'monthly'),
        ('/courses', '0.9', 'weekly'),
        ('/contact', '0.8', 'monthly'),
        ('/verify-certificate', '0.7', 'monthly'),
        ('/privacy-policy', '0.3', 'yearly'),
        ('/terms', '0.3', 'yearly')
    ]
    for course in content_data.get('courses', []):
        urls.append((f"/courses/{course['id']}", '0.8', 'weekly'))
    for prog in content_data.get('programs', []):
        urls.append((f"/programs/{prog['id']}", '0.8', 'weekly'))
        
    xml_parts = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    ]
    for path, priority, freq in urls:
        xml_parts.append(
            f'  <url>\n'
            f'    <loc>{site_url}{path}</loc>\n'
            f'    <lastmod>{today}</lastmod>\n'
            f'    <changefreq>{freq}</changefreq>\n'
            f'    <priority>{priority}</priority>\n'
            f'  </url>'
        )
    xml_parts.append('</urlset>')
    return '\n'.join(xml_parts).encode('utf-8')

def build_robots():
    return (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin\n"
        "Disallow: /api/\n"
        "Sitemap: https://www.inovatesolutiontechnology.in/sitemap.xml\n"
    ).encode('utf-8')

def handle_api(env, db, headers):
    path = env['PATH_INFO']
    method = env['REQUEST_METHOD']
    current_content = get_current_content(db)

    if method == 'GET' and path == '/api/content':
        return current_content

    body = {}
    if method in ('POST', 'PUT', 'DELETE'):
        content_type = env.get('CONTENT_TYPE', '').split(';')[0].strip()
        if content_type == 'application/json':
            length = int(env.get('CONTENT_LENGTH') or 0)
            check(0 <= length <= 2097152, 'Request size is invalid.')
            if length > 0:
                raw_input = env['wsgi.input'].read(length)
                try:
                    body = json.loads(raw_input.decode('utf-8'))
                except Exception:
                    raise HTTPError('400 Bad Request', 'Malformed JSON input.')
            check(isinstance(body, dict), 'Expected a JSON object.')

    cookies = SimpleCookie()
    cookies.load(env.get('HTTP_COOKIE', ''))
    token = cookies['institute_session'].value if 'institute_session' in cookies else ''
    now = int(time.time())
    
    # Cookie is Secure only when running over real HTTPS or INSTITUTE_HTTPS=1 behind an HTTPS proxy
    is_https = env.get('wsgi.url_scheme') == 'https' or env.get('HTTP_X_FORWARDED_PROTO') == 'https'
    is_secure = (os.environ.get('INSTITUTE_HTTPS') == '1' and is_https) or is_https
    secure_attr = '; Secure' if is_secure else ''

    # Public Login endpoint
    if method == 'POST' and path == '/api/login':
        password = os.environ.get('INSTITUTE_ADMIN_PASSWORD', '')
        if len(password) < 12:
            validate_admin_password_config(verbose=True)
            raise HTTPError('503 Service Unavailable', 'Set INSTITUTE_ADMIN_PASSWORD on the server (12 or more characters). See terminal for instructions.')
        ip = env.get('REMOTE_ADDR', '')
        db.execute('DELETE FROM attempts WHERE timestamp < ?', (now - 600,))
        recent_attempts = db.execute('SELECT COUNT(*) FROM attempts WHERE ip=?', (ip,)).fetchone()[0]
        check(recent_attempts < 10, 'Too many login attempts. Try again in ten minutes.', '429 Too Many Requests')
        
        supplied = body.get('password', '')
        if not isinstance(supplied, str) or not hmac.compare_digest(password.encode('utf-8'), supplied.encode('utf-8')):
            db.execute('INSERT INTO attempts VALUES (?, ?)', (ip, now))
            db.commit()
            raise HTTPError('401 Unauthorized', 'Incorrect password.')
        
        token = secrets.token_urlsafe(32)
        db.execute('DELETE FROM sessions WHERE expires <= ?', (now,))
        db.execute('INSERT INTO sessions VALUES (?, ?)', (token, now + 28800))
        db.commit()
        headers.append(('Set-Cookie', f"institute_session={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800{secure_attr}"))
        username = os.environ.get('INSTITUTE_ADMIN_USERNAME', 'admin')
        return {
            'ok': True,
            'user': {
                'username': username,
                'role': 'admin',
                'name': 'Administrator'
            }
        }

    # Public Enquiries Submission endpoint
    if method == 'POST' and path == '/api/enquiries':
        fields = ('name', 'email', 'phone', 'interest', 'intent', 'mode', 'batch', 'callback', 'notes')
        for key in fields:
            check(isinstance(body.get(key, ''), str) and len(body.get(key, '')) <= 2000, f'Check {key}.')
        
        check(
            body.get('name', '').strip() and
            re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', body.get('email', '')) and
            re.fullmatch(r'[+\d ()-]{7,22}', body.get('phone', '')) and
            7 <= sum(x.isdigit() for x in body['phone']) <= 15 and
            body.get('consent') is True,
            'Check your contact details and consent.'
        )
        request_id = body.get('requestId', '')
        check(isinstance(request_id, str) and re.fullmatch(r'[a-f0-9]{32}', request_id), 'Invalid request identifier.')
        
        db.execute('BEGIN IMMEDIATE')
        previous = db.execute('SELECT reference FROM receipts WHERE request_id=?', (request_id,)).fetchone()
        if previous:
            return {'reference': previous[0]}
            
        ref = 'IST-' + secrets.token_hex(4).upper()
        db.execute('INSERT INTO receipts VALUES (?, ?)', (request_id, ref))
        stored_data = {k: body.get(k, '') for k in (*fields, 'consent')}
        db.execute(
            'INSERT INTO enquiries VALUES (?, ?, ?, ?, ?)',
            (ref, dt.datetime.now(dt.timezone.utc).isoformat(), 'New', json.dumps(stored_data), '')
        )
        db.commit()
        return {'reference': ref}

    # Protected endpoints require valid session
    session_row = db.execute('SELECT 1 FROM sessions WHERE token=? AND expires>?', (token, now)).fetchone()
    check(session_row is not None, 'Sign in to continue.', '401 Unauthorized')

    # Session validation endpoint
    if method == 'GET' and path in ('/api/admin/session', '/api/session'):
        username = os.environ.get('INSTITUTE_ADMIN_USERNAME', 'admin')
        return {
            'authenticated': True,
            'user': {
                'username': username,
                'role': 'admin',
                'name': 'Administrator'
            }
        }

    if method == 'POST' and path == '/api/logout':
        db.execute('DELETE FROM sessions WHERE token=?', (token,))
        db.commit()
        headers.append(('Set-Cookie', f"institute_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0{secure_attr}"))
        return {'ok': True}

    if method == 'GET' and path == '/api/inbox':
        rows = db.execute('SELECT * FROM enquiries ORDER BY created DESC').fetchall()
        inbox_items = []
        for r in rows:
            record = json.loads(r['data'])
            record.update({
                'id': r['id'],
                'created': r['created'],
                'status': r['status'],
                'staffNotes': r['notes'] if 'notes' in r.keys() else ''
            })
            inbox_items.append(record)
        return inbox_items

    if method == 'PUT' and path == '/api/status':
        check(body.get('status') in STATUS, 'Invalid status.')
        res = db.execute('UPDATE enquiries SET status=? WHERE id=?', (body['status'], body.get('id')))
        check(res.rowcount > 0, 'Reference was not found.')
        db.commit()
        return {'ok': True}

    if method == 'POST' and path == '/api/enquiries/note':
        enquiry_id = body.get('id', '')
        notes = body.get('notes', '')
        check(isinstance(notes, str) and len(notes) <= 4000, 'Invalid note length.')
        res = db.execute('UPDATE enquiries SET notes=? WHERE id=?', (notes, enquiry_id))
        check(res.rowcount > 0, 'Enquiry record not found.')
        db.commit()
        return {'ok': True}

    if method == 'DELETE' and path == '/api/enquiries':
        enquiry_id = body.get('id', '')
        res = db.execute('DELETE FROM enquiries WHERE id=?', (enquiry_id,))
        check(res.rowcount > 0, 'Enquiry record not found.')
        db.commit()
        return {'ok': True}

    if method == 'PUT' and path == '/api/content':
        key = body.get('section')
        check(isinstance(key, str) and key in SECTIONS, 'Unknown section.')
        value = body.get('value')
        validate(value, DEFAULTS[key])
        if key in ('courses', 'programs', 'whyUsPoints'):
            ids = [x['id'] for x in value]
            check(len(set(ids)) == len(ids) and all(re.fullmatch(r'[a-z0-9-]+', i) for i in ids), 'IDs must be unique lowercase slugs.')
        if key == 'nav':
            check({x['to'] for x in value} == {x['to'] for x in DEFAULTS[key]} and len(value) == len(DEFAULTS[key]), 'Keep one entry per public page.')
        if key == 'site':
            for url in [value['officialWebsite'], value['mapUrl'], *value['socials'].values()]:
                check(urlsplit(url).scheme in ('http', 'https') and urlsplit(url).netloc, 'Enter a complete web address.')
        
        row = db.execute('SELECT version, data FROM content WHERE id=1').fetchone()
        db_data = json.loads(row['data'])
        db_data[key] = value
        updated = db.execute(
            'UPDATE content SET data=?, version=version+1 WHERE id=1 AND version=?',
            (json.dumps(db_data, ensure_ascii=False), body.get('version'))
        )
        check(updated.rowcount > 0, 'Another editor published first. Reload before editing again.', '409 Conflict')
        db.commit()
        return {'version': row['version'] + 1}

    raise HTTPError('404 Not Found', 'API endpoint not found.')

def application(env, start_response):
    path = env.get('PATH_INFO', '/')
    method = env.get('REQUEST_METHOD', 'GET')
    headers = [
        ('X-Content-Type-Options', 'nosniff'),
        ('Referrer-Policy', 'strict-origin-when-cross-origin'),
        ('X-Frame-Options', 'DENY')
    ]
    status = '200 OK'

    # 1. API Endpoints
    if path.startswith('/api/'):
        headers.append(('Cache-Control', 'no-store, no-cache, must-revalidate'))
        try:
            with closing(get_db()) as db:
                result = handle_api(env, db, headers)
            payload = json.dumps(result, ensure_ascii=False).encode('utf-8')
            mime = 'application/json; charset=utf-8'
        except HTTPError as e:
            status = e.status
            payload = json.dumps({'error': e.message}, ensure_ascii=False).encode('utf-8')
            mime = 'application/json; charset=utf-8'
        except Exception:
            status = '500 Internal Server Error'
            payload = json.dumps({'error': 'An internal server error occurred.'}, ensure_ascii=False).encode('utf-8')
            mime = 'application/json; charset=utf-8'
        
        headers.extend([('Content-Type', mime), ('Content-Length', str(len(payload)))])
        start_response(status, headers)
        return [payload]

    # 2. SEO Endpoints
    if path == '/sitemap.xml':
        with closing(get_db()) as db:
            content_data = get_current_content(db)['data']
        payload = build_sitemap(content_data)
        headers.extend([
            ('Content-Type', 'application/xml; charset=utf-8'),
            ('Cache-Control', 'public, max-age=3600'),
            ('Content-Length', str(len(payload)))
        ])
        start_response('200 OK', headers)
        return [payload]

    if path == '/robots.txt':
        payload = build_robots()
        headers.extend([
            ('Content-Type', 'text/plain; charset=utf-8'),
            ('Cache-Control', 'public, max-age=86400'),
            ('Content-Length', str(len(payload)))
        ])
        start_response('200 OK', headers)
        return [payload]

    # 3. Static Files with Legacy Fallbacks
    legacy_map = {
        '/site.js': 'js/app.js',
        '/admin.js': 'js/admin/admin-app.js',
        '/style.css': 'css/base.css',
        '/favicon.svg': 'favicon.svg',
        '/ist-logo.png': 'ist-logo.png'
    }
    
    file_rel_path = None
    if path in legacy_map:
        file_rel_path = legacy_map[path]
    elif path.startswith('/static/'):
        file_rel_path = path[len('/static/'):]

    if file_rel_path:
        target_file = (STATIC_DIR / file_rel_path).resolve()
        # Security: protect against directory traversal
        try:
            target_file.relative_to(STATIC_DIR)
        except ValueError:
            target_file = None

        if target_file and target_file.is_file():
            mime, _ = mimetypes.guess_type(str(target_file))
            if not mime:
                mime = 'application/octet-stream'
            if mime.startswith('text/') or mime in ('application/javascript', 'application/json', 'image/svg+xml'):
                mime += '; charset=utf-8'

            payload = target_file.read_bytes()
            
            # Gzip compression for text assets if requested
            accept_encoding = env.get('HTTP_ACCEPT_ENCODING', '')
            if 'gzip' in accept_encoding and len(payload) > 512 and (mime.startswith('text/') or 'javascript' in mime or 'json' in mime or 'svg' in mime):
                payload = gzip.compress(payload, compresslevel=6)
                headers.append(('Content-Encoding', 'gzip'))
                headers.append(('Vary', 'Accept-Encoding'))

            cache_ctrl = 'no-cache, must-revalidate' if (mime.startswith('text/') or 'javascript' in mime) else 'public, max-age=86400'
            headers.extend([
                ('Content-Type', mime),
                ('Cache-Control', cache_ctrl),
                ('Content-Length', str(len(payload)))
            ])
            start_response('200 OK', headers)
            return [payload]

    # 4. History API Application Shell
    is_app_page = (
        path in APP_ROUTES or
        path.startswith('/courses/') or
        path.startswith('/programs/') or
        path.startswith('/services/') or
        path.startswith('/admin')
    )

    if is_app_page and method == 'GET':
        with closing(get_db()) as db:
            content_data = get_current_content(db)['data']
        payload = render_html_shell(path, content_data)
        headers.extend([
            ('Content-Type', 'text/html; charset=utf-8'),
            ('Cache-Control', 'no-cache, must-revalidate'),
            ('Content-Length', str(len(payload)))
        ])
        start_response('200 OK', headers)
        return [payload]

    # 5. 404 Fallback
    status = '404 Not Found'
    with closing(get_db()) as db:
        content_data = get_current_content(db)['data']
    payload = render_html_shell('/404', content_data)
    headers.extend([
        ('Content-Type', 'text/html; charset=utf-8'),
        ('Cache-Control', 'no-cache'),
        ('Content-Length', str(len(payload)))
    ])
    start_response(status, headers)
    return [payload]

if __name__ == '__main__':
    port = int(os.environ.get('PORT', '8000'))
    if ENV_FILE_LOADED:
        print(f"[ENV] Loaded configuration from {ENV_FILE_LOADED}")
    else:
        print("[ENV] No .env file found; using existing system environment variables.")

    # Validate admin password configuration and show terminal instructions if missing or short
    validate_admin_password_config(verbose=True)

    with make_server('0.0.0.0', port, application) as server:
        print(f"Inovate Institute running on http://127.0.0.1:{port}")
        server.serve_forever()
