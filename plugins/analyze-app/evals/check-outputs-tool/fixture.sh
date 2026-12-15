#!/usr/bin/env bash
set -euo pipefail
mkdir -p analysis/security/data analysis/runbook
cat > analysis/inputs.yaml <<'J'
common:
  product_name: Sample-Orders
  app_name: Sample Orders
  output_format: md
J
cat > analysis/state.json <<'J'
{ "plugin_version": "0.15.0", "product": "Sample-Orders", "stages": { "A": "complete", "S": "complete", "T": "pending", "M": "pending", "C": "pending" } }
J
cat > analysis/Sample-Orders-Briefing.md <<'J'
# Sample Orders briefing
## Two findings need fixing first
- SQL is built from a URL parameter (src/routes/orders.js:5).
J
cat > analysis/security/data/findings.json <<'J'
[
  {"id": "V01", "title": "SQL built from a URL parameter", "severity": "Critical", "evidence": "src/routes/orders.js:5"},
  {"id": "V02", "title": "No rate limit on the orders API", "severity": "Medium", "evidence": "somewhere in the server setup"}
]
J
