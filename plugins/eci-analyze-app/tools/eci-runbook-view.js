// eci-runbook-view — the visual Runbook view of the master (and of a stand-alone runbook HTML), drawn from
// analysis/runbook/steps.csv and the runbook markdown documents. It shows:
// - a dashboard: tiles, a status donut, the status of each section as a stacked bar, and the riskiest steps;
// - a section rail;
// - one card per step: status pill, the command with a copy button, "You should see" and "If not" callouts,
//   source chips and notes;
// - filters (search, status, risk, section), and a checklist mode kept in this browser only.
// Used by bin/eci-build-master for a view with "type": "runbook". Pure: input in, HTML out.
'use strict';

const STATUS = [ // order, colour, short label
  ['Verified', '#15803D', 'Verified'], ['Corrected', '#0F766E', 'Corrected'], ['From code', '#2563EB', 'From code'],
  ['Needs site access', '#B45309', 'Needs site access'], ['Failed', '#DC2626', 'Failed']];
const statusOf = s => { const t = String(s || '').trim().toLowerCase(); const m = STATUS.find(([k]) => t.startsWith(k.toLowerCase())); return m ? m[0] : (t ? 'From code' : 'From code'); };
const colourOf = s => (STATUS.find(([k]) => k === s) || STATUS[2])[1];
const RISK = { critical: '#DC2626', high: '#EA580C', medium: '#CA8A04', low: '#2563EB' };
const STEP_ID = /^((?:DEV|OPS)-\d+)\b/;

// Split a runbook markdown into: preface, sections (## …) with intro, sub-headings and steps (### or #### OPS-n …).
function parseMd(md) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
  const out = { preface: [], sections: [] }; let sec = null, step = null, fence = false;
  const close = () => { step = null; };
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const h = !fence && line.match(/^(#{2,4})\s+(.*?)\s*#*\s*$/);
    if (h) {
      const lvl = h[1].length, text = h[2];
      const sid = text.replace(/[`*]/g, '').match(STEP_ID);
      if (lvl >= 3 && sid && sec) { close(); step = { id: sid[1], heading: text, lines: [] }; sec.items.push({ step }); continue; }
      if (lvl === 2) { close(); sec = { title: text.replace(/[`*]/g, ''), intro: [], items: [] }; out.sections.push(sec); continue; }
      if (sec) { close(); sec.items.push({ sub: text.replace(/[`*]/g, ''), lines: [] }); continue; }
    }
    if (step) step.lines.push(line);
    else if (sec) { const last = sec.items[sec.items.length - 1]; if (last && last.sub !== undefined) last.lines.push(line); else sec.intro.push(line); }
    else out.preface.push(line);
  }
  return out;
}

// A step's body: labelled bullets (You should see / If not / Source / Notes / Risk / Expected) pulled out; the rest stays.
function parseStep(lines) {
  const parts = { body: [], see: '', ifnot: '', source: '', notes: '', risk: '' }; let cur = null;
  const LABEL = /^\s*[-*]\s+\*\*(you should see|expected|if not|if it fails|source|sources|notes?|risk)\s*:?\*\*\s*:?\s*(.*)$/i;
  for (const line of lines) {
    const m = line.match(LABEL);
    if (m) { const k = m[1].toLowerCase(); cur = /see|expected/.test(k) ? 'see' : /if/.test(k) ? 'ifnot' : /source/.test(k) ? 'source' : /risk/.test(k) ? 'risk' : 'notes'; parts[cur] = m[2]; continue; }
    if (cur && /^\s{2,}\S/.test(line)) { parts[cur] += ' ' + line.trim(); continue; }
    cur = null; parts.body.push(line);
  }
  return parts;
}

const csvSteps = (head, rows) => { const ix = n => head.findIndex(h => h.trim().toLowerCase() === n);
  const I = { id: ix('step_id'), rb: ix('runbook'), sec: ix('section'), step: ix('step'), cmd: ix('command'), src: ix('source'), st: ix('status'), on: ix('verified_on'), notes: ix('notes'), risk: ix('risk') };
  return rows.map(r => ({ id: r[I.id] || '', runbook: r[I.rb] || 'Runbook', section: r[I.sec] || '', step: r[I.step] || '', command: r[I.cmd] || '', source: r[I.src] || '',
    status: statusOf(r[I.st]), verified_on: r[I.on] || '', notes: r[I.notes] || '', risk: I.risk >= 0 ? String(r[I.risk] || '').trim() : '' })).filter(s => s.id); };

// opts: { head, rows, docs: {<runbook name>: {file, md}}, esc, md(text, file) -> html, post(html) -> html with path:line links, link(file, href) }
function render(view, opts) {
  const { esc } = opts; const steps = csvSteps(opts.head, opts.rows);
  const runbooks = [...new Set(steps.map(s => s.runbook))];
  const docFor = rb => { const d = opts.docs || {}; const k = Object.keys(d).find(n => n.toLowerCase() === rb.toLowerCase()) || (Object.keys(d).length === 1 && runbooks.length === 1 ? Object.keys(d)[0] : null); return k ? d[k] : null; };
  const md = (t, file) => opts.md(String(t || ''), file);
  const inline = (t, file) => md(t, file).replace(/^<p>([\s\S]*)<\/p>\s*$/, '$1');
  const chipsFor = (src, file) => String(src || '').split(/\s*;\s*/).filter(Boolean).map(s => `<span class="rb-src">${inline('`' + s.replace(/`/g, '') + '`', file).replace(/<code>([\s\S]*?)<\/code>/, '$1')}</span>`).join('');
  const pill = s => `<span class="rb-pill" style="--c:${colourOf(s)}">${esc(s)}</span>`;
  const riskPill = r => r ? `<span class="rb-risk" style="--c:${RISK[r.toLowerCase()] || '#6B7280'}">${esc(r)} risk</span>` : '';
  const count = (arr, s) => arr.filter(x => x.status === s).length;
  const donut = arr => { let a = 0; const segs = STATUS.map(([s, c]) => { const n = count(arr, s); if (!n) return ''; const from = a; a += n / arr.length * 360; return `${c} ${from}deg ${a}deg`; }).filter(Boolean);
    return `<div class="rb-donut" style="background:conic-gradient(${segs.join(',') || '#e5e7eb 0 360deg'})"><span><b>${arr.length}</b>steps</span></div>`; };
  const stack = arr => `<span class="rb-stack">${STATUS.map(([s, c]) => { const n = count(arr, s); return n ? `<i style="flex:${n};background:${c}" title="${esc(s)}: ${n}"></i>` : ''; }).join('')}</span>`;

  const tabs = runbooks.map((rb, ti) => {
    const all = steps.filter(s => s.runbook === rb); const doc = docFor(rb); const file = doc && doc.file;
    const parsed = doc ? parseMd(doc.md) : { preface: [], sections: [] };
    const byId = {}; for (const sec of parsed.sections) for (const it of sec.items) if (it.step) byId[it.step.id] = { sec, step: it.step, parts: parseStep(it.step.lines) };
    // sections: the document's order; steps without a document section go under their CSV section
    const secOrder = []; const seen = new Set();
    const SKIP = /^(on this page|contents|table of contents|status summary|summary of statuses)$/i;
    for (const sec of parsed.sections) { if (SKIP.test(sec.title.trim()) && !sec.items.some(i => i.step)) continue; const ids = sec.items.filter(i => i.step).map(i => i.step.id); secOrder.push({ title: sec.title, sec, ids }); ids.forEach(i => seen.add(i)); }
    for (const s of all) if (!seen.has(s.id)) { let g = secOrder.find(x => x.title === s.section && !x.sec); if (!g) { g = { title: s.section || 'Other steps', sec: null, ids: [] }; secOrder.push(g); } g.ids.push(s.id); }
    const stepById = Object.fromEntries(all.map(s => [s.id, s]));
    const risky = all.filter(s => /^(critical|high)$/i.test(s.risk || (byId[s.id] && byId[s.id].parts.risk || '').split(/[\s.,:]/)[0]));
    const kpi = (n, l, c) => `<div class="rb-kpi"><b style="color:${c || 'inherit'}">${n}</b><span>${esc(l)}</span></div>`;
    const secRows = secOrder.filter(g => g.ids.length).map((g, i) => { const ss = g.ids.map(id => stepById[id]).filter(Boolean);
      return `<a class="rb-secrow" href="#rb-${ti}-s${i}" data-sec="${i}"><span class="rb-sectitle">${esc(g.title)}</span>${stack(ss)}<span class="rb-n">${ss.length}</span></a>`; }).join('');
    const legend = STATUS.map(([s, c]) => { const n = count(all, s); return n ? `<button type="button" class="rb-f" data-st="${esc(s)}" aria-pressed="false" style="--c:${c}"><i></i>${esc(s)} <b>${n}</b></button>` : ''; }).join('');
    const dash = `<div class="rb-dash">
      <div class="rb-card rb-sum">${donut(all)}<div class="rb-kpis">${kpi(all.length, 'steps')}${kpi(secOrder.filter(g => g.ids.length).length, 'sections')}${STATUS.map(([s, c]) => count(all, s) ? kpi(count(all, s), s, c) : '').join('')}</div></div>
      <div class="rb-card rb-secs"><h3>Status by section</h3>${secRows}</div>
      ${risky.length ? `<div class="rb-card rb-riskbox"><h3>Riskiest operations</h3>${risky.slice(0, 8).map(s => `<a href="#rb-${esc(s.id)}" class="rb-riskrow">${riskPill(s.risk || 'High')}<b>${esc(s.id)}</b> ${esc(s.step)}</a>`).join('')}</div>` : ''}
    </div>`;
    const prefaceHtml = parsed.preface.join('\n').trim() ? `<details class="rb-about"><summary>About this runbook</summary>${md(parsed.preface.join('\n').replace(/^#\s.*$/m, ''), file)}</details>` : '';
    const cards = secOrder.map((g, i) => {
      const ss = g.ids.map(id => stepById[id]).filter(Boolean);
      const intro = g.sec ? g.sec.intro.join('\n').trim() : '';
      let html = '';
      if (g.sec) { for (const it of g.sec.items) {
        if (it.sub !== undefined) { html += `<h4 class="rb-sub">${esc(it.sub)}</h4>${it.lines.join('\n').trim() ? `<div class="rb-prose">${md(it.lines.join('\n'), file)}</div>` : ''}`; continue; }
        const s = stepById[it.step.id]; if (s) html += card(s, byId[s.id], file); } }
      else html = ss.map(s => card(s, null, file)).join('');
      if (!ss.length && !intro && !html) return '';
      return `<section class="rb-section" id="rb-${ti}-s${i}" data-sec="${i}"><header><h2>${esc(g.title)}</h2>${ss.length ? `${stack(ss)}<span class="rb-n">${ss.length} step${ss.length > 1 ? 's' : ''}</span>` : ''}</header>
        ${intro ? (ss.length ? `<details class="rb-intro"><summary>Read first</summary>${md(intro, file)}</details>` : `<div class="rb-prose">${md(intro, file)}</div>`) : ''}${html}</section>`;
    }).join('');
    function card(s, d, file) {
      const p = d ? d.parts : { body: [], see: '', ifnot: '', source: '', notes: '', risk: '' };
      let body = p.body.join('\n').trim();
      const hasCode = /```|~~~/.test(body);
      if (!hasCode && s.command) body = '```\n' + s.command.replace(/ ; /g, '\n') + '\n```\n' + body;
      const risk = s.risk || (p.risk || '').split(/[\s.,:]/)[0];
      const inferred = /\(inferred\)/i.test(s.step + ' ' + body + ' ' + p.notes) ? '<span class="rb-tag">inferred</span>' : '';
      const title = d ? d.step.heading.replace(STEP_ID, '').replace(/`?\[[^\]]+\]`?\s*$/, '').trim() : s.step;
      return `<article class="rb-step" id="rb-${esc(s.id)}" data-st="${esc(s.status)}" data-risk="${esc((risk || '').toLowerCase())}" data-text="${esc((s.id + ' ' + title + ' ' + s.command + ' ' + s.source + ' ' + s.notes).toLowerCase())}">
        <header><label class="rb-chk" title="Mark done (checklist, saved in this browser only)"><input type="checkbox" data-k="${esc(s.id)}"></label><span class="rb-id">${esc(s.id)}</span><h3>${inline(title, file)}</h3>${inferred}${riskPill(risk)}${pill(s.status)}${s.verified_on ? `<span class="rb-date">${esc(s.verified_on)}</span>` : ''}<button type="button" class="rb-tog" aria-expanded="false" aria-label="Show details">▾</button></header>
        <div class="rb-body">${body ? `<div class="rb-prose">${md(body, file)}</div>` : ''}
        ${p.see || p.ifnot ? `<div class="rb-call">${p.see ? `<div class="rb-see"><b>✓ You should see</b>${inline(p.see, file)}</div>` : ''}${p.ifnot ? `<div class="rb-ifnot"><b>⚠ If not</b>${inline(p.ifnot, file)}</div>` : ''}</div>` : ''}
        ${p.notes || s.notes ? `<div class="rb-notes"><b>Notes</b> ${inline(p.notes || s.notes, file)}</div>` : ''}
        ${s.source || p.source ? `<div class="rb-srcs"><b>Source</b>${chipsFor(s.source || p.source, file)}</div>` : ''}</div></article>`;
    }
    const rail = `<nav class="rb-rail" aria-label="Sections">${secOrder.map((g, i) => { const ss = g.ids.map(id => stepById[id]).filter(Boolean); return `<a href="#rb-${ti}-s${i}" data-sec="${i}">${esc(g.title)}${ss.length ? `<span class="rb-n">${ss.length}</span>` : ''}</a>`; }).join('')}</nav>`;
    const bar = `<div class="rb-bar" role="search"><input type="search" class="rb-q" placeholder="Search steps, commands, sources" aria-label="Search steps"><div class="rb-fs">${legend}${risky.length ? `<button type="button" class="rb-f rb-fr" data-risk="1" aria-pressed="false" style="--c:#DC2626"><i></i>High risk <b>${risky.length}</b></button>` : ''}</div>
      <div class="rb-acts"><button type="button" class="rb-exp">Expand all</button><button type="button" class="rb-col">Collapse all</button><button type="button" class="rb-cl" aria-pressed="false">Checklist</button><span class="rb-prog" hidden></span></div><p class="rb-count" aria-live="polite"></p></div>`;
    return { rb, html: `<div class="rb-tab" data-tab="${ti}"${ti ? ' hidden' : ''}>${dash}${prefaceHtml}<div class="rb-layout">${rail}<div class="rb-main">${bar}${cards}</div></div></div>` };
  });
  const tabBar = runbooks.length > 1 ? `<div class="rb-tabs" role="tablist">${tabs.map((t, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${!i}">${esc(t.rb)} runbook</button>`).join('')}</div>` : '';
  return `<div class="rb" data-store="${esc(view.store || 'eci-rb')}"><h1>${esc(view.title || 'Runbook')}</h1>${tabBar}${tabs.map(t => t.html).join('')}</div><style>${CSS}</style><script>${JS}</script>`;
}

const CSS = `
.docview .layout.notoc:has(.rb){max-width:1400px}
.rb{--rb-bg:var(--d-surface,#fff);--rb-soft:var(--d-soft,#f4f5f7);--rb-line:var(--d-line,#e2e4e9);--rb-ink2:var(--d-ink2,#585e69);max-width:1320px}
.rb h1{margin:0 0 14px}.rb-tabs{display:flex;gap:6px;margin:0 0 14px}.rb-tabs button{font:inherit;font-weight:600;padding:8px 14px;border-radius:999px;border:1px solid var(--rb-line);background:var(--rb-bg);color:inherit;cursor:pointer}.rb-tabs [aria-selected=true]{background:#F22A2A;border-color:#F22A2A;color:#fff}
.rb-dash{align-items:start;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:12px;margin-bottom:14px}
.rb-card{background:var(--rb-bg);border:1px solid var(--rb-line);border-radius:14px;padding:14px 16px}.rb-card h3{margin:0 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:.04em;color:var(--rb-ink2)}
.rb-sum{display:flex;gap:18px;align-items:center}.rb-donut{flex:none;width:128px;height:128px;border-radius:50%;display:grid;place-items:center}.rb-donut span{width:84px;height:84px;border-radius:50%;background:var(--rb-bg);display:grid;place-items:center;align-content:center;font-size:12px;color:var(--rb-ink2)}.rb-donut b{font-size:26px;color:var(--d-ink,#14161a);line-height:1}
.rb-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}.rb-kpi b{display:block;font-size:22px;line-height:1.1}.rb-kpi span{font-size:12.5px;color:var(--rb-ink2)}
.rb a.rb-secrow,.rb a.rb-riskrow,.rb .rb-rail a{color:inherit;text-decoration:none}.rb-secrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(80px,1.2fr) 32px;gap:10px;align-items:center;padding:4px 0;text-decoration:none;color:inherit;font-size:13.5px}.rb-secrow:hover .rb-sectitle{text-decoration:underline}
.rb-sectitle{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rb-stack{display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--rb-soft);min-width:60px}.rb-stack i{display:block}.rb-n{font-size:12px;color:var(--rb-ink2);text-align:right}
.rb-riskrow{display:flex;gap:8px;align-items:baseline;padding:5px 0;text-decoration:none;color:inherit;font-size:13.5px;border-bottom:1px solid var(--rb-line)}.rb-riskrow:last-child{border:0}
.rb-pill,.rb-risk{display:inline-flex;align-items:center;gap:5px;flex:none;font-size:12px;font-weight:600;border-radius:999px;padding:2px 9px;white-space:nowrap;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);border:1px solid color-mix(in srgb,var(--c) 35%,transparent)}.rb-pill::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--c)}
.rb-tag{font-size:11.5px;border:1px dashed var(--rb-line);border-radius:999px;padding:1px 7px;color:var(--rb-ink2)}
.rb-about,.rb-intro{background:var(--rb-bg);border:1px solid var(--rb-line);border-radius:12px;padding:10px 16px;margin:0 0 14px}.rb-about summary,.rb-intro summary{cursor:pointer;font-weight:600}
.rb-layout{display:grid;grid-template-columns:230px minmax(0,1fr);gap:18px;align-items:start}
.rb-rail{position:sticky;top:8px;max-height:calc(100vh - 80px);overflow:auto;display:grid;gap:2px;font-size:13.5px}.rb-rail a{display:flex;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:8px;text-decoration:none;color:inherit}.rb-rail a:hover,.rb-rail a.on{background:var(--rb-soft)}.rb-rail a.on{box-shadow:inset 3px 0 #F22A2A}
.rb-bar{position:sticky;top:0;z-index:3;background:var(--d-bg,#fff);padding:8px 0 6px;border-bottom:1px solid var(--rb-line);margin-bottom:10px}
.rb-q{width:100%;font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--rb-line);background:var(--rb-bg);color:inherit}
.rb-fs,.rb-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}
.rb-f,.rb-acts button{font:inherit;font-size:13px;padding:5px 11px;border-radius:999px;border:1px solid var(--rb-line);background:var(--rb-bg);color:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.rb-f i{width:9px;height:9px;border-radius:50%;background:var(--c)}.rb-f[aria-pressed=true]{background:color-mix(in srgb,var(--c) 16%,transparent);border-color:var(--c)}.rb-acts [aria-pressed=true]{background:#14161a;color:#fff}
.rb-count{margin:6px 0 0;font-size:12.5px;color:var(--rb-ink2)}.rb-prog{font-size:13px;font-weight:600}
.rb-section{margin:0 0 22px;scroll-margin-top:120px}.rb-section>header{display:flex;align-items:center;gap:12px;margin:0 0 10px}.rb-section>header h2{margin:0;font-size:20px;flex:1}.rb-section>header .rb-stack{width:160px;flex:none}
.rb-sub{margin:16px 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:.04em;color:var(--rb-ink2)}
.rb-step{background:var(--rb-bg);border:1px solid var(--rb-line);border-left:4px solid var(--rb-line);border-radius:12px;margin:0 0 8px;scroll-margin-top:120px}
.rb-step[data-st="Verified"]{border-left-color:#15803D}.rb-step[data-st="Corrected"]{border-left-color:#0F766E}.rb-step[data-st="From code"]{border-left-color:#2563EB}.rb-step[data-st="Needs site access"]{border-left-color:#B45309}.rb-step[data-st="Failed"]{border-left-color:#DC2626}
.rb-step>header{display:flex;align-items:center;gap:8px;padding:10px 12px;cursor:pointer;flex-wrap:wrap}.rb-step h3{margin:0;font-size:15px;flex:1 1 260px;line-height:1.35}
.rb-id{font:600 12px Consolas,'SF Mono',monospace;background:var(--rb-soft);border-radius:6px;padding:2px 7px;flex:none}.rb-date{font-size:12px;color:var(--rb-ink2)}
.rb-tog{border:0;background:none;color:inherit;font-size:16px;cursor:pointer;transition:transform .15s;padding:2px 6px}.rb-step.open .rb-tog{transform:rotate(180deg)}
.rb-chk{display:none}.rb.checklist .rb-chk{display:inline-flex}.rb-chk input{width:18px;height:18px;accent-color:#15803D}.rb-step.done{opacity:.6}.rb-step.done h3{text-decoration:line-through}
.rb-body{display:none;padding:0 14px 12px 14px;border-top:1px solid var(--rb-line)}.rb-step.open .rb-body{display:block}
.rb-body pre{position:relative;white-space:pre-wrap;word-break:break-word;background:#14161a;color:#e6e8ec;border-radius:10px;padding:34px 14px 12px;margin:10px 0}.rb-body pre code{background:none;color:inherit}
.rb-copy{position:absolute;top:6px;right:6px;font:600 12px Inter,sans-serif;padding:3px 9px;border-radius:6px;border:1px solid #4a505b;background:#1f232b;color:#fff;cursor:pointer}
.rb-call{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:8px;margin:10px 0}.rb-see,.rb-ifnot{border-radius:10px;padding:9px 12px;font-size:14px}.rb-see b,.rb-ifnot b{display:block;font-size:12.5px;margin-bottom:2px}
.rb-see{background:color-mix(in srgb,#15803D 10%,transparent);border:1px solid color-mix(in srgb,#15803D 30%,transparent)}.rb-see b{color:#15803D}.rb-ifnot{background:color-mix(in srgb,#B45309 10%,transparent);border:1px solid color-mix(in srgb,#B45309 30%,transparent)}.rb-ifnot b{color:#B45309}
.rb-notes{font-size:13.5px;background:var(--rb-soft);border-radius:10px;padding:8px 12px;margin:8px 0}.rb-srcs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;font-size:12.5px}.rb-srcs>b{color:var(--rb-ink2);margin-right:4px}
.rb-src{border:1px solid var(--rb-line);border-radius:999px;padding:2px 9px;background:var(--rb-soft);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:12px Consolas,'SF Mono',monospace}.rb-src a{text-decoration:none}
.rb-prose table{display:block;overflow-x:auto}
@media(max-width:900px){.rb-layout{grid-template-columns:minmax(0,1fr)}.rb-rail{display:none}.rb-section>header .rb-stack{display:none}}
@media print{.rb-bar,.rb-rail,.rb-tog,.rb-copy{display:none}.rb-body{display:block!important}.rb-layout{display:block}.rb-step{break-inside:avoid}}
`;

const JS = `(function(){document.querySelectorAll('.rb').forEach(function(R){if(R.dataset.on)return;R.dataset.on=1;
var KEY=R.dataset.store+':'+location.pathname;var done={};try{done=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
function q(s,el){return Array.prototype.slice.call((el||R).querySelectorAll(s))}
q('.rb-tabs [data-tab]').forEach(function(b){b.onclick=function(){q('.rb-tabs [data-tab]').forEach(function(x){x.setAttribute('aria-selected',x===b)});q('.rb-tab').forEach(function(t){t.hidden=t.dataset.tab!==b.dataset.tab})}});
q('.rb-step>header').forEach(function(h){h.addEventListener('click',function(e){if(e.target.closest('input,a,label'))return;var s=h.parentNode;s.classList.toggle('open');h.querySelector('.rb-tog').setAttribute('aria-expanded',s.classList.contains('open'))})});
q('.rb-body pre').forEach(function(p){var b=document.createElement('button');b.type='button';b.className='rb-copy';b.textContent='Copy';b.onclick=function(e){e.stopPropagation();navigator.clipboard.writeText(p.innerText.replace(/\\nCopy$/,'').replace(/Copy$/,'')).then(function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy'},1400)},function(){b.textContent='Select and copy'})};p.appendChild(b)});
q('.rb-tab').forEach(function(T){
 var st={},risk=false;var count=T.querySelector('.rb-count'),prog=T.querySelector('.rb-prog');
 function apply(){var t=(T.querySelector('.rb-q').value||'').trim().toLowerCase(),any=Object.keys(st).some(function(k){return st[k]}),n=0,tot=0;
  q('.rb-step',T).forEach(function(s){tot++;var ok=(!any||st[s.dataset.st])&&(!risk||/critical|high/.test(s.dataset.risk))&&(!t||s.dataset.text.indexOf(t)>=0||s.textContent.toLowerCase().indexOf(t)>=0);s.hidden=!ok;if(ok)n++;if(ok&&t)s.classList.add('open')});
  q('.rb-section',T).forEach(function(c){var has=c.querySelector('.rb-step');if(has)c.hidden=!c.querySelector('.rb-step:not([hidden])')});
  count.textContent=(n===tot?tot+' steps':n+' of '+tot+' steps shown')}
 T.querySelector('.rb-q').addEventListener('input',apply);
 q('.rb-f[data-st]',T).forEach(function(b){b.onclick=function(){var on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);st[b.dataset.st]=on;apply()}});
 q('.rb-fr',T).forEach(function(b){b.onclick=function(){risk=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',risk);apply()}});
 T.querySelector('.rb-exp').onclick=function(){q('.rb-step:not([hidden])',T).forEach(function(s){s.classList.add('open')})};
 T.querySelector('.rb-col').onclick=function(){q('.rb-step',T).forEach(function(s){s.classList.remove('open')})};
 function progress(){var a=q('.rb-step input[type=checkbox]',T),d=a.filter(function(x){return x.checked}).length;prog.textContent='✓ '+d+' of '+a.length+' done';q('.rb-step',T).forEach(function(s){var c=s.querySelector('input[type=checkbox]');s.classList.toggle('done',!!(c&&c.checked))})}
 T.querySelector('.rb-cl').onclick=function(){var on=!R.classList.contains('checklist');R.classList.toggle('checklist',on);this.setAttribute('aria-pressed',on);prog.hidden=!on;progress()};
 q('.rb-step input[type=checkbox]',T).forEach(function(c){c.checked=!!done[c.dataset.k];c.onchange=function(){done[c.dataset.k]=c.checked;try{localStorage.setItem(KEY,JSON.stringify(done))}catch(e){}progress()}});
 var rail=q('.rb-rail a',T);if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){rail.forEach(function(a){a.classList.toggle('on',a.dataset.sec===e.target.dataset.sec)})}})},{rootMargin:'-20% 0px -70% 0px'});q('.rb-section',T).forEach(function(s){io.observe(s)})}
 apply()});
R.addEventListener('click',function(e){var a=e.target.closest('a[href^="#rb-"]');if(!a)return;var t=document.getElementById(a.getAttribute('href').slice(1));if(!t)return;e.preventDefault();if(t.classList.contains('rb-step'))t.classList.add('open');var B=(t.closest('.rb-tab')||R).querySelector('.rb-bar');if(B)t.style.scrollMarginTop=B.offsetHeight+12+'px';t.scrollIntoView({block:'start'})})})})();`;

module.exports = { render, parseMd, parseStep, statusOf, STATUS };
