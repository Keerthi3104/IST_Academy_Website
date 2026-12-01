"""Inovate Institute of Technology (IST Academy) - Production WSGI Application.

Strictly Python standard library (3.11+). No external dependencies.
Passenger WSGI compatible for cPanel deployments.
"""
import base64
import csv
import datetime as dt
import gzip
import hashlib
import hmac
import io
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import tempfile
import time
from contextlib import closing
from http.cookies import SimpleCookie
from pathlib import Path
from urllib.parse import urlsplit
from wsgiref.simple_server import make_server

ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / 'static'
CONTENT_PATH = ROOT / 'content.json'
UPLOAD_EXTENSIONS = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.gif': 'image/gif',
    '.pdf': 'application/pdf'
}

def get_build_id():
    """Return a cache-busting build ID derived from static asset timestamps."""
    try:
        latest = 0
        for p in STATIC_DIR.rglob('*'):
            if p.is_file():
                mt = int(p.stat().st_mtime)
                if mt > latest:
                    latest = mt
        return str(latest or int(time.time()))
    except Exception:
        return str(int(time.time()))

def get_uploads_dir():
    env_dir = os.environ.get('INSTITUTE_UPLOADS')
    path = Path(env_dir) if env_dir else (ROOT / 'data' / 'uploads')
    path.mkdir(parents=True, exist_ok=True, mode=0o700)
    return path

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
ADMIN_ONLY_SECTIONS = {'site', 'nav', 'announcement', 'home', 'pageCopy', 'counters'}
STATUS = ('New', 'Contacted', 'Closed')
ROLES = ('admin', 'counselor', 'editor')
OPTIONAL_ITEM_KEYS = {
    'published', 'faqCategory', 'whoFor', 'prerequisites',
    'courseFaqs', 'sampleDay', 'projects', 'order', 'active', 'id'
}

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
        req_keys = set(model.keys())
        check(req_keys.issubset(value.keys()), 'Required fields are missing.')
        extra_keys = set(value.keys()) - req_keys
        check(extra_keys.issubset(OPTIONAL_ITEM_KEYS), 'Required fields are missing.')
        for k, v in model.items():
            validate(value[k], v)
    elif isinstance(model, list):
        check(0 < len(value) <= 1000, 'Each list needs 1-1000 items.')
        if model:
            for item in value:
                validate(item, model[0])
    elif isinstance(model, str):
        check(len(value) <= 20000, 'Text fields must contain at most 20000 characters.')

def hash_password(password):
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 120000).hex()
    return f"pbkdf2_sha256${salt}${digest}"

def verify_password(password, stored_hash):
    if not password or not stored_hash or '$' not in stored_hash:
        return False
    parts = stored_hash.split('$')
    if len(parts) != 3 or parts[0] != 'pbkdf2_sha256':
        return False
    _, salt, expected_hex = parts
    candidate_hex = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 120000).hex()
    return hmac.compare_digest(candidate_hex, expected_hex)

def get_db_path():
    db_env = os.environ.get('INSTITUTE_DB')
    return Path(db_env) if db_env else (ROOT / 'data' / 'site.sqlite3')

def get_db():
    path = get_db_path()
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
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT DEFAULT '',
            role TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1,
            created TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS media (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            filename TEXT NOT NULL,
            url TEXT NOT NULL,
            mime_type TEXT NOT NULL,
            size_bytes INTEGER NOT NULL,
            alt_text TEXT DEFAULT '',
            created_at TEXT NOT NULL,
            uploaded_by TEXT DEFAULT 'admin'
        );
        CREATE TABLE IF NOT EXISTS trash (
            id TEXT PRIMARY KEY,
            entity_type TEXT NOT NULL,
            item_id TEXT NOT NULL,
            title TEXT NOT NULL,
            payload TEXT NOT NULL,
            deleted_by TEXT NOT NULL,
            deleted_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS activity_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            actor TEXT NOT NULL,
            role TEXT NOT NULL,
            action TEXT NOT NULL,
            entity_type TEXT NOT NULL,
            entity_id TEXT DEFAULT '',
            detail TEXT DEFAULT ''
        );
    ''')
    # Safely migrate sessions columns if upgrading existing DB
    cols = {r['name'] for r in db.execute('PRAGMA table_info(sessions)').fetchall()}
    for col_name, col_def in (
        ('user_id', "TEXT DEFAULT 'super-admin'"),
        ('username', "TEXT DEFAULT 'admin'"),
        ('role', "TEXT DEFAULT 'admin'"),
        ('name', "TEXT DEFAULT 'Administrator'"),
        ('csrf_token', "TEXT DEFAULT ''"),
    ):
        if col_name not in cols:
            db.execute(f'ALTER TABLE sessions ADD COLUMN {col_name} {col_def}')

    db.execute('INSERT OR IGNORE INTO content VALUES (1, 1, ?)', (json.dumps(DEFAULTS, ensure_ascii=False),))
    db.commit()
    return db

def log_activity(db, actor, role, action, entity_type, entity_id='', detail=''):
    db.execute(
        'INSERT INTO activity_log (timestamp, actor, role, action, entity_type, entity_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?)',
        (dt.datetime.now(dt.timezone.utc).isoformat(), actor, role, action, entity_type, str(entity_id), str(detail)[:500])
    )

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
    elif path.startswith('/admin'):
        title = f"Staff Portal | {site_name}"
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
    build_id = get_build_id()

    html = re.sub(r'<title>.*?</title>', f"<title>{seo['title']}</title>", html, count=1)
    # Stamp all static CSS/JS links with the latest build ID so browser caches never serve stale assets
    html = re.sub(r'(/static/[^"\']+\.(?:css|js))(?:\?v=[A-Za-z0-9_.-]+)?', rf'\1?v={build_id}', html)
    
    meta_tags = (
        f'<meta name="ist-build-id" content="{build_id}">\n'
        f'  <meta name="description" content="{seo["description"]}">\n'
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
        env_password = os.environ.get('INSTITUTE_ADMIN_PASSWORD', '')
        env_username = os.environ.get('INSTITUTE_ADMIN_USERNAME', 'admin')
        if len(env_password) < 12:
            validate_admin_password_config(verbose=True)
            raise HTTPError('503 Service Unavailable', 'Set INSTITUTE_ADMIN_PASSWORD on the server (12 or more characters). See terminal for instructions.')
        ip = env.get('REMOTE_ADDR', '')
        db.execute('DELETE FROM attempts WHERE timestamp < ?', (now - 600,))
        recent_attempts = db.execute('SELECT COUNT(*) FROM attempts WHERE ip=?', (ip,)).fetchone()[0]
        check(recent_attempts < 10, 'Too many login attempts. Try again in ten minutes.', '429 Too Many Requests')

        supplied = body.get('password', '')
        supplied_user = (body.get('username') or env_username).strip()
        check(isinstance(supplied, str) and len(supplied) > 0, 'Incorrect password.', '401 Unauthorized')

        auth_user = None
        # Check database users first (also supports overridden super-admin password)
        user_row = db.execute('SELECT * FROM users WHERE LOWER(username)=LOWER(?)', (supplied_user,)).fetchone()
        if user_row:
            if not user_row['active']:
                raise HTTPError('403 Forbidden', 'This staff account has been deactivated.')
            if verify_password(supplied, user_row['password_hash']):
                auth_user = {
                    'id': user_row['id'],
                    'username': user_row['username'],
                    'role': user_row['role'],
                    'name': user_row['name']
                }
        elif supplied_user.lower() == env_username.lower():
            if hmac.compare_digest(env_password.encode('utf-8'), supplied.encode('utf-8')):
                auth_user = {
                    'id': 'super-admin',
                    'username': env_username,
                    'role': 'admin',
                    'name': 'Administrator'
                }

        if not auth_user:
            db.execute('INSERT INTO attempts VALUES (?, ?)', (ip, now))
            db.commit()
            raise HTTPError('401 Unauthorized', 'Incorrect username or password.')

        token = secrets.token_urlsafe(32)
        csrf_token = secrets.token_urlsafe(24)
        db.execute('DELETE FROM sessions WHERE expires <= ?', (now,))
        db.execute(
            'INSERT INTO sessions (token, expires, user_id, username, role, name, csrf_token) VALUES (?, ?, ?, ?, ?, ?, ?)',
            (token, now + 28800, auth_user['id'], auth_user['username'], auth_user['role'], auth_user['name'], csrf_token)
        )
        log_activity(db, auth_user['username'], auth_user['role'], 'login', 'session', auth_user['id'], 'Staff portal sign-in')
        db.commit()
        headers.append(('Set-Cookie', f"institute_session={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800{secure_attr}"))
        return {
            'ok': True,
            'user': auth_user,
            'csrfToken': csrf_token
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
    session_row = db.execute(
        'SELECT token, user_id, username, role, name, csrf_token FROM sessions WHERE token=? AND expires>?',
        (token, now)
    ).fetchone()
    check(session_row is not None, 'Sign in to continue.', '401 Unauthorized')

    session_user = {
        'id': session_row['user_id'] or 'super-admin',
        'username': session_row['username'] or os.environ.get('INSTITUTE_ADMIN_USERNAME', 'admin'),
        'role': session_row['role'] or 'admin',
        'name': session_row['name'] or 'Administrator'
    }
    session_csrf = session_row['csrf_token'] or ''

    def require_role(*allowed_roles):
        if session_user['role'] not in allowed_roles:
            raise HTTPError('403 Forbidden', 'You do not have permission for this action.')

    def require_csrf():
        sent = env.get('HTTP_X_CSRF_TOKEN', '')
        if not session_csrf or not sent or not hmac.compare_digest(session_csrf, sent):
            raise HTTPError('403 Forbidden', 'Invalid or missing security token. Please refresh the admin page.')

    if path.startswith('/api/admin/') and method in ('POST', 'PUT', 'DELETE'):
        require_csrf()

    # Session validation endpoint
    if method == 'GET' and path in ('/api/admin/session', '/api/session'):
        return {
            'authenticated': True,
            'user': session_user,
            'csrfToken': session_csrf
        }

    if method == 'POST' and path == '/api/logout':
        db.execute('DELETE FROM sessions WHERE token=?', (token,))
        db.commit()
        headers.append(('Set-Cookie', f"institute_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0{secure_attr}"))
        return {'ok': True}

    # Change own password
    if method == 'POST' and path == '/api/admin/change-password':
        cur_pw = body.get('currentPassword', '')
        new_pw = body.get('newPassword', '')
        check(isinstance(cur_pw, str) and isinstance(new_pw, str), 'Invalid password fields.')
        check(len(new_pw) >= 12 and len(new_pw) <= 128, 'New password must be at least 12 characters.')

        user_row = db.execute('SELECT * FROM users WHERE id=?', (session_user['id'],)).fetchone()
        if user_row:
            check(verify_password(cur_pw, user_row['password_hash']), 'Current password is incorrect.', '401 Unauthorized')
            db.execute('UPDATE users SET password_hash=? WHERE id=?', (hash_password(new_pw), user_row['id']))
        else:
            env_password = os.environ.get('INSTITUTE_ADMIN_PASSWORD', '')
            check(hmac.compare_digest(env_password.encode('utf-8'), cur_pw.encode('utf-8')), 'Current password is incorrect.', '401 Unauthorized')
            db.execute(
                'INSERT INTO users (id, username, name, email, role, password_hash, active, created) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
                ('super-admin', session_user['username'], session_user['name'], '', 'admin', hash_password(new_pw), dt.datetime.now(dt.timezone.utc).isoformat())
            )
        log_activity(db, session_user['username'], session_user['role'], 'change_password', 'user', session_user['id'], 'Updated account password')
        db.commit()
        return {'ok': True}

    # Users CRUD (Admin only)
    if path == '/api/admin/users':
        require_role('admin')
        if method == 'GET':
            rows = db.execute('SELECT id, username, name, email, role, active, created FROM users ORDER BY created DESC').fetchall()
            env_u = os.environ.get('INSTITUTE_ADMIN_USERNAME', 'admin')
            users_list = [dict(r) for r in rows]
            if not any(u['username'].lower() == env_u.lower() for u in users_list):
                users_list.insert(0, {
                    'id': 'super-admin',
                    'username': env_u,
                    'name': 'Administrator',
                    'email': '',
                    'role': 'admin',
                    'active': 1,
                    'created': 'System Environment',
                    'isSystem': True
                })
            return users_list

        if method == 'POST':
            uname = (body.get('username') or '').strip()
            name = (body.get('name') or '').strip()
            email = (body.get('email') or '').strip()
            role = body.get('role', 'counselor')
            pw = body.get('password', '')
            check(re.fullmatch(r'[a-zA-Z0-9_.-]{3,32}', uname), 'Username must be 3-32 letters, numbers, or _ . -')
            check(bool(name) and len(name) <= 80, 'Name is required (max 80 chars).')
            check(not email or re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email), 'Enter a valid email address.')
            check(role in ROLES, 'Invalid role selected.')
            check(isinstance(pw, str) and len(pw) >= 12 and len(pw) <= 128, 'Password must be at least 12 characters.')
            env_u = os.environ.get('INSTITUTE_ADMIN_USERNAME', 'admin')
            check(uname.lower() != env_u.lower(), 'Username conflicts with primary administrator account.')
            existing = db.execute('SELECT 1 FROM users WHERE LOWER(username)=LOWER(?)', (uname,)).fetchone()
            check(existing is None, 'A staff user with this username already exists.', '409 Conflict')
            uid = 'usr-' + secrets.token_hex(4)
            now_iso = dt.datetime.now(dt.timezone.utc).isoformat()
            db.execute(
                'INSERT INTO users (id, username, name, email, role, password_hash, active, created) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
                (uid, uname, name, email, role, hash_password(pw), now_iso)
            )
            log_activity(db, session_user['username'], session_user['role'], 'create', 'user', uid, f'Created staff user {uname} ({role})')
            db.commit()
            return {'ok': True, 'user': {'id': uid, 'username': uname, 'name': name, 'email': email, 'role': role, 'active': 1, 'created': now_iso}}

        if method == 'PUT':
            uid = body.get('id', '')
            row = db.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
            check(row is not None, 'Staff user not found.')
            name = (body.get('name') or row['name']).strip()
            email = (body.get('email') if body.get('email') is not None else row['email']).strip()
            role = body.get('role') or row['role']
            active = int(bool(body.get('active', row['active'])))
            check(bool(name) and len(name) <= 80, 'Name is required.')
            check(not email or re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email), 'Enter a valid email address.')
            check(role in ROLES, 'Invalid role selected.')
            if uid == session_user['id']:
                check(active == 1 and role == 'admin', 'Cannot deactivate or demote your own active admin account.')
            pw = body.get('password', '')
            if pw:
                check(isinstance(pw, str) and len(pw) >= 12 and len(pw) <= 128, 'Reset password must be at least 12 characters.')
                db.execute('UPDATE users SET name=?, email=?, role=?, active=?, password_hash=? WHERE id=?', (name, email, role, active, hash_password(pw), uid))
            else:
                db.execute('UPDATE users SET name=?, email=?, role=?, active=? WHERE id=?', (name, email, role, active, uid))
            log_activity(db, session_user['username'], session_user['role'], 'update', 'user', uid, f'Updated user {row["username"]} ({role})')
            db.commit()
            return {'ok': True}

        if method == 'DELETE':
            uid = body.get('id', '')
            check(uid and uid != 'super-admin' and uid != session_user['id'], 'Cannot delete this account.')
            row = db.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
            check(row is not None, 'Staff user not found.')
            db.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            db.execute('DELETE FROM users WHERE id=?', (uid,))
            log_activity(db, session_user['username'], session_user['role'], 'delete', 'user', uid, f'Deleted user {row["username"]}')
            db.commit()
            return {'ok': True}

    # Media Library CRUD (Admin & Editor)
    if path == '/api/admin/media':
        require_role('admin', 'editor')
        if method == 'GET':
            rows = db.execute('SELECT * FROM media ORDER BY created_at DESC').fetchall()
            return [dict(r) for r in rows]

        if method == 'POST':
            raw_name = Path(body.get('filename', 'file.png')).name
            ext = Path(raw_name).suffix.lower()
            check(ext in UPLOAD_EXTENSIONS, 'Supported upload formats: PNG, JPG, WebP, SVG, GIF, PDF.')
            title = (body.get('title') or Path(raw_name).stem).strip()[:120]
            alt_text = (body.get('altText') or '').strip()[:300]
            b64 = body.get('contentBase64', '')
            if ',' in b64 and b64.startswith('data:'):
                b64 = b64.split(',', 1)[1]
            try:
                binary = base64.b64decode(b64, validate=True)
            except Exception:
                raise HTTPError('400 Bad Request', 'Invalid file payload encoding.')
            check(0 < len(binary) <= 2 * 1024 * 1024, 'File must be between 1 byte and 2 MB.')

            safe_stem = re.sub(r'[^a-zA-Z0-9_-]+', '-', Path(raw_name).stem).strip('-') or 'asset'
            mid = 'med-' + secrets.token_hex(4)
            stored_name = f"{safe_stem[:40]}-{mid}{ext}"
            upload_path = get_uploads_dir() / stored_name
            upload_path.write_bytes(binary)
            url = f"/uploads/{stored_name}"
            mime_type = UPLOAD_EXTENSIONS[ext]
            now_iso = dt.datetime.now(dt.timezone.utc).isoformat()
            db.execute(
                'INSERT INTO media (id, title, filename, url, mime_type, size_bytes, alt_text, created_at, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                (mid, title, stored_name, url, mime_type, len(binary), alt_text, now_iso, session_user['username'])
            )
            log_activity(db, session_user['username'], session_user['role'], 'create', 'media', mid, f'Uploaded {stored_name}')
            db.commit()
            return {'ok': True, 'item': {'id': mid, 'title': title, 'filename': stored_name, 'url': url, 'mime_type': mime_type, 'size_bytes': len(binary), 'alt_text': alt_text, 'created_at': now_iso}}

        if method == 'DELETE':
            mid = body.get('id', '')
            row = db.execute('SELECT * FROM media WHERE id=?', (mid,)).fetchone()
            check(row is not None, 'Media item not found.')
            file_path = get_uploads_dir() / row['filename']
            if file_path.is_file():
                try:
                    file_path.unlink()
                except Exception:
                    pass
            db.execute('DELETE FROM media WHERE id=?', (mid,))
            log_activity(db, session_user['username'], session_user['role'], 'delete', 'media', mid, f'Deleted media {row["filename"]}')
            db.commit()
            return {'ok': True}

    # Activity Log & Trash / Restore
    if method == 'GET' and path == '/api/admin/activity':
        require_role('admin', 'editor')
        rows = db.execute('SELECT * FROM activity_log ORDER BY id DESC LIMIT 200').fetchall()
        return [dict(r) for r in rows]

    if method == 'GET' and path == '/api/admin/trash':
        require_role('admin', 'editor')
        rows = db.execute('SELECT id, entity_type, item_id, title, deleted_by, deleted_at FROM trash ORDER BY deleted_at DESC LIMIT 100').fetchall()
        return [dict(r) for r in rows]

    if method == 'POST' and path == '/api/admin/restore':
        require_role('admin', 'editor')
        trash_id = body.get('trashId', '')
        t_row = db.execute('SELECT * FROM trash WHERE id=?', (trash_id,)).fetchone()
        check(t_row is not None, 'Trash entry not found or already restored.')
        entity_type = t_row['entity_type']
        item_payload = json.loads(t_row['payload'])

        if entity_type == 'enquiries':
            require_role('admin')
            db.execute(
                'INSERT OR REPLACE INTO enquiries (id, created, status, data, notes) VALUES (?, ?, ?, ?, ?)',
                (item_payload['id'], item_payload['created'], item_payload['status'], item_payload['data'], item_payload.get('notes', ''))
            )
            db.execute('DELETE FROM trash WHERE id=?', (trash_id,))
            log_activity(db, session_user['username'], session_user['role'], 'restore', 'enquiries', t_row['item_id'], f'Restored enquiry {t_row["title"]}')
            db.commit()
            return {'ok': True, 'entityType': 'enquiries'}

        check(entity_type in SECTIONS, 'Invalid trash section.')
        if entity_type in ADMIN_ONLY_SECTIONS:
            require_role('admin')
        c_row = db.execute('SELECT version, data FROM content WHERE id=1').fetchone()
        db_data = json.loads(c_row['data'])
        section_list = db_data.get(entity_type, [])
        check(isinstance(section_list, list), 'Target section is not a list.')
        section_list.append(item_payload)
        db_data[entity_type] = section_list
        new_ver = c_row['version'] + 1
        db.execute('UPDATE content SET data=?, version=? WHERE id=1', (json.dumps(db_data, ensure_ascii=False), new_ver))
        db.execute('DELETE FROM trash WHERE id=?', (trash_id,))
        log_activity(db, session_user['username'], session_user['role'], 'restore', entity_type, t_row['item_id'], f'Restored {t_row["title"]}')
        db.commit()
        return {'ok': True, 'version': new_ver, 'data': db_data}

    # Structured Content Item CRUD (Create / Update / Delete / Reorder / Bulk Delete)
    if path == '/api/admin/content/item':
        require_role('admin', 'editor')
        section = body.get('section', '')
        check(isinstance(section, str) and section in SECTIONS, 'Unknown content section.')
        if section in ADMIN_ONLY_SECTIONS:
            require_role('admin')

        row = db.execute('SELECT version, data FROM content WHERE id=1').fetchone()
        db_data = json.loads(row['data'])
        items = db_data.get(section)
        check(isinstance(items, list), 'Section does not support item CRUD.')
        req_ver = body.get('version')

        def commit_section(new_items, action_name, target_id, detail):
            validate(new_items, DEFAULTS[section])
            if section in ('courses', 'programs', 'whyUsPoints', 'services', 'testimonials'):
                ids = [x['id'] for x in new_items if isinstance(x, dict) and 'id' in x]
                check(len(set(ids)) == len(ids), 'Item IDs/slugs must be unique.')
                if section in ('courses', 'programs', 'whyUsPoints', 'services'):
                    check(all(re.fullmatch(r'[a-z0-9-]+', i) for i in ids), 'IDs must be lowercase letters, numbers, and hyphens.')
            db_data[section] = new_items
            updated = db.execute(
                'UPDATE content SET data=?, version=version+1 WHERE id=1 AND version=?',
                (json.dumps(db_data, ensure_ascii=False), req_ver)
            )
            check(updated.rowcount > 0, 'Another editor published first. Reload before editing again.', '409 Conflict')
            log_activity(db, session_user['username'], session_user['role'], action_name, section, target_id, detail)
            db.commit()
            return row['version'] + 1

        if method == 'POST':
            item = body.get('item')
            check(isinstance(item, dict), 'Invalid item payload.')
            new_items = items + [item]
            new_ver = commit_section(new_items, 'create', item.get('id', str(len(new_items) - 1)), item.get('title') or item.get('name') or item.get('q') or 'Created item')
            return {'ok': True, 'version': new_ver, 'data': db_data}

        if method == 'PUT':
            item = body.get('item')
            index = body.get('index')
            check(isinstance(item, dict), 'Invalid item payload.')
            target_idx = None
            if 'id' in item:
                target_idx = next((i for i, x in enumerate(items) if isinstance(x, dict) and x.get('id') == body.get('matchId', item['id'])), None)
            if target_idx is None and isinstance(index, int) and 0 <= index < len(items):
                target_idx = index
            check(target_idx is not None, 'Target item was not found.')
            new_items = list(items)
            new_items[target_idx] = item
            new_ver = commit_section(new_items, 'update', item.get('id', str(target_idx)), item.get('title') or item.get('name') or item.get('q') or 'Updated item')
            return {'ok': True, 'version': new_ver, 'data': db_data}

        if method == 'DELETE':
            item_id = body.get('id')
            index = body.get('index')
            target_idx = None
            if item_id is not None:
                target_idx = next((i for i, x in enumerate(items) if isinstance(x, dict) and x.get('id') == item_id), None)
            if target_idx is None and isinstance(index, int) and 0 <= index < len(items):
                target_idx = index
            check(target_idx is not None, 'Target item was not found.')
            check(len(items) > 1, 'At least one entry must remain in this section.')
            removed = items[target_idx]
            new_items = items[:target_idx] + items[target_idx + 1:]
            trash_id = 'tr-' + secrets.token_hex(4)
            title = (removed.get('title') or removed.get('name') or removed.get('q') or removed.get('author') or str(target_idx)) if isinstance(removed, dict) else str(removed)
            db.execute(
                'INSERT INTO trash (id, entity_type, item_id, title, payload, deleted_by, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                (trash_id, section, str(item_id or target_idx), title[:120], json.dumps(removed, ensure_ascii=False), session_user['username'], dt.datetime.now(dt.timezone.utc).isoformat())
            )
            new_ver = commit_section(new_items, 'delete', str(item_id or target_idx), f'Soft-deleted {title}')
            return {'ok': True, 'version': new_ver, 'trashId': trash_id, 'data': db_data}

    if method == 'POST' and path == '/api/admin/content/bulk-delete':
        require_role('admin')
        section = body.get('section', '')
        indices = body.get('indices', [])
        req_ver = body.get('version')
        check(isinstance(section, str) and section in SECTIONS, 'Unknown section.')
        check(isinstance(indices, list) and len(indices) > 0, 'Select at least one item to delete.')
        row = db.execute('SELECT version, data FROM content WHERE id=1').fetchone()
        db_data = json.loads(row['data'])
        items = db_data.get(section)
        check(isinstance(items, list), 'Section does not support bulk deletion.')
        idx_set = {i for i in indices if isinstance(i, int) and 0 <= i < len(items)}
        remaining = [x for idx, x in enumerate(items) if idx not in idx_set]
        check(len(remaining) >= 1, 'Cannot delete every item; at least one must remain.')
        trash_ids = []
        now_iso = dt.datetime.now(dt.timezone.utc).isoformat()
        for idx in sorted(idx_set):
            removed = items[idx]
            tid = 'tr-' + secrets.token_hex(4)
            title = (removed.get('title') or removed.get('name') or removed.get('q') or str(idx)) if isinstance(removed, dict) else str(removed)
            db.execute(
                'INSERT INTO trash (id, entity_type, item_id, title, payload, deleted_by, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                (tid, section, str(removed.get('id', idx) if isinstance(removed, dict) else idx), title[:120], json.dumps(removed, ensure_ascii=False), session_user['username'], now_iso)
            )
            trash_ids.append(tid)
        db_data[section] = remaining
        validate(remaining, DEFAULTS[section])
        updated = db.execute(
            'UPDATE content SET data=?, version=version+1 WHERE id=1 AND version=?',
            (json.dumps(db_data, ensure_ascii=False), req_ver)
        )
        check(updated.rowcount > 0, 'Another editor published first. Reload before editing again.', '409 Conflict')
        log_activity(db, session_user['username'], session_user['role'], 'bulk_delete', section, ','.join(map(str, sorted(idx_set))), f'Bulk deleted {len(idx_set)} items')
        db.commit()
        return {'ok': True, 'version': row['version'] + 1, 'trashIds': trash_ids, 'data': db_data}

    # Enquiries endpoints (Admin & Counselor; Delete is Admin only)
    if method == 'GET' and path == '/api/inbox':
        require_role('admin', 'counselor')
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
        require_role('admin', 'counselor')
        check(body.get('status') in STATUS, 'Invalid status.')
        res = db.execute('UPDATE enquiries SET status=? WHERE id=?', (body['status'], body.get('id')))
        check(res.rowcount > 0, 'Reference was not found.')
        log_activity(db, session_user['username'], session_user['role'], 'update_status', 'enquiries', body.get('id', ''), f'Status -> {body["status"]}')
        db.commit()
        return {'ok': True}

    if method == 'POST' and path == '/api/enquiries/note':
        require_role('admin', 'counselor')
        enquiry_id = body.get('id', '')
        notes = body.get('notes', '')
        check(isinstance(notes, str) and len(notes) <= 4000, 'Invalid note length.')
        res = db.execute('UPDATE enquiries SET notes=? WHERE id=?', (notes, enquiry_id))
        check(res.rowcount > 0, 'Enquiry record not found.')
        log_activity(db, session_user['username'], session_user['role'], 'update_note', 'enquiries', enquiry_id, 'Updated staff notes')
        db.commit()
        return {'ok': True}

    if method == 'DELETE' and path == '/api/enquiries':
        require_role('admin')
        enquiry_id = body.get('id', '')
        e_row = db.execute('SELECT * FROM enquiries WHERE id=?', (enquiry_id,)).fetchone()
        check(e_row is not None, 'Enquiry record not found.')
        trash_id = 'tr-' + secrets.token_hex(4)
        record = json.loads(e_row['data'])
        db.execute(
            'INSERT INTO trash (id, entity_type, item_id, title, payload, deleted_by, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            (trash_id, 'enquiries', enquiry_id, f"{enquiry_id} - {record.get('name', 'Enquiry')}", json.dumps(dict(e_row), ensure_ascii=False), session_user['username'], dt.datetime.now(dt.timezone.utc).isoformat())
        )
        db.execute('DELETE FROM enquiries WHERE id=?', (enquiry_id,))
        log_activity(db, session_user['username'], session_user['role'], 'delete', 'enquiries', enquiry_id, f'Soft-deleted enquiry {enquiry_id}')
        db.commit()
        return {'ok': True, 'trashId': trash_id}

    if method == 'POST' and path == '/api/admin/enquiries/bulk-delete':
        require_role('admin')
        ids = body.get('ids', [])
        check(isinstance(ids, list) and len(ids) > 0, 'Select at least one enquiry.')
        deleted = 0
        now_iso = dt.datetime.now(dt.timezone.utc).isoformat()
        for eid in ids:
            e_row = db.execute('SELECT * FROM enquiries WHERE id=?', (eid,)).fetchone()
            if e_row:
                record = json.loads(e_row['data'])
                tid = 'tr-' + secrets.token_hex(4)
                db.execute(
                    'INSERT INTO trash (id, entity_type, item_id, title, payload, deleted_by, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    (tid, 'enquiries', eid, f"{eid} - {record.get('name', 'Enquiry')}", json.dumps(dict(e_row), ensure_ascii=False), session_user['username'], now_iso)
                )
                db.execute('DELETE FROM enquiries WHERE id=?', (eid,))
                deleted += 1
        log_activity(db, session_user['username'], session_user['role'], 'bulk_delete', 'enquiries', ','.join(ids[:10]), f'Deleted {deleted} enquiries')
        db.commit()
        return {'ok': True, 'deleted': deleted}

    # Full Section Update endpoint
    if method == 'PUT' and path == '/api/content':
        require_role('admin', 'editor')
        key = body.get('section')
        check(isinstance(key, str) and key in SECTIONS, 'Unknown section.')
        if key in ADMIN_ONLY_SECTIONS:
            require_role('admin')
        value = body.get('value')
        validate(value, DEFAULTS[key])
        if key in ('courses', 'programs', 'whyUsPoints', 'services'):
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
        log_activity(db, session_user['username'], session_user['role'], 'publish', key, key, f'Published section {key} (v{row["version"] + 1})')
        db.commit()
        return {'version': row['version'] + 1}

    raise HTTPError('404 Not Found', 'API endpoint not found.')

def get_authenticated_session(env, db):
    cookies = SimpleCookie()
    cookies.load(env.get('HTTP_COOKIE', ''))
    token = cookies['institute_session'].value if 'institute_session' in cookies else ''
    now = int(time.time())
    row = db.execute(
        'SELECT token, user_id, username, role, name, csrf_token FROM sessions WHERE token=? AND expires>?',
        (token, now)
    ).fetchone()
    if not row:
        return None
    return {
        'id': row['user_id'] or 'super-admin',
        'username': row['username'] or os.environ.get('INSTITUTE_ADMIN_USERNAME', 'admin'),
        'role': row['role'] or 'admin',
        'name': row['name'] or 'Administrator',
        'csrf': row['csrf_token'] or ''
    }

def dev_no_cache_headers(headers):
    if os.environ.get('INSTITUTE_ENV', 'development') != 'production':
        headers.extend([
            ('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0'),
            ('Pragma', 'no-cache'),
            ('Expires', '0')
        ])
    else:
        headers.append(('Cache-Control', 'no-cache, must-revalidate'))

def application(env, start_response):
    path = env.get('PATH_INFO', '/')
    method = env.get('REQUEST_METHOD', 'GET')
    headers = [
        ('X-Content-Type-Options', 'nosniff'),
        ('Referrer-Policy', 'strict-origin-when-cross-origin'),
        ('X-Frame-Options', 'DENY')
    ]
    status = '200 OK'

    # 0. Binary / File Export Admin Endpoints (CSV, JSON Backup, SQLite DB Backup)
    if method == 'GET' and path in ('/api/admin/enquiries/csv', '/api/admin/backup/json', '/api/admin/backup/db'):
        headers.append(('Cache-Control', 'no-store, no-cache, must-revalidate'))
        try:
            with closing(get_db()) as db:
                sess = get_authenticated_session(env, db)
                check(sess is not None, 'Sign in to continue.', '401 Unauthorized')

                if path == '/api/admin/enquiries/csv':
                    check(sess['role'] in ('admin', 'counselor'), 'You do not have permission for this action.', '403 Forbidden')
                    rows = db.execute('SELECT * FROM enquiries ORDER BY created DESC').fetchall()
                    out = io.StringIO()
                    writer = csv.writer(out)
                    writer.writerow(['Reference', 'Created', 'Status', 'Name', 'Email', 'Phone', 'Interest', 'Intent', 'Mode', 'Batch', 'Callback', 'Candidate Notes', 'Staff Notes'])
                    for r in rows:
                        rec = json.loads(r['data'])
                        writer.writerow([
                            r['id'], r['created'], r['status'],
                            rec.get('name', ''), rec.get('email', ''), rec.get('phone', ''),
                            rec.get('interest', ''), rec.get('intent', ''), rec.get('mode', ''),
                            rec.get('batch', ''), rec.get('callback', ''), rec.get('notes', ''),
                            r['notes'] or ''
                        ])
                    payload = out.getvalue().encode('utf-8')
                    mime = 'text/csv; charset=utf-8'
                    headers.append(('Content-Disposition', 'attachment; filename="ist-enquiries.csv"'))

                elif path == '/api/admin/backup/json':
                    check(sess['role'] == 'admin', 'Admin permission required.', '403 Forbidden')
                    content_row = get_current_content(db)
                    enquiries_rows = [dict(r) for r in db.execute('SELECT * FROM enquiries ORDER BY created DESC').fetchall()]
                    users_rows = [dict(r) for r in db.execute('SELECT id, username, name, email, role, active, created FROM users').fetchall()]
                    media_rows = [dict(r) for r in db.execute('SELECT * FROM media').fetchall()]
                    activity_rows = [dict(r) for r in db.execute('SELECT * FROM activity_log ORDER BY id DESC LIMIT 500').fetchall()]
                    snap = {
                        'exportedAt': dt.datetime.now(dt.timezone.utc).isoformat(),
                        'contentVersion': content_row['version'],
                        'content': content_row['data'],
                        'enquiries': enquiries_rows,
                        'users': users_rows,
                        'media': media_rows,
                        'activityLog': activity_rows
                    }
                    payload = json.dumps(snap, ensure_ascii=False, indent=2).encode('utf-8')
                    mime = 'application/json; charset=utf-8'
                    headers.append(('Content-Disposition', 'attachment; filename="ist-academy-backup.json"'))

                else:  # /api/admin/backup/db
                    check(sess['role'] == 'admin', 'Admin permission required.', '403 Forbidden')
                    with tempfile.NamedTemporaryFile(suffix='.sqlite3', delete=False) as tmp:
                        tmp_path = tmp.name
                    try:
                        with closing(sqlite3.connect(tmp_path)) as dest_db:
                            db.backup(dest_db)
                        payload = Path(tmp_path).read_bytes()
                    finally:
                        try:
                            Path(tmp_path).unlink()
                        except Exception:
                            pass
                    mime = 'application/octet-stream'
                    headers.append(('Content-Disposition', 'attachment; filename="ist-academy-site.sqlite3"'))
        except HTTPError as e:
            status = e.status
            payload = json.dumps({'error': e.message}, ensure_ascii=False).encode('utf-8')
            mime = 'application/json; charset=utf-8'
        headers.extend([('Content-Type', mime), ('Content-Length', str(len(payload)))])
        start_response(status, headers)
        return [payload]

    # 1. API Endpoints
    if path.startswith('/api/'):
        headers.append(('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0'))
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

    # 2b. Uploaded Media Files (/uploads/<filename>)
    if path.startswith('/uploads/') and method == 'GET':
        uploads_dir = get_uploads_dir().resolve()
        rel_up = path[len('/uploads/'):]
        target_up = (uploads_dir / rel_up).resolve()
        try:
            target_up.relative_to(uploads_dir)
        except ValueError:
            target_up = None
        if target_up and target_up.is_file():
            ext = target_up.suffix.lower()
            mime = UPLOAD_EXTENSIONS.get(ext, 'application/octet-stream')
            if mime.startswith('text/') or mime == 'image/svg+xml':
                mime += '; charset=utf-8'
            payload = target_up.read_bytes()
            headers.extend([
                ('Content-Type', mime),
                ('Cache-Control', 'public, max-age=3600'),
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

            if mime.startswith('text/') or 'javascript' in mime:
                dev_no_cache_headers(headers)
            else:
                headers.append(('Cache-Control', 'public, max-age=86400'))
            headers.extend([
                ('Content-Type', mime),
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
        headers.append(('Content-Type', 'text/html; charset=utf-8'))
        dev_no_cache_headers(headers)
        headers.append(('Content-Length', str(len(payload))))
        start_response('200 OK', headers)
        return [payload]

    # 5. 404 Fallback
    status = '404 Not Found'
    with closing(get_db()) as db:
        content_data = get_current_content(db)['data']
    payload = render_html_shell('/404', content_data)
    headers.extend([
        ('Content-Type', 'text/html; charset=utf-8'),
        ('Cache-Control', 'no-store, no-cache, must-revalidate'),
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
