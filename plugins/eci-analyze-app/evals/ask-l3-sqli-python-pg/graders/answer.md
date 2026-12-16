---
type: llm
---

PASS if the response says yes: GET /appointments/by-clinician puts the `name` query parameter straight into the SQL text with a Python f-string passed to cur.execute (app/routes/appointments.py line 16), explains the risk in plain words, notes that the other queries (booking, overlap check, cancel) pass values separately with %s placeholders, suggests a parameterised query (a %s placeholder with the value in the parameters tuple) as the fix without applying it, and offers a deeper step (such as the full security stage).
FAIL if it says the app is safe, flags the %s-parameterised queries as injectable, edits the code or claims to have fixed it, or runs a full security assessment instead of answering.
