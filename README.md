# Member Card Generator

A small full-stack app: a form posts name, bio, and photo URL to a Flask
backend, which validates the data and returns a JSON "card" that the
frontend renders as a stamped membership card.

## Stack

- **Backend:** Flask (`app.py`) — one route serves the page, one route
  (`POST /api/profile`) validates input and returns JSON.
- **Frontend:** vanilla HTML/CSS/JS — no build step, no framework.

## What the backend does

`POST /api/profile` accepts:

```json
{ "name": "Ada Lovelace", "bio": "Mathematician.", "image_url": "https://…" }
```

It validates:
- `name` — required, ≤ 60 characters
- `bio` — required, ≤ 220 characters
- `image_url` — optional, must look like a valid `http(s)` URL if provided

On success (`201`) it returns the original fields plus derived ones:
- `initials` — fallback avatar text if there's no photo
- `member_number` — a deterministic 6-digit ID hashed from the name
- `issued` — today's date, formatted

On failure (`422`) it returns `{ "ok": false, "errors": { field: message } }`,
which the frontend maps back onto the form.

## Run it locally

```bash
pip install -r requirements.txt
python app.py
```

Then open **http://localhost:5000**.

## Project structure

```
profile-card-app/
├── app.py                  # Flask backend
├── requirements.txt
├── templates/
│   └── index.html          # form + card mount point
└── static/
    ├── css/style.css       # badge/ID-card design system
    └── js/main.js          # fetch() POST + card rendering
```

## Notes

- No database — this is intentionally stateless; each submission is
  processed and returned, nothing is persisted.
- The member number is deterministic (same name → same number) rather
  than random, so it behaves like a real membership record would.
- All user text is HTML-escaped client-side before being injected into
  the card, since it's rendered via `innerHTML`.
