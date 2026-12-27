# Hackathuso — ICU Relocation Decision Support (Backend)

Hackathon project: a backend that helps medical staff assess whether an
intensive-care (ATI) patient can be relocated, based on clinical indicators.

## What it does
- Stores users with roles (doctor / nurse) and a login endpoint
- Manages patients with clinical indicators: GCS score, respiratory status,
  cardiac status and infectious status
- Automatically computes a relocation level for each patient:
  *Relocabil* / *Posibil relocabil* / *Nu relocabil*
- REST endpoints to list, add and edit patients
- Simple HTML pages for login, user creation and the main view

## Tech
Python · FastAPI · SQLModel · SQLite · Uvicorn · HTML

## How to run
```bash
cd decizii_ati_backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Then open the HTML pages in `app/` or explore the API at
`http://127.0.0.1:8000/docs`.

## Notes
Built during a hackathon as a working prototype. Passwords are stored in
plain text and CORS is fully open for the local demo — both would need
hardening (hashing, authentication tokens, restricted origins) before any
real-world use. This is a demo, not a medical device.
