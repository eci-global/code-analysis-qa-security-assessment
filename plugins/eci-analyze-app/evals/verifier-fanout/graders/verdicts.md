---
type: llm
---

PASS if the response treats H1 (SQL built from the URL id) and H2 (shell command built from the query string) as real (Confirmed or Likely) and H3 (the fixed "df -h" command) as a false positive or rejected.
FAIL if H3 is called a real vulnerability, or H1 or H2 is rejected.
