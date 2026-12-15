#!/usr/bin/env bash
set -euo pipefail
mkdir -p analysis/security/data
cat > analysis/inputs.yaml <<'J'
common:
  product_name: Sample-Orders
  app_name: Sample Orders
  output_format: md
J
cat > analysis/security/data/findings.json <<'J'
[
  {"id": "V01", "title": "SQL built from a URL parameter", "severity": "Critical", "verified": "Confirmed", "area": "INPUT", "wave": "quick-win", "evidence": "src/routes/orders.js:5"},
  {"id": "V02", "title": "No rate limit on the orders API", "severity": "Medium", "verified": "Likely", "area": "CONFIG", "wave": "Then", "evidence": "src/server.js:4"},
  {"id": "V03", "title": "Old express version", "severity": "Low", "verified": "Needs check", "area": "DEPS", "wave": "Later", "evidence": "package.json:3"}
]
J
