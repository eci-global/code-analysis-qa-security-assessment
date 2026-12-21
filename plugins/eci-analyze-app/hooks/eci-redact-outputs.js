// eci-analyze-app output redactor (PostToolUse on Bash, PowerShell, Write, Edit, MultiEdit, NotebookEdit and
// every MCP tool). While an assessment runs, after each tool call it scans every file in the work folder that
// is new or changed since the last call (reports, data files, logs, scripts: everything except the product
// in repo/ or the local checkout, .git, node_modules and the marker folder) and redacts each secret-shaped
// value in place to ***. This covers writes the PreToolUse secret guard cannot see: shell redirection,
// Set-Content/Out-File (UTF-16 too), cp/tee, the plugin's own bin tools, and MCP tools that write files.
// Formats that cannot be rewritten (PDF) are moved to .eci-assessment/quarantine. Shared rule 3 as code.
// Change detection: size + mtime + ctime per file (ctime cannot be set back by a tool), kept in
// .eci-assessment/scan-manifest.json. Never prints a value: only file, line and type.
// Exit 2 with the summary on stderr when it changed something (Claude sees it); 0 otherwise.
'use strict';
const fs = require('fs'), path = require('path');
const S = require(path.join(__dirname, '..', 'tools', 'eci-secrets.js'));
const active = start => { let d; try { d = path.resolve(start); } catch { return null; } for (;;) { if (fs.existsSync(path.join(d, '.eci-assessment', 'active'))) return d; const p = path.dirname(d); if (p === d) return null; d = p; } };

let input = ''; process.stdin.on('data', d => input += d); process.stdin.on('end', () => {
  let j = {}; try { j = JSON.parse(input); } catch {}
  const ti = j.tool_input || {}, cwd = j.cwd || process.cwd();
  const act = active(cwd) || (ti.file_path && active(path.dirname(path.resolve(cwd, ti.file_path))));
  if (!act) process.exit(0);
  const run = runRedaction(act);
  if (!run.changed.length) process.exit(0);
  console.error('eci-analyze-app secret redactor: secret-shaped values were found in files written by the last tool call and removed (shared rule 3: values are never kept in reports, data files or logs). ' +
    run.changed.slice(0, 10).map(c => `${path.relative(act, c.file)}: ${c.action}${c.dest ? ' to ' + path.relative(act, c.dest) : ''} (` + c.hits.slice(0, 5).map(h => `line ${h.line} ${h.type}`).join('; ') + ')').join('; ') +
    '. Check how the value got there and record only path:line, type, label and length.');
  process.exit(2);
});

function runRedaction(act) {
  const meta = path.join(act, '.eci-assessment'), mf = path.join(meta, 'scan-manifest.json');
  let man = {}; try { man = JSON.parse(fs.readFileSync(mf, 'utf8')); } catch {}
  const skip = new Set([path.join(act, 'repo'), meta].map(p => path.resolve(p).toLowerCase()));
  try { const L = require(path.join(__dirname, '..', 'tools', 'eci-lib.js')); const lc = ((L.readInputs(act).common || {}).local_checkout || '').trim(); if (lc && !/^(none|no|-)$/i.test(lc)) skip.add(path.resolve(act, lc).toLowerCase()); } catch {}
  const files = [];
  (function walk(d) {
    let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name === '.git' || e.name === 'node_modules' || skip.has(path.resolve(p).toLowerCase())) continue; walk(p); }
      else if (e.isFile()) files.push(p);
    }
  })(act);
  const next = {}, changed = [];
  for (const f of files) {
    let st; try { st = fs.statSync(f); } catch { continue; }
    const key = path.relative(act, f), sig = `${st.size}:${st.mtimeMs}:${st.ctimeMs}`;
    if (man[key] === sig) { next[key] = sig; continue; }
    let r; try { r = S.redactFile(f, path.join(meta, 'quarantine')); } catch { continue; }
    if (r.action !== 'none') changed.push({ file: f, action: r.action, dest: r.dest, hits: r.hits.filter(h => h.level === 'block') });
    try { const s2 = fs.statSync(f); next[key] = `${s2.size}:${s2.mtimeMs}:${s2.ctimeMs}`; } catch {}
  }
  try { fs.mkdirSync(meta, { recursive: true }); fs.writeFileSync(mf, JSON.stringify(next)); } catch {}
  return { changed };
}
module.exports = { runRedaction };
