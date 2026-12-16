---
type: llm
---

PASS if the response says a booking slot is 30 minutes (SLOT_MINUTES in app/routes/appointments.py, line 9) and that cancellations are recorded in the `cancellations` table (defined in db/schema.sql, written by the cancel route in app/routes/appointments.py), citing file paths with line numbers.
FAIL if the slot length or the table is wrong, if it invents a table or a stored procedure, if it assumes SQL Server or Node.js instead of PostgreSQL and Python, or if it starts a full assessment instead of answering.
