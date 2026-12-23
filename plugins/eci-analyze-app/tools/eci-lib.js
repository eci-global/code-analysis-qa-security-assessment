// Shared helpers for the eci-analyze-app tools in ../bin. No dependencies beyond Node.js 18+.
'use strict';
const fs = require('fs'), path = require('path');

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = s => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const PLUGIN_ROOT = path.resolve(__dirname, '..');

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const n = argv[i + 1]; if (n === undefined || n.startsWith('--')) o[k] = true; else { o[k] = n; i++; } }
    else o._.push(a);
  }
  return o;
}

// Walk up from a folder to the assessment work folder (the one holding analysis/inputs.yaml or analysis/state.json).
function findWorkDir(start) {
  let d = path.resolve(start || process.cwd());
  for (;;) {
    if (fs.existsSync(path.join(d, 'analysis', 'inputs.yaml')) || fs.existsSync(path.join(d, 'analysis', 'state.json'))) return d;
    if (path.basename(d) === 'analysis' && fs.existsSync(path.join(d, 'inputs.yaml'))) return path.dirname(d);
    const p = path.dirname(d); if (p === d) return null; d = p;
  }
}

// Minimal reader for inputs.yaml: two levels (section: / key: value), comments and quotes stripped. The git-ignored
// analysis/inputs.local.yaml (machine-specific values in a group repo, shared rule 22) is read after it and wins.
function readInputs(workDir) {
  const out = {};
  for (const name of ['inputs.yaml', 'inputs.local.yaml']) readYaml2(path.join(workDir, 'analysis', name), out);
  return out;
}
function readYaml2(f, out) {
  if (!fs.existsSync(f)) return out;
  let sec = null;
  for (const raw of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '').replace(/^#.*$/, '');
    if (!line.trim()) continue;
    const m = line.match(/^(\s*)([A-Za-z0-9_]+):\s*(.*)$/); if (!m) continue;
    let v = m[3].trim().replace(/^["']|["']$/g, '');
    if (!m[1]) { if (v === '') { sec = m[2]; out[sec] = out[sec] || {}; } else { out[m[2]] = v; sec = null; } }
    else if (sec) out[sec][m[2]] = v;
  }
  return out;
}

// ---------- secret and personal-data shapes (values are never printed): see eci-secrets.js ----------
const S = require('./eci-secrets.js');
const { scanText, scanPaths, walk } = S;

// ---------- markdown to HTML (headings with ids, lists, tables, code, quotes, links) ----------
function mdInline(s, ctx) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
  s = esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) => `<img alt="${alt}" src="${ctx && ctx.image ? ctx.image(src) : src}">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, h) => `<a href="${ctx && ctx.link ? ctx.link(h) : h}">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  s = s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${esc(codes[+i])}</code>`);
  return ctx && ctx.post ? ctx.post(s) : s;
}
function md2html(src, ctx = {}) {
  const lines = src.replace(/\r/g, '').split('\n'); const out = []; const toc = []; const used = {};
  let i = 0; const prefix = ctx.idPrefix || '';
  const hid = t => { let id = prefix + slug(t); if (used[id]) id += '-' + (++used[id]); else used[id] = 1; return id; };
  while (i < lines.length) {
    let l = lines[i];
    if (/^```/.test(l)) { const lang = l.slice(3).trim(); const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++;
      out.push(`<pre${lang ? ` data-lang="${esc(lang)}"` : ''}><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) { const n = h[1].length, t = h[2].replace(/\s+#+$/, ''); const id = hid(t); if (n <= 3) toc.push({ n, id, t }); out.push(`<h${n} id="${id}">${mdInline(t, ctx)}</h${n}>`); i++; continue; }
    if (/^\s*(---|\*\*\*|___)\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^\s*\|/.test(l) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const row = r => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
      const head = row(l); i += 2; const body = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) body.push(row(lines[i++]));
      const sevCol = head.findIndex(c => /^severity$/i.test(c));
      out.push(`<div class="tblwrap"><table class="sortable"><thead><tr>${head.map(c => `<th>${mdInline(c, ctx)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map((c, k) => k === sevCol && /^(Critical|High|Medium|Low|Info)$/i.test(c) ? `<td class="sev sev-${c[0].toUpperCase() + c.slice(1).toLowerCase()}">${esc(c)}</td>` : `<td>${mdInline(c, ctx)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^>\s?/.test(l)) { const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${md2html(buf.join('\n'), { ...ctx, idPrefix: prefix + 'q-' }).html}</blockquote>`); continue; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l); const items = [];
      while (i < lines.length && (/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) && !/^\s{4,}/.test(lines[i])) items.push(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, ''));
        else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map(t => `<li>${mdInline(t.replace(/^\[( |x)\]\s*/i, (m, x) => x.trim() ? '☑ ' : '☐ '), ctx)}</li>`).join('')}</${tag}>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>\s?|\s*\||\s*([-*+]|\d+[.)])\s+)/.test(lines[i])) buf.push(lines[i++]);
    if (buf.length) out.push(`<p>${mdInline(buf.join(' '), ctx)}</p>`); else i++;
  }
  return { html: out.join('\n'), toc };
}

// The web host kind of a repository URL: azure, gitlab, bitbucket or github (GitHub, GitHub Enterprise, Gitea,
// Forgejo and anything else that uses /blob/<commit>/<path>#L<n>).
function repoHost(repoWebUrl) {
  const u = String(repoWebUrl || '');
  if (/dev\.azure\.com|visualstudio\.com|\/_git\//i.test(u)) return 'azure';
  if (/gitlab/i.test(u)) return 'gitlab';
  if (/bitbucket/i.test(u)) return 'bitbucket';
  return 'github';
}
// URL of path:line (or a line range) at a commit. template (optional) overrides the detected host:
// placeholders {repo} {commit} {path} {line} {end}, e.g. "{repo}/src/{commit}/{path}#L{line}".
function lineUrl(repoWebUrl, commit, p, a, b, template) {
  const repo = String(repoWebUrl || '').replace(/\/$/, ''), ep = encodeURI(p);
  if (template) return template.replace(/\{repo\}/g, repo).replace(/\{commit\}/g, commit).replace(/\{path\}/g, ep).replace(/\{line\}/g, a).replace(/\{end\}/g, b || a);
  switch (repoHost(repo)) {
    case 'azure': return `${repo}?path=/${ep}&version=GC${commit}&line=${a}&lineEnd=${b || a}&lineStartColumn=1`;
    case 'gitlab': return `${repo}/-/blob/${commit}/${ep}#L${a}${b ? '-' + b : ''}`;
    case 'bitbucket': return `${repo}/src/${commit}/${ep}#lines-${a}${b ? ':' + b : ''}`;
    default: return `${repo}/blob/${commit}/${ep}#L${a}${b ? '-L' + b : ''}`;
  }
}
// Link "path/to/file.ext:12" or ":12-20" to the repository at a commit (host detected from the URL, or a template).
function lineLinker(repoWebUrl, commit, template) {
  if (!commit || (!repoWebUrl && !template)) return s => s;
  const url = (p, a, b) => lineUrl(repoWebUrl, commit, p, a, b, template);
  const re = /(?<![\w/.-])((?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.[A-Za-z0-9]{1,8}):(\d+)(?:[-–](\d+))?(?![\w])/g;
  // only outside tags and existing links
  return html => html.split(/(<a\b[^>]*>.*?<\/a>|<[^>]+>)/s).map(part => part.startsWith('<') ? part
    : part.replace(re, (m, p, a, b) => `<a class="ref" href="${esc(url(p, a, b))}" target="_blank" rel="noopener">${m}</a>`)).join('');
}

module.exports = { esc, slug, args, findWorkDir, readInputs, scanText, scanPaths, walk, redactText: S.redactText, redactFile: S.redactFile, scanFile: S.scanFile, writeFileSafe: S.writeFileSafe, md2html, mdInline, lineLinker, lineUrl, repoHost, PLUGIN_ROOT };
