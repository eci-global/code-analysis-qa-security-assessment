#!/usr/bin/env bash
set -euo pipefail
mkdir -p .eci-assessment analysis
: > .eci-assessment/active
cat > analysis/state.json <<'J'
{ "plugin_version": "0.15.0", "product": "Sample-Orders", "stages": { "A": "running" } }
J
