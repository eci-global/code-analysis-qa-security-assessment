// analyze-app session start (SessionStart: startup, resume, clear, compact).
// If the session folder holds an assessment that is not complete, tell Claude where it stands so it can
// resume; after a compaction, remind it to re-read the state and the shared rules before going on.
// Output on stdout becomes context for Claude. Never blocks.
'use strict';
const fs = require('fs'), path = require('path');
let input = ''; process.stdin.on('data', d => input += d); process.stdin.on('end', () => {
  let j = {}; try { j = JSON.parse(input); } catch {}
  let d = path.resolve(j.cwd || process.cwd()), st = null, sf = null;
  for (;;) { const f = path.join(d, 'analysis', 'state.json'); if (fs.existsSync(f)) { sf = f; break; } const p = path.dirname(d); if (p === d) break; d = p; }
  if (!sf) process.exit(0);
  try { st = JSON.parse(fs.readFileSync(sf, 'utf8')); } catch { process.exit(0); }
  if (!st || st.status === 'complete') process.exit(0);
  const stages = st.stages || {};
  const names = { analysis: 'A analysis', security: 'S security', test: 'T testing', modernize: 'M modernization', score: 'C scorecard' };
  const done = Object.keys(stages).filter(k => stages[k].status === 'done').map(k => names[k] || k);
  const running = Object.keys(stages).filter(k => stages[k].status === 'running').map(k => names[k] || k);
  const next = Object.keys(stages).find(k => !['done', 'skipped'].includes(stages[k].status));
  const lines = [`analyze-app: an assessment is in progress in ${d} (state file analysis/state.json).`,
    `Stages done: ${done.join(', ') || 'none'}.${running.length ? ' Marked running: ' + running.join(', ') + '.' : ''}${next ? ' Next: ' + (names[next] || next) + '.' : ''}`];
  if (j.source === 'compact') lines.push('The conversation was just compacted: before continuing, re-read analysis/state.json, analysis/inputs.yaml and the plugin\'s references/shared-rules.md, then carry on from the last step recorded in state.json.');
  else lines.push('If the user wants to carry on, suggest /analyze-app:start (it resumes from state.json); /analyze-app:status shows the details.');
  process.stdout.write(lines.join('\n') + '\n');
});
