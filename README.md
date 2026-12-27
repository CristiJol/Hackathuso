# Hackathuso — ICU Relocation Decision Support (Backend)

Hackathon project, later hardened: a backend that helps medical staff assess
whether an intensive-care (ATI) patient can be relocated, based on clinical
indicators.

## What it does
- User accounts with roles (doctor / nurse), created via `POST /users`
- Passwords stored as salted PBKDF2-HMAC-SHA256 hashes, never in plain text
- Login via JSON body (`POST /login`) — credentials never travel in the URL
- Patient management with server-side validation (GCS 3–15, allowed status
  values) and a relocation level computed on the server:
  *Relocabil* / *Posibil relocabil* / *Nu relocabil*
- REST endpoints to list, add, edit and delete patients, plus `GET /health`
- Simple HTML pages for login, user creation and the main view
- Configuration via environment variables (`DATABASE_URL`, `CORS_ORIGINS`)

## Tech
Python · FastAPI · SQLModel · SQLite · Uvicorn · HTML · pytest

## How to run
```bash
cd decizii_ati_backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Then open the HTML pages in `app/` or explore the API at
`http://127.0.0.1:8000/docs`.

## Tests
```bash
cd decizii_ati_backend
pip install -r requirements-dev.txt
pytest
```
The tests cover the relocation logic and password hashing/verification.

## Notes
Built during a hackathon as a working prototype and improved afterwards
(security, validation, tests). It is a demo, not a medical device; real use
would additionally need authentication tokens, authorization per role and an
audit trail.
