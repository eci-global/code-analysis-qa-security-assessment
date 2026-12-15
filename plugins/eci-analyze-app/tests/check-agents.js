// Checks the plugin's agents/ files and that the parallel plan only names agents that exist.
// Usage: node tests/check-agents.js   (exit 1 on a problem)
'use strict';
const fs = require('fs'), path = require('path');
const P = path.join(__dirname, '..'); let bad = 0;
const fail = m => { console.log('FAIL  ' + m); bad++; };
const KNOWN = new Set(['name', 'description', 'tools', 'disallowedTools', 'model', 'effort', 'maxTurns', 'autoCompactWindow', 'skills', 'memory', 'background', 'omitClaudeMd', 'isolation', 'color', 'experimental']);
const MODELS = /^(sonnet|opus|haiku|fable|inherit|claude-[a-z0-9-]+)$/;
const READ_ONLY = new Set(['eci-module-reader', 'eci-finding-verifier', 'eci-flowchart-author', 'eci-doc-reviewer']);
const names = [];
for (const f of fs.readdirSync(path.join(P, 'agents')).filter(f => f.endsWith('.md'))) {
  const t = fs.readFileSync(path.join(P, 'agents', f), 'utf8'); const m = t.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) { fail(`${f}: no frontmatter`); continue; }
  const fm = {}; for (const line of m[1].split(/\r?\n/)) { const k = line.match(/^([A-Za-z]+):\s*(.*)$/); if (k) fm[k[1]] = k[2].trim(); }
  for (const k of Object.keys(fm)) if (!KNOWN.has(k)) fail(`${f}: unknown key ${k} (ignored by Claude Code)`);
  if (!fm.name || fm.name.includes(':')) fail(`${f}: name missing or contains ':'`);
  if (fm.name && fm.name + '.md' !== f) fail(`${f}: name ${fm.name} does not match the file name`);
  if (!fm.description || fm.description.length < 40) fail(`${f}: description missing or too short`);
  if (fm.model && !MODELS.test(fm.model)) fail(`${f}: model ${fm.model}`);
  if (READ_ONLY.has(fm.name) && (!fm.tools || /Write|Edit|Bash|PowerShell|NotebookEdit/.test(fm.tools))) fail(`${f}: must be read-only (tools: Read, Grep, Glob)`);
  if (!READ_ONLY.has(fm.name) && !/AskUserQuestion/.test(fm.disallowedTools || '')) fail(`${f}: writing agents must disallow AskUserQuestion`);
  if (m[2].trim().length < 200) fail(`${f}: body too short`);
  names.push(fm.name);
}
const plan = fs.readFileSync(path.join(P, 'references', 'parallel-plan.md'), 'utf8');
for (const used of new Set((plan.match(/`([a-z]+(?:-[a-z]+)+)`/g) || []).map(s => s.slice(1, -1)).filter(s => /-(reader|verifier|author|reviewer|worker|runner)$/.test(s))))
  if (!names.includes(used)) fail(`parallel-plan.md names agent ${used}, which does not exist`);
for (const n of names) if (!plan.includes('`' + n + '`')) fail(`agent ${n} is not described in parallel-plan.md`);
console.log(bad ? `${bad} agent problem(s).` : `PASS  ${names.length} agents valid and all described in parallel-plan.md`);
process.exit(bad ? 1 : 0);
