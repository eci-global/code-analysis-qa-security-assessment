// The Operations and Security Explorer (tools/eci-explorer.js, bin/eci-build-explorer): data collected from a
// synthetic assessment, the pure search, missing stages hidden, the pitfalls found while building the one-off
// (fenced # lines, placeholders used twice, "<" in the embedded data), and the companion-page rule of
// eci-check-outputs. Run: node --test tests/explorer.test.js (from plugins/eci-analyze-app). No network.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const P = path.resolve(process.env.ECI_PLUGIN_DIR || path.join(__dirname, '..'));
const X = require(path.join(P, 'tools', 'eci-explorer.js'));

const put = (root, rel, text) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const FENCE = '```';
function fullApp() {
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-explorer-'));
  put(W, 'analysis/inputs.yaml', 'common:\n  product_name: sample-orders\n  app_name: Sample Orders\n  repo_web_url: https://someone@github.com/acme/orders.git\n  output_format: html\n');
  put(W, 'analysis/state.json', JSON.stringify({ commit: 'abc1234def5678', stages: { analysis: { status: 'done' } } }));
  put(W, 'analysis/source/runbook/sample-orders-Operations-Runbook.md', [
    '# Sample Orders: operations runbook', '', 'Who this is for: the support team.', '', '## Status summary', '', '| Status | Steps |', '|---|---|', '| From code | 4 |', '',
    '## 1. Deploy', '', 'Read this first.', '',
    '### OPS-1 Stop the service `[Verified]`', '', FENCE + 'powershell', 'Stop-Service orders', FENCE, '', '- **You should see:** Stopped.', '- **Source:** deploy/install.ps1:12', '',
    '#### OPS-2 Apply database scripts in a fixed order `[Needs site access]`', '', FENCE + 'powershell', '# One script per run, stop on the first error.', '# Tables, then Procedures. Undo with OPS-3.', 'sqlcmd -b -i 01.sql', FENCE, '', '- **If not:** restore with OPS-3. See V01 and V99.', '',
    '## 2. Rollback', '',
    '### OPS-3 Roll back a database change `[Needs site access]`', '', 'Restore the copy-only backup taken in OPS-2 to undo the database change.', '', '- **Source:** db/restore.sql:1', '',
    '### OPS-4 Check the log for errors', '', 'Read the log; count errors.', '',
    '## 3. Escalation', '', '| Tier | Owns |', '|---|---|', '| 1 | First response |', ''].join('\n'));
  put(W, 'analysis/source/runbook/sample-orders-Development-Runbook.md', '# Dev runbook\n\n## 1. Set up\n\n### DEV-1 Clone and build\n\n```\ngit clone x\n```\n');
  put(W, 'analysis/source/runbook/steps.csv', 'step_id,runbook,section,step,command,source,status,verified_on,notes,risk\n' +
    'OPS-1,Operations,1. Deploy,Stop the service,Stop-Service orders,deploy/install.ps1:12,Verified,2026-12-01,,low\n' +
    'OPS-2,Operations,1. Deploy,Apply database scripts,sqlcmd,db/01.sql:1,Needs site access,,,\n' +
    'OPS-3,Operations,2. Rollback,Roll back a database change,,db/restore.sql:1,Needs site access,,,critical\n' +
    'OPS-4,Operations,2. Rollback,Check the log,,app/log.cs:3,From code,,,\n' +
    'OPS-5,Operations,4. Jobs,Rerun the nightly export,node export.js,jobs/export.js:9,From code,,only in the register,\n' +
    'DEV-1,Development,1. Set up,Clone and build,git clone x,README.md:1,From code,,,\n');
  put(W, 'analysis/security/data/findings.json', JSON.stringify({ findings: [
    { id: 'V01', severity: 'Critical', verified: 'Confirmed', area: 'Secrets', title: 'The sa password is committed in config </script><b>', detail: 'Database passwords, including the sa admin password, sit in Web.config:8. Fix with OPS-3.', fix_now: 'Rotate it.', evidence: [{ path: 'src/Web.config', line: '8-14', note: 'masked' }], owasp: ['A07'], cwe: ['CWE-798'] },
    { id: 'V02', severity: 'High', verified: 'Likely', area: 'Input', title: 'SQL built from input', detail: 'Query concatenated.', evidence: ['src/orders.js:5 concatenated query'] },
    { id: 'V03', severity: 'Low', verified: 'Confirmed', title: 'Fixed already', status: 'fixed', evidence: ['a.js:1'] }] }));
  put(W, 'analysis/security/data/score.json', JSON.stringify({ overall: 39, grade: 'F', word: 'Poor', areas: [{ area: 'Secrets', score: 0, weight: 15 }] }));
  put(W, 'analysis/security/Sample-Orders-Security-Assessment.md', '# Sample Orders: security assessment\n\n## 1. Summary\n\nV01 is the worst finding; OPS-3 undoes a bad change. V99 is not a finding here.\n\n## 2. Network\n\nSQL Server is reachable on 1433 from the app hosts.\n');
  put(W, 'analysis/security/_security-brief.md', '# brief, never shown\n');
  put(W, 'analysis/suggestions/suggestions.json', JSON.stringify([{ id: 'SG-SEC-001', area: 'SEC', title: 'Fix V01: rotate the sa password', priority: 'Now', impact: 'High', effort: 'S', problem: 'V01', suggestion: 'Rotate and vault it.', benefit: 'b', evidence: ['src/Web.config:8'], acceptance: ['no password in config'], related: ['V01'] }]));
  put(W, 'analysis/integrations/out/integrations.csv', 'id,name,partner,category,direction,protocol,risk_band,risk_score,failure_impact,component\nINT-01,Payments API,PayCo,payments,outbound,REST,High,15,payments stop,API\n');
  return W;
}
const W = fullApp();
const D = X.collect(W, { built: '2026-12-23' });
const IDX = X.buildIndex(D);
const first = q => (X.search(IDX, q)[0] || {}).id;

test('EX01 app name, commit and repository come from inputs.yaml and state.json; credentials and .git dropped', () => {
  assert.strictEqual(D.meta.app, 'Sample Orders');
  assert.strictEqual(D.meta.commit, 'abc1234def5678');
  assert.strictEqual(D.meta.repo, 'https://github.com/acme/orders');
  const v1 = D.findings.find(f => f.id === 'V01');
  assert.match(v1.evidence[0].url, /^https:\/\/github\.com\/acme\/orders\/blob\/abc1234def5678\/src\/Web\.config#L8-L14$/);
  assert.strictEqual(D.findings.find(f => f.id === 'V02').evidence[0].path, 'src/orders.js');
  assert.ok(!D.findings.some(f => f.id === 'V03'), 'a fixed finding is left out');
});

test('EX02 every runbook step has a body; # comments inside a code fence are not headings', () => {
  assert.deepStrictEqual(D.steps.map(s => s.id).sort(), ['DEV-1', 'OPS-1', 'OPS-2', 'OPS-3', 'OPS-4', 'OPS-5']);
  for (const s of D.steps) assert.ok(s.text && s.html.replace(/<[^>]+>/g, '').trim(), s.id + ' has no body');
  const ops2 = D.steps.find(s => s.id === 'OPS-2');
  assert.match(ops2.text, /One script per run/); assert.match(ops2.text, /sqlcmd -b/);
  assert.strictEqual(D.steps.find(s => s.id === 'OPS-5').text.includes('node export.js'), true, 'a step only in steps.csv gets its command');
  assert.strictEqual(ops2.status, 'Needs site access');
  assert.deepStrictEqual(D.runbooks, ['Operations', 'Development'], 'one tab per runbook');
  assert.ok(!D.sections.some(s => /status summary/i.test(s.title)), 'the status summary goes to the preface');
  assert.ok(D.sections.some(s => s.title === '3. Escalation' && s.count === 0), 'prose sections are kept');
});

test('EX03 search ranks the expected item first (AND, ids, phrases, short forms, filters)', () => {
  assert.strictEqual(first('roll back database'), 'OPS-3');
  assert.strictEqual(first('rollback db'), 'OPS-3');
  assert.strictEqual(first('sa password'), 'V01');
  assert.strictEqual(first('"sa admin password"'), 'V01');
  assert.strictEqual(first('V02'), 'V02');
  assert.strictEqual(first('INT-01'), 'INT-01');
  assert.deepStrictEqual(X.search(IDX, 'sev:high').map(r => r.id), ['V02']);
  assert.deepStrictEqual(X.search(IDX, 'database zzqqnotaword'), [], 'every term must match');
  assert.ok(X.search(IDX, 'type:step status:site').every(r => r.type === 'step' && /site/i.test(r.meta)));
  assert.ok(X.search(IDX, 'wave:now').some(r => r.id === 'SG-SEC-001'));
  assert.deepStrictEqual(X.parseQ('the rollback db').terms, ['roll back', 'database']);
  assert.deepStrictEqual(X.search(IDX, ''), []);
});

test('EX04 ids become links only when they exist in the Explorer', () => {
  const doc = D.docs.find(d => /security-assessment/.test(d.id));
  assert.match(doc.html, /<a class="idref" href="#ref=V01" data-ref="V01">V01<\/a>/);
  assert.match(doc.html, /<a class="idref" href="#ref=OPS-3"/);
  assert.doesNotMatch(doc.html, /data-ref="V99"/);
  const pres = D.steps.find(s => s.id === 'OPS-2').html.match(/<pre[\s\S]*?<\/pre>/g) || [];
  assert.ok(pres.length && pres.some(p => p.includes('OPS-3')) && pres.every(p => !p.includes('idref')), 'no links inside code');
});

test('EX05 documents: Stage S markdown only, _*.md skipped, titles from the first heading', () => {
  assert.deepStrictEqual(D.docs.map(d => d.title), ['Sample Orders: security assessment']);
  assert.ok(D.docs[0].chunks.length >= 2, 'one search entry per h2');
});

test('EX06 riskiest operations: explicit list, then the risk column, then estimated from the text', () => {
  assert.deepStrictEqual(D.risky, ['OPS-3']); assert.strictEqual(D.meta.riskySource, 'risk column');
  const steps = [{ id: 'OPS-1', title: 'List the sites', body: '' }, { id: 'OPS-2', title: 'Roll back a database change', body: '' }, { id: 'OPS-3', title: 'Restore the database without the bad rows', body: 'OPS-2' }];
  assert.deepStrictEqual(X.riskiest(steps, [], ['OPS-1']).ids, ['OPS-1']);
  const est = X.riskiest(steps, [], null); assert.strictEqual(est.source, 'estimated'); assert.ok(!est.ids.includes('OPS-1')); assert.ok(est.ids.includes('OPS-2'));
});

test('EX07 the page: placeholders all replaced, "<" escaped in the data, the script parses, nothing app-specific', () => {
  const html = X.render(D, { logo: 'data:image/png;base64,AAAA', logoDark: 'data:image/png;base64,BBBB' });
  assert.doesNotMatch(html, /__(LOGO|LOGO_DARK|DATA|APP|SEARCH)__/);
  assert.ok(html.split('data:image/png;base64,BBBB').length - 1 >= 1, 'dark logo used by the theme switch');
  const blob = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1];
  assert.doesNotMatch(blob, /<\/script/i);
  assert.strictEqual(JSON.parse(blob).findings[0].title, 'The sa password is committed in config </script><b>');
  const code = html.match(/<script>\n([\s\S]*?)<\/script>\s*<\/body>/)[1];
  assert.doesNotThrow(() => new vm.Script(code), 'page script must parse');
  assert.match(code, /function search\(IDX, q, facet\)/, 'the tested search is the one in the page');
  assert.match(html, /<title>Sample Orders · Operations and Security Explorer<\/title>/);
  for (const f of ['tools/eci-explorer.js', 'tools/eci-explorer.tpl', 'bin/eci-build-explorer'])
    assert.doesNotMatch(fs.readFileSync(path.join(P, f), 'utf8'), /GlobalWarranty|global-warranty|55294639/i, f + ' must not hard-code an app');
});

test('EX08 missing stages: a Stage A only folder builds, with the empty views hidden', () => {
  const A = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-explorer-a-'));
  put(A, 'analysis/inputs.yaml', 'common:\n  product_name: tiny\n');
  put(A, 'analysis/01-Architecture.md', '# Tiny: architecture\n\n## Layers\n\nOne layer, one database, nothing else to say here.\n');
  const d = X.collect(A, {});
  assert.deepStrictEqual(d.has, { runbook: false, security: false, sugg: false, integ: false, docs: true, score: false });
  assert.strictEqual(d.docs[0].group, 'Analysis');
  const html = X.render(d, {}); assert.doesNotThrow(() => new vm.Script(html.match(/<script>\n([\s\S]*?)<\/script>\s*<\/body>/)[1]));
  const E = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-explorer-e-')); put(E, 'analysis/inputs.yaml', 'common:\n  product_name: empty\n');
  const r = spawnSync(process.execPath, [path.join(P, 'bin', 'eci-build-explorer'), E], { encoding: 'utf8' });
  assert.strictEqual(r.status, 2, 'nothing to show exits 2');
});

test('EX09 the CLI writes the default file, prints counts and scans it', () => {
  const r = spawnSync(process.execPath, [path.join(P, 'bin', 'eci-build-explorer'), W], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const out = path.join(W, 'analysis', 'explorer', 'Sample-Orders-Operations-and-Security-Explorer.html');
  assert.ok(fs.existsSync(out));
  assert.match(r.stdout, /6 runbook steps in \d+ sections \(Operations, Development\)/);
  assert.match(r.stdout, /2 findings, score 39/);
  assert.match(r.stdout, /OK {4}secret scan/);
});

test('EX10 eci-check-outputs: the Explorer and the runbook page do not count against the one master HTML', () => {
  const C = fs.mkdtempSync(path.join(os.tmpdir(), 'eci-explorer-co-'));
  put(C, 'analysis/inputs.yaml', 'common:\n  product_name: co\n  output_format: html\n');
  put(C, 'analysis/Co-End-to-End-Analysis.html', '<!DOCTYPE html><title>m</title>');
  put(C, 'analysis/explorer/Co-Operations-and-Security-Explorer.html', '<!DOCTYPE html><title>x</title>');
  put(C, 'analysis/runbook/Co-Operations-Runbook.html', '<!DOCTYPE html><title>r</title>');
  const run = () => spawnSync(process.execPath, [path.join(P, 'bin', 'eci-check-outputs'), C], { encoding: 'utf8' }).stdout;
  assert.match(run(), /PASS {2}Exactly one HTML file, the master \(runbook page and Explorer aside\)/);
  put(C, 'analysis/explorer/notes.html', '<!DOCTYPE html><title>stray</title>');
  assert.match(run(), /FAIL {2}Exactly one HTML file/);
  fs.unlinkSync(path.join(C, 'analysis/explorer/notes.html'));
  put(C, 'analysis/inputs.yaml', 'common:\n  product_name: co\n  output_format: md\n');
  fs.unlinkSync(path.join(C, 'analysis/Co-End-to-End-Analysis.html'));
  assert.match(run(), /PASS {2}No HTML in markdown-only mode \(companion pages aside\)/);
});
