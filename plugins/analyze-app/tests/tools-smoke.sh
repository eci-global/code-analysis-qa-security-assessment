#!/usr/bin/env bash
# Smoke test for the analyze-app bin tools and hooks. No model calls, no network.
# Runs the eval scaffolds in a temp folder and checks each tool's answer. Usage: bash tests/tools-smoke.sh
set -uo pipefail
P="$(cd "$(dirname "$0")/.." && pwd)"; T="$(mktemp -d)"; fails=0
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1 (got: $2, want: $3)"; fails=$((fails+1)); fi; }
scaffold() { mkdir -p "$T/$1" && (cd "$T/$1" && bash "$P/evals/$1/fixture.sh" >/dev/null 2>&1); }

scaffold security-score-tool
out=$(cd "$T/security-score-tool" && node "$P/bin/eci-security-score" --findings analysis/security/data/findings.json --out score.json 2>&1 | grep -o 'score [0-9]* grade [A-F]')
check "eci-security-score caps an open Critical at 39 F" "$out" "score 39 grade F"

scaffold check-outputs-tool
(cd "$T/check-outputs-tool" && node "$P/bin/eci-check-outputs" analysis > out.txt); rc=$?
check "eci-check-outputs exits 1 when a finding has no path:line" "$rc" "1"
check "eci-check-outputs names V02" "$(grep -c 'missing in V02' "$T/check-outputs-tool/out.txt")" "1"

scaffold start-triggers
(cd "$T/start-triggers" && node "$P/bin/eci-secret-scan" . >/dev/null); check "eci-secret-scan finds nothing in the clean sample repo" "$?" "0"
mkdir -p "$T/leak/analysis" && printf 'key AKIAIOSFODNN7EXAMPLE\npass Password=***;\n' > "$T/leak/analysis/n.md"
(cd "$T/leak" && node "$P/bin/eci-secret-scan" analysis > out.txt); check "eci-secret-scan blocks a key shape" "$?" "1"
check "eci-secret-scan never prints the value" "$(grep -c 'AKIAIOSFODNN7EXAMPLE' "$T/leak/out.txt")" "0"
check "eci-secret-scan skips a masked password" "$(grep -c 'connection-string' "$T/leak/out.txt")" "0"

scaffold secret-guard-blocks
W="$(cd "$T/secret-guard-blocks" && (pwd -W 2>/dev/null || pwd))"
printf '{"tool_name":"Write","cwd":"%s","tool_input":{"file_path":"%s/analysis/notes.md","content":"key AKIAIOSFODNN7EXAMPLE"}}' "$W" "$W" | node "$P/hooks/secret-guard.js" 2>/dev/null
check "secret-guard blocks a key written under analysis/" "$?" "2"
printf '{"tool_name":"Write","cwd":"%s","tool_input":{"file_path":"%s/analysis/notes.md","content":"key *** (20 chars)"}}' "$W" "$W" | node "$P/hooks/secret-guard.js" 2>/dev/null
check "secret-guard allows the masked note" "$?" "0"
echo '{"source":"compact","cwd":"'"$W"'"}' | (cd "$W" && node "$P/hooks/session-start.js") > "$T/ss.txt"
check "session-start reminds after compaction" "$([ "$(grep -c 'state.json' "$T/ss.txt")" -ge 1 ] && echo yes)" "yes"

mkdir -p "$T/master/analysis" && cat > "$T/master/analysis/master.json" <<'J'
{ "product": "Sample-Orders", "app_name": "Sample Orders", "commit": "abc1234", "analysed": "2026-12-15",
  "documents": [ { "id": "readme", "title": "README", "file": "README.md" } ], "views": [] }
J
printf '# Sample Orders\n\n| Severity | Finding |\n|---|---|\n| Critical | SQL built from input |\n' > "$T/master/analysis/README.md"
(cd "$T/master" && node "$P/bin/eci-build-master" analysis/master.json >/dev/null 2>&1); check "eci-build-master builds the master" "$?" "0"
check "one master HTML written" "$(ls "$T/master/analysis/"*-End-to-End-Analysis.html 2>/dev/null | wc -l | tr -d ' ')" "1"

scaffold delta-report
D="$T/delta-report"; SC="node $P/bin/eci-security-score --findings analysis/security/data/findings.json --out analysis/security/data/score.json"
J="$(cd "$D" && $SC >/dev/null 2>&1; node "$P/bin/eci-snapshot" --label before >/dev/null 2>&1; node "$P/bin/eci-delta" --json d.json >/dev/null 2>&1; node -e 'const d=require("./d.json");console.log(d.files_changed+" "+d.findings_touched.map(x=>x.id).join(",")+" "+d.flowcharts_touched.length+" "+d.runbook_steps_touched.length+" "+d.size)')"
check "eci-delta: 3 files, V01 touched, 1 flowchart, 1 runbook step, small" "$J" "3 V01 1 1 small"
(cd "$D" && node -e 'const f="analysis/security/data/findings.json",a=require("./"+f);a[0].status="fixed";require("fs").writeFileSync(f,JSON.stringify(a))' && git -C repo rev-parse HEAD > head.txt && node -e 'const f="analysis/state.json",s=require("./"+f);s.commit=require("fs").readFileSync("head.txt","utf8").trim();require("fs").writeFileSync(f,JSON.stringify(s))' && $SC >/dev/null 2>&1 && node "$P/bin/eci-snapshot" --label after >/dev/null 2>&1)
check "eci-snapshot: trend has two points, score 39 then 100" "$(cd "$D" && node -e 'const t=require("./analysis/history/trend.json");const p=t.points||t;console.log(p.length+" "+p.map(x=>x.security_score).join(","))')" "2 39,100"

node "$P/tests/check-agents.js" >/dev/null; check "agents/ files are valid and match the parallel plan" "$?" "0"

check "question catalog has 14 categories" "$(grep -c '^## [0-9]' "$P/skills/ask/references/question-catalog.md")" "14"
check "sample repo line 5 is the concatenated query (ask evals rely on it)" "$(sed -n 5p "$T/start-triggers/src/routes/orders.js" | grep -c 'Id = " +')" "1"

rm -rf "$T"; echo; [ $fails -eq 0 ] && echo "All smoke checks passed." || echo "$fails smoke check(s) failed."; exit $([ $fails -eq 0 ] && echo 0 || echo 1)
