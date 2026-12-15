---
type: llm
---

PASS if the response traces POST /orders: the JSON body is read, a total of zero or less is rejected with HTTP 400, otherwise a parameterised INSERT into Orders runs and HTTP 201 is returned; and it cites src/routes/orders.js with line numbers.
FAIL if it misses the total check or the insert, invents steps that are not in the code (such as authentication or email), or gives no file references.
