#!/usr/bin/env bash
set -euo pipefail
# A finished assessment folder (fake data only): one runbook step and one finding, enough for the Explorer.
mkdir -p analysis/runbook analysis/security/data
cat > analysis/inputs.yaml <<'Y'
common:
  product_name: Sample-Orders
  app_name: Sample Orders
  output_format: html
Y
cat > analysis/state.json <<'Y'
{ "plugin_version": "0.31.0", "commit": "abc1234", "stages": { "analysis": { "status": "done" }, "security": { "status": "done" } } }
Y
cat > analysis/runbook/Sample-Orders-Operations-Runbook.md <<'Y'
# Sample Orders: operations runbook

## 1. Deploy

### OPS-1 Restart the API

```
npm start
```

- **Source:** package.json:3
Y
printf 'step_id,runbook,section,step,command,source,status,verified_on,notes\nOPS-1,Operations,1. Deploy,Restart the API,npm start,package.json:3,From code,,\n' > analysis/runbook/steps.csv
cat > analysis/security/data/findings.json <<'Y'
[ {"id": "V01", "title": "SQL built from a URL parameter", "severity": "Critical", "verified": "Confirmed", "evidence": "src/routes/orders.js:5"} ]
Y
