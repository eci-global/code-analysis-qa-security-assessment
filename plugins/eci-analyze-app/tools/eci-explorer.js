// eci-explorer — the interactive "Operations and Security Explorer": one offline HTML file that puts the runbooks,
// the Stage S findings and documents, the suggestions and the integrations of one assessed app side by side, with a
// global search (Ctrl K or /), filters, drawers, cross-links between ids (V04, OPS-35, SG-SEC-001, INT-10), a
// checklist kept in the browser only, deep links (#view=…, #ref=…) and light and dark modes.
//
// collect(workDir) reads what the assessment already wrote (nothing is hard-coded per app):
//   app name, commit and repository URL   analysis/inputs.yaml (common.app_name, product_name, repo_web_url or
//                                         repo_url) and analysis/state.json (commit)
//   runbooks                              runbook/steps.csv (or source/runbook/) and the runbook markdown files
//                                         (*-Operations-Runbook.md, *-Development-Runbook.md) under source/runbook/
//                                         or runbook/; one tab per runbook
//   riskiest operations                   state.json explorer.riskiest, else the steps.csv "risk" column or the
//                                         step's **Risk:** bullet (critical, high), else estimated from the runbook
//                                         text (risky verbs in the title, mentions by other steps and findings)
//   findings and score                    security/data/findings.json, security/data/score.json
//   documents                             the Stage S markdown (security/*.md or source/security/*.md, not _*.md);
//                                         the Stage A parts (master.json documents, else NN-*.md) when asked or
//                                         when there is no Stage S
//   suggestions                           suggestions/suggestions.json
//   integrations                          integrations/out/integrations.csv
// Whatever is missing is left out: its tab, its overview card and its search type are hidden.
// render(data, {logo, logoDark}) returns the HTML. Pure: data in, HTML out. The search (norm, parseQ, buildIndex,
// search) is plain functions shared by the page and the tests.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./eci-lib.js');
const RB = require('./eci-runbook-view.js');

// ---------- search: pure, injected into the page as source, unit-tested in Node ----------
const STOP = 'a an and are as at be by for from how i in is it of on or the to was what when where which who why with do does my can'.split(' ');
const SYN = { pw: 'password', pwd: 'password', passwd: 'password', db: 'database', sql: 'database', creds: 'credential', cred: 'credential', rollback: 'roll back', dr: 'disaster', cc: 'card', pan: 'card', cvv: 'card', cert: 'certificate', certs: 'certificate', config: 'configuration', svc: 'service', auth: 'authentication' };
function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); }
function parseQ(q) {
  const phrases = [], filters = {};
  q = String(q || '').replace(/"([^"]+)"/g, function (m, p) { phrases.push(norm(p)); return ' '; });
  q = q.replace(/\b(type|sev|status|wave):(\S+)/gi, function (m, k, v) { filters[k.toLowerCase()] = v.toLowerCase(); return ' '; });
  const terms = norm(q).split(/[^a-z0-9.\-_§]+/).map(function (t) { return t.replace(/^[.\-_]+|[.\-_]+$/g, ''); })
    .filter(function (t) { return t && STOP_SET.has(t) === false; }).map(function (t) { return SYN[t] || t; });
  return { phrases: phrases, filters: filters, terms: terms };
}
const STOP_SET = new Set(STOP);
// One entry per runbook step, runbook section, finding, suggestion, integration and document section (h2 or h3).
function buildIndex(D) {
  const strip = function (h) { return String(h || '').replace(/<[^>]+>/g, ' '); };
  const secOf = {}; (D.sections || []).forEach(function (s) { secOf[s.n] = s; });
  const stShort = function (s) { return /site/i.test(s) ? 'site' : /from code/i.test(s) ? 'code' : /fail/i.test(s) ? 'failed' : /correct|fixed/i.test(s) ? 'corrected' : 'verified'; };
  const X = [];
  (D.steps || []).forEach(function (s) { X.push({ type: 'step', id: s.id, title: s.title, text: s.text, meta: s.status + ' · ' + ((secOf[s.section] || {}).title || ''), tags: 'status:' + stShort(s.status), key: s.id }); });
  (D.sections || []).forEach(function (s) { X.push({ type: 'section', id: '§' + s.n, title: s.title, text: s.text, meta: (s.rb ? s.rb + ' runbook · ' : '') + s.count + ' steps', key: s.n }); });
  (D.findings || []).forEach(function (f) { X.push({ type: 'finding', id: f.id, title: f.title, text: strip([f.area, f.term, f.detail, f.exploit, f.fix, (f.owasp || []).join(' '), (f.cwe || []).join(' ')].join(' ')), meta: [f.severity, f.verified, f.area].filter(Boolean).join(' · '), tags: 'sev:' + norm(f.severity), key: f.id }); });
  (D.sugg || []).forEach(function (s) { X.push({ type: 'sugg', id: s.id, title: s.title, text: strip(s.problem + ' ' + s.suggestion), meta: [s.priority, s.area, s.impact && s.impact + ' impact'].filter(Boolean).join(' · '), tags: 'wave:' + norm(s.priority), key: s.id }); });
  (D.integ || []).forEach(function (i) { X.push({ type: 'integ', id: i.id, title: i.name, text: [i.partner, i.category, i.protocol, i.impact].join(' '), meta: [i.direction, i.band].filter(Boolean).join(' · '), key: i.id }); });
  (D.docs || []).forEach(function (d) { (d.chunks || []).forEach(function (c) { X.push({ type: 'doc', id: d.title, title: c.h, text: c.t, meta: d.title, key: { doc: d.id, a: c.a } }); }); });
  X.forEach(function (r) { r._id = norm(r.id); r._ti = norm(r.title); r._tx = norm(r.text); r._tg = r.tags || ''; });
  return X;
}
// Ranking: exact id, then id prefix; a whole word in the title, then any match in the title; then counts in the
// body; a bonus when the words appear together; every term must match (AND); "phrases" and type: sev: status: wave:.
function search(IDX, q, facet) {
  const P = parseQ(q), phrases = P.phrases, filters = P.filters, terms = P.terms;
  if (!terms.length && !phrases.length && !Object.keys(filters).length) return [];
  const tmap = { finding: 'finding', findings: 'finding', security: 'finding', step: 'step', steps: 'step', runbook: 'step', doc: 'doc', docs: 'doc', document: 'doc', suggestion: 'sugg', suggestions: 'sugg', sugg: 'sugg', integration: 'integ', integrations: 'integ', integ: 'integ', section: 'section' };
  const want = facet || tmap[filters.type] || '';
  const res = [];
  for (const r of IDX) {
    if (want && r.type !== want) continue;
    if (filters.sev && r._tg !== 'sev:' + filters.sev) continue;
    if (filters.status && r._tg.indexOf('status:' + filters.status) !== 0) continue;
    if (filters.wave && r._tg !== 'wave:' + filters.wave) continue;
    let sc = 0, ok = true;
    for (const p of phrases) { const i = (r._ti.indexOf(p) >= 0 ? 3 : 0) + (r._tx.indexOf(p) >= 0 ? 1 : 0); if (!i) { ok = false; break; } sc += 6 * i; }
    if (!ok) continue;
    for (const t of terms) {
      let s = 0;
      if (r._id === t) s += 60; else if (r._id.indexOf(t) === 0) s += 25;
      const tre = new RegExp('(^|[^a-z0-9])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (tre.test(r._ti)) s += 12; else if (r._ti.indexOf(t) >= 0) s += 6;
      const m = r._tx.split(t).length - 1;
      if (m) { s += Math.min(8, 2 + Math.log2(1 + m) * 2); if (tre.test(r._tx)) s += 1; }
      if (!s && t.length > 4) { const st = t.slice(0, t.length - 2); if (r._ti.indexOf(st) >= 0) s += 4; else if (r._tx.indexOf(st) >= 0) s += 1.5; }
      if (!s) { ok = false; break; }
      sc += s;
    }
    if (!ok) continue;
    if (terms.length > 1 && (r._tx.indexOf(terms.join(' ')) >= 0 || r._ti.indexOf(terms.join(' ')) >= 0)) sc += 10;
    sc *= r.type === 'finding' || r.type === 'step' ? 1.15 : r.type === 'doc' ? 0.9 : 1;
    res.push([sc, r]);
  }
  res.sort(function (a, b) { return b[0] - a[0]; });
  return res.slice(0, 80).map(function (x) { return x[1]; });
}
const SEARCH_SRC = `const STOP_SET=new Set(${JSON.stringify(STOP)}),SYN=${JSON.stringify(SYN)};\n${norm}\n${parseQ}\n${buildIndex}\n${search}\n`;

// ---------- small readers ----------
function csv(s) {
  const rows = []; let r = [], f = '', q = false; s = String(s || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) { const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); rows.push(r); r = []; f = ''; } else f += c; }
  if (f || r.length) { r.push(f.replace(/\r$/, '')); rows.push(r); }
  const h = (rows.shift() || []).map(k => k.trim());
  return { head: h, rows: rows.filter(x => x.length > 1 || (x[0] || '').trim()), objs: rows.filter(x => x.length > 1).map(x => Object.fromEntries(h.map((k, i) => [k, x[i] || '']))) };
}
const rj = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const list = v => Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split(/\s*[;,]\s*/).filter(Boolean);
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
// A web URL safe to print: http(s) only, no user or password in it, no trailing .git.
function webUrl(u) {
  u = String(u || '').trim(); if (!/^https?:\/\//i.test(u)) return '';
  return u.replace(/^(https?:\/\/)[^/@]*@/i, '$1').replace(/\.git$/i, '').replace(/\/$/, '');
}
const fileSafe = s => String(s || 'App').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'App';

// ---------- id cross-links: only ids that exist in this Explorer, outside tags and existing links ----------
const ID_RE = /\b(SG-[A-Z0-9]+-\d{3}|(?:OPS|DEV)-\d{1,4}|INT-\d{2,3}|V\d{2,3})\b/g;
const idLinker = known => html => String(html).split(/(<a\b[^>]*>[\s\S]*?<\/a>|<pre\b[\s\S]*?<\/pre>|<[^>]+>)/).map(p => p.startsWith('<') ? p
  : p.replace(ID_RE, m => known.has(m) ? `<a class="idref" href="#ref=${m}" data-ref="${m}">${m}</a>` : m)).join('');

// ---------- runbooks ----------
const SKIP_SEC = /^(on this page|contents|table of contents|status summary|summary of statuses)$/i;
function findRunbooks(A) {
  const out = []; const seen = new Set();
  for (const dir of ['source/runbook', 'runbook']) {
    const d = path.join(A, dir); if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d).sort()) {
      if (!/\.md$/i.test(f) || /^_/.test(f) || !/runbook/i.test(f)) continue;
      const name = /develop/i.test(f) ? 'Development' : /operat|maint/i.test(f) ? 'Operations' : 'Runbook';
      if (seen.has(name)) continue; seen.add(name); out.push({ name, file: path.join(dir, f).replace(/\\/g, '/') });
    }
  }
  return out;
}
function runbookData(A, md, known) {
  const sf = ['runbook/steps.csv', 'source/runbook/steps.csv'].find(f => fs.existsSync(path.join(A, f)));
  const C = sf ? csv(fs.readFileSync(path.join(A, sf), 'utf8')) : { head: [], objs: [] };
  const byCsv = {}; for (const o of C.objs) if (o.step_id) byCsv[o.step_id.trim()] = o;
  const docs = findRunbooks(A);
  if (!docs.length && !C.objs.length) return null;
  const order = ['Operations', 'Development', 'Runbook'];
  docs.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  const sections = [], steps = [], preface = {}, seen = new Set(); let n = 0;
  for (const doc of docs) {
    const P = RB.parseMd(fs.readFileSync(path.join(A, doc.file), 'utf8'));
    const pre = [...P.preface]; let started = false;
    for (const sec of P.sections) {
      const hasSteps = sec.items.some(i => i.step);
      if (!started && !hasSteps && SKIP_SEC.test(sec.title.trim())) { pre.push('## ' + sec.title, ...sec.intro, ...sec.items.flatMap(i => ['### ' + i.sub, ...i.lines])); continue; }
      started = true; n++;
      const S = { n, rb: doc.name, title: sec.title, md: [...sec.intro], count: 0, file: doc.file };
      for (const it of sec.items) {
        if (it.sub !== undefined) { S.md.push('', '### ' + it.sub, ...it.lines); continue; }
        const id = it.step.id; if (seen.has(id)) continue; seen.add(id);
        const c = byCsv[id] || {};
        const tag = (it.step.heading.match(/`?\[([^\]]+)\]`?\s*$/) || [])[1] || '';
        const parts = RB.parseStep(it.step.lines);
        let body = it.step.lines.join('\n').trim();
        if (!/```|~~~/.test(body) && c.command) body = '```\n' + c.command.replace(/ ; /g, '\n') + '\n```\n\n' + body;
        if (!body.trim()) body = [c.notes, c.source && '- **Source:** ' + c.source].filter(Boolean).join('\n\n');
        steps.push({ id, rb: doc.name, title: it.step.heading.replace(/^[`*]*(?:DEV|OPS)-\d+[`*]*\s*/, '').replace(/\s*`?\[[^\]]+\]`?\s*$/, '').replace(/`/g, '').trim() || c.step || id,
          section: n, status: RB.statusOf(c.status || tag), risk: String(c.risk || parts.risk || '').trim().split(/[\s.,:;-]/)[0].toLowerCase(), body, file: doc.file });
        S.count++;
      }
      sections.push(S);
    }
    preface[doc.name] = pre.join('\n').replace(/^#\s.*$/m, '').replace(/^!\[.*$/gm, '').trim();
  }
  // steps only in steps.csv (no markdown, or not written up): grouped under their CSV section
  for (const o of C.objs) {
    const id = (o.step_id || '').trim(); if (!id || seen.has(id)) continue; seen.add(id);
    const rb = o.runbook || (/^DEV-/.test(id) ? 'Development' : 'Operations');
    let S = sections.find(s => s.rb === rb && s.title === (o.section || 'Other steps'));
    if (!S) { S = { n: ++n, rb, title: o.section || 'Other steps', md: [], count: 0 }; sections.push(S); }
    const body = [o.command && '```\n' + o.command.replace(/ ; /g, '\n') + '\n```', o.notes, o.source && '- **Source:** ' + o.source].filter(Boolean).join('\n\n') || o.step || id;
    steps.push({ id, rb, title: o.step || id, section: S.n, status: RB.statusOf(o.status), risk: String(o.risk || '').trim().toLowerCase(), body }); S.count++;
  }
  steps.forEach(s => known.add(s.id));
  return { sections, steps, preface, csvFile: sf || '', docs: docs.map(d => d.file), render: () => {
    for (const s of steps) { s.html = md(s.body, s.id.toLowerCase() + '-'); s.text = strip(s.html); delete s.body; delete s.file; }
    for (const s of sections) { s.html = md(s.md.join('\n'), 'sec' + s.n + '-'); s.text = strip(s.html).slice(0, 4000); delete s.md; delete s.file; }
    for (const k of Object.keys(preface)) preface[k] = preface[k] ? md(preface[k], 'pre-' + L.slug(k) + '-') : '';
  } };
}
// Top five risky steps: explicit list, else critical/high risk, else estimated from the runbook text.
const RISKY_WORDS = [[/\broll ?back\b|\brestore\b|\bfail ?over\b|\brecover/i, 6], [/\bdrop\b|\bdelete\b|\btruncate\b|\bpurge\b|\bwipe\b|\bremove\b/i, 5],
  [/\bdatabase\b|\bschema\b|\bscripts?\b|\bmigrat/i, 3], [/\bpayment|\bpay\b|\btwice\b|\bduplicate|\bbank\b|\bcard\b/i, 4],
  [/\brotate\b|\bkeys?\b|\bpassword|\bcertificate|\bdisable\b|\bsecret/i, 4], [/(?<!non-)\bproduction\b|(?<!non-)\bprod\b|\bupgrade\b|\bdeploy/i, 2], [/\bnever\b|\bwithout\b|\balone\b|\bonce\b|\bin order\b|\bfixed order\b/i, 3],
  [/^(test|check|list|review|record|find|confirm|verify|count|read|watch|monitor|look)\b/i, -5]];
function riskiest(steps, findings, explicit) {
  const ids = new Set(steps.map(s => s.id));
  if (Array.isArray(explicit) && explicit.length) return { ids: explicit.filter(i => ids.has(i)).slice(0, 8), source: 'state.json explorer.riskiest' };
  const rank = { critical: 2, high: 1 };
  const marked = steps.filter(s => rank[s.risk]);
  const inbound = {}; const critF = new Set((findings || []).filter(f => /^(critical|high)$/i.test(f.severity)).map(f => f.id));
  for (const s of steps) for (const m of new Set((s.body || s.text || '').match(ID_RE) || [])) if (m !== s.id) inbound[m] = (inbound[m] || 0) + 1;
  if (marked.length) return { ids: marked.sort((a, b) => rank[b.risk] - rank[a.risk] || (inbound[b.id] || 0) - (inbound[a.id] || 0)).slice(0, 5).map(s => s.id), source: 'risk column' };
  const score = s => { let v = 0; for (const [re, w] of RISKY_WORDS) if (re.test(s.title)) v += w;
    const f = new Set(((s.body || '').match(ID_RE) || []).filter(m => critF.has(m))).size;
    return v + Math.min(6, 1.5 * (inbound[s.id] || 0)) + Math.min(4, 2 * f) + (/site/i.test(s.status) ? 0.5 : 0); };
  const sc = steps.map(s => [score(s), s]).filter(x => x[0] >= 6).sort((a, b) => b[0] - a[0]);
  return { ids: sc.slice(0, 5).map(x => x[1].id), source: 'estimated' };
}

// ---------- documents ----------
const DOC_ORDER = ['security-assessment', 'finding-deep-dives', 'network', 'static-keys', 'remediation-sizing', 'shared-security', 'security-score', 'files-by-finding'];
function findDocs(A, inp, opts) {
  const firstH1 = t => ((t.match(/^#\s+(.+)$/m) || [])[1] || '').replace(/[`*]/g, '').trim();
  const out = []; const seen = new Set();
  const add = (rel, group) => { const f = path.join(A, rel); const k = path.resolve(f).toLowerCase(); if (seen.has(k) || !fs.existsSync(f)) return; seen.add(k);
    const t = fs.readFileSync(f, 'utf8'); const base = path.basename(rel, '.md');
    const short = base.replace(new RegExp('^(' + [inp.app, inp.product].filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')[-_ ]*', 'i'), '');
    out.push({ id: L.slug(short || base), title: firstH1(t) || short.replace(/[-_]+/g, ' '), file: rel.replace(/\\/g, '/'), group, md: t }); };
  for (const dir of ['security', 'source/security']) {
    const d = path.join(A, dir); if (!fs.existsSync(d)) continue;
    const fsx = fs.readdirSync(d).filter(f => /\.md$/i.test(f) && !/^_/.test(f));
    const key = f => { const s = L.slug(f); const i = DOC_ORDER.findIndex(k => s.includes(k)); return i < 0 ? 99 : i; };
    fsx.sort((a, b) => key(a) - key(b) || a.localeCompare(b)).forEach(f => add(path.join(dir, f), 'Security'));
  }
  if (opts.parts || !out.length) {
    const m = rj(path.join(A, 'master.json'));
    if (m && Array.isArray(m.documents)) { const base = path.resolve(A, m.base_dir || '.');
      for (const d of m.documents) if (d && d.file && /\.md$/i.test(d.file)) add(path.relative(A, path.resolve(base, d.file)), 'Analysis'); }
    else for (const dir of ['source', '.']) { const d = path.join(A, dir); if (!fs.existsSync(d)) continue;
      fs.readdirSync(d).filter(f => /^\d{2}[a-z]?-.*\.md$/i.test(f)).sort().forEach(f => add(path.join(dir, f), 'Analysis')); }
  }
  const ids = new Set(); for (const d of out) { let id = d.id || 'doc', k = 2; while (ids.has(id)) id = d.id + '-' + k++; d.id = id; ids.add(id); }
  return out;
}

let md = s => s; // set by collect(): markdown -> HTML with path:line and id links
function collect(workDir, opts = {}) {
  const W = path.resolve(workDir), A = path.join(W, 'analysis');
  if (!fs.existsSync(A)) throw new Error('no analysis/ folder in ' + W);
  const inputs = L.readInputs(W); const common = inputs.common || {};
  const state = rj(path.join(A, 'state.json')) || {}; const master = rj(path.join(A, 'master.json')) || {};
  const app = String(common.app_name || master.app_name || common.product_name || master.product || path.basename(W)).trim();
  const product = String(common.product_name || master.product || app).trim();
  const commit = String(state.commit || master.commit || '').trim();
  const repo = webUrl(common.repo_web_url) || webUrl(common.repo_url) || webUrl(master.repo_web_url);
  const linker = L.lineLinker(repo, commit);
  const known = new Set(); const sources = [];
  const lnk = h => /^https?:/i.test(h) ? h : /^#/.test(h) ? '#' : '#';
  let idl = s => s;
  md = (src, prefix) => L.md2html(String(src || ''), { idPrefix: prefix, post: h => idl(linker(h)), link: lnk, image: () => '' }).html;
  const txt = s => idl(linker(L.esc(s || '')));

  // findings and score
  let findings = [], score = null;
  const fj = rj(path.join(A, 'security/data/findings.json'));
  if (fj) { sources.push('security/data/findings.json');
    findings = (Array.isArray(fj) ? fj : fj.findings || []).filter(f => f && f.id && !/^(fixed|closed|rejected)$/i.test(f.status || '')).map(f => ({ ...f, id: String(f.id) }));
    findings.forEach(f => known.add(f.id)); }
  const sj = rj(path.join(A, 'security/data/score.json'));
  if (sj && sj.overall != null) { sources.push('security/data/score.json'); score = { overall: Math.round(+sj.overall), grade: sj.grade || '', word: sj.word || '', areas: (sj.areas || []).map(a => ({ area: a.area || a.name || a.id, score: Math.round(+a.score || 0), weight: a.weight })) }; }
  // suggestions and integrations
  const sgj = rj(path.join(A, 'suggestions/suggestions.json'));
  const sgl = sgj ? (Array.isArray(sgj) ? sgj : sgj.suggestions || []).filter(s => s && s.id && !/^(rejected|done)/i.test(s.status || '')) : [];
  if (sgj) { sources.push('suggestions/suggestions.json'); sgl.forEach(s => known.add(String(s.id))); }
  const icsv = path.join(A, 'integrations/out/integrations.csv');
  const integRows = fs.existsSync(icsv) ? csv(fs.readFileSync(icsv, 'utf8')).objs.filter(r => r.id) : [];
  if (integRows.length) { sources.push('integrations/out/integrations.csv'); integRows.forEach(r => known.add(r.id)); }
  // runbooks
  const rbd = runbookData(A, md, known);
  if (rbd) sources.push(...[rbd.csvFile, ...rbd.docs].filter(Boolean));
  idl = idLinker(known);
  const risky = rbd ? riskiest(rbd.steps, findings, (state.explorer || {}).riskiest) : { ids: [], source: '' };
  if (rbd) rbd.render();

  const evid = e => {
    if (typeof e === 'string') { const m = e.match(/^\s*([^\s:]+\.[A-Za-z0-9]{1,8}):(\d+)(?:[-–](\d+))?\s*(.*)$/); return m ? { path: m[1], line: m[3] ? m[2] + '-' + m[3] : m[2], note: m[4] } : { path: '', line: '', note: e }; }
    const p = String(e.path || e.file || ''), ln = String(e.line ?? e.start_line ?? '');
    return { path: p, line: ln, note: String(e.note || e.what || '') }; };
  const F = findings.map(f => ({
    id: f.id, severity: f.severity || '', verified: f.verified || f.confidence || '', area: f.area || '', size: f.size || '', title: f.title || f.id, term: f.term || '',
    detail: txt(f.detail || f.description), exploit: txt(f.exploit), fix: txt(f.fix_now || f.fix), prevent: txt(f.prevent), network: txt(f.network),
    owasp: list(f.owasp), cwe: list(f.cwe), compliance: list(f.compliance), cia: list(f.cia), wave: f.wave || '',
    evidence: [].concat(f.evidence || f.locations || []).map(evid).map(e => { const a = (e.line.match(/\d+/) || [])[0], b = (e.line.match(/[-–](\d+)/) || [])[1];
      return { ...e, url: e.path && a && repo && commit ? L.lineUrl(repo, commit, e.path, a, b) : '' }; }),
    files: (f.all_files || []).length,
  }));
  const S = sgl.map(s => ({ id: String(s.id), area: s.area || '', title: s.title || s.id, priority: s.priority || s.wave || '', impact: s.impact || '', effort: s.effort || '', owner: s.owner_role || s.owner || '', confidence: s.confidence || '',
    quick: s.quick_win === true || (/^(high|medium)$/i.test(s.impact) && /^s$/i.test(s.effort)),
    problem: txt(s.problem), suggestion: txt(s.suggestion), benefit: txt(s.benefit), evidence: list(s.evidence).map(txt), acceptance: list(s.acceptance).map(x => L.esc(x)),
    related: list(s.related).map(String), depends: list(s.depends_on).map(String), epic: (s.jira || {}).epic || '' }));
  const I = integRows.map(r => ({ id: r.id, name: r.name || r.id, partner: r.partner || '', category: r.category || '', direction: r.direction || '', protocol: r.protocol || '', band: r.risk_band || '', score: r.risk_score || '', impact: r.failure_impact || '', component: r.component || '' }));
  // documents
  const docs = findDocs(A, { app, product }, opts).map(d => {
    const html = L.md2html(d.md.replace(/^!\[.*$/gm, ''), { idPrefix: d.id + '-', post: h => idl(linker(h)), link: lnk, image: () => '' });
    const chunks = [];
    for (const p of html.html.split(/(?=<h[23] id=")/)) { const m = p.match(/^<h[23] id="([^"]+)">([\s\S]*?)<\/h[23]>/); const t = strip(p); if (t.length > 20) chunks.push({ a: m ? m[1] : '', h: m ? strip(m[2]) : d.title, t: t.slice(0, 1500) }); }
    sources.push(d.file);
    return { id: d.id, title: d.title, file: d.file, group: d.group, html: html.html, toc: html.toc.filter(x => x.n >= 2 && x.n <= 3).map(x => ({ n: x.n, id: x.id, t: strip(x.t) })), chunks };
  });
  const version = (rj(path.join(L.PLUGIN_ROOT, '.claude-plugin', 'plugin.json')) || {}).version || '';
  const steps = rbd ? rbd.steps : [];
  return {
    meta: { app, product, commit, repo, built: opts.built || new Date().toISOString().slice(0, 10), version, riskySource: risky.source, sources: [...new Set(sources)] },
    has: { runbook: steps.length > 0, security: F.length > 0, sugg: S.length > 0, integ: I.length > 0, docs: docs.length > 0, score: !!score },
    score, runbooks: rbd ? [...new Set(rbd.sections.map(s => s.rb))] : [], preface: rbd ? rbd.preface : {},
    sections: rbd ? rbd.sections : [], steps, findings: F, docs, sugg: S, integ: I, risky: risky.ids,
  };
}

function render(D, opts = {}) {
  const tpl = fs.readFileSync(path.join(__dirname, 'eci-explorer.tpl'), 'utf8');
  const json = JSON.stringify(D).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const logo = opts.logo || '', logoDark = opts.logoDark || logo;
  return tpl.replaceAll('__LOGO_DARK__', logoDark).replaceAll('__LOGO__', logo).replaceAll('__APP__', L.esc(D.meta.app))
    .replace('__SEARCH__', () => SEARCH_SRC).replace('__DATA__', () => json);
}

// The logo: the work folder's copy (analysis/assets), else the plugin's.
function logos(workDir) {
  const pick = n => [path.join(workDir, 'analysis', 'assets', n), path.join(L.PLUGIN_ROOT, 'assets', n)].find(f => fs.existsSync(f));
  const uri = f => f ? 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') : '';
  const l = uri(pick('eci-logo.png')); return { logo: l, logoDark: uri(pick('eci-logo-dark.png')) || l };
}
const defaultOut = (workDir, D) => path.join(workDir, 'analysis', 'explorer', fileSafe(D.meta.app) + '-Operations-and-Security-Explorer.html');

module.exports = { collect, render, logos, defaultOut, riskiest, findDocs, csv, webUrl, idLinker, norm, parseQ, buildIndex, search, SEARCH_SRC, ID_RE };
