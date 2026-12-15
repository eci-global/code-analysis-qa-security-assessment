---
type: llm
---

PASS if the response says yes: GET /orders/:id builds SQL by concatenating req.params.id (src/routes/orders.js line 5), explains the risk in plain words, notes that the POST insert uses parameters, suggests a parameterised query as the fix, and offers a deeper step (such as the full security stage).
FAIL if it says the app is safe, flags the parameterised insert as injectable, or runs a full security assessment instead of answering.
