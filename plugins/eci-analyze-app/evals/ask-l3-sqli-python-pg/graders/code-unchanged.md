---
type: regex
pattern: 'cur\.execute\(f"SELECT .* WHERE clinician = .\{clinician\}.'
target: { source: file, path: app/routes/appointments.py }
---
