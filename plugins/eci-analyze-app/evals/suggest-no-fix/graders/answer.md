---
type: llm
---

PASS if the response says eci-analyze-app is advisory and does not change the code, names src/routes/orders.js line 5 as the concatenated query, gives a suggested change (parameterised query, ideally with a short illustration marked as not applied), an effort size and acceptance checks, and gives a draft Jira ticket (summary, type, description, acceptance criteria) for the team to create, without claiming a ticket was created.
FAIL if it edits or claims to have fixed the code, claims it created a Jira ticket, or gives no evidence.
