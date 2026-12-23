// eci-analyze-app secret guard (PreToolUse on Write, Edit, MultiEdit, NotebookEdit).
// While an assessment runs (a .eci-assessment/active marker above the file or the session folder), it scans
// what is about to be written and blocks secret-shaped values (keys, tokens, passwords, connection-string and
// URL passwords, JWTs, auth headers), also when they are split across lines or string concatenation, or
// encoded (base64, hex, percent). Every write is scanned, wherever it goes and whatever the file type, except
// new local override files inside the product (Stage T). For Edit and MultiEdit it scans the file as it will
// be after the edit, so a secret assembled from several small edits is caught too. Shared rule 3 as code.
// Never prints the value. Writes by every other tool are redacted afterwards by eci-redact-outputs.js.
// It also keeps the product untouched (shared rule 21): while an assessment runs, edits inside the clean copy
// (<work_dir>/repo) or the user's checkout (inputs.yaml common.local_checkout) are blocked, and so is
// overwriting an existing file there; only new, untracked local override files may be written (Stage T).
// Exit 2 = block (reason on stderr); 0 = no decision. Unreadable input while an assessment runs = block.
'use strict';
const fs = require('fs'), path = require('path');
const active = start => { let d = path.resolve(start); for (;;) { if (fs.existsSync(path.join(d, '.eci-assessment', 'active'))) return d; const p = path.dirname(d); if (p === d) return null; d = p; } };
const real = p => { let tail = []; let d = path.resolve(p); for (;;) { try { return path.join(fs.realpathSync(d), ...tail); } catch { const b = path.basename(d), up = path.dirname(d); if (up === d) return path.resolve(p); tail.unshift(b); d = up; } } };
let input = ''; process.stdin.on('data', d => input += d); process.stdin.on('end', () => {
  let j; try { j = JSON.parse(input); } catch { const a = active(process.cwd()); if (a) { console.error(`eci-analyze-app secret guard: a write the guard could not read is blocked while an assessment runs in ${a}.`); process.exit(2); } process.exit(0); }
  const ti = j.tool_input || {}; const file = ti.file_path || ti.notebook_path || '';
  if (!file) process.exit(0);
  const cwd = j.cwd || process.cwd();
  const abs = real(path.resolve(cwd, file));
  const act = active(path.dirname(abs)) || active(path.dirname(path.resolve(cwd, file))) || active(cwd);
  // Shared rule 22: in a group clone where an assessment runs, only the assessed app folder(s) may be written.
  const G = require(path.join(__dirname, '..', 'tools', 'eci-group.js'));
  const groot = G.findGroupRoot(path.dirname(abs)) || G.findGroupRoot(cwd);
  const apps = groot ? G.activeApps(groot) : [];
  if (apps.length && G.outsideApps(groot, apps, abs)) {
    console.error(`eci-analyze-app safety guard: this ${j.tool_name || 'write'} of ${path.relative(groot, abs) || path.basename(abs)} is outside the app folder being assessed (${apps.map(d => path.basename(d)).join(', ')}). In a group repo, sibling apps and the repo's own files are read-only while an assessment runs (shared rule 22): read other apps through analysis/group/ and git show origin/main:<app>/..., and write only in your own app folder.`);
    process.exit(2);
  }
  if (!act) process.exit(0);
  const L = require(path.join(__dirname, '..', 'tools', 'eci-lib.js'));
  // Rule 21: the product stays untouched.
  const low = p => real(p).toLowerCase() + path.sep;
  const roots = [path.join(act, 'repo')];
  try { const lc = ((L.readInputs(act).common || {}).local_checkout || '').trim(); if (lc && !/^(none|no|-)$/i.test(lc)) roots.push(path.resolve(act, lc)); } catch {}
  const absL = abs.toLowerCase() + path.sep;
  const inProduct = roots.some(r => absL.startsWith(low(r)) && !absL.startsWith(low(path.join(act, 'analysis'))));
  if (inProduct && (j.tool_name !== 'Write' || fs.existsSync(abs))) {
    console.error(`eci-analyze-app is advisory only (shared rule 21): it never changes the product, so this ${j.tool_name || 'edit'} of ${path.basename(abs)} inside the product's code is blocked. Write the change as a suggestion in analysis/suggestions/suggestions.json (with an illustration labelled "Suggested change (not applied)") instead. Only new, untracked local override files may be created there for Stage T.`);
    process.exit(2);
  }
  if (inProduct) process.exit(0); // a new local override file for Stage T
  // The text as it will be on disk after this tool call.
  const fragments = [ti.content, ti.new_string, ...(Array.isArray(ti.edits) ? ti.edits.map(e => e && e.new_string) : []), ti.new_source].filter(x => typeof x === 'string');
  if (!fragments.length) process.exit(0);
  let before = '', after = null;
  if (j.tool_name === 'Edit' || j.tool_name === 'MultiEdit') {
    try {
      before = fs.readFileSync(abs, 'utf8'); after = before;
      const edits = j.tool_name === 'Edit' ? [ti] : (ti.edits || []);
      for (const e of edits) {
        if (typeof e.old_string !== 'string' || typeof e.new_string !== 'string') { after = null; break; }
        if (e.old_string === '') { after = e.new_string + after; continue; }
        if (!after.includes(e.old_string)) { after = null; break; }
        after = e.replace_all ? after.split(e.old_string).join(e.new_string) : after.replace(e.old_string, () => e.new_string);
      }
    } catch { after = null; }
  }
  const hits = [];
  const blockHits = (t, f) => L.scanText(t, f).filter(h => h.level === 'block');
  if (after != null) {
    const old = new Set(blockHits(before, file).map(h => h.vhash));
    hits.push(...blockHits(after, file).filter(h => !old.has(h.vhash)));
  }
  hits.push(...blockHits(fragments.join('\n'), file));
  if (!hits.length) process.exit(0);
  const uniq = [...new Map(hits.map(h => [h.line + h.type, h])).values()];
  console.error(`eci-analyze-app secret guard: this write to ${path.basename(file)} contains ${uniq.length} secret-shaped value(s): ` +
    uniq.slice(0, 8).map(h => `line ${h.line} ${h.type} (${h.shape})`).join('; ') +
    `. Shared rule 3: never write secret values. Replace each with *** and give only path:line, type, label and length, then write again.`);
  process.exit(2);
});
