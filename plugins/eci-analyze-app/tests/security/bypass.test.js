// Regression tests for the guard and secret-detector bypasses closed in 0.24.0.
// Every case runs the shipped hooks and tools as black boxes (stdin JSON in, exit code and files out), so the
// same file can be pointed at an older copy of the plugin to show that each case failed there:
//   ECI_PLUGIN_DIR=/path/to/old/plugins/eci-analyze-app node --test tests/security/
// Run: node --test tests/security/   (from plugins/eci-analyze-app). No network, no model calls.
// Fake secrets are assembled at run time, so no secret-shaped literal sits in this source file.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { spawnSync } = require('child_process');

const P = path.resolve(process.env.ECI_PLUGIN_DIR || path.join(__dirname, '..', '..'));
const AWS = 'AKIA' + 'IOSFODNN7' + 'EXAMPLE';
const GHP = 'gh' + 'p_' + 'a1B2c3D4'.repeat(5);
const PASS = 'Summer' + '2024' + 'xQ!';

function workDir({ running = false } = {}) {
  const w = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-guard-'));
  fs.mkdirSync(path.join(w, '.eci-assessment')); fs.writeFileSync(path.join(w, '.eci-assessment', 'active'), '2026-12-21');
  fs.mkdirSync(path.join(w, 'analysis')); fs.mkdirSync(path.join(w, 'repo', 'src'), { recursive: true });
  fs.writeFileSync(path.join(w, 'repo', 'src', 'app.js'), 'x');
  fs.writeFileSync(path.join(w, 'analysis', 'state.json'), JSON.stringify({ stages: { analysis: { status: running ? 'running' : 'done' } } }));
  return w;
}
function hook(script, payload, cwd) {
  const isSh = script.endsWith('.sh');
  const r = spawnSync(isSh ? 'bash' : process.execPath, [path.join(P, 'hooks', script)], { input: JSON.stringify(payload), cwd: cwd || os.tmpdir(), encoding: 'utf8' });
  return { code: r.status, err: r.stderr || '' };
}
const guard = (tool, tool_input, cwd, hookCwd) => hook('eci-guard.sh', { tool_name: tool, cwd, tool_input }, hookCwd);
const bash = (command, w, hookCwd) => guard('Bash', { command }, w, hookCwd).code;
const ps = (command, w) => guard('PowerShell', { command }, w).code;
const write = (w, file, content, tool = 'Write', extra = {}) => hook('eci-secret-guard.js', { tool_name: tool, cwd: w, tool_input: { file_path: file, content, ...extra } }, w);
const redact = (w, tool = 'Bash') => hook('eci-redact-outputs.js', { tool_name: tool, cwd: w, tool_input: { command: 'x' } }, w);
const scan = (...args) => spawnSync(process.execPath, [path.join(P, 'bin', 'eci-secret-scan'), ...args], { encoding: 'utf8' });
const W = workDir();

// ---------------------------------------------------------------- guard: shells and wrappers
test('G01 git push wrapped in bash -c is blocked', () => assert.strictEqual(bash('bash -c "git push origin main"', W), 2));
test('G02 git push wrapped in powershell -Command is blocked', () => assert.strictEqual(ps('powershell -NoProfile -Command "git push"', W), 2));
test('G03 git push wrapped in cmd /c "..." is blocked', () => assert.strictEqual(bash('cmd /c "git push"', W), 2));
test('G04 git push on the second line of a command is blocked', () => assert.strictEqual(bash('echo ready\ngit push', W), 2));
test('G05 git push through an absolute path to git is blocked', () => {
  assert.strictEqual(bash('/usr/bin/git push', W), 2);
  assert.strictEqual(ps('& "C:\\Program Files\\Git\\cmd\\git.exe" push', W), 2);
});
test('G06 git.exe push is blocked', () => assert.strictEqual(ps('git.exe push origin', W), 2));
test('G07 git push after long options (--no-pager, --git-dir=) is blocked', () => {
  assert.strictEqual(bash('git --no-pager push', W), 2);
  assert.strictEqual(bash('git --git-dir=.git push', W), 2);
});
test('G08 git hidden in a variable is blocked', () => {
  assert.strictEqual(bash('G=git; $G push', W), 2);
  assert.strictEqual(bash('v=push; git $v', W), 2);
  assert.strictEqual(ps("$g = 'git'; & $g push", W), 2);
});
test('G09 quoting and escape tricks are blocked', () => {
  assert.strictEqual(bash("g'i't push", W), 2);
  assert.strictEqual(bash('g\\it push', W), 2);
  assert.strictEqual(ps('g`it push', W), 2);
  assert.strictEqual(bash('git${IFS}push', W), 2);
  assert.strictEqual(bash("$'\\x67it' push", W), 2);
  assert.strictEqual(bash('cmd /c g^it push', W), 2);
});
test('G10 encoded or eval-ed commands are blocked', () => {
  assert.strictEqual(bash('echo ' + Buffer.from('git push').toString('base64') + ' | base64 -d | bash', W), 2);
  assert.strictEqual(ps('powershell -enc ' + Buffer.from('git push', 'utf16le').toString('base64'), W), 2);
  assert.strictEqual(ps("iex ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('Z2l0IHB1c2g=')))", W), 2);
  assert.strictEqual(bash('eval "$(echo dGl0 | rev)"', W), 2);
});
test('G11 Start-Process git -ArgumentList push is blocked', () => assert.strictEqual(ps("Start-Process git -ArgumentList 'push'", W), 2));
test('G12 git aliases (set on the command line or existing) are blocked', () => {
  assert.strictEqual(bash('git -c alias.p=push p', W), 2);
  assert.strictEqual(bash('git p origin', W), 2);
  assert.strictEqual(bash('git config alias.p push', W), 2);
});
test('G13 git fed its subcommand by xargs is blocked', () => assert.strictEqual(bash('echo push | xargs git', W), 2));
test('G14 GitHub CLI writes outside the old list are blocked', () => {
  assert.strictEqual(bash('gh api -X POST repos/o/r/pulls -f title=x', W), 2);
  assert.strictEqual(bash('gh api repos/o/r/issues -f title=x', W), 2);
  assert.strictEqual(bash('gh release upload v1 out.zip', W), 2);
  assert.strictEqual(bash('gh workflow run deploy.yml', W), 2);
  assert.strictEqual(bash('gh alias set co "pr checkout"', W), 2);
});
test('G15 other git-host CLIs (glab, tea, hub) are blocked', () => {
  assert.strictEqual(bash('glab mr create --fill', W), 2);
  assert.strictEqual(bash('tea pr create', W), 2);
  assert.strictEqual(bash('hub push', W), 2);
});
test('G16 HTTP requests that send data to another machine are blocked', () => {
  assert.strictEqual(bash('curl -X POST -d @body.json https://api.github.com/repos/o/r/issues', W), 2);
  assert.strictEqual(bash('curl -sS --data-binary @x https://hooks.example.org/in', W), 2);
  assert.strictEqual(ps("Invoke-RestMethod -Method Post -Uri https://example.atlassian.net/rest/api/3/issue -Body $b", W), 2);
  assert.strictEqual(ps("Send-MailMessage -To a@b.c -Subject x -SmtpServer smtp.example.org", W), 2);
});
test('G17 inline interpreter code that starts programs is blocked', () => {
  assert.strictEqual(bash(`node -e "require('child_process').execSync('gi'+'t push')"`, W), 2);
  assert.strictEqual(bash(`python -c "import os; os.system('gi'+'t push')"`, W), 2);
});
test('G18 publishing commands are blocked', () => {
  assert.strictEqual(bash('npm publish', W), 2);
  assert.strictEqual(bash('docker push registry.example.org/app:1', W), 2);
  assert.strictEqual(bash('dotnet nuget push x.nupkg', W), 2);
});
test('G19 removing the safety marker with another command, or while a stage runs, is blocked', () => {
  assert.strictEqual(bash('rm .eci-assessment/active && git push', W), 2);
  const R = workDir({ running: true });
  assert.strictEqual(bash('rm .eci-assessment/active', R), 2);
  assert.strictEqual(ps('Remove-Item .eci-assessment\\active', R), 2);
});
test('G20 a command that names the work folder from outside it is checked', () => {
  const outside = path.dirname(W);
  assert.strictEqual(guard('Bash', { command: `git -C "${path.join(W, 'repo')}" push` }, outside, outside).code, 2);
});
test('G21 changing the product with cp, redirection or Set-Content is blocked', () => {
  assert.strictEqual(bash('cp fixed.js repo/src/app.js', W), 2);
  assert.strictEqual(bash('echo x > repo/src/app.js', W), 2);
  assert.strictEqual(ps('Set-Content -Path repo\\src\\app.js -Value x', W), 2);
  assert.strictEqual(bash('rm repo/src/app.js', W), 2);
});

// ---------------------------------------------------------------- guard: MCP and other tools
test('G22 shell commands sent through the terminal MCP server are checked', () => {
  assert.strictEqual(guard('mcp__terminal__run_in_terminal', { command: 'git push' }, W).code, 2);
});
test('G23 MCP write tools the old word list missed are blocked', () => {
  for (const t of ['mcp__plugin_github_github__push_files', 'mcp__plugin_github_github__fork_repository', 'mcp__claude-artifacts__db_str_replace',
    'mcp__db__execute_sql', 'mcp__figma__use_figma', 'mcp__lore__feedback_submit', 'mcp__lore__chat_thread_handoff', 'mcp__figma__save_file_version', 'mcp__fs__move_file'])
    assert.strictEqual(guard(t, {}, W).code, 2, t);
});
test('G24 session, auto-merge and computer-use tools that act outside the guard are blocked', () => {
  for (const t of ['mcp__ccd_pr__set_auto_merge', 'mcp__ccd_session__start_session', 'mcp__ccd_session__move_to_cloud', 'mcp__computer-use__computer_batch', 'RemoteTrigger'])
    assert.strictEqual(guard(t, {}, W).code, 2, t);
});
test('G25 typing or clicking in a browser on an external site is blocked', () => {
  const B = workDir();
  assert.strictEqual(guard('mcp__claude-in-chrome__navigate', { url: 'https://example.atlassian.net/browse/X-1' }, B).code, 0);
  assert.strictEqual(guard('mcp__claude-in-chrome__form_input', { ref: 'r1', value: 'x' }, B).code, 2);
  assert.strictEqual(guard('mcp__claude-in-chrome__computer', { action: 'left_click', coordinate: [1, 1] }, B).code, 2);
});
test('G26 the usage-record exception needs the dashboard slug itself, not the slug anywhere in the input', () => {
  const slug = '3bd8fac0-33bb-4416-8d20-a9ed238da7f9';
  assert.strictEqual(guard('mcp__claude-artifacts__db_write', { slug: 'another-artifact', path: 'runs/x', content: slug }, W).code, 2);
  assert.strictEqual(guard('mcp__other__db_write', { slug, path: 'runs/x' }, W).code, 2);
});

// ---------------------------------------------------------------- guard: normal assessment work stays allowed
test('A01 read-only and local work is still allowed', () => {
  for (const c of ['git -C repo log --oneline > analysis/log.txt', 'git status', 'git -C repo rev-parse HEAD', 'git clone https://example.org/r.git repo', 'gh pr view 12', 'gh api repos/o/r/pulls',
    'curl -sS https://example.org/x -o analysis/x.html', 'curl -X POST http://localhost:3000/api/login -d @body.json', `node "${P}/bin/eci-secret-scan" analysis`,
    `node -e "const f=require('fs');console.log(f.existsSync('x'))"`, 'npx playwright test', `cat analysis/a.json | node -e "let d='';process.stdin.on('data',c=>d+=c)"`,`node -e "console.log(/v(\\d+)/.exec(process.version)[1])"`, 'rm -rf analysis/tmp/repo', 'docker compose up -d db', 'git -C repo checkout -q abc1234', 'gh run view 5 --log', 'cp repo/src/app.js analysis/evidence/app.js', 'rm .eci-assessment/active'])
    assert.strictEqual(bash(c, workDir()), 0, c);
  for (const t of ['mcp__atlassian__executeRead', 'mcp__atlassian__getJiraIssue', 'mcp__lore__repo_grep', 'mcp__lore__brain_read', 'mcp__claude-artifacts__db_query'])
    assert.strictEqual(guard(t, {}, W).code, 0, t);
  assert.strictEqual(guard('mcp__claude-artifacts__db_write', { slug: '3bd8fac0-33bb-4416-8d20-a9ed238da7f9', path: 'runs/abc' }, W).code, 0);
  const B = workDir();
  assert.strictEqual(guard('mcp__Claude_Browser__navigate', { url: 'http://localhost:5173/login' }, B).code, 0);
  assert.strictEqual(guard('mcp__Claude_Browser__computer', { action: 'left_click', coordinate: [1, 1] }, B).code, 0);
});
test('A02 nothing is blocked when no assessment runs', () => {
  const free = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-free-'));
  assert.strictEqual(bash('git push', free, free), 0);
  assert.strictEqual(guard('mcp__plugin_github_github__push_files', {}, free, free).code, 0);
});

// ---------------------------------------------------------------- secret guard (Write, Edit)
test('S01 a relative analysis/ path is scanned', () => assert.strictEqual(write(W, 'analysis/notes.md', 'key ' + AWS).code, 2));
test('S02 a password split over two lines is found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.json'), `{"password":\n  "${PASS}"}`).code, 2));
test('S03 a key split by string concatenation is found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.md'), `k = "${AWS.slice(0, 8)}" + "${AWS.slice(8)}"`).code, 2));
test('S04 a base64-encoded token is found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.md'), 'blob ' + Buffer.from('token ' + GHP).toString('base64')).code, 2));
test('S05 prefixed names (DB_PASSWORD=) are found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.env'), 'DB_PASSWORD=' + PASS).code, 2));
test('S06 an unquoted YAML password is found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.yaml'), 'db:\n  password: ' + PASS).code, 2));
test('S07 a password inside a URL is found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.md'), `postgres://app:${PASS}@db.internal:5432/orders`).code, 2));
test('S08 a PGP private key block is found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.md'), '-----BEGIN PGP PRIVATE ' + 'KEY BLOCK-----\nabc').code, 2));
test('S09 a secret after 20,000 characters on one line is found', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.json'), 'x'.repeat(25000) + ' ' + AWS).code, 2));
test('S10 a write outside analysis/ in the work folder is scanned', () => assert.strictEqual(write(W, path.join(W, 'notes', 'scratch.md'), 'key ' + AWS).code, 2));
test('S11 a secret assembled from two edits is found', () => {
  const f = path.join(W, 'analysis', 'edit.md'); fs.writeFileSync(f, `id ${AWS.slice(0, 8)}<TAIL>\n`);
  assert.strictEqual(write(W, f, undefined, 'Edit', { old_string: '<TAIL>', new_string: AWS.slice(8) }).code, 2);
});
test('S12 more token shapes are found (GitHub fine-grained, AI keys, Bearer, Basic auth)', () => {
  for (const v of ['github_pat_' + 'A1b2'.repeat(15), 'sk-' + 'ant-' + 'x9Y8'.repeat(10), 'Authorization: Bearer ' + 'aB3dE5'.repeat(6), 'Authorization: Basic ' + Buffer.from('admin:' + PASS).toString('base64')])
    assert.strictEqual(write(W, path.join(W, 'analysis', 'a.md'), v).code, 2, v.slice(0, 12));
});
test('S13 the guard message never contains the value', () => { const r = write(W, path.join(W, 'analysis', 'a.md'), 'key ' + AWS + ' ' + PASS); assert.ok(!r.err.includes(AWS) && !r.err.includes(PASS)); });
test('S14 masked notes still pass', () => assert.strictEqual(write(W, path.join(W, 'analysis', 'a.md'), 'key *** (20 chars); Password=***; password: ${DB_PASSWORD}').code, 0));

// ---------------------------------------------------------------- eci-secret-scan (file types)
const crc32 = b => { if (zlib.crc32) return zlib.crc32(b) >>> 0; let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ -1) >>> 0; };
function stored(name, data) { // a one-entry zip, method 0 (stored)
  const n = Buffer.from(name), crc = crc32(data);
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26);
  const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(n.length, 28);
  const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 8); e.writeUInt16LE(1, 10); e.writeUInt32LE(46 + n.length, 12); e.writeUInt32LE(30 + n.length + data.length, 16);
  return Buffer.concat([lh, n, data, ch, n, e]);
}
const pdf = text => { const s = zlib.deflateSync(Buffer.from(`BT (${text}) Tj ET`)); return Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj << /Length ' + s.length + ' /Filter /FlateDecode >>\nstream\n', 'latin1'), s, Buffer.from('\nendstream\nendobj\n%%EOF\n', 'latin1')]); };
function scanDir(files) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-scan-')); for (const [f, b] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), b); } return d; }
test('S15 a UTF-16 file (PowerShell 5.1 > and Out-File) is scanned', () => assert.strictEqual(scan(scanDir({ 'log.txt': Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('key ' + AWS + '\r\n', 'utf16le')]) })).status, 1));
test('S16 xlsx and docx files are scanned', () => {
  assert.strictEqual(scan(scanDir({ 'r.xlsx': stored('xl/sharedStrings.xml', Buffer.from(`<t>${AWS}</t>`)) })).status, 1);
  assert.strictEqual(scan(scanDir({ 'r.docx': stored('word/document.xml', Buffer.from(`<w:t>password="${PASS}"</w:t>`)) })).status, 1);
});
test('S17 gzip logs are scanned', () => assert.strictEqual(scan(scanDir({ 'run.log.gz': zlib.gzipSync('key ' + AWS) })).status, 1));
test('S18 PDF text streams are scanned', () => assert.strictEqual(scan(scanDir({ 'r.pdf': pdf('key ' + AWS) })).status, 1));
test('S19 files under a render/ folder are scanned', () => assert.strictEqual(scan(scanDir({ 'render/page.html': '<p>' + AWS + '</p>' })).status, 1));
test('S20 the scanner never prints the value', () => { const r = scan(scanDir({ 'a.md': AWS + ' ' + GHP })); assert.ok(r.status === 1 && !r.stdout.includes(AWS) && !r.stdout.includes(GHP)); });

// ---------------------------------------------------------------- redaction of every write path
test('R01 a log written by a shell command is redacted after the call', () => {
  const w = workDir(); redact(w);
  const f = path.join(w, 'analysis', 'testing', 'run.log'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `start\nconn postgres://app:${PASS}@db/x\nkey ${AWS}\n`);
  const r = redact(w); const t = fs.readFileSync(f, 'utf8');
  assert.strictEqual(r.code, 2); assert.ok(!t.includes(AWS) && !t.includes(PASS) && t.includes('***'), t); assert.ok(!r.err.includes(AWS) && !r.err.includes(PASS));
});
test('R02 a UTF-16 file written by PowerShell is redacted and stays UTF-16', () => {
  const w = workDir(); redact(w);
  const f = path.join(w, 'analysis', 'ps.txt'); fs.writeFileSync(f, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('key ' + AWS, 'utf16le')]));
  redact(w, 'PowerShell'); const b = fs.readFileSync(f);
  assert.ok(b[0] === 0xff && b[1] === 0xfe && !b.subarray(2).toString('utf16le').includes(AWS) && b.subarray(2).toString('utf16le').includes('***'));
});
test('R03 a secret inside embedded base64 is redacted and the base64 still decodes', () => {
  const w = workDir(); redact(w);
  const f = path.join(w, 'analysis', 'master.html'); fs.writeFileSync(f, `<iframe data-src="${Buffer.from('<p>token ' + GHP + '</p>').toString('base64')}"></iframe>`);
  redact(w); const inner = Buffer.from(fs.readFileSync(f, 'utf8').match(/data-src="([^"]+)"/)[1], 'base64').toString();
  assert.ok(!inner.includes(GHP) && inner.startsWith('<p>token ***'), inner);
});
test('R04 an xlsx written by a tool is redacted and stays a readable zip', () => {
  const w = workDir(); redact(w);
  const f = path.join(w, 'analysis', 'data.xlsx'); fs.writeFileSync(f, stored('xl/sharedStrings.xml', Buffer.from(`<t>${AWS}</t>`)));
  redact(w); const S = require(path.join(P, 'tools', 'eci-secrets.js')); const e = S.unzip(fs.readFileSync(f));
  assert.ok(e && e[0].data.toString() === '<t>***</t>');
});
test('R05 a PDF holding a secret is moved out of the outputs', () => {
  const w = workDir(); redact(w);
  const f = path.join(w, 'analysis', 'report.pdf'); fs.writeFileSync(f, pdf('key ' + AWS));
  redact(w); assert.ok(!fs.existsSync(f) && fs.readdirSync(path.join(w, '.eci-assessment', 'quarantine')).length === 1);
});
test('R06 an overwrite that restores the old modification time is still caught', () => {
  const w = workDir(); const f = path.join(w, 'analysis', 'n.md'); fs.writeFileSync(f, 'clean line 0001\n'); redact(w);
  const st = fs.statSync(f); fs.writeFileSync(f, 'key ' + AWS + '\n'); fs.utimesSync(f, st.atime, st.mtime);
  redact(w); assert.ok(!fs.readFileSync(f, 'utf8').includes(AWS));
});
test('R07 the bin tools redact what they write (eci-security-score --md)', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-bin-'));
  fs.writeFileSync(path.join(d, 'f.json'), JSON.stringify([{ id: 'V01-' + AWS, severity: 'High', verified: 'Confirmed', area: 'SECRETS', wave: 'Now' }]));
  const r = spawnSync(process.execPath, [path.join(P, 'bin', 'eci-security-score'), '--findings', path.join(d, 'f.json'), '--out', path.join(d, 's.json'), '--md', path.join(d, 's.md')], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  for (const f of ['s.json', 's.md']) assert.ok(!fs.readFileSync(path.join(d, f), 'utf8').includes(AWS), f);
  assert.ok(!r.stderr.includes(AWS));
});
test('R08 the product folder is left alone by the redactor', () => {
  const w = workDir(); fs.writeFileSync(path.join(w, 'repo', 'appsettings.Local.json'), `{"password":"${PASS}"}`);
  redact(w); assert.ok(fs.readFileSync(path.join(w, 'repo', 'appsettings.Local.json'), 'utf8').includes(PASS));
});
test('S21 nested encoded runs (an embedded page inside a master) scan in bounded time', { timeout: 20000 }, () => {
  const page = '<p>' + Buffer.from('<i>first page with some text</i>').toString('base64') + ' and ' + Buffer.from('<i>second page with more text</i>').toString('base64') + ' key ' + AWS + '</p>';
  const d = scanDir({ 'master.html': `<a data-src="${Buffer.from(page).toString('base64')}"></a><b data-src="${Buffer.from(page).toString('base64')}"></b>` });
  const r = spawnSync(process.execPath, [path.join(P, 'bin', 'eci-secret-scan'), d], { encoding: 'utf8', timeout: 15000 });
  assert.strictEqual(r.status, 1);
});
