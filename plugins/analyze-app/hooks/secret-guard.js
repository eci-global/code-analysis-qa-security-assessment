// analyze-app secret guard (PreToolUse on Write, Edit, MultiEdit).
// While an assessment runs (a .eci-assessment/active marker above the file or the session folder), it scans
// what is about to be written into an analysis/ folder and blocks secret-shaped values (keys, tokens,
// passwords, connection-string passwords, JWTs). Shared rule 3 as code. Never prints the value.
// Exit 2 = block (reason on stderr); 0 = no decision.
'use strict';
const fs = require('fs'), path = require('path');
let input = ''; process.stdin.on('data', d => input += d); process.stdin.on('end', () => {
  let j; try { j = JSON.parse(input); } catch { process.exit(0); }
  const ti = j.tool_input || {}; const file = ti.file_path || ti.notebook_path || '';
  if (!file || !/[\\/]analysis[\\/]/i.test(file)) process.exit(0);
  const active = start => { let d = path.resolve(start); for (;;) { if (fs.existsSync(path.join(d, '.eci-assessment', 'active'))) return d; const p = path.dirname(d); if (p === d) return null; d = p; } };
  if (!active(path.dirname(file)) && !(j.cwd && active(j.cwd))) process.exit(0);
  const text = [ti.content, ti.new_string, ...(Array.isArray(ti.edits) ? ti.edits.map(e => e.new_string) : []), ti.new_source].filter(x => typeof x === 'string').join('\n');
  if (!text) process.exit(0);
  let L; try { L = require(path.join(__dirname, '..', 'tools', 'lib.js')); } catch { process.exit(0); }
  const hits = L.scanText(text, file).filter(h => h.level === 'block');
  if (!hits.length) process.exit(0);
  console.error(`analyze-app secret guard: this write to ${path.basename(file)} contains ${hits.length} secret-shaped value(s): ` +
    hits.slice(0, 8).map(h => `line ${h.line} ${h.type} (${h.shape})`).join('; ') +
    `. Shared rule 3: never write secret values. Replace each with *** and give only path:line, type, label and length, then write again.`);
  process.exit(2);
});
