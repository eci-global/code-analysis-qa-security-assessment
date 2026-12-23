// eci-style — the chat look of eci-analyze-app (shared rule 24, references/response-style.md): colour chips,
// bar charts, gauges, sparklines and markdown tables built the same way on every machine. Pure functions;
// used by bin/eci-chart and bin/eci-setup-check. Colour comes from emoji, which every Claude Code client shows.
'use strict';
const path = require('path');

const STATUS = {
  ok: '🟢', pass: '🟢', done: '🟢', complete: '🟢', yes: '🟢', ready: '🟢', approved: '🟢',
  warn: '🟡', partial: '🟡', running: '🟡', stale: '🟡', optional: '🟡', behind: '🟡',
  fail: '🔴', failed: '🔴', blocked: '🔴', error: '🔴', no: '🔴', missing: '🔴', gated: '🔴',
  pending: '⚪', skip: '⚪', skipped: '⚪', 'not started': '⚪', none: '⚪', 'n/a': '⚪',
  info: '🔵', note: '🔵'
};
const SEVERITY = { critical: '🟥', high: '🟧', medium: '🟨', low: '🟦', info: '⬜', informational: '⬜' };
const WAVE = { now: '🟥', next: '🟧', later: '🟦' };
const STAGES = [['analysis', 'A'], ['security', 'S'], ['test', 'T'], ['modernize', 'M'], ['score', 'C']];
const LOGO = path.join(__dirname, '..', 'assets', 'eci-logo.png');
const LOGO_DARK = path.join(__dirname, '..', 'assets', 'eci-logo-dark.png');

const key = s => String(s == null ? '' : s).trim().toLowerCase();
// A chip: colour + word. Unknown words get the info colour only when asked; otherwise no chip.
function chip(word, fallback) {
  const k = key(word); const c = STATUS[k] || SEVERITY[k] || WAVE[k] || fallback;
  return c ? `${c} ${word}` : String(word);
}
const colourFor = label => SEVERITY[key(label)] || WAVE[key(label)] || (STATUS[key(label)] && { '🟢': '🟩', '🟡': '🟨', '🔴': '🟥', '⚪': '⬜', '🔵': '🟦' }[STATUS[key(label)]]) || '🟦';

// Horizontal bar of `width` squares for value/max, in the label's colour (severity, wave, status) or blue.
function bar(value, max, width = 10, colour = '🟦') {
  const v = Math.max(0, Number(value) || 0), m = Math.max(Number(max) || 0, v, 1e-9);
  const n = v > 0 ? Math.max(1, Math.round(v / m * width)) : 0;
  return colour.repeat(n) + '▫️'.repeat(Math.max(0, width - n));
}
// Gauge for a percentage: green from 80, yellow from 50, red below.
function gauge(pct, width = 10) {
  const p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const colour = p >= 80 ? '🟩' : p >= 50 ? '🟨' : '🟥', n = Math.round(p / 100 * width);
  return `${colour.repeat(n)}${'⬜'.repeat(width - n)} **${p}%**`;
}
const SPARK = '▁▂▃▄▅▆▇█';
function spark(values) {
  const v = values.map(Number).filter(n => !isNaN(n)); if (!v.length) return '';
  const lo = Math.min(...v), hi = Math.max(...v);
  return v.map(n => SPARK[hi === lo ? 3 : Math.round((n - lo) / (hi - lo) * 7)]).join('');
}
// One square per item, in its colour: a stacked strip such as 🟥🟥🟧🟨🟨🟨.
function strip(pairs, cap = 30) {
  const total = pairs.reduce((s, [, n]) => s + (Number(n) || 0), 0); if (!total) return '';
  const scale = total > cap ? cap / total : 1;
  return pairs.map(([l, n]) => colourFor(l).repeat(Math.round((Number(n) || 0) * scale) || ((Number(n) || 0) > 0 ? 1 : 0))).join('');
}
// Stage strip for state.json: A🟢 S🟢 T⚪ M⚪ C⚪
function stages(st) {
  const s = (st && st.stages) || {};
  return STAGES.map(([k, l]) => `${l}${STATUS[key((s[k] || {}).status || 'pending')] || '⚪'}`).join(' ');
}
const cell = v => String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
function table(head, rows, align) {
  const a = align || head.map(() => '---');
  return [`| ${head.map(cell).join(' | ')} |`, `|${a.map(x => x === 'r' ? '---:' : x === 'c' ? ':---:' : '---').join('|')}|`]
    .concat(rows.map(r => `| ${r.map(cell).join(' | ')} |`)).join('\n');
}
// A bar chart as a table: label, bar, value (and share).
function barTable(pairs, opts = {}) {
  const max = Math.max(...pairs.map(([, n]) => Number(n) || 0), 0), tot = pairs.reduce((s, [, n]) => s + (Number(n) || 0), 0);
  return table([opts.label || 'Item', opts.title || '', opts.value || 'Count'],
    pairs.map(([l, n]) => [chip(l), bar(n, max, opts.width || 10, colourFor(l)), opts.share && tot ? `${n} (${Math.round(n / tot * 100)}%)` : n]), ['', '', 'r']);
}
// The banner line that opens the wizard and the main responses: the real ECI logo (shown by clients that
// render markdown images), then the title. Never redraw the logo (shared rule 9).
const fileUrl = p => 'file:///' + path.resolve(p).replace(/\\/g, '/').replace(/^\/+/, '').replace(/ /g, '%20');
function banner(title, sub) {
  return `![ECI](${fileUrl(LOGO)})\n\n## ${title}${sub ? `\n${sub}` : ''}`;
}

module.exports = { STATUS, SEVERITY, WAVE, STAGES, LOGO, LOGO_DARK, chip, bar, gauge, spark, strip, stages, table, barTable, banner, fileUrl, colourFor };
