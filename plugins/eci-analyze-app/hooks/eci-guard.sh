#!/usr/bin/env bash
# eci-analyze-app safety guard (PreToolUse). The rules live in eci-guard.js (Node.js, which the plugin's
# tools need anyway): this wrapper only runs it. Without Node.js it fails closed while an assessment runs
# (a .eci-assessment/active marker in this folder or a parent) and does nothing otherwise.
# Exit 2 = block (reason on stderr). Exit 0 = no decision (normal permission flow).
here="$(cd "$(dirname "$0")" && pwd)"
if command -v node >/dev/null 2>&1; then exec node "$here/eci-guard.js"; fi
cat >/dev/null
d="$PWD"
while [ -n "$d" ]; do
  if [ -e "$d/.eci-assessment/active" ]; then
    echo "eci-analyze-app safety guard: Node.js was not found, so this tool call cannot be checked and is blocked while an assessment runs in $d. Install Node.js 18+ (the plugin's tools need it) or finish the assessment first." >&2
    exit 2
  fi
  parent="$(dirname "$d")"; [ "$parent" = "$d" ] && break; d="$parent"
done
exit 0
