/* ECI flowchart viewer: draws step-by-step flowcharts from data as inline SVG.
 * Plain JavaScript, no dependencies, works offline. Inline it (with eci-flowcharts.css) into the
 * master HTML through its build script; never load it from a URL.
 *
 *   ECIFlowcharts.load(data)                           load the data (mount does this too)
 *   ECIFlowcharts.mount(containerElement, data)        the full viewer (legend, filters, list, chart)
 *   ECIFlowcharts.moduleCharts(moduleId)               HTML of every chart of one module (for module pages)
 *   ECIFlowcharts.count()                              number of charts (use it for every count you show)
 *
 * data = {
 *   groups:  { key: ['Label', '--c1'], ... }            families, each with a colour variable --c1..--c9
 *   modules: [ { id: 'SD', name: 'Service Dispatch' }, ... ]   every functional module, in display order
 *   charts:  [ { g: 'groupKey', t: 'Title', d: 'One sentence', ref: 'files · classes · procedures',
 *                m: ['SD', 'WO'],                        modules it belongs to ([] = cross-module)
 *                n: [ [id, type, label, row, col], ... ],
 *                e: [ [fromId, toId, 'optional edge label'], ... ] }, ... ]
 * }
 * Node types: s start/end · u user action · p system step · d decision · b data/database ·
 *             x external system · o document/output · a AI · r exception/stop
 * Layout: row 0.. top to bottom; col 0..3 (main path in col 1). Edges labelled yes/ok/... draw green,
 * no/fail/... red; edges that go back up draw dashed in an outer lane.
 * Chart numbers F1, F2... follow the order of data.charts: append new charts at the end so numbers stay
 * stable; the list is grouped by family. Deep links: #flowchart-F12 opens a chart.
 */
(function (global) {
  'use strict';
  var FCT = { s: ['--c3', 'Start / end', '●'], u: ['--c2', 'User action', '👤'], p: ['--c1', 'System step', '⚙️'],
    d: ['--c4', 'Decision', '◆'], b: ['--c8', 'Data / database', '🗄️'], x: ['--c7', 'External / integration', '🔌'],
    o: ['--c9', 'Document / output', '📄'], a: ['--c6', 'AI', '✨'], r: ['--c5', 'Exception / stop', '⛔'] };
  var ML = 56, MR = 56, MT = 14, MB = 14, COLW = 240, ROWH = 124, uidN = 0;
  var D = { groups: {}, modules: [], charts: [] };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Wrap a label into lines; never cut text off.
  function wrap(t, max) {
    var w = String(t).split(' '), L = [], cur = '';
    w.forEach(function (x) { if (cur && (cur + ' ' + x).length > max) { L.push(cur); cur = x; } else { cur = cur ? cur + ' ' + x : x; } });
    if (cur) L.push(cur);
    return L;
  }

  function svg(fc) {
    var uid = 'efc' + (uidN++), N = {}, list = [], maxC = 0, maxR = 0;
    fc.n.forEach(function (a) {
      var o = { id: a[0], t: a[1], l: a[2], r: a[3], c: a[4] };
      o.dm = o.t === 'd'; o.lines = wrap(o.l, o.dm ? 19 : 26); o.w = o.dm ? 214 : 204;
      o.h = o.dm ? Math.max(100, o.lines.length * 15 + 52) : Math.max(58, o.lines.length * 15 + 28);
      o.cx = ML + o.c * COLW + COLW / 2; N[o.id] = o; list.push(o);
      if (o.c > maxC) maxC = o.c; if (o.r > maxR) maxR = o.r;
    });
    var RH = ROWH; list.forEach(function (o) { if (o.h + 50 > RH) RH = o.h + 50; });
    list.forEach(function (o) { o.cy = MT + o.r * RH + RH / 2; });
    var cols = Math.max(maxC + 1, 3), W = ML + cols * COLW + MR, H = MT + (maxR + 1) * RH + MB;
    function occ(col, r1, r2) { return list.some(function (o) { return o.c === col && o.r > r1 && o.r < r2; }); }
    function rowR(r, c) { return list.some(function (o) { return o.r === r && o.c > c; }); }
    function rowL(r, c) { return list.some(function (o) { return o.r === r && o.c < c; }); }
    var laneR = 0, laneL = 0, E = '', LB = '', MK = {};
    function ecol(lab) { if (/^(yes|ok|approved|won|valid|in stock|full)\b/i.test(lab)) return '--c3'; if (/^(no|lost|declined|fail|rejected|invalid|blocked)\b/i.test(lab)) return '--c5'; return '--muted'; }
    fc.e.forEach(function (e) {
      var a = N[e[0]], b = N[e[1]]; if (!a || !b) return; var lab = e[2] || '', pts;
      if (b.r > a.r) {
        if (a.c === b.c) {
          if (b.r - a.r > 1 && occ(a.c, a.r, b.r)) { var lx = a.cx + a.w / 2 + 16; pts = [[a.cx + a.w / 2, a.cy], [lx, a.cy], [lx, b.cy], [b.cx + b.w / 2, b.cy]]; }
          else pts = [[a.cx, a.cy + a.h / 2], [b.cx, b.cy - b.h / 2]];
        } else {
          var y1 = a.cy + a.h / 2, y2 = b.cy - b.h / 2, my;
          if (b.r - a.r > 1 && occ(b.c, a.r, b.r) && !occ(a.c, a.r, b.r)) my = y2 - 16; else my = y1 + 16;
          pts = [[a.cx, y1], [a.cx, my], [b.cx, my], [b.cx, y2]];
        }
      } else if (b.r === a.r) {
        pts = b.c > a.c ? [[a.cx + a.w / 2, a.cy], [b.cx - b.w / 2, b.cy]] : [[a.cx - a.w / 2, a.cy], [b.cx + b.w / 2, b.cy]];
      } else {
        // loop back up: leave from the bottom, run in an outer lane, enter the target from a clear side (or from the top)
        var y0 = a.cy + a.h / 2, ya = y0 + 14, rOK = !rowR(b.r, b.c), lOK = !rowL(b.r, b.c), lane, li;
        if (rOK || !lOK) {
          li = laneR; lane = ML + cols * COLW + 16 + (laneR++) * 12;
          if (rOK) pts = [[a.cx, y0], [a.cx, ya], [lane, ya], [lane, b.cy], [b.cx + b.w / 2, b.cy]];
          else { var yt = b.cy - b.h / 2 - 14; pts = [[a.cx, y0], [a.cx, ya], [lane, ya], [lane, yt], [b.cx, yt], [b.cx, b.cy - b.h / 2]]; }
          pts.side = 'R';
        } else { li = laneL; lane = ML - 16 - (laneL++) * 12; pts = [[a.cx, y0], [a.cx, ya], [lane, ya], [lane, b.cy], [b.cx - b.w / 2, b.cy]]; pts.side = 'L'; }
        pts.loopX = lane; pts.loopY = (ya + b.cy) / 2 + (li % 3) * 24 - 24;
      }
      var col = ecol(lab); MK[col] = 1;
      var d = 'M' + pts.map(function (p) { return Math.round(p[0]) + ',' + Math.round(p[1]); }).join(' L');
      E += '<path d="' + d + '" style="fill:none;stroke:var(' + col + ');stroke-width:2' + (b.r < a.r ? ';stroke-dasharray:6 4' : '') + '" marker-end="url(#' + uid + col + ')"/>';
      if (lab) {
        var p0 = pts[0], p1 = pts[1], vert = Math.abs(p1[0] - p0[0]) < 1, lx2, ly, anc;
        if (pts.loopX !== undefined) { ly = pts.loopY; if (pts.side === 'R') { lx2 = pts.loopX - 6; anc = 'end'; } else { lx2 = pts.loopX + 6; anc = 'start'; } }
        else if (pts.length === 4 && b.r > a.r) { lx2 = b.cx + 7; ly = b.cy - b.h / 2 - 9; anc = 'start'; }
        else if (vert) { lx2 = p0[0] + 7; ly = p0[1] + (p1[1] > p0[1] ? 20 : -10); anc = 'start'; }
        else { lx2 = p0[0] + (p1[0] > p0[0] ? 1 : -1) * Math.min(34, Math.abs(p1[0] - p0[0]) / 2); ly = p0[1] - 7; anc = 'middle'; }
        var tw = lab.length * 6.6 + 12, rx = anc === 'start' ? lx2 - 5 : (anc === 'end' ? lx2 - tw + 5 : lx2 - tw / 2);
        LB += '<rect x="' + Math.round(rx) + '" y="' + Math.round(ly - 12) + '" width="' + Math.round(tw) + '" height="17" rx="8" style="fill:var(--panel);stroke:var(' + col + ');stroke-width:1.2"/>' +
          '<text x="' + Math.round(anc === 'start' ? lx2 + 1 : (anc === 'end' ? lx2 - 1 : lx2)) + '" y="' + Math.round(ly + 1) + '" text-anchor="' + anc + '" style="font-size:11px;font-weight:700;fill:var(' + (col === '--muted' ? '--muted' : col) + ')">' + esc(lab) + '</text>';
      }
    });
    var defs = '<defs>' + Object.keys(MK).map(function (c) { return '<marker id="' + uid + c + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(' + c + ')"/></marker>'; }).join('') + '</defs>';
    var NS = '';
    list.forEach(function (o) {
      var k = FCT[o.t] || FCT.p, c = k[0], st = 'fill:var(' + c + 's);stroke:var(' + c + ');stroke-width:2', x = o.cx - o.w / 2, y = o.cy - o.h / 2, w = o.w, h = o.h, sh;
      if (o.t === 's') sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (h / 2) + '" style="' + st + ';stroke-width:2.5"/>';
      else if (o.t === 'd') sh = '<polygon points="' + o.cx + ',' + y + ' ' + (x + w) + ',' + o.cy + ' ' + o.cx + ',' + (y + h) + ' ' + x + ',' + o.cy + '" style="' + st + '"/>';
      else if (o.t === 'b') sh = '<path d="M' + x + ',' + (y + 8) + ' a' + (w / 2) + ',8 0 0,1 ' + w + ',0 v' + (h - 16) + ' a' + (w / 2) + ',8 0 0,1 -' + w + ',0 z" style="' + st + '"/><path d="M' + x + ',' + (y + 8) + ' a' + (w / 2) + ',8 0 0,0 ' + w + ',0" style="fill:none;stroke:var(' + c + ');stroke-width:2"/>';
      else if (o.t === 'o') sh = '<path d="M' + x + ',' + y + ' h' + w + ' v' + (h - 10) + ' q' + (-w / 4) + ',14 ' + (-w / 2) + ',0 t' + (-w / 2) + ',0 z" style="' + st + '"/>';
      else if (o.t === 'x') sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" style="' + st + ';stroke-dasharray:7 4"/>';
      else if (o.t === 'a') sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="18" style="' + st + ';stroke-width:3"/>';
      else if (o.t === 'u') sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" style="' + st + '"/>';
      else sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" style="' + st + (o.t === 'r' ? ';stroke-width:2.5' : '') + '"/>';
      var n = o.lines.length, ty = o.cy - (n - 1) * 7.5 + 4, tx = '';
      o.lines.forEach(function (L, i) { tx += '<tspan x="' + o.cx + '" y="' + (ty + i * 15) + '">' + (i === 0 ? k[2] + ' ' : '') + esc(L) + '</tspan>'; });
      NS += '<g>' + sh + '<text text-anchor="middle" style="font-size:12.5px;font-weight:' + (o.t === 's' || o.t === 'd' ? 700 : 500) + ';fill:var(--ink)">' + tx + '</text><title>' + esc(k[1] + ': ' + o.l) + '</title></g>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" style="max-width:' + W + 'px" role="img" aria-label="' + esc(fc.t) + ' flowchart">' + defs + E + NS + LB + '</svg>';
  }

  function modName(id) { var m = D.modules.filter(function (x) { return x.id === id; })[0]; return m ? m.name : id; }
  function card(i, fit, noId) {
    var f = D.charts[i], g = D.groups[f.g] || ['Other', '--c9'];
    var chips = (f.m && f.m.length) ? f.m.map(function (k) { return '<a class="pill modchip" href="#module-' + esc(k) + '" title="' + esc(modName(k)) + '">' + esc(k) + '</a>'; }).join('') : '<span class="pill">cross-module</span>';
    return '<div class="fchead"' + (noId ? '' : ' id="flowchart-' + f.no + '"') + '><h4><span class="mono" style="color:var(' + g[1] + ')">' + f.no + '</span> · ' + esc(f.t) + '</h4><span class="fcpills"><span class="pill" style="background:var(' + g[1] + 's);color:var(' + g[1] + ')">' + esc(g[0]) + '</span>' + chips + '</span></div>' +
      '<p class="fcmeta">' + esc(f.d) + '</p><div class="fccanvas' + (fit ? ' fit' : '') + '">' + svg(f) + '</div><p class="fcref">📁 ' + esc(f.ref) + '</p>';
  }
  function order() { var o = []; Object.keys(D.groups).forEach(function (g) { D.charts.forEach(function (f, i) { if (f.g === g) o.push(i); }); }); D.charts.forEach(function (f, i) { if (!D.groups[f.g]) o.push(i); }); return o; }

  // Load the data without drawing the viewer (enough for moduleCharts on module pages).
  function load(data) { D = data; D.charts.forEach(function (f, i) { f.no = 'F' + (i + 1); f.m = f.m || []; }); }

  function mount(root, data) {
    load(data);
    root.classList.add('eci-fc');
    root.innerHTML =
      '<div class="fclegend"></div>' +
      '<div class="fcbar"><div class="fcgroups"></div>' +
      '<select class="fcmod" aria-label="Filter flowcharts by module"></select>' +
      '<input class="fcfilter" type="search" placeholder="Filter charts…" aria-label="Filter flowcharts">' +
      '<button class="fcbtn fcprev" type="button">◀ Prev</button><button class="fcbtn fcnext" type="button">Next ▶</button>' +
      '<button class="fcbtn fcfit" type="button">Zoom: fit</button><button class="fcbtn fcallbtn" type="button">Show all</button></div>' +
      '<div class="fcwrap"><div class="fclist" role="listbox" aria-label="Flowcharts"></div><div class="card fcview"></div></div>' +
      '<div class="fcall" hidden></div>';
    var $ = function (c) { return root.querySelector(c); };
    var view = $('.fcview'), listEl = $('.fclist'), all = $('.fcall'), wrapEl = $('.fcwrap');
    var cur = 0, group = 'all', mod = '', fitOn = true, allOn = false;

    $('.fclegend').innerHTML = Object.keys(FCT).map(function (k) {
      var t = FCT[k], r = { s: '999px', u: '12px', p: '4px', d: '4px', b: '12px 12px 6px 6px', x: '6px', o: '4px 4px 14px 14px', a: '16px', r: '4px' }[k];
      return '<span style="--lc:var(' + t[0] + ');--ls:var(' + t[0] + 's);border-radius:' + r + (k === 'x' ? ';border-style:dashed' : '') + '">' + t[2] + ' ' + t[1] + '</span>';
    }).join('') + '<span style="--lc:var(--c3);--ls:var(--c3s);border-radius:999px">→ green arrow = yes</span><span style="--lc:var(--c5);--ls:var(--c5s);border-radius:999px">→ red arrow = no</span><span style="--lc:var(--muted);--ls:var(--soft);border-radius:999px">⇢ dashed = loop back</span>';

    function matches(f) {
      if (group !== 'all' && f.g !== group) return false;
      if (mod === '-' && f.m.length) return false;
      if (mod && mod !== '-' && f.m.indexOf(mod) < 0) return false;
      var q = ($('.fcfilter').value || '').toLowerCase().trim(); if (!q) return true;
      var hay = (f.t + ' ' + f.d + ' ' + f.ref + ' ' + f.m.join(' ') + ' ' + f.n.map(function (n) { return n[2]; }).join(' ')).toLowerCase();
      return q.split(/\s+/).every(function (t) { return hay.indexOf(t) >= 0; });
    }
    function visible() { return order().filter(function (i) { return matches(D.charts[i]); }); }
    function renderList() {
      var html = '', last = '';
      order().forEach(function (i) {
        var f = D.charts[i]; if (!matches(f)) return; var g = D.groups[f.g] || ['Other', '--c9'];
        if (f.g !== last) { html += '<div class="gh" style="--gc:var(' + g[1] + ')">' + esc(g[0]) + '</div>'; last = f.g; }
        html += '<button type="button" class="fcitem' + (i === cur ? ' on' : '') + '" data-i="' + i + '" style="--gc:var(' + g[1] + ')"><span class="no">' + f.no + '</span><span>' + esc(f.t) + '</span></button>';
      });
      listEl.innerHTML = html || '<div style="padding:12px;color:var(--muted)">No charts match.</div>';
    }
    function open(i) { cur = i; view.innerHTML = card(i, fitOn); listEl.querySelectorAll('.fcitem').forEach(function (b) { b.classList.toggle('on', +b.dataset.i === i); }); if (allOn) toggleAll(false); return view; }
    function step(d) { var v = visible(); if (!v.length) return; var k = v.indexOf(cur); k = k < 0 ? 0 : (k + d + v.length) % v.length; open(v[k]); view.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    function toggleAll(on) { allOn = on; var b = $('.fcallbtn'); b.classList.toggle('on', on); b.textContent = on ? 'Single view' : 'Show all'; wrapEl.hidden = on; all.hidden = !on; if (on) all.innerHTML = visible().map(function (i) { return '<div class="card">' + card(i, true) + '</div>'; }).join(''); }
    function refresh() { renderList(); var v = visible(); if (v.length && v.indexOf(cur) < 0) open(v[0]); if (allOn) toggleAll(true); }

    $('.fcgroups').innerHTML = '<button type="button" class="fcbtn on" data-g="all">All (' + D.charts.length + ')</button>' + Object.keys(D.groups).map(function (k) {
      var n = D.charts.filter(function (f) { return f.g === k; }).length;
      return '<button type="button" class="fcbtn" data-g="' + esc(k) + '" style="border-color:var(' + D.groups[k][1] + ')">' + esc(D.groups[k][0]) + ' (' + n + ')</button>';
    }).join('');
    $('.fcmod').innerHTML = '<option value="">All modules</option>' + D.modules.map(function (m) {
      var n = D.charts.filter(function (f) { return f.m.indexOf(m.id) >= 0; }).length;
      return '<option value="' + esc(m.id) + '">' + esc(m.id) + ' · ' + esc(m.name) + ' (' + n + ')</option>';
    }).join('') + '<option value="-">Cross-module / platform-wide</option>';
    $('.fcgroups').addEventListener('click', function (ev) { var b = ev.target.closest('[data-g]'); if (!b) return; group = b.dataset.g; this.querySelectorAll('.fcbtn').forEach(function (x) { x.classList.toggle('on', x === b); }); refresh(); });
    $('.fcmod').addEventListener('change', function () { mod = this.value; refresh(); });
    $('.fcfilter').addEventListener('input', refresh);
    listEl.addEventListener('click', function (ev) { var b = ev.target.closest('.fcitem'); if (b) open(+b.dataset.i); });
    $('.fcprev').addEventListener('click', function () { step(-1); });
    $('.fcnext').addEventListener('click', function () { step(1); });
    $('.fcfit').addEventListener('click', function () { fitOn = !fitOn; this.textContent = 'Zoom: ' + (fitOn ? 'fit' : '100%'); root.querySelectorAll('.fccanvas').forEach(function (c) { c.classList.toggle('fit', fitOn); }); });
    $('.fcallbtn').addEventListener('click', function () { toggleAll(!allOn); });

    function fromHash() { var h = location.hash.match(/^#flowchart-F(\d+)$/); if (!h) return; var i = +h[1] - 1; if (D.charts[i]) { if (mod || group !== 'all') { mod = ''; group = 'all'; $('.fcmod').value = ''; renderList(); } open(i).scrollIntoView({ block: 'start' }); } }
    window.addEventListener('hashchange', fromHash);
    renderList(); var v = visible(); open(v.length ? v[0] : 0); fromHash();
  }

  // Every chart of one module, drawn in place (for module pages). Wrap the result in an element with class "eci-fc".
  function moduleCharts(id) {
    var ix = order().filter(function (i) { return (D.charts[i].m || []).indexOf(id) >= 0; });
    if (!ix.length) return '<p class="modfc-none">No flowchart for this module yet: this is a gap to fix.</p>';
    return '<h4 class="modfc-h">Flowcharts for this module (' + ix.length + ')</h4>' + ix.map(function (i) { return '<div class="card modfc">' + card(i, true, true) + '</div>'; }).join('');
  }

  global.ECIFlowcharts = { load: load, mount: mount, moduleCharts: moduleCharts, svg: svg, count: function () { return D.charts.length; }, types: FCT };
})(window);
