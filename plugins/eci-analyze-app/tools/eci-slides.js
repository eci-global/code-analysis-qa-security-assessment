'use strict';
// eci-slides — renders a slides.json deck into <section class="slide"> HTML, the same way on every machine.
// Used by eci-build-master ("slides": "slides.json"). Styles: templates/deck-style.css + templates/eci-slides.css.
//
// slides.json
// { "deck": {"title": "Acme App · assessment", "confidential": "Internal"},   // footer text (both optional)
//   "slides": [ { "type": "<type>", "title": "One point, said as a sentence", ...fields } ] }
// Every slide may have: kicker (small label above the title), title, lede (one or two lines under the title),
// source ("src/app.ts:40-88", "#view=security", or a list; shown in the footer and linked), notes (not shown).
// Text fields accept **bold**, `code`, [text](link) and path:line references.
//
// TYPES (V = visual; the deck must be at least 60% visual, not counting title and section slides)
//   title     title, subtitle, meta:["…"], badge
//   section   kicker, title, lede                                       (a divider)
//   kpis    V tiles:[{value, label, tone, href, delta}]                  (2–8 big numbers)
//   bars    V bars:[{label, value, tone, href}], unit, max, vertical:true (horizontal or column chart)
//   stacked V segments:[{label, value, tone}]  or  rows:[{label, segments:[…]}]   (parts of a whole)
//   donut   V segments:[{label, value, tone}], center, center_label
//   heatmap V risks:[{id, title, likelihood 1–5, impact 1–5, href}], x_label, y_label   (5×5 risk map)
//   matrix  V columns:["…"], rows:[{label, cells:[number|text]}], min, max, higher:"better"|"worse"  (rating grid)
//   flow    V steps:[{label, detail, tone}]                              (left-to-right process, ≤ 7 steps)
//   layers  V layers:[{label, items:["…"], tone}], side:{label, items}   (architecture, top layer first)
//   roadmap V phases:[{when, title, items:["…"], goal}]                  (2–5 phases)
//   compare V options:[{title, pros:[], cons:[], verdict, recommended}]  (2–4 options)
//   gallery V images:[{src, caption}]                                    (screenshots; src relative to slides.json)
//   messages  items:[{title, text}]                                      (2–4 numbered key messages)
//   cards     cards:[{title, text, tag, tone}]                           (2–8 cards)
//   table     columns:["…"], rows:[["…"]]                                (≤ 12 rows)
//   list      items:["…"]                                                (≤ 7 bullets; the text fallback)
// tone: critical | high | medium | low | good | accent | neutral (default accent, or a palette colour by position).
const L = require('./eci-lib.js');
const esc = L.esc;

const TYPES = ['title', 'section', 'kpis', 'bars', 'stacked', 'donut', 'heatmap', 'matrix', 'flow', 'layers', 'roadmap',
  'compare', 'gallery', 'messages', 'cards', 'table', 'list'];
const VISUAL = new Set(['kpis', 'bars', 'stacked', 'donut', 'heatmap', 'matrix', 'flow', 'layers', 'roadmap', 'compare', 'gallery']);
const STRUCTURAL = new Set(['title', 'section']);
const MIN_VISUAL = 0.6;
const TONES = ['critical', 'high', 'medium', 'low', 'good', 'accent', 'neutral'];
const PALETTE = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
// most items a type shows before the slide is too full (more are cut, with a warning)
const LIMIT = { kpis: 8, bars: 12, stacked: 8, donut: 7, heatmap: 15, matrix: 10, flow: 7, layers: 6, roadmap: 5, compare: 4,
  gallery: 6, messages: 4, cards: 8, table: 12, list: 7 };

const num = v => typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/[^0-9.+-]/g, ''));
const fmt = v => { const n = num(v); if (typeof v === 'string' && !/^[\d.,\s]+$/.test(v.trim())) return v; if (!isFinite(n)) return String(v == null ? '' : v);
  return Math.abs(n) >= 1000 ? n.toLocaleString('en-US') : String(Math.round(n * 10) / 10); };
const tone = (t, i) => TONES.includes(t) ? 't-' + t : 't-' + PALETTE[(i || 0) % PALETTE.length];

function render(deck, ctx = {}) {
  const warnings = [];
  const slides = Array.isArray(deck) ? deck : deck && Array.isArray(deck.slides) ? deck.slides : null;
  if (!slides) return { html: '', count: 0, warnings: ['slides file has no "slides" list'], stats: { visual: 0, text: 0, share: 0, types: {} } };
  const D = (deck && deck.deck) || {};
  const md = s => L.mdInline(String(s == null ? '' : s), ctx);
  const link = (h, inner) => h ? `<a href="${esc(ctx.link ? ctx.link(h) : h)}">${inner}</a>` : inner;
  const N = slides.length, stamp = ctx.stamp || '', types = {};
  let visual = 0, text = 0;

  const html = slides.map((s, i) => {
    const n = i + 1, where = `slide ${n}`;
    if (!s || typeof s !== 'object') { warnings.push(`${where} is not an object; skipped`); return ''; }
    let t = s.type;
    if (!TYPES.includes(t)) { warnings.push(`${where} has unknown type "${t}"; shown as a list`); t = 'list'; }
    if (!s.title && t !== 'title') warnings.push(`${where} (${t}) has no title`);
    if (s.title && String(s.title).length > 110) warnings.push(`${where} title is ${String(s.title).length} characters; keep it under 110`);
    types[t] = (types[t] || 0) + 1;
    if (VISUAL.has(t)) visual++; else if (!STRUCTURAL.has(t)) text++;
    const cut = (arr, what) => { const a = Array.isArray(arr) ? arr.filter(x => x != null) : []; const max = LIMIT[t];
      if (!a.length) warnings.push(`${where} (${t}) has no ${what}`);
      if (max && a.length > max) { warnings.push(`${where} (${t}) has ${a.length} ${what}; showing the first ${max} — split it into two slides`); return a.slice(0, max); }
      return a; };
    const MID = new Set(['kpis', 'stacked', 'matrix', 'flow', 'compare', 'cards']);
    const head = (s.kicker ? `<p class="kicker">${md(s.kicker)}</p>` : '') + (s.title ? `<h2>${md(s.title)}</h2>` : '') + (s.lede ? `<p class="lede">${md(s.lede)}</p>` : '');
    let body = '', cls = 'slide';
    switch (t) {
      case 'title':
        cls += ' title-slide';
        body = `<div class="bar"></div>${s.badge ? `<span class="badge">${md(s.badge)}</span>` : ''}${s.kicker ? `<p class="kicker">${md(s.kicker)}</p>` : ''}<h1>${md(s.title || D.title || '')}</h1>${s.subtitle || s.lede ? `<p class="lede">${md(s.subtitle || s.lede)}</p>` : ''}${Array.isArray(s.meta) && s.meta.length ? `<div class="meta">${s.meta.map(m => `<div>${md(m)}</div>`).join('')}</div>` : ''}`;
        break;
      case 'section':
        cls += ' section-slide';
        body = `<div class="bar"></div>${s.kicker ? `<p class="kicker">${md(s.kicker)}</p>` : ''}<h1>${md(s.title)}</h1>${s.lede ? `<p class="lede">${md(s.lede)}</p>` : ''}`;
        break;
      case 'kpis': {
        const a = cut(s.tiles, 'tiles'), cols = a.length <= 4 ? a.length || 1 : 4;
        body = head + `<div class="sbody"><div class="kpis" style="--n:${cols}">${a.map((k, j) => `<div class="kpi ${k.tone ? tone(k.tone) : ''}">${link(k.href, `<div class="v">${esc(fmt(k.value))}</div>`)}<div class="l">${md(k.label)}</div>${k.delta ? `<div class="d">${md(k.delta)}</div>` : ''}</div>`).join('')}</div>${s.note ? `<p class="note">${md(s.note)}</p>` : ''}</div>`;
        break; }
      case 'bars': {
        const a = cut(s.bars, 'bars'), vals = a.map(b => num(b.value)).filter(isFinite), max = num(s.max) || Math.max(1, ...vals), u = s.unit ? ' ' + esc(s.unit) : '';
        if (s.vertical) body = head + `<div class="sbody"><div class="cbars">${a.map((b, j) => { const v = num(b.value), p = isFinite(v) ? Math.max(0, Math.min(100, v / max * 100)) : 0;
          return `<div class="cb"><div class="cv">${esc(fmt(b.value))}</div><div class="ct"><div class="cf ${b.tone ? tone(b.tone) : 't-accent'}" style="height:${p.toFixed(1)}%"></div></div><div class="cl">${link(b.href, md(b.label))}</div></div>`; }).join('')}</div>${s.unit ? `<p class="note">${esc(s.unit)}</p>` : ''}</div>`;
        else body = head + `<div class="sbody"><div class="hbars">${a.map(b => { const v = num(b.value), p = isFinite(v) ? Math.max(0, Math.min(100, v / max * 100)) : 0;
          return `<div class="hl">${link(b.href, md(b.label))}</div><div class="ht"><div class="hf ${b.tone ? tone(b.tone) : 't-accent'}" style="width:${p.toFixed(1)}%"></div></div><div class="hv">${esc(fmt(b.value))}${u}</div>`; }).join('')}</div></div>`;
        break; }
      case 'stacked': {
        const seg = (segs, big) => { const a = segs.filter(x => isFinite(num(x.value)) && num(x.value) > 0), tot = a.reduce((x, y) => x + num(y.value), 0) || 1;
          return `<div class="segbar${big ? '' : ' thin'}">${a.map((x, j) => { const p = num(x.value) / tot * 100; return `<div class="${tone(x.tone, j)}" style="flex:${p.toFixed(2)} 1 0" title="${esc(x.label)}: ${esc(fmt(x.value))}">${p >= 7 ? esc(fmt(x.value)) : ''}</div>`; }).join('')}</div>`; };
        if (Array.isArray(s.rows)) { const rows = cut(s.rows, 'rows'), names = [...new Map(rows.flatMap(r => (r.segments || []).map((x, j) => [x.label, x.tone || PALETTE[j % 6]]))).entries()];
          body = head + `<div class="sbody"><div class="srows">${rows.map(r => `<div class="sl">${link(r.href, md(r.label))}</div>${seg(r.segments || [], false)}`).join('')}</div>${legend(names)}</div>`; }
        else { const a = cut(s.segments, 'segments'), tot = a.reduce((x, y) => x + (num(y.value) || 0), 0) || 1;
          body = head + `<div class="sbody">${seg(a, true)}<div class="legend">${a.map((x, j) => `<span><i class="${tone(x.tone, j)}"></i>${md(x.label)} · <b>${esc(fmt(x.value))}</b> (${Math.round(num(x.value) / tot * 100)}%)</span>`).join('')}</div>${s.note ? `<p class="note">${md(s.note)}</p>` : ''}</div>`; }
        break; }
      case 'donut': {
        const a = cut(s.segments, 'segments').filter(x => num(x.value) > 0), tot = a.reduce((x, y) => x + num(y.value), 0) || 1, R = 15.915;
        let off = 0; const arcs = a.map((x, j) => { const p = num(x.value) / tot * 100; const c = `<circle class="${tone(x.tone, j)}" r="${R}" cx="21" cy="21" fill="none" stroke-width="7" stroke-dasharray="${p.toFixed(2)} ${(100 - p).toFixed(2)}" stroke-dashoffset="${(25 - off).toFixed(2)}"><title>${esc(x.label)}: ${esc(fmt(x.value))}</title></circle>`; off += p; return c; }).join('');
        body = head + `<div class="sbody"><div class="donut-wrap"><div class="donut"><svg viewBox="0 0 42 42" role="img"><circle r="${R}" cx="21" cy="21" fill="none" stroke-width="7" class="track"/>${arcs}</svg><div class="dc"><div class="v">${esc(fmt(s.center != null ? s.center : tot))}</div>${s.center_label ? `<div class="l">${md(s.center_label)}</div>` : ''}</div></div>
<div class="dlegend">${a.map((x, j) => `<div><i class="${tone(x.tone, j)}"></i><span>${link(x.href, md(x.label))}</span><b>${esc(fmt(x.value))}</b><em>${Math.round(num(x.value) / tot * 100)}%</em></div>`).join('')}</div></div>${s.note ? `<p class="note">${md(s.note)}</p>` : ''}</div>`;
        break; }
      case 'heatmap': {
        const a = cut(s.risks, 'risks'), cell = {}, band = sc => sc >= 15 ? 'b-sev' : sc >= 10 ? 'b-high' : sc >= 5 ? 'b-mod' : 'b-low';
        a.forEach((r, j) => { const l = Math.max(1, Math.min(5, Math.round(num(r.likelihood)) || 1)), im = Math.max(1, Math.min(5, Math.round(num(r.impact)) || 1)); r._l = l; r._i = im; r._id = r.id || 'R' + (j + 1);
          if (!isFinite(num(r.likelihood)) || !isFinite(num(r.impact))) warnings.push(`${where} risk ${r._id} needs likelihood and impact 1–5`); (cell[im + ',' + l] = cell[im + ',' + l] || []).push(r); });
        let g = `<div class="ytitle">${esc(s.y_label || 'Impact')}</div>`;
        for (let im = 5; im >= 1; im--) { g += `<div class="yl" style="grid-row:${6 - im};grid-column:2">${im}</div>`;
          for (let l = 1; l <= 5; l++) g += `<div class="cell ${band(im * l)}" style="grid-row:${6 - im};grid-column:${l + 2}">${(cell[im + ',' + l] || []).map(r => link(r.href, `<span class="chip" title="${esc(r.title || '')}">${esc(r._id)}</span>`)).join('')}<span class="score">${im * l}</span></div>`; }
        for (let l = 1; l <= 5; l++) g += `<div class="xl" style="grid-row:6;grid-column:${l + 2}">${l}</div>`;
        g += `<div class="xtitle">${esc(s.x_label || 'Likelihood')}</div>`;
        const list = [...a].sort((x, y) => y._l * y._i - x._l * x._i);
        body = head + `<div class="sbody"><div class="heat-wrap"><div class="heat">${g}</div><div class="rlist">${list.map(r => `<div class="id">${link(r.href, esc(r._id))}</div><div>${md(r.title || '')}</div><div class="sc">${r._l * r._i}</div>`).join('')}</div></div></div>`;
        break; }
      case 'matrix': {
        const cols = Array.isArray(s.columns) ? s.columns : [], rows = cut(s.rows, 'rows');
        const all = rows.flatMap(r => (r.cells || []).map(num)).filter(isFinite), mn = s.min != null ? num(s.min) : Math.min(0, ...all), mx = s.max != null ? num(s.max) : Math.max(1, ...all), worse = s.higher === 'worse';
        const shade = v => { const n = num(v); if (!isFinite(n)) return ''; let q = (n - mn) / ((mx - mn) || 1); if (!worse) q = 1 - q; return q > 0.7 ? 'm-bad' : q > 0.45 ? 'm-warn' : q > 0.2 ? 'm-ok' : 'm-good'; };
        body = head + `<div class="sbody"><table class="matrix"><thead><tr><th></th>${cols.map(c => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th>${link(r.href, md(r.label))}</th>${(r.cells || []).map(c => `<td class="${shade(c)}">${esc(fmt(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>
<div class="legend mlegend"><span><i class="m-good"></i>${worse ? 'low' : 'strong'}</span><span><i class="m-ok"></i>fair</span><span><i class="m-warn"></i>weak</span><span><i class="m-bad"></i>${worse ? 'high' : 'poor'}</span>${s.note ? `<span>${md(s.note)}</span>` : ''}</div></div>`;
        break; }
      case 'flow': {
        const a = cut(s.steps, 'steps');
        body = head + `<div class="sbody"><div class="flow" style="--n:${a.length || 1}">${a.map((x, j) => `<div class="step ${x.tone ? tone(x.tone) : ''}"><div class="sn">${j + 1}</div><h3>${link(x.href, md(x.label))}</h3>${x.detail ? `<p>${md(x.detail)}</p>` : ''}</div>`).join('<div class="arrow" aria-hidden="true"></div>')}</div>${s.note ? `<p class="note">${md(s.note)}</p>` : ''}</div>`;
        break; }
      case 'layers': {
        const a = cut(s.layers, 'layers'), side = s.side && Array.isArray(s.side.items) ? s.side : null;
        body = head + `<div class="sbody"><div class="layers${side ? ' with-side' : ''}"><div class="lstack">${a.map((x, j) => `<div class="layer ${tone(x.tone, j)}"><div class="ll">${link(x.href, md(x.label))}</div><div class="li">${(x.items || []).slice(0, 8).map(it => `<span>${md(it)}</span>`).join('')}</div></div>`).join('')}</div>${side ? `<div class="lside"><div class="ll">${md(side.label || '')}</div>${side.items.slice(0, 8).map(it => `<span>${md(it)}</span>`).join('')}</div>` : ''}</div></div>`;
        break; }
      case 'roadmap': {
        const a = cut(s.phases, 'phases');
        body = head + `<div class="sbody"><div class="road" style="grid-template-columns:repeat(${a.length || 1},1fr)">${a.map(p => `<div class="phase"><div class="ph"><div class="when">${md(p.when || '')}</div><h3>${md(p.title || '')}</h3></div><ul>${(p.items || []).slice(0, 6).map(it => `<li>${md(it)}</li>`).join('')}</ul>${p.goal ? `<div class="goal">${md(p.goal)}</div>` : ''}</div>`).join('')}</div></div>`;
        break; }
      case 'compare': {
        const a = cut(s.options, 'options');
        body = head + `<div class="sbody"><div class="compare" style="grid-template-columns:repeat(${a.length || 1},1fr)">${a.map(o => `<div class="opt${o.recommended ? ' rec' : ''}">${o.recommended ? '<span class="rtag">Recommended</span>' : ''}<h3>${md(o.title || '')}</h3>${(o.pros || []).slice(0, 4).map(x => `<div class="pro">${md(x)}</div>`).join('')}${(o.cons || []).slice(0, 4).map(x => `<div class="con">${md(x)}</div>`).join('')}${o.verdict ? `<div class="verdict">${md(o.verdict)}</div>` : ''}</div>`).join('')}</div></div>`;
        break; }
      case 'gallery': {
        const a = cut(s.images, 'images');
        body = head + `<div class="sbody"><div class="gallery" style="--n:${a.length <= 2 ? a.length || 1 : 3}">${a.map(g => { const src = g.src && ctx.image ? ctx.image(g.src) : g.src;
          if (!g.src) warnings.push(`${where} image has no src`);
          return `<figure>${src ? `<img src="${esc(src)}" alt="${esc(g.caption || '')}">` : '<div class="noimg">no image</div>'}${g.caption ? `<figcaption>${md(g.caption)}</figcaption>` : ''}</figure>`; }).join('')}</div></div>`;
        break; }
      case 'messages': {
        const a = cut(s.items, 'items');
        body = head + `<div class="sbody">${a.map((m, j) => `<div class="msg"><div class="n">${j + 1}</div><div><h3>${md(typeof m === 'string' ? m : m.title)}</h3>${m.text ? `<p>${md(m.text)}</p>` : ''}</div></div>`).join('')}</div>`;
        break; }
      case 'cards': {
        const a = cut(s.cards, 'cards'), cols = a.length <= 4 ? a.length || 1 : Math.ceil(a.length / 2);
        body = head + `<div class="sbody"><div class="cardgrid" style="--n:${cols}">${a.map(c => `<div class="card${c.tone ? ' edge ' + tone(c.tone) : ''}">${c.tag ? `<span class="sev ${TONES.includes(c.tone) ? c.tone : ''}">${md(c.tag)}</span>` : ''}<h3>${link(c.href, md(c.title || ''))}</h3>${c.text ? `<p>${md(c.text)}</p>` : ''}</div>`).join('')}</div></div>`;
        break; }
      case 'table': {
        const cols = Array.isArray(s.columns) ? s.columns : [], rows = cut(s.rows, 'rows'), sevCol = cols.findIndex(c => /^severity$/i.test(c));
        body = head + `<div class="sbody"><table class="stable"><thead><tr>${cols.map(c => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${(Array.isArray(r) ? r : cols.map(c => r[c])).map((c, k) => { const v = c == null ? '' : String(c);
          if (k === sevCol && /^(critical|high|medium|low)$/i.test(v)) return `<td><span class="sev ${v.toLowerCase()}">${esc(v)}</span></td>`;
          return /^[-+]?[\d.,]+%?$/.test(v.trim()) ? `<td class="num">${esc(v)}</td>` : `<td${k === 0 ? ' class="id"' : ''}>${md(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${s.note ? `<p class="note">${md(s.note)}</p>` : ''}</div>`;
        break; }
      case 'list': default: {
        const a = cut(s.items || s.bullets, 'items');
        body = head + `<div class="sbody"><ul class="blist">${a.map(x => `<li>${md(typeof x === 'string' ? x : x.title || x.text || '')}</li>`).join('')}</ul></div>`;
      }
    }
    if (MID.has(t) || (t === 'bars' && !s.vertical)) body = body.replace('<div class="sbody">', '<div class="sbody mid">');
    const srcs = (Array.isArray(s.source) ? s.source : s.source ? [s.source] : []).map(x => typeof x === 'string' ? (/^#|^https?:|\.md$|\.html?$/.test(x) ? link(x, esc(x.replace(/^#view=/, ''))) : md(x)) : link(x.href, md(x.label || x.href)));
    const left = srcs.length ? `<span class="src">Source: ${srcs.join(' · ')}</span>` : `<span class="conf">${esc([D.title, D.confidential].filter(Boolean).join(' · '))}</span>`;
    const foot = `<footer>${left}<span class="stamp">${esc(stamp)}${stamp ? ' · ' : ''}${n} / ${N}</span></footer>`;
    return `<section class="${cls}" data-type="${t}" data-visual="${VISUAL.has(t) ? 1 : 0}">${body}${foot}${s.notes ? `<aside class="notes" hidden>${esc(s.notes)}</aside>` : ''}</section>`;
  }).join('\n');

  const share = visual + text ? visual / (visual + text) : 1;
  if (visual + text >= 5 && share < MIN_VISUAL) warnings.push(`only ${Math.round(share * 100)}% of content slides are visual (${visual} of ${visual + text}); at least ${MIN_VISUAL * 100}% must be charts, maps or diagrams — turn lists and tables into kpis, bars, stacked, heatmap, flow, layers or roadmap slides`);
  return { html, count: N, warnings, stats: { visual, text, share, types } };

  function legend(names) { return `<div class="legend">${names.map(([l, tn], j) => `<span><i class="${TONES.includes(tn) ? 't-' + tn : 't-' + (PALETTE.includes(tn) ? tn : PALETTE[j % 6])}"></i>${md(l)}</span>`).join('')}</div>`; }
}

module.exports = { render, TYPES, VISUAL, STRUCTURAL, MIN_VISUAL, LIMIT };
