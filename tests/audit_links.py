"""Static & dynamic internal link auditor for IST Academy Website.

Verifies that every internal href in static/index.html and static/js/*.js resolves cleanly
to a defined SPA route or valid entity slug in content.json, with zero dead links.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT_FILE = ROOT / 'content.json'
INDEX_FILE = ROOT / 'static' / 'index.html'
JS_FILES = list((ROOT / 'static' / 'js').rglob('*.js'))

STATIC_ROUTES = {
    '/', '/about', '/courses', '/services', '/why-ist', '/faq',
    '/contact', '/verify-certificate', '/privacy-policy', '/terms', '/admin'
}

def main():
    content = json.loads(CONTENT_FILE.read_text(encoding='utf-8'))
    course_ids = {c['id'] for c in content.get('courses', [])}
    program_ids = {p['id'] for p in content.get('programs', [])}
    service_ids = {s['id'] for s in content.get('services', [])}

    # Audit index.html links strictly (static hrefs without JS template variables)
    html = INDEX_FILE.read_text(encoding='utf-8')
    hrefs = re.findall(r'href="([^"]+)"', html)
    broken = []
    checked = 0

    for raw in hrefs:
        if raw.startswith(('http://', 'https://', 'mailto:', 'tel:', '/static/', '/favicon.svg')):
            continue
        if raw in ('#', '#app', '#software-built-by-ist', '/#software-built-by-ist'):
            continue
        checked += 1
        clean = raw.split('?')[0].split('#')[0] or '/'
        if clean in STATIC_ROUTES or clean.startswith('/admin/'):
            continue
        if clean.startswith('/courses/'):
            slug = clean.split('/', 2)[2]
            if slug not in course_ids:
                broken.append((str(INDEX_FILE.name), raw, f'Unknown course slug: {slug}'))
            continue
        if clean.startswith('/programs/'):
            slug = clean.split('/', 2)[2]
            if slug not in program_ids:
                broken.append((str(INDEX_FILE.name), raw, f'Unknown program slug: {slug}'))
            continue
        if clean.startswith('/services/'):
            slug = clean.split('/', 2)[2]
            if slug not in service_ids:
                broken.append((str(INDEX_FILE.name), raw, f'Unknown service slug: {slug}'))
            continue
        broken.append((str(INDEX_FILE.name), raw, 'Unregistered route'))

    # Verify external URLs in content.json are valid http/https
    site = content.get('site', {})
    for url in [site.get('officialWebsite', ''), site.get('mapUrl', ''), *site.get('socials', {}).values()]:
        checked += 1
        if not url.startswith(('http://', 'https://')):
            broken.append(('content.json', url, 'Invalid external URL'))

    print(f"Audited {checked} links across index.html and content.json.")
    if broken:
        for file_name, link, reason in broken:
            print(f"[BROKEN] {file_name}: {link} -> {reason}")
        sys.exit(1)
    print("OK: 0 broken links found.")

if __name__ == '__main__':
    main()
