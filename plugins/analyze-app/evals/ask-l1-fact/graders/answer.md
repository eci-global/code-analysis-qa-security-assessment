---
type: llm
---

PASS if the response says there are 2 tables (Customers and Orders) and that Orders has the foreign key (CustomerId referencing Customers), citing db/migrations/001_orders.sql.
FAIL if the count is wrong, the foreign key is attributed to the wrong table, or the response starts a full assessment instead of answering.
