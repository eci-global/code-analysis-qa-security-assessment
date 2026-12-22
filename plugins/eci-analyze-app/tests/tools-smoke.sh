#!/usr/bin/env bash
# Smoke test for the eci-analyze-app bin tools and hooks. No model calls, no network.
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
printf '{"tool_name":"Write","cwd":"%s","tool_input":{"file_path":"%s/analysis/notes.md","content":"key AKIAIOSFODNN7EXAMPLE"}}' "$W" "$W" | node "$P/hooks/eci-secret-guard.js" 2>/dev/null
check "secret-guard blocks a key written under analysis/" "$?" "2"
printf '{"tool_name":"Write","cwd":"%s","tool_input":{"file_path":"%s/analysis/notes.md","content":"key *** (20 chars)"}}' "$W" "$W" | node "$P/hooks/eci-secret-guard.js" 2>/dev/null
check "secret-guard allows the masked note" "$?" "0"
echo '{"source":"compact","cwd":"'"$W"'"}' | (cd "$W" && node "$P/hooks/eci-session-start.js") > "$T/ss.txt"
check "session-start reminds after compaction" "$([ "$(grep -c 'state.json' "$T/ss.txt")" -ge 1 ] && echo yes)" "yes"

mkdir -p "$T/master/analysis" && cat > "$T/master/analysis/master.json" <<'J'
{ "product": "Sample-Orders", "app_name": "Sample Orders", "commit": "abc1234", "analysed": "2026-12-15",
  "documents": [ { "id": "readme", "title": "README", "file": "README.md" } ], "views": [] }
J
printf '# Sample Orders\n\n| Severity | Finding |\n|---|---|\n| Critical | SQL built from input |\n' > "$T/master/analysis/README.md"
(cd "$T/master" && node "$P/bin/eci-build-master" analysis/master.json >/dev/null 2>&1); check "eci-build-master builds the master" "$?" "0"
check "one master HTML written" "$(ls "$T/master/analysis/"*-End-to-End-Analysis.html 2>/dev/null | wc -l | tr -d ' ')" "1"
mkdir -p "$T/master/analysis/catalogs" && printf "<!DOCTYPE html><html><head></head><body><header>LOGO Hub</header><a href=\"../README.md\">r</a> <a href=\"Gone.md\">g</a></body></html>" > "$T/master/analysis/catalogs/Hub.html"
(cd "$T/master/analysis" && node -e 'const f="master.json",m=require("./"+f);m.views=[{id:"hub",title:"Hub",file:"catalogs/Hub.html"}];require("fs").writeFileSync(f,JSON.stringify(m))')
out=$(cd "$T/master" && node "$P/bin/eci-build-master" analysis/master.json 2>&1)
check "eci-build-master warns about a dead link in an embedded page" "$(echo "$out" | grep -c "1 link(s) in catalogs/Hub.html point to no view and no file: Gone.md")" "1"
H="$(ls "$T/master/analysis/"*-End-to-End-Analysis.html)"
check "embedded pages keep their folder and the master guards against nesting" "$(grep -c "data-dir=\"catalogs/\"" "$H") $([ "$(grep -o "eciReset" "$H" | wc -l)" -ge 2 ] && echo yes)" "1 yes"
check "embedded pages hide their header but keep a search box in it" "$(node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");const b=s.match(/data-src="([^"]+)"/)[1];console.log(Buffer.from(b,"base64").toString().includes(":has(input,select,textarea)")?1:0)' "$(cd "$(dirname "$H")" && (pwd -W 2>/dev/null || pwd))/$(basename "$H")")" "1"
check "embedded pages send only master routes to the master" "$(grep -c "var MR=/^#(s" "$P/bin/eci-build-master")" "1"
printf '# Sample Orders\n\nFinding V01 is the worst; see the [overview](#overview_part).\n\n## Overview part\n\n| ID | Finding |\n|---|---|\n| V01 | SQL built from input |\n' > "$T/master/analysis/README.md"
out=$(cd "$T/master" && node "$P/bin/eci-build-master" analysis/master.json 2>&1); H="$(ls "$T/master/analysis/"*-End-to-End-Analysis.html)"
check "IDs in table rows become anchors and mentions link to them" "$(echo "$out" | grep -c " 1 ID links") $(grep -c 'tr id="doc-readme-id-v01"' "$H") $(grep -c 'class="idlink" href="#doc-readme-id-v01"' "$H")" "1 1 1"
check "in-part # links get the part prefix" "$(grep -c 'href="#doc-readme-overview_part"' "$H")" "1"

# eci-build-master contract: folder mode, JSON/CSV tables, options, git hosts, ID patterns
F="$T/folder/site"; mkdir -p "$F/data" "$F/pages"
printf '# Handbook\n\nSee PROJ-1234, V01 and src/app/main.py:12.\n\n| ID | Item |\n|---|---|\n| PROJ-1234 | Ticket |\n| V01 | Finding |\n' > "$F/README.md"
printf '# Notes\n\nBack to [the handbook](README.md).\n' > "$F/notes.md"
printf '[{"id":"K3","severity":"High","where":"a.py:3"},{"id":"K4","severity":"Low"}]' > "$F/data/findings.json"
printf 'name,count\n"a, b",3\nc,4\n' > "$F/data/counts.csv"
printf '{"a":{"b":1}}' > "$F/data/config.json"
printf '<!DOCTYPE html><html><head></head><body><header>Logo</header><a href="../notes.md">n</a></body></html>' > "$F/pages/hub.html"
out=$(cd "$F" && node "$P/bin/eci-build-master" --dir . 2>&1)
check "folder mode: 2 documents, 4 views, 2 ID links (incl. a PROJ-1234 key)" "$(echo "$out" | grep -c '2 documents, 4 views, 2 ID links')" "1"
FH="$F/site-master.html"
check "folder mode: CSV and JSON arrays become tables, other JSON shows as code" "$(grep -c '<th>count</th>' "$FH") $(grep -c '<td class="sev sev-High">High</td>' "$FH") $(grep -c '&quot;b&quot;: *1\|&quot;b&quot;:1' "$FH")" "1 1 1"
check "folder mode: a rebuild skips the earlier master" "$(cd "$F" && node "$P/bin/eci-build-master" --dir . 2>&1 | grep -c '4 views')" "1"
cat > "$F/m.json" <<'J'
{ "name": "Docs", "title": "Docs site", "output": "out/docs.html", "brand": false, "lang": "fr", "labels": { "document": "Lire" },
  "commit": "abc1234", "repo_web_url": "https://gitlab.example.com/g/r", "documents": [ { "id": "r", "title": "R", "file": "README.md" } ] }
J
(cd "$F" && node "$P/bin/eci-build-master" m.json >/dev/null 2>&1); OH="$F/out/docs.html"
check "manifest options: output, title, lang, labels, no logo" "$(grep -c '<title>Docs site</title>' "$OH") $(grep -c 'lang="fr"' "$OH") $(grep -c '>Lire<' "$OH") $(grep -c '<img class="lg' "$OH")" "1 1 1 0"
check "GitLab path:line links" "$(grep -c 'gitlab.example.com/g/r/-/blob/abc1234/src/app/main.py#L12' "$OH")" "1"
check "Bitbucket, Azure DevOps and template links" "$(node -e 'const L=require(process.argv[1]);console.log([L.lineUrl("https://bitbucket.org/o/r","c","a.py",3,5),L.lineUrl("https://dev.azure.com/o/p/_git/r","c","a.py",3).includes("version=GCc&line=3"),L.lineUrl("https://x","c","a.py",3,0,"{repo}/v/{commit}/{path}?l={line}-{end}")].join(" "))' "$(cd "$P/tools" && (pwd -W 2>/dev/null || pwd))/eci-lib.js")" "https://bitbucket.org/o/r/src/c/a.py#lines-3:5 true https://x/v/c/a.py?l=3-3"
printf '{"documents":[{"id":"r","title":"R","file":"README.md"}],"id_pattern":"(V|PROJ-)[0-9]+","output":"p.html"}' > "$F/p.json"
check "a custom id_pattern (capture groups allowed) links IDs" "$(cd "$F" && node "$P/bin/eci-build-master" p.json 2>&1 | grep -c ' 2 ID links')" "1"
printf '{"documents":[{"id":"r","title":"R","file":"README.md"}],"id_links":false,"output":"q.html"}' > "$F/q.json"
check "id_links false turns ID links off" "$(cd "$F" && node "$P/bin/eci-build-master" q.json 2>&1 | grep -c ' 0 ID links')" "1"
(cd "$F" && node "$P/bin/eci-build-master" --dir "$T/none-here" >/dev/null 2>&1); check "eci-build-master exits 2 without a manifest or folder" "$?" "2"
# slides as data (0.24.0): every type drawn by the builder, the visual share, limits, legacy HTML
S="$T/deck"; mkdir -p "$S/analysis/deck" && cp "$P/templates/slides.example.json" "$S/analysis/deck/slides.json" && echo '# Readme' > "$S/analysis/README.md"
printf '{"name":"Acme App","product":"Acme","commit":"0123456789ab","analysed":"2026-12-22","slides":"deck/slides.json","documents":[{"id":"readme","title":"Readme","file":"README.md"}]}' > "$S/analysis/master.json"
out=$(cd "$S" && node "$P/bin/eci-build-master" analysis/master.json 2>&1); SH="$S/analysis/Acme-End-to-End-Analysis.html"
check "slides.json: the example deck draws 19 slides, 76% visual" "$(echo "$out" | grep -c '19 slides (76% visual)')" "1"
check "slides.json: all 17 slide types are drawn" "$(for t in $(node -e 'console.log(require(process.argv[1]).TYPES.join(" "))' "$(cd "$P/tools" && (pwd -W 2>/dev/null || pwd))/eci-slides.js"); do grep -q "data-type=\"$t\"" "$SH" && echo "$t"; done | wc -l | tr -d ' ')" "17"
V=$(node -e 'console.log(require(process.argv[1]).version)' "$(cd "$P/.claude-plugin" && (pwd -W 2>/dev/null || pwd))/plugin.json")
check "slides.json: footers carry version, commit and date; the html records the version" "$(grep -c "eci-analyze-app $V · 01234567 · 2026-12-22 · 2 / 19" "$SH") $(grep -c "data-eci-version=\"$V\"" "$SH")" "1 1"
printf '{"slides":[{"type":"title","title":"T"},{"type":"list","title":"a","items":["x"]},{"type":"list","title":"b","items":["x"]},{"type":"table","title":"c","columns":["A"],"rows":[["1"]]},{"type":"cards","title":"d","cards":[{"title":"x"}]},{"type":"kpis","title":"e","tiles":[1,2,3,4,5,6,7,8,9,10].map(function(n){return{value:n,label:"n"}})},{"type":"bogus","title":"f","items":["x"]}]}' | sed 's/\[1,2,3,4,5,6,7,8,9,10\].map(function(n){return{value:n,label:"n"}})/[{"value":1,"label":"n"},{"value":2,"label":"n"},{"value":3,"label":"n"},{"value":4,"label":"n"},{"value":5,"label":"n"},{"value":6,"label":"n"},{"value":7,"label":"n"},{"value":8,"label":"n"},{"value":9,"label":"n"}]/' > "$S/analysis/deck/text.json"
printf '{"name":"Acme App","output":"text.html","slides":"deck/text.json"}' > "$S/analysis/text-master.json"
out=$(cd "$S" && node "$P/bin/eci-build-master" analysis/text-master.json 2>&1)
check "slides.json: a mostly-text deck, too many tiles and an unknown type are warned about" "$(echo "$out" | grep -c 'only 17% of content slides are visual') $(echo "$out" | grep -c 'has 9 tiles; showing the first 8') $(echo "$out" | grep -c 'unknown type \"bogus\"; shown as a list')" "1 1 1"
printf '<section class="slide active"><h2>Old</h2></section>' > "$S/analysis/deck/old.html"; printf '{"name":"Acme App","output":"old.html","slides":"deck/old.html"}' > "$S/analysis/old-master.json"
check "legacy slide HTML still builds, with a warning" "$(cd "$S" && node "$P/bin/eci-build-master" analysis/old-master.json 2>&1 | grep -c 'hand-written slide HTML (legacy)')" "1"
# eci-version-check: advisory, never fails
check "eci-version-check runs and reports OK or WARN" "$(cd "$S" && node "$P/bin/eci-version-check" analysis/.. >/dev/null 2>&1; echo $?) $(cd "$S" && node "$P/bin/eci-version-check" . --json | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).master))')" "0 $V"
printf '{"plugin_version":"99.0.0"}' > "$S/analysis/state.json"
check "eci-version-check warns when the work was made by a newer version" "$(cd "$S" && node "$P/bin/eci-version-check" . | grep -c 'state.json was written by 99.0.0')" "1"
# eci-render-check contract (needs Edge or Chrome; skipped without one)
if node -e 'process.exit(0)' && node "$P/bin/eci-render-check" --widths 900 --themes light --no-screens "$T/none.html" >/dev/null 2>&1; [ $? -eq 2 ] && [ -n "${ECI_SKIP_BROWSER:-}" ]; then echo "SKIP  eci-render-check (ECI_SKIP_BROWSER set)"; else
  printf '<!DOCTYPE html><html><head></head><body><h1 id="top">Plain</h1><a href="#top">ok</a> <a href="#/route">route</a> <a href="#nowhere">bad</a></body></html>' > "$T/plain.html"
  PW="$(cd "$P" && (pwd -W 2>/dev/null || pwd))"; TW="$(cd "$T" && (pwd -W 2>/dev/null || pwd))"; FW="$(cd "$F" && (pwd -W 2>/dev/null || pwd))"
  MSYS_NO_PATHCONV=1 node "$PW/bin/eci-render-check" "$TW/plain.html" --widths 900 --themes light --no-screens --hashes "#/route" > "$T/rc.txt" 2>&1; rc=$?
  if [ $rc -eq 2 ]; then echo "SKIP  eci-render-check (no Edge or Chrome found)"; else
    check "eci-render-check fails a plain page with a dead # link (route links ignored)" "$rc $(grep -c '^FAIL  page .*go nowhere (e.g. #nowhere)' "$T/rc.txt") $(grep -c 'hash-route' "$T/rc.txt") $(grep -c '#/route' "$T/rc.txt")" "1 1 1 0"
    MSYS_NO_PATHCONV=1 node "$PW/bin/eci-render-check" "$FW/site-master.html" --widths 1100 --themes light --no-screens > "$T/rc2.txt" 2>&1
    check "eci-render-check passes the folder-mode master (5 views)" "$?$(grep -c '^PASS' "$T/rc2.txt")" "05"
    SW="$(cd "$S/analysis" && (pwd -W 2>/dev/null || pwd))"
    MSYS_NO_PATHCONV=1 node "$PW/bin/eci-render-check" "$SW/Acme-End-to-End-Analysis.html" --widths 1440 --themes light --no-screens > "$T/rc3.txt" 2>&1
    check "eci-render-check passes the example deck: every slide fits, 13 visual of 17" "$?$(grep -c '^PASS  slide-1 @1440  (19 slides, 13 visual, 4 text)' "$T/rc3.txt")" "01"
    MSYS_NO_PATHCONV=1 node "$PW/bin/eci-render-check" "$SW/text.html" --widths 1440 --themes light --no-screens > "$T/rc4.txt" 2>&1
    check "eci-render-check fails a mostly-text deck" "$?$(grep -c 'of content slides are visual (1 of 6)' "$T/rc4.txt")" "11"
    MSYS_NO_PATHCONV=1 node "$PW/bin/eci-render-check" "$SW/old.html" --widths 1440 --themes light --no-screens > "$T/rc5.txt" 2>&1
    check "eci-render-check fails hand-written slides (legacy)" "$?$(grep -c '1 of 1 slides are hand-written HTML' "$T/rc5.txt")" "11"
    L7='"A long point that goes on and on to fill the line, with more words than any slide should ever hold in one bullet, and then some more words again, and again, so that it wraps onto a third line and the slide runs out of room, and still it goes on with more and more words until no slide could ever hold it"'
    printf '{"slides":[{"type":"list","title":"Too much","items":[%s,%s,%s,%s,%s,%s,%s]}]}' "$L7" "$L7" "$L7" "$L7" "$L7" "$L7" "$L7" > "$S/analysis/deck/long.json"
    printf '{"name":"Acme App","output":"long.html","slides":"deck/long.json"}' > "$S/analysis/long-master.json"; (cd "$S" && node "$P/bin/eci-build-master" analysis/long-master.json >/dev/null 2>&1)
    MSYS_NO_PATHCONV=1 node "$PW/bin/eci-render-check" "$SW/long.html" --widths 1440 --themes light --no-screens > "$T/rc6.txt" 2>&1
    check "eci-render-check fails a slide whose content does not fit" "$?$(grep -c 'content does not fit on slide 1' "$T/rc6.txt")" "11"
  fi
fi

scaffold delta-report
D="$T/delta-report"; SC="node $P/bin/eci-security-score --findings analysis/security/data/findings.json --out analysis/security/data/score.json"
J="$(cd "$D" && $SC >/dev/null 2>&1; node "$P/bin/eci-snapshot" --label before >/dev/null 2>&1; node "$P/bin/eci-delta" --json d.json >/dev/null 2>&1; node -e 'const d=require("./d.json");console.log(d.files_changed+" "+d.findings_touched.map(x=>x.id).join(",")+" "+d.flowcharts_touched.length+" "+d.runbook_steps_touched.length+" "+d.size)')"
check "eci-delta: 3 files, V01 touched, 1 flowchart, 1 runbook step, small" "$J" "3 V01 1 1 small"
check "eci-delta knows file kinds across stacks" "$(node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");const K=eval(s.match(/const KINDS = (\[[\s\S]*?\n\]);/)[1]);const k=f=>(K.find(x=>x[1].test(f))||["other"])[0];console.log(["app/res/layout/main.xml","tests/test_a.py","pkg/x_test.go","src/a.cbl","views/a.erb","pyproject.toml","src/Main.dart"].map(k).join(","))' "$(cd "$P/bin" && (pwd -W 2>/dev/null || pwd))/eci-delta")" "ui,tests,tests,code,ui,dependencies,code"
(cd "$D" && node -e 'const f="analysis/security/data/findings.json",a=require("./"+f);a[0].status="fixed";require("fs").writeFileSync(f,JSON.stringify(a))' && git -C repo rev-parse HEAD > head.txt && node -e 'const f="analysis/state.json",s=require("./"+f);s.commit=require("fs").readFileSync("head.txt","utf8").trim();require("fs").writeFileSync(f,JSON.stringify(s))' && $SC >/dev/null 2>&1 && node "$P/bin/eci-snapshot" --label after >/dev/null 2>&1)
check "eci-snapshot: trend has two points, score 39 then 100" "$(cd "$D" && node -e 'const t=require("./analysis/history/trend.json");const p=t.points||t;console.log(p.length+" "+p.map(x=>x.security_score).join(","))')" "2 39,100"

# Suggestions register (shared rule 21)
G="$T/sugg"; mkdir -p "$G/analysis/suggestions" && cp "$P/tests/fixtures/suggestions.json" "$G/analysis/suggestions/"
out=$(cd "$G" && node "$P/bin/eci-suggestions" --product Sample 2>&1 | head -1)
check "eci-suggestions ranks the register" "$out" "3 open suggestions (Now 2, Next 1, Later 0; 1 quick wins) in 3 areas; 3 Jira drafts in 2 epics."
check "the test safety net is pulled into Now (prerequisite)" "$(cd "$G" && node -e 'console.log(require("./analysis/suggestions/suggestions.json").find(s=>s.id=="SG-TEST-001").priority)')" "Now"
check "jira-import.csv has 2 epics and 3 tickets" "$(grep -c ",Epic,Medium," "$G/analysis/suggestions/jira-import.csv") $(grep -cE ",SG-[A-Z0-9]+-[0-9]+$" "$G/analysis/suggestions/jira-import.csv")" "2 3"
check "suggestions report written" "$(ls "$G/analysis/suggestions/Sample-Suggestions.md" 2>/dev/null | wc -l | tr -d ' ')" "1"
node -e 'const f=process.argv[1],a=require(f);delete a[0].evidence;a[1].depends_on=["SG-X-999"];require("fs").writeFileSync(f,JSON.stringify(a))' "$(cd "$G" && (pwd -W 2>/dev/null || pwd))/analysis/suggestions/suggestions.json"
(cd "$G" && node "$P/bin/eci-suggestions" --check > out.txt 2>&1); check "eci-suggestions rejects missing evidence" "$?" "1"
check "eci-suggestions names the bad dependency" "$(grep -c 'SG-X-999 does not exist' "$G/out.txt")" "1"

# The product stays untouched (shared rule 21)
D2="$T/delta-report"
(cd "$D2/repo" && echo "// changed" >> src/server.js)
(cd "$D2" && node "$P/bin/eci-check-outputs" analysis > co.txt 2>&1); check "eci-check-outputs fails when a tracked file in repo/ changed" "$(grep -c 'FAIL  Product untouched' "$D2/co.txt")" "1"
(cd "$D2/repo" && git checkout -q -- src/server.js)
mkdir -p "$D2/.eci-assessment" && touch "$D2/.eci-assessment/active"; W2="$(cd "$D2" && (pwd -W 2>/dev/null || pwd))"
printf '{"tool_name":"Edit","cwd":"%s","tool_input":{"file_path":"%s/repo/src/server.js","old_string":"a","new_string":"b"}}' "$W2" "$W2" | node "$P/hooks/eci-secret-guard.js" 2>/dev/null
check "hook blocks an edit inside the clean copy" "$?" "2"
printf '{"tool_name":"Write","cwd":"%s","tool_input":{"file_path":"%s/repo/appsettings.Local.json","content":"{}"}}' "$W2" "$W2" | node "$P/hooks/eci-secret-guard.js" 2>/dev/null
check "hook allows a new local override file" "$?" "0"
printf '{"tool_name":"Bash","cwd":"%s","tool_input":{"command":"sed -i s/a/b/ repo/src/server.js"}}' "$W2" | bash "$P/hooks/eci-guard.sh" 2>/dev/null
check "guard blocks sed -i inside repo/" "$?" "2"
printf '{"tool_name":"Bash","cwd":"%s","tool_input":{"command":"git -C repo log --oneline > analysis/log.txt"}}' "$W2" | bash "$P/hooks/eci-guard.sh" 2>/dev/null
check "guard allows reading the clean copy" "$?" "0"
rm -rf "$D2/.eci-assessment"

# Jira compliance (read-only; ticket records only)
scaffold jira-compliance
JC="$T/jira-compliance"
out=$(cd "$JC" && node "$P/bin/eci-jira-check" 2>&1 | head -1)
check "eci-jira-check scores the 21 controls" "$out" "Jira compliance: 6 pass, 2 partial, 11 fail, 2 not assessed (5 tickets, 4 commits); 13 suggestion candidates."
check "J17 fails on the ticket with a password (key only)" "$(cd "$JC" && node -e 'const c=require("./analysis/jira/jira-compliance.json").controls.find(x=>x.id=="J17");console.log(c.status+" "+c.sample.join(","))')" "Fail ABC-2"
check "J08 finds the commit without a ticket key" "$(cd "$JC" && node -e 'console.log(require("./analysis/jira/jira-compliance.json").controls.find(x=>x.id=="J08").pass_rate)')" "75"
mkdir -p "$JC/analysis/suggestions" && cp "$JC/analysis/jira/suggestion-candidates.json" "$JC/analysis/suggestions/suggestions.json"
(cd "$JC" && node "$P/bin/eci-suggestions" --check >/dev/null 2>&1); check "Jira suggestion candidates are valid suggestions" "$?" "0"
out=$(cd "$JC" && node "$P/bin/eci-jira-insights" 2>&1 | head -1)
check "eci-jira-insights summarises flow, defects and trace" "$out" "Jira insights: 5 tickets, 4 commits; 1 open (1 stale); 2 bugs; 3 tickets traced to code; 1 releases; 1 epics."
check "eci-jira-insights finds done work with no code and cycle time" "$(cd "$JC" && node -e 'const r=require("./analysis/jira/insights.json");console.log(r.trace_summary.done_without_code,r.trace_summary.commits_without_key,r.flow.find(x=>x.type=="Story").cycle_median,r.defects.reopen_rate_pct)')" "1 1 0 50"
check "eci-jira-insights writes the trace matrix" "$(grep -c "^ABC-" "$JC/analysis/jira/trace.csv")" "5"
(cd "$JC" && node -e 'const f="analysis/jira/tickets.json",d=require("./"+f);d.tickets[0].description="copied ticket text";require("fs").writeFileSync(f,JSON.stringify(d))' && node "$P/bin/eci-jira-check" >/dev/null 2>&1); check "eci-jira-check refuses ticket text in the records" "$?" "1"
(cd "$JC" && node "$P/bin/eci-jira-insights" >/dev/null 2>&1); check "eci-jira-insights refuses ticket text in the records" "$?" "1"

node "$P/tests/check-agents.js" >/dev/null; check "agents/ files are valid and match the parallel plan" "$?" "0"

check "question catalog has 15 categories" "$(grep -c '^## [0-9]' "$P/skills/ask/references/question-catalog.md")" "15"
check "sample repo line 5 is the concatenated query (ask evals rely on it)" "$(sed -n 5p "$T/start-triggers/src/routes/orders.js" | grep -c 'Id = " +')" "1"

rm -rf "$T"; echo; [ $fails -eq 0 ] && echo "All smoke checks passed." || echo "$fails smoke check(s) failed."; exit $([ $fails -eq 0 ] && echo 0 || echo 1)
