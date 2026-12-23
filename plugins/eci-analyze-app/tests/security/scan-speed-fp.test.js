// eci-secret-scan on real-size group-repo reports (0.28.1): speed on a large folder, and the false-positive
// classes seen on imported reports that blocked the group PR check. Each class has a matching true positive
// that must still block, so the fix cannot be a blanket skip.
// Run: node --test tests/security/   (from plugins/eci-analyze-app). No network.
// Fake secrets are assembled at run time, so no secret-shaped literal sits in this source file.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');

const P = path.resolve(process.env.ECI_PLUGIN_DIR || path.join(__dirname, '..', '..'));
const S = require(path.join(P, 'tools', 'eci-secrets.js'));
const AWS = 'AKIA' + 'IOSFODNN7' + 'EXAMPLE';
const PASS = 'Summer' + '2024' + 'xQ!';
const scan = (dir, timeout = 120000) => spawnSync(process.execPath, [path.join(P, 'bin', 'eci-secret-scan'), dir], { encoding: 'utf8', timeout });
function dir(files) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-scanfp-')); for (const [f, b] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), b); } return d; }
const blocks = (text, file = 'r.md') => S.scanText(text, file).filter(h => h.level === 'block');

// ---------------------------------------------------------------- false-positive classes (must not block)
test('F01 values already masked as *** do not block, also inside JSON strings (pwd = ***\\")', () => {
  assert.strictEqual(blocks('pwd=***; Password = ***').length, 0);
  assert.strictEqual(blocks(JSON.stringify({ rows: [[8, 2269, 62, 'pwd = ***"'], [8, 2269, 300, 'Password = ***"']] }), 'a.json').length, 0);
  assert.strictEqual(blocks('connection uses `Password=***`.').length, 0);
});
test('F02 regex alternation in a search pattern does not block (Password=|pwd=)', () => {
  assert.strictEqual(blocks("Select-String -Pattern 'UID=sa|User ID=sa|Password=|pwd='").length, 0);
  assert.strictEqual(blocks('grep -E "AppSettings|Password=|pwd=`" src').length, 0);
});
test('F03 rule counters do not block (rule.conn_password=61|28)', () => {
  assert.strictEqual(blocks('rule.cert_check_off=6|6 rule.conn_password=61|28 rule.do_events=285|110').length, 0);
});
test('F04 code variables in suggested fixes do not block', () => {
  for (const line of ['Password = pwd', 'Password = pwd, Encrypt = true', 'var pwd = (await GetSecretAsync("db"));', 'var pwd = await secrets.GetAsync();',
    'PASSWORD = NULL', 'Password = dbPassword,', 'string pwd = userPwd;', 'Password = txtPassword.Text;', 'Change password: `Sql/AddOrUpdateLogin.sql:281`.'])
    assert.strictEqual(blocks(line).length, 0, `${line.length}-char line still blocks`);
});
test('F05 public advisory text in OSV output reports a warning, not a block', () => {
  const rec = { results: [{ packages: [{ vulnerabilities: [{ id: 'GHSA-xxxx-yyyy-zzzz', schema_version: '1.6.0', affected: [],
    summary: 'follow-redirects leaks custom headers', details: `PoC:\n\`\`\`\necho "DATABASE_PASSWORD=${PASS}" > secret.txt\nheaders: { 'X-API-Key': 'sk-test-${'a1b2c3'.repeat(2)}' }\n\`\`\`` }] }] }] };
  const d = dir({ 'security/out/osv-App-lock.json': JSON.stringify(rec, null, 1) });
  const r = scan(d);
  assert.strictEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /public advisory text/);
  assert.ok(!r.stdout.includes(PASS));
});
test('F06 a host:port before @ in a URL-confusion example does not block', () => {
  assert.strictEqual(blocks('Example crafted URL: `http://127.0.0.1:9100@127.0.0.1:9100/secret.js`').length, 0);
});

// ---------------------------------------------------------------- the same shapes with a real value still block
test('T01 near misses still block: unmasked values next to the false-positive shapes', () => {
  assert.ok(blocks(`pwd=${PASS}`).length, 'connection-string password');
  assert.ok(blocks(JSON.stringify({ rows: [[8, 1, 2, `pwd = ${PASS}"`]] }), 'a.json').length, 'password inside a JSON string');
  assert.ok(blocks(`Password=|${PASS}`).length === 0, 'alternation stays skipped');
  assert.ok(blocks('password = letmeinnow').length, 'a plain-word ini password');
  assert.ok(blocks(`rule.conn_password=${PASS}`).length, 'a value after a rule-like key');
  assert.ok(blocks(`postgres://app:${PASS}@db.internal:5432/orders`).length, 'URL password');
  assert.ok(blocks('postgres://app:93715@db.internal/orders').length, 'a numeric password after a user name');
});
test('T02 a secret outside the advisory text of an OSV file still blocks', () => {
  const rec = { results: [{ source: { path: `C:/src/app?key=${AWS}` }, packages: [{ vulnerabilities: [{ id: 'GHSA-xxxx-yyyy-zzzz', schema_version: '1.6.0', affected: [], details: 'text' }] }] }] };
  assert.strictEqual(scan(dir({ 'security/out/osv-App-lock.json': JSON.stringify(rec) })).status, 1);
});
test('T03 an advisory-looking secret in an ordinary report still blocks', () => {
  assert.strictEqual(scan(dir({ 'security/Finding-Deep-Dives.md': `PoC: echo "DATABASE_PASSWORD=${PASS}"` })).status, 1);
});

// ---------------------------------------------------------------- speed
test('P01 a 30 MB report folder (long base64 and token runs on one line) scans in well under a minute', { timeout: 120000 }, () => {
  const rnd = n => crypto.randomBytes(n);
  const html = '<html><body>' + Array.from({ length: 6 }, () => `<a data-src="${rnd(1.5e6).toString('base64')}"></a>`).join('')
    + `<p>${rnd(1e6).toString('base64url')}</p>` // 1.3 MB with no '/': made the percent-encoding pattern backtrack for minutes
    + `<p>${'a%41b%42c%43'.repeat(2e4)}${rnd(5e5).toString('hex')}</p><p>key ${AWS}</p></body></html>`;
  const csv = Array.from({ length: 2e5 }, (_, i) => `${i},src/mod${i}/File${i}.cs,${i % 97},rule.conn_password=${i}|${i % 7},pwd=***`).join('\n');
  const d = dir({ 'App-End-to-End-Analysis.html': html, 'code-analysis/out/findings.csv': csv });
  const t = Date.now(), r = scan(d, 110000), ms = Date.now() - t;
  assert.strictEqual(r.status, 1, 'the one key in the page is still found');
  assert.ok(ms < 60000, `scan took ${ms} ms`);
  assert.ok(!r.stdout.includes(AWS));
});
