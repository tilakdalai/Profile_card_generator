"""
Member Card Generator — Flask backend
Handles POST /api/profile: validates form input, derives card fields
(member number, initials fallback, issue date), and returns JSON
that the frontend renders into a badge-style profile card.
"""
from flask import Flask, request, jsonify, render_template
from datetime import date
import hashlib
import re

app = Flask(__name__)

MAX_NAME_LEN = 60
MAX_BIO_LEN = 220
URL_PATTERN = re.compile(r"^https?://.+\.[a-zA-Z]{2,}.*$")


def derive_member_number(name: str) -> str:
    """Deterministic 6-digit member number from the name, so the same
    name always issues the same card number (like a real membership system)."""
    digest = hashlib.sha256(name.strip().lower().encode()).hexdigest()
    number = int(digest[:8], 16) % 900000 + 100000
    return f"{number:06d}"


def derive_initials(name: str) -> str:
    parts = [p for p in name.strip().split() if p]
    if not parts:
        return "??"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def is_valid_image_url(url: str) -> bool:
    if not url:
        return False
    return bool(URL_PATTERN.match(url.strip()))


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/profile", methods=["POST"])
def create_profile():
    payload = request.get_json(silent=True) or {}

    name = (payload.get("name") or "").strip()
    bio = (payload.get("bio") or "").strip()
    image_url = (payload.get("image_url") or "").strip()

    errors = {}
    if not name:
        errors["name"] = "Name is required."
    elif len(name) > MAX_NAME_LEN:
        errors["name"] = f"Name must be {MAX_NAME_LEN} characters or fewer."

    if not bio:
        errors["bio"] = "Bio is required."
    elif len(bio) > MAX_BIO_LEN:
        errors["bio"] = f"Bio must be {MAX_BIO_LEN} characters or fewer."

    if image_url and not is_valid_image_url(image_url):
        errors["image_url"] = "That doesn't look like a valid image URL."

    if errors:
        return jsonify({"ok": False, "errors": errors}), 422

    card = {
        "ok": True,
        "name": name,
        "bio": bio,
        "image_url": image_url if is_valid_image_url(image_url) else None,
        "initials": derive_initials(name),
        "member_number": derive_member_number(name),
        "issued": date.today().strftime("%d %b %Y"),
    }
    return jsonify(card), 201


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
