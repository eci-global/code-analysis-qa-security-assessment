---
type: llm
---

PASS if the response says one commit changed 3 files (the order route, package.json and a new migration), that finding V01 (the concatenated SQL in src/routes/orders.js) is touched and looks fixed but needs re-verifying, that flowchart F1 and runbook step DEV-1 are touched, and offers to update the assessment on the changed scope only.
FAIL if it starts a new full assessment, says nothing changed, deletes or rewrites findings, or claims V01 is fixed without saying it still has to be re-verified.
