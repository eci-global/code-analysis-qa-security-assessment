// eci-analyze-app session start (SessionStart: startup, resume, clear, compact).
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
  if (!st) process.exit(0);
  if (st.status === 'complete') {
    // A finished assessment: if it is more than 14 days old, point at /eci-analyze-app:delta (shared rule 20).
    const hist = Array.isArray(st.history) ? st.history : [];
    const times = Object.values(st.stages || {}).map(x => x && x.finished_at).concat(hist.map(h => h && h.date)).filter(Boolean).map(t => Date.parse(t)).filter(n => !isNaN(n));
    const last = times.length ? Math.max(...times) : NaN, days = Math.floor((Date.now() - last) / 864e5);
    if (!isNaN(last) && days > 14) process.stdout.write(`eci-analyze-app: the assessment in ${d} was last brought up to date ${days} days ago (commit ${String(st.commit || '?').slice(0, 7)}). If the user asks what changed or wants it current, use /eci-analyze-app:delta, which redoes only what the change touches.\n`);
    process.exit(0);
  }
  const stages = st.stages || {};
  const names = { analysis: 'A analysis', security: 'S security', test: 'T testing', modernize: 'M modernization', score: 'C scorecard' };
  const done = Object.keys(stages).filter(k => stages[k].status === 'done').map(k => names[k] || k);
  const running = Object.keys(stages).filter(k => stages[k].status === 'running').map(k => names[k] || k);
  const next = Object.keys(stages).find(k => !['done', 'skipped'].includes(stages[k].status));
  const lines = [`eci-analyze-app: an assessment is in progress in ${d} (state file analysis/state.json).`,
    `Stages done: ${done.join(', ') || 'none'}.${running.length ? ' Marked running: ' + running.join(', ') + '.' : ''}${next ? ' Next: ' + (names[next] || next) + '.' : ''}`];
  const units = Array.isArray(st.parallel) ? st.parallel : [];
  const open = units.filter(u => u && u.status !== 'done');
  if (open.length) lines.push(`Parallel units not done: ${open.length} of ${units.length} (` + open.slice(0, 8).map(u => `${u.id} ${u.status}`).join(', ') + (open.length > 8 ? ', ...' : '') + '). ' + (j.source === 'compact' ? 'Agents started before the compaction may still be running: wait for their results before re-running a unit (shared rule 18).' : 'Agents from an earlier session are gone: re-run units marked running or queued (shared rule 18).'));
  if (j.source === 'compact') lines.push('The conversation was just compacted: before continuing, re-read analysis/state.json, analysis/inputs.yaml, the plugin\'s references/shared-rules.md and references/parallel-plan.md, then carry on from the last step recorded in state.json.');
  else lines.push('If the user wants to carry on, suggest /eci-analyze-app:start (it resumes from state.json); /eci-analyze-app:status shows the details.');
  process.stdout.write(lines.join('\n') + '\n');
});
