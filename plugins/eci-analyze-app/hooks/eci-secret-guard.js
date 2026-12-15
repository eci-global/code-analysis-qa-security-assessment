// eci-analyze-app secret guard (PreToolUse on Write, Edit, MultiEdit).
// While an assessment runs (a .eci-assessment/active marker above the file or the session folder), it scans
// what is about to be written into an analysis/ folder and blocks secret-shaped values (keys, tokens,
// passwords, connection-string passwords, JWTs). Shared rule 3 as code. Never prints the value.
// It also keeps the product untouched (shared rule 21): while an assessment runs, edits inside the clean copy
// (<work_dir>/repo) or the user's checkout (inputs.yaml common.local_checkout) are blocked, and so is
// overwriting an existing file there; only new, untracked local override files may be written (Stage T).
// Exit 2 = block (reason on stderr); 0 = no decision.
'use strict';
const fs = require('fs'), path = require('path');
let input = ''; process.stdin.on('data', d => input += d); process.stdin.on('end', () => {
  let j; try { j = JSON.parse(input); } catch { process.exit(0); }
  const ti = j.tool_input || {}; const file = ti.file_path || ti.notebook_path || '';
  if (!file) process.exit(0);
  const active = start => { let d = path.resolve(start); for (;;) { if (fs.existsSync(path.join(d, '.eci-assessment', 'active'))) return d; const p = path.dirname(d); if (p === d) return null; d = p; } };
  const act = active(path.dirname(path.resolve(j.cwd || '.', file))) || (j.cwd && active(j.cwd));
  if (!act) process.exit(0);
  // Rule 21: the product stays untouched.
  const abs = path.resolve(j.cwd || act, file), low = p => path.resolve(p).toLowerCase() + path.sep;
  const roots = [path.join(act, 'repo')];
  try { const L0 = require(path.join(__dirname, '..', 'tools', 'eci-lib.js')); const lc = ((L0.readInputs(act).common || {}).local_checkout || '').trim(); if (lc && !/^(none|no|-)$/i.test(lc)) roots.push(path.resolve(act, lc)); } catch {}
  const inProduct = roots.some(r => (abs.toLowerCase() + path.sep).startsWith(low(r)) && !(abs.toLowerCase() + path.sep).startsWith(low(path.join(act, 'analysis'))));
  if (inProduct && (j.tool_name !== 'Write' || fs.existsSync(abs))) {
    console.error(`eci-analyze-app is advisory only (shared rule 21): it never changes the product, so this ${j.tool_name || 'edit'} of ${path.basename(abs)} inside the product's code is blocked. Write the change as a suggestion in analysis/suggestions/suggestions.json (with an illustration labelled "Suggested change (not applied)") instead. Only new, untracked local override files may be created there for Stage T.`);
    process.exit(2);
  }
  if (!/[\\/]analysis[\\/]/i.test(file)) process.exit(0);
  const text = [ti.content, ti.new_string, ...(Array.isArray(ti.edits) ? ti.edits.map(e => e.new_string) : []), ti.new_source].filter(x => typeof x === 'string').join('\n');
  if (!text) process.exit(0);
  let L; try { L = require(path.join(__dirname, '..', 'tools', 'eci-lib.js')); } catch { process.exit(0); }
  const hits = L.scanText(text, file).filter(h => h.level === 'block');
  if (!hits.length) process.exit(0);
  console.error(`eci-analyze-app secret guard: this write to ${path.basename(file)} contains ${hits.length} secret-shaped value(s): ` +
    hits.slice(0, 8).map(h => `line ${h.line} ${h.type} (${h.shape})`).join('; ') +
    `. Shared rule 3: never write secret values. Replace each with *** and give only path:line, type, label and length, then write again.`);
  process.exit(2);
});
