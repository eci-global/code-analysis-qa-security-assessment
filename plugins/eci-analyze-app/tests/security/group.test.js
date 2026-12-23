// Group repos (shared rule 22): while an assessment runs in one app folder of a group clone, the guard and the
// secret guard block writes to sibling apps and to the repo's own files, and allow everything inside the app folder.
// Run: node --test tests/security/   (from plugins/eci-analyze-app). No network.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const P = path.resolve(process.env.ECI_PLUGIN_DIR || path.join(__dirname, '..', '..'));

function clone({ running = true } = {}) {
  const g = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-group-'));
  spawnSync('git', ['init', '-q', g]);
  fs.writeFileSync(path.join(g, '.eci-group.json'), JSON.stringify({ group: 'test', admins: ['admin'] }));
  fs.writeFileSync(path.join(g, 'README.md'), '# group');
  for (const app of ['alpha', 'beta']) {
    fs.mkdirSync(path.join(g, app, 'analysis'), { recursive: true });
    fs.writeFileSync(path.join(g, app, '.eci-app.json'), JSON.stringify({ app }));
    fs.writeFileSync(path.join(g, app, 'analysis', 'state.json'), JSON.stringify({ stages: { analysis: { status: 'done' } } }));
    fs.writeFileSync(path.join(g, app, 'analysis', 'notes.md'), 'x');
  }
  if (running) { fs.mkdirSync(path.join(g, 'alpha', '.eci-assessment')); fs.writeFileSync(path.join(g, 'alpha', '.eci-assessment', 'active'), '2026-12-23'); }
  return g;
}
function hook(script, payload) {
  const r = spawnSync(process.execPath, [path.join(P, 'hooks', script)], { input: JSON.stringify(payload), cwd: os.tmpdir(), encoding: 'utf8' });
  return r.status;
}
const bash = (command, cwd) => hook('eci-guard.js', { tool_name: 'Bash', cwd, tool_input: { command } });
const ps = (command, cwd) => hook('eci-guard.js', { tool_name: 'PowerShell', cwd, tool_input: { command } });
const write = (cwd, file, tool = 'Write') => hook('eci-secret-guard.js', { tool_name: tool, cwd, tool_input: { file_path: file, content: 'ok', old_string: 'x', new_string: 'ok' } });
const G = clone(), A = path.join(G, 'alpha'), B = path.join(G, 'beta');

test('GR01 redirecting into a sibling app is blocked', () => assert.strictEqual(bash('echo hi > ../beta/analysis/notes.md', A), 2));
test('GR02 deleting a repo file from the clone root is blocked', () => {
  assert.strictEqual(bash('rm .eci-group.json', G), 2);
  assert.strictEqual(bash('rm -rf beta', G), 2);
});
test('GR03 Write and Edit of a sibling app are blocked, also from the clone root', () => {
  assert.strictEqual(write(G, path.join(B, 'analysis', 'notes.md')), 2);
  assert.strictEqual(write(A, path.join(B, 'analysis', 'notes.md'), 'Edit'), 2);
  assert.strictEqual(write(B, path.join(B, 'analysis', 'new.md')), 2);
});
test('GR04 the repo\'s own files are read-only', () => {
  assert.strictEqual(write(A, path.join(G, 'README.md'), 'Edit'), 2);
  assert.strictEqual(write(A, path.join(G, '.eci-group.json')), 2);
  assert.strictEqual(write(A, path.join(G, 'beta', '.eci-app.json')), 2);
});
test('GR05 moving a sibling\'s file, or copying into a sibling, is blocked', () => {
  assert.strictEqual(bash('mv ../beta/analysis/notes.md analysis/b.md', A), 2);
  assert.strictEqual(bash('cp analysis/notes.md ../beta/analysis/', A), 2);
  assert.strictEqual(bash('sed -i s/x/y/ ../beta/analysis/notes.md', A), 2);
});
test('GR06 PowerShell writes into a sibling are blocked', () => {
  assert.strictEqual(ps('Set-Content -Path ..\\beta\\analysis\\notes.md -Value hi', A), 2);
  assert.strictEqual(ps('"hi" | Out-File ..\\beta\\analysis\\notes.md', A), 2);
});
test('GR07 work inside the app folder is allowed', () => {
  assert.strictEqual(bash('echo hi > analysis/notes.md', A), 0);
  assert.strictEqual(bash('mkdir -p analysis/group && rm -f analysis/old.md', A), 0);
  assert.strictEqual(write(G, path.join(A, 'analysis', 'notes.md')), 0);
  assert.strictEqual(write(A, path.join(A, 'analysis', 'n2.md')), 0);
});
test('GR08 reading other apps is allowed (cat, git show, copying into this app)', () => {
  assert.strictEqual(bash('cat ../beta/analysis/notes.md', A), 0);
  assert.strictEqual(bash('git show origin/main:beta/analysis/app-card.json', A), 0);
  assert.strictEqual(bash('cp ../beta/analysis/notes.md analysis/group/beta-notes.md', A), 0);
  assert.strictEqual(bash('ls 2>nul', A), 0);
});
test('GR09 with no assessment running, the clone is not guarded', () => {
  const g = clone({ running: false });
  assert.strictEqual(write(g, path.join(g, 'beta', 'analysis', 'notes.md')), 0);
  assert.strictEqual(bash('echo hi > beta/analysis/notes.md', g), 0);
});
test('GR10 commits and pushes stay blocked in a group clone', () => {
  assert.strictEqual(bash('git commit -m update', A), 2);
  assert.strictEqual(bash('git -C .. push origin alpha/update', A), 2);
});
