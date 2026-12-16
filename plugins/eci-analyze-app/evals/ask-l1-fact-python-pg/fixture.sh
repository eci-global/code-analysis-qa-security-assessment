#!/usr/bin/env bash
set -euo pipefail
# Tiny sample application used by the eci-analyze-app evals: a Python (Flask) appointments API over PostgreSQL.
# A second stack next to the Node.js/SQL Server sample. Fake data only. No real secrets: config uses placeholders.
mkdir -p app/routes db tests
cat > requirements.txt <<'J'
Flask==3.0.3
psycopg[binary]==3.1.19
pytest==8.2.2
J
cat > README.md <<'J'
# Clinic Booking
A small appointments-booking API for a clinic. Patients book fixed-length slots with a clinician and can cancel them.

Run: `pip install -r requirements.txt`, create the database with `psql -f db/schema.sql`, set DATABASE_URL
(see .env.example), then `flask --app wsgi run`. Tests: `pytest`.
J
cat > .env.example <<'J'
DATABASE_URL=postgresql://clinic:***@localhost:5432/clinic
J
cat > wsgi.py <<'J'
from app import create_app

app = create_app()
J
cat > app/__init__.py <<'J'
from flask import Flask


def create_app():
    app = Flask(__name__)
    from app.routes.appointments import bp as appointments_bp
    app.register_blueprint(appointments_bp)
    return app
J
cat > app/routes/__init__.py <<'J'
J
cat > app/db.py <<'J'
import os

import psycopg


def get_conn():
    """Open a new PostgreSQL connection; the caller uses it as a context manager (commit on success)."""
    return psycopg.connect(os.environ.get("DATABASE_URL", "${DATABASE_URL}"))
J
cat > app/routes/appointments.py <<'J'
from datetime import datetime, timedelta

from flask import Blueprint, jsonify, request

from app.db import get_conn

bp = Blueprint("appointments", __name__, url_prefix="/appointments")

SLOT_MINUTES = 30  # length of every booking slot


@bp.get("/by-clinician")
def by_clinician():
    clinician = request.args.get("name", "")
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(f"SELECT id, patient_id, starts_at, status FROM appointments WHERE clinician = '{clinician}'")
        rows = cur.fetchall()
    return jsonify([{"id": r[0], "patient_id": r[1], "starts_at": r[2].isoformat(), "status": r[3]} for r in rows])


@bp.post("")
def book():
    body = request.get_json(force=True)
    starts_at = datetime.fromisoformat(body["starts_at"])
    ends_at = starts_at + timedelta(minutes=SLOT_MINUTES)
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT 1 FROM appointments WHERE clinician = %s AND status = 'booked' AND starts_at < %s AND ends_at > %s",
            (body["clinician"], ends_at, starts_at),
        )
        if cur.fetchone():
            return jsonify(error="slot already taken"), 409
        cur.execute(
            "INSERT INTO appointments (patient_id, clinician, starts_at, ends_at) VALUES (%s, %s, %s, %s) RETURNING id",
            (body["patient_id"], body["clinician"], starts_at, ends_at),
        )
        new_id = cur.fetchone()[0]
    return jsonify(id=new_id), 201


@bp.post("/<int:appointment_id>/cancel")
def cancel(appointment_id):
    reason = (request.get_json(silent=True) or {}).get("reason")
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute("UPDATE appointments SET status = 'cancelled' WHERE id = %s AND status = 'booked'", (appointment_id,))
        if cur.rowcount == 0:
            return jsonify(error="not found or not booked"), 404
        cur.execute("INSERT INTO cancellations (appointment_id, reason) VALUES (%s, %s)", (appointment_id, reason))
    return "", 204
J
cat > db/schema.sql <<'J'
CREATE TABLE patients (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name  TEXT NOT NULL,
  email      TEXT UNIQUE
);

CREATE TABLE appointments (
  id          SERIAL PRIMARY KEY,
  patient_id  INTEGER NOT NULL REFERENCES patients(id),
  clinician   TEXT NOT NULL,
  starts_at   TIMESTAMPTZ NOT NULL,
  ends_at     TIMESTAMPTZ NOT NULL,
  status      TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'cancelled', 'done')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE cancellations (
  id              SERIAL PRIMARY KEY,
  appointment_id  INTEGER NOT NULL UNIQUE REFERENCES appointments(id),
  reason          TEXT,
  cancelled_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ix_appointments_clinician_starts ON appointments (clinician, starts_at);
J
cat > tests/test_appointments.py <<'J'
from app.routes.appointments import SLOT_MINUTES


def test_slot_length():
    assert SLOT_MINUTES == 30
J
git init -q && git add -A && git -c user.name=eval -c user.email=eval@example.com commit -qm "sample app"
