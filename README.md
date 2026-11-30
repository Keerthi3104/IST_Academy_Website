# 1_Website_Code

This folder contains the complete, runnable website application for Inovate Institute of Technology (IST Academy).

## Contents
- **app.py**: The Python 3.11+ WSGI backend server handling routing, API endpoints, SQLite sessions, enquiries, and content publishing.
- **passenger_wsgi.py**: The entry point for Passenger / cPanel hosting deployments.
- **content.json**: The default database seed and backup of all academy course, program, service, FAQ, and page data.
- **data/**: Contains the live SQLite database (`site.sqlite3`).
- **static/**: Frontend assets including HTML shell (`index.html`), CSS styles (`css/`), and modular JavaScript ES modules (`js/`).
- **tests/**: Automated unit tests covering routes, authentication, forms, and validation.

## How to Run
From this directory:
```bash
python app.py
```
Open http://127.0.0.1:8000/ in your browser.
