// eci-analyze-app secret detector and redactor (shared rule 3 as code). No dependencies beyond Node.js 18+.
// Finds secret shapes (keys, tokens, passwords, connection-string and URL passwords, JWTs, auth headers) and
// personal data or internal addresses (emails, phone numbers, IPv4). Values are never returned in a printable
// field: each hit carries only file, line, type, level and the value's length and shape. The offsets used to
// redact are kept on non-enumerable properties, so JSON.stringify and console output never show them.
//
// Coverage beyond a plain per-line regex scan:
// - whole-text matching, so `password:` on one line and its quoted value on the next is still found;
// - a "joined" pass that undoes string concatenation and line continuations ("AKIA" + "IOSF…", `\`-newline);
// - a decoded pass over base64, base64url, hex and percent-encoded runs (two levels deep);
// - files of any text encoding (UTF-8, UTF-16 with or without BOM), gzip files, zip-based files
//   (docx, xlsx, pptx, odt, zip, jar) and PDF streams.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');

const PLACEHOLDER = /^(\*{3,}|x{3,}|<[^>]*>|\$\{[^}]*\}|\{\{[^}]*\}\}|%[A-Za-z_][A-Za-z0-9_]*%|\$[A-Za-z_][A-Za-z0-9_]*|\$\([^)]*\)|changeme|example|placeholder|redacted|masked|none|null|true|false|password|passwd|secret|pass|pwd|user|username|\.\.\.)$/i;
// Values that are code references rather than literals (env lookups, dotted names, calls, paths with a line).
const CODE_REF = v => /[()[\]]/.test(v) || /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)+$/.test(v) || /^[A-Z][A-Z0-9_]*$/.test(v) || /\.[a-z]{1,5}:\d+$/.test(v) || /^(\.{1,2}\/|\/|~\/|https?:\/\/)/.test(v);
// The value of a key=value hit without the text around it: JSON or C escapes after it (`***\"` read from a
// JSON string), Markdown code ticks, quotes and trailing punctuation.
const core = v => v.replace(/(?:\\[nrt"'\\/]?)+$/, '').replace(/^[`'"]+/, '').replace(/[`'".,;:)\]}]+$/, '');
// key=value hits in assessment outputs that are not secrets (0.28.1). m = the whole match, v = the value.
const NOT_A_VALUE = (v, m) => {
  const c = core(v);
  if (!c || /^\*{3,}$/.test(c) || PLACEHOLDER.test(c) || CODE_REF(c)) return true; // already masked, a placeholder, a code reference
  if (/^\|/.test(v)) return true; // regex alternation in a search pattern: `Password=|pwd=` (the "value" is the next branch)
  if (/^\d+(?:\|\d+)+(?:,|$)/.test(c)) return true; // rule counters: `rule.conn_password=61|28` (also as a CSV cell)
  if (/^(?:await|new|null|nil|none|undefined|string\.empty|default|this|self|typeof|getenv)$/i.test(c)) return true; // code: `var pwd = await …`
  // A code variable in a suggested fix (`Password = dbPassword,`, `pwd = userPwd;`): an identifier with no
  // digit that is camelCase or names a credential. A plain word (`password = letmein`) still blocks.
  if (/^[A-Za-z_]+$/.test(c) && (/^[a-z_]+[A-Z]/.test(c) || /pass|pwd|secret|cred|key|token/i.test(c))) return true;
  return false;
};
const KEY = String.raw`(?<![A-Za-z0-9])(?:secret[_-]?access[_-]?key|access[_-]?key|secret[_-]?key|private[_-]?key|client[_-]?secret|api[_-]?key|apikey|access[_-]?token|auth[_-]?token|refresh[_-]?token|bearer[_-]?token|password|passwd|secret)(?![A-Za-z0-9_-])`;
const ASSIGN = String.raw`["']?\s*(?::=|=>|:|=)\s*`;
const b64text = v => { try { return Buffer.from(v, 'base64').toString('utf8'); } catch { return ''; } };

// token: true = a fixed shape that is safe to look for in the joined (concatenation-undone) text too.
const RULES = [
  { type: 'private-key', level: 'block', token: true, re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/g },
  { type: 'aws-access-key', level: 'block', token: true, re: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g },
  { type: 'github-token', level: 'block', token: true, re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/g },
  { type: 'gitlab-token', level: 'block', token: true, re: /\bglpat-[A-Za-z0-9_-]{20,}\b/g },
  { type: 'slack-token', level: 'block', token: true, re: /\bxox[abprse]-[A-Za-z0-9-]{10,}\b/g },
  { type: 'slack-webhook', level: 'block', token: true, re: /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]{20,}/g },
  { type: 'ai-api-key', level: 'block', token: true, re: /\bsk-(?:ant-|proj-|live-)?[A-Za-z0-9_-]{32,}\b/g },
  { type: 'stripe-key', level: 'block', token: true, re: /\b[sr]k_live_[A-Za-z0-9]{20,}\b/g },
  { type: 'google-api-key', level: 'block', token: true, re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { type: 'npm-token', level: 'block', token: true, re: /\bnpm_[A-Za-z0-9]{36}\b/g },
  { type: 'sendgrid-key', level: 'block', token: true, re: /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/g },
  { type: 'huggingface-token', level: 'block', token: true, re: /\bhf_[A-Za-z0-9]{30,}\b/g },
  { type: 'atlassian-token', level: 'block', token: true, re: /\bATATT3[A-Za-z0-9_=-]{50,}/g },
  { type: 'azure-account-key', level: 'block', re: /(?:AccountKey|SharedAccessKey)=([A-Za-z0-9+/=]{30,})/g, group: 1 },
  { type: 'azure-sas-signature', level: 'block', re: /[?&]sig=([A-Za-z0-9%+/=]{30,})/g, group: 1 },
  { type: 'jwt', level: 'block', token: true, re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  // A host:port before the @ (`http://127.0.0.1:9100@other/` in a URL-confusion write-up) is not a password.
  { type: 'url-password', level: 'block', re: /(?<![a-z0-9+.-])[a-z][a-z0-9+.-]*:\/\/([^\s:/@"'<>]+):([^\s@/"'<>]{3,})@/gi, group: 2, skip: (v, m, g) => /^\d{2,5}$/.test(v) && /^(?:localhost|[\d.]+|[a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i.test(g[1]) },
  { type: 'bearer-token', level: 'block', re: /\bBearer\s+([A-Za-z0-9._~+/-]{20,}=*)/g, group: 1 },
  { type: 'basic-auth', level: 'block', re: /\bBasic\s+([A-Za-z0-9+/]{8,}={0,2})(?![A-Za-z0-9+/=])/g, group: 1, check: v => /^[\x20-\x7e]+:[\x20-\x7e]+$/.test(b64text(v)) },
  { type: 'connection-string-password', level: 'block', re: /(?<![A-Za-z0-9])(?:password|pwd)\s*=\s*([^;"'\s<>]{4,})/gi, group: 1, skip: (v, m) => NOT_A_VALUE(v, m) },
  { type: 'secret-assignment', level: 'block', re: new RegExp(KEY + ASSIGN + String.raw`["']([^"'\s*<>]{8,})["']`, 'gi'), group: 1, skip: v => /^\/[\w.-]+(?:\/[\w.-]+)+$/.test(v) },
  { type: 'secret-assignment', level: 'block', re: new RegExp(KEY + String.raw`\s*(?::=|=>|:|=)[ \t]*([^\s"'<>;,*{}]{8,})`, 'gi'), group: 1, skip: (v, m) => NOT_A_VALUE(v, m) || !/\d/.test(core(v)) || !/[A-Za-z]/.test(core(v)) },
  { type: 'email', level: 'warn', re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g, skip: v => /@(example\.(com|org|net)|anthropic\.com|users\.noreply\.github\.com)$/i.test(v) || /^(noreply|no-reply)@/i.test(v) },
  { type: 'phone', level: 'warn', re: /(?<![\d.])(?:\+?1[ \t.-]?)?\(?\d{3}\)?[ \t.-]\d{3}[ \t.-]\d{4}(?![\d.])/g },
  { type: 'ipv4', level: 'warn', re: /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/g, skip: v => v.split('.').some(n => +n > 255) || /^(0\.0\.0\.0|127\.0\.0\.1|255\.255\.255\.\d+)$/.test(v) },
].map(r => ({ ...r, re: new RegExp(r.re.source, r.re.flags.includes('d') ? r.re.flags : r.re.flags + 'd') }));

const shape = v => `${v.length} chars, ${/^[0-9a-f]+$/i.test(v) ? 'hex' : /^[A-Za-z0-9+/=]+$/.test(v) ? 'base64-like' : 'mixed'}`;
const hide = (o, props) => { for (const [k, v] of Object.entries(props)) Object.defineProperty(o, k, { value: v, enumerable: false }); return o; };
const vhash = v => crypto.createHash('sha256').update(v).digest('hex');
function lineStarts(text) { const s = [0]; for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) s.push(i + 1); return s; }
function lineAt(starts, off) { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= off) lo = m; else hi = m - 1; } return lo + 1; }

// Raw rule matches over a text: [{rule, v, start, end}] (start/end = offsets of the value).
function ruleMatches(text, onlyTokens) {
  const out = [];
  for (const r of RULES) {
    if (onlyTokens && !r.token) continue;
    const re = new RegExp(r.re.source, r.re.flags); let m;
    while ((m = re.exec(text))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      const g = r.group || 0, v = m[g];
      if (!v || PLACEHOLDER.test(v) || /^\*+$/.test(v) || (r.skip && r.skip(v, m[0], m)) || (r.check && !r.check(v))) continue;
      out.push({ rule: r, v, start: m.indices[g][0], end: m.indices[g][1] });
    }
  }
  return out;
}

// Undo concatenation and continuations; returns the joined text and, per joined char, its original offset.
const JOIN = /(["'])\s*(?:\+|\.|&|\|\|)?\s*\1|\\\r?\n[ \t]*|`\r?\n[ \t]*/g;
function joined(text) {
  const J = new RegExp(JOIN.source, JOIN.flags);
  if (!J.test(text)) return null; J.lastIndex = 0;
  // map is a typed array (4 bytes a char): a plain array of numbers for a 17 MB page took hundreds of MB.
  const parts = [], map = new Int32Array(text.length); let n = 0, last = 0, m;
  while ((m = J.exec(text))) {
    for (let i = last; i < m.index; i++) map[n++] = i;
    parts.push(text.slice(last, m.index)); last = m.index + m[0].length;
  }
  for (let i = last; i < text.length; i++) map[n++] = i;
  parts.push(text.slice(last));
  return { text: parts.join(''), map: map.subarray(0, n) };
}

// Encoded runs worth decoding. Each kind decodes to text, and encodes text back (for redaction).
const ENCODINGS = [
  { kind: 'base64', re: /(?<![A-Za-z0-9+/=_-])[A-Za-z0-9+/]{24,}={0,2}(?![A-Za-z0-9+/=_-])/g, dec: s => Buffer.from(s, 'base64'), enc: t => Buffer.from(t, 'utf8').toString('base64') },
  { kind: 'base64url', re: /(?<![A-Za-z0-9+/=_-])[A-Za-z0-9_-]{24,}(?![A-Za-z0-9+/=_-])/g, dec: s => Buffer.from(s, 'base64url'), enc: t => Buffer.from(t, 'utf8').toString('base64url') },
  { kind: 'hex', re: /(?<![0-9A-Fa-f])(?:[0-9A-Fa-f]{2}){16,}(?![0-9A-Fa-f])/g, dec: s => Buffer.from(s, 'hex'), enc: t => Buffer.from(t, 'utf8').toString('hex') },
  { kind: 'percent', re: /(?<![A-Za-z0-9._~+-])[A-Za-z0-9._~+-]*(?:%[0-9A-Fa-f]{2}[A-Za-z0-9._~+-]*){3,}/g, dec: s => { try { return Buffer.from(decodeURIComponent(s.replace(/\+/g, ' ')), 'utf8'); } catch { return Buffer.alloc(0); } }, enc: t => encodeURIComponent(t) },
];
const printable = buf => { if (buf.length < 8) return false; let p = 0; for (const b of buf) if (b === 9 || b === 10 || b === 13 || (b >= 32 && b < 127) || b >= 0xc2) p++; return p / buf.length >= 0.9 && !buf.includes(0); };

// All secret and personal-data hits in a text. opts.depth limits decoding recursion.
function scanText(text, file, opts = {}) {
  text = String(text == null ? '' : text);
  const depth = opts.depth == null ? 2 : opts.depth;
  const starts = lineStarts(text), found = [], seen = new Set(), hashes = new Set();
  // Union of the found spans as sorted, disjoint [start, end) pairs, so "is this run already covered" is a
  // binary search: a linear check per encoded-looking run was quadratic on CSVs with 100k+ hits.
  const cs = [], ce = [];
  const firstEndAfter = s => { let lo = 0, hi = cs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ce[m] <= s) lo = m + 1; else hi = m; } return lo; };
  const cover = (s, e) => {
    let i = firstEndAfter(s), j = i;
    while (j < cs.length && cs[j] < e) { s = Math.min(s, cs[j]); e = Math.max(e, ce[j]); j++; }
    cs.splice(i, j - i, s); ce.splice(i, j - i, e);
  };
  const covered = (s, e) => { const i = firstEndAfter(s); return i < cs.length && cs[i] < e; };
  const add = (rule, v, start, end, extra = {}) => {
    const key = rule.type + ':' + start + ':' + end;
    if (seen.has(key)) return; seen.add(key);
    const h = hide({ file, line: lineAt(starts, start), type: rule.type + (extra.enc ? ` (${extra.enc.kind}-encoded)` : ''), level: rule.level, shape: extra.shape || shape(v) }, { start, end, vhash: extra.vhash || vhash(v), enc: extra.enc || null });
    found.push(h); hashes.add(h.vhash); if (end > start) cover(start, end);
  };
  for (const m of ruleMatches(text).sort((a, b) => a.start - b.start)) add(m.rule, m.v, m.start, m.end);
  const j = joined(text);
  if (j) for (const m of ruleMatches(j.text, true)) {
    const s = j.map[m.start], e = j.map[m.end - 1] + 1;
    if (!hashes.has(vhash(m.v))) add(m.rule, m.v, s, e);
  }
  if (depth > 0) for (const E of ENCODINGS) {
    const re = new RegExp(E.re.source, E.re.flags); let m; // a fresh copy: the recursive scan below must not move this loop's lastIndex
    while ((m = re.exec(text))) {
      const s = m.index, e = s + m[0].length;
      if (covered(s, e)) continue;
      const buf = E.dec(m[0]); if (!printable(buf)) continue;
      const inner = buf.toString('utf8');
      for (const h of scanText(inner, file, { depth: depth - 1 })) {
        if (h.level !== 'block') continue;
        const r = RULES.find(x => h.type.startsWith(x.type));
        add(r, '', s, e, { enc: { kind: E.kind, enc: E.enc, inner }, shape: h.shape, vhash: h.vhash });
      }
    }
  }
  advisoryText(text, file, found);
  return found.sort((a, b) => a.start - b.start);
}

// OSV vulnerability records (osv-scanner output, security/out/osv-*.json) quote public advisory write-ups whose
// proof-of-concept snippets hold sample keys and passwords. A hit inside a record's "details" or "summary" text
// is reported as a warning, not a block; every other field of the file is scanned as usual.
const ADVISORY_FIELD = /"(?:details|summary)"\s*:\s*"(?:[^"\\]|\\.)*"/g;
function advisoryText(text, file, found) {
  const name = path.basename(String(file || '').split('!').pop());
  if (!found.some(h => h.level === 'block')) return;
  if (!(/^osv.*\.json$/i.test(name) || (/"schema_version"/.test(text) && /"affected"\s*:/.test(text) && /"(?:GHSA|CVE|OSV|PYSEC|GO|RUSTSEC)-/.test(text)))) return;
  const spans = []; const re = new RegExp(ADVISORY_FIELD.source, 'g'); let m;
  while ((m = re.exec(text))) spans.push([m.index, m.index + m[0].length]);
  for (const h of found) if (h.level === 'block' && spans.some(([s, e]) => h.start >= s && h.end <= e)) { h.level = 'warn'; h.type += ' (public advisory text)'; }
}

// Replace every block-level value with ***. Encoded runs are decoded, redacted and encoded again, so the
// surrounding format (a base64 data attribute, a URL) still parses. Returns { text, hits }.
function redactText(text, file) {
  const hits = scanText(text, file).filter(h => h.level === 'block');
  if (!hits.length) return { text, hits };
  const spans = [];
  for (const h of hits) {
    if (spans.some(s => s.start === h.start && s.end === h.end)) continue;
    const rep = h.enc ? h.enc.enc(redactText(h.enc.inner, file).text) : '***';
    spans.push({ start: h.start, end: h.end, rep });
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  let out = '', pos = 0;
  for (const s of spans) { if (s.start < pos) { if (s.end > pos) { out += '***'; pos = s.end; } continue; } out += text.slice(pos, s.start) + s.rep; pos = s.end; }
  return { text: out + text.slice(pos), hits };
}

// ---------- files ----------
// Formats that cannot be read as text at all (images, video, fonts, executables). Everything else is read.
const SKIP_EXT = /\.(png|jpe?g|gif|webp|ico|bmp|tiff?|mp4|webm|mov|avi|mp3|wav|7z|rar|woff2?|ttf|otf|eot|exe|dll|pdb|so|dylib|class|wasm)$/i;
const MAX_BYTES = 256 * 1024 * 1024;

function decodeText(buf) {
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return { enc: 'utf8bom', text: buf.subarray(3).toString('utf8') };
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return { enc: 'utf16le', text: buf.subarray(2).toString('utf16le') };
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) { const sw = Buffer.from(buf.subarray(2)); sw.swap16 && sw.length % 2 === 0 && sw.swap16(); return { enc: 'utf16be', text: sw.toString('utf16le') }; }
  const head = buf.subarray(0, 8000);
  if (head.length >= 4) { let odd = 0, even = 0; for (let i = 0; i < head.length; i++) if (!head[i]) (i % 2 ? odd++ : even++); if (odd > head.length / 4 && even < head.length / 50) return { enc: 'utf16le-nobom', text: buf.toString('utf16le') }; }
  if (head.includes(0)) return null;
  return { enc: 'utf8', text: buf.toString('utf8') };
}
function encodeText(enc, text) {
  if (enc === 'utf8bom') return Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(text, 'utf8')]);
  if (enc === 'utf16le') return Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
  if (enc === 'utf16le-nobom') return Buffer.from(text, 'utf16le');
  if (enc === 'utf16be') { const b = Buffer.from(text, 'utf16le'); b.swap16(); return Buffer.concat([Buffer.from([0xfe, 0xff]), b]); }
  return Buffer.from(text, 'utf8');
}

// Minimal zip reader and writer (no zip64, no encryption): enough for docx/xlsx/pptx/odt/zip/jar outputs.
let CRC; const crc32 = buf => { if (zlib.crc32) return zlib.crc32(buf) >>> 0; if (!CRC) { CRC = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c; } } let c = -1; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function unzip(buf) {
  let eocd = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return null;
  const n = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16); const out = [];
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) return null;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nl).toString('utf8'); p += 46 + nl + xl + cl;
    if (csize === 0xffffffff || lo === 0xffffffff || buf.readUInt32LE(lo) !== 0x04034b50) return null;
    const ds = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.subarray(ds, ds + csize);
    let data; try { data = method === 0 ? Buffer.from(raw) : method === 8 ? zlib.inflateRawSync(raw) : null; } catch { return null; }
    if (!data) return null;
    out.push({ name, data });
  }
  return out;
}
function zip(entries) {
  const locals = [], centrals = []; let off = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8'), comp = zlib.deflateRawSync(e.data), crc = crc32(e.data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(0x00210000, 10);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(e.data.length, 22); lh.writeUInt16LE(name.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(0x00210000, 12);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(e.data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, name, comp); centrals.push(ch, name); off += 30 + name.length + comp.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}
const isZip = b => b.length > 4 && b.readUInt32LE(0) === 0x04034b50;
const isGzip = b => b.length > 2 && b[0] === 0x1f && b[1] === 0x8b;
const isPdf = b => b.subarray(0, 5).toString('latin1') === '%PDF-';

// Scan a buffer and return { hits, redacted } where redacted is the cleaned buffer, the same buffer when there
// is nothing to remove, or null when the format cannot be rewritten (the caller then quarantines the file).
function processBuffer(buf, label, redact) {
  if (isZip(buf)) {
    const entries = unzip(buf);
    if (!entries) return { hits: [hide({ file: label, line: 0, type: 'unreadable-archive', level: 'warn', shape: `${buf.length} bytes` }, {})], redacted: buf };
    const hits = []; let changed = false;
    const out = entries.map(e => {
      const r = processBuffer(e.data, `${label}!${e.name}`, redact);
      hits.push(...r.hits);
      if (redact && r.redacted && r.redacted !== e.data) { changed = true; return { name: e.name, data: r.redacted }; }
      if (redact && !r.redacted) { changed = true; return { name: e.name, data: Buffer.from('***') }; }
      return e;
    });
    return { hits, redacted: changed ? zip(out) : buf };
  }
  if (isGzip(buf)) {
    let inner; try { inner = zlib.gunzipSync(buf); } catch { return { hits: [], redacted: buf }; }
    const r = processBuffer(inner, label, redact);
    return { hits: r.hits, redacted: !r.redacted ? null : r.redacted === inner ? buf : zlib.gzipSync(r.redacted) };
  }
  if (isPdf(buf)) {
    const raw = buf.toString('latin1'); const hits = scanText(raw, label);
    const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g; let m;
    while ((m = re.exec(raw))) { try { const t = zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); hits.push(...scanText(t, label)); } catch {} }
    return { hits, redacted: hits.some(h => h.level === 'block') ? null : buf };
  }
  const d = decodeText(buf);
  if (!d) return { hits: [], redacted: buf };
  if (!redact) return { hits: scanText(d.text, label), redacted: buf };
  const all = scanText(d.text, label), r = redactText(d.text, label);
  return { hits: all, redacted: r.hits.length ? encodeText(d.enc, r.text) : buf };
}

function scanFile(f) {
  let st; try { st = fs.statSync(f); } catch { return []; }
  if (!st.isFile() || SKIP_EXT.test(f)) return [];
  if (st.size > MAX_BYTES) return [hide({ file: f, line: 0, type: 'too-large-to-scan', level: 'warn', shape: `${st.size} bytes` }, {})];
  return processBuffer(fs.readFileSync(f), f, false).hits;
}

// Redact one file in place. Returns { hits, action } where action is none, redacted or quarantined
// (formats that cannot be rewritten are moved to quarantineDir, never left in the outputs).
function redactFile(f, quarantineDir) {
  let st; try { st = fs.statSync(f); } catch { return { hits: [], action: 'none' }; }
  if (!st.isFile() || SKIP_EXT.test(f) || st.size > MAX_BYTES) return { hits: [], action: 'none' };
  const buf = fs.readFileSync(f), r = processBuffer(buf, f, true), block = r.hits.filter(h => h.level === 'block');
  if (!block.length) return { hits: r.hits, action: 'none' };
  if (r.redacted) { fs.writeFileSync(f, r.redacted); return { hits: r.hits, action: 'redacted' }; }
  const q = quarantineDir || path.join(path.dirname(f), '.eci-quarantine');
  fs.mkdirSync(q, { recursive: true });
  const dest = path.join(q, `${Date.now()}-${path.basename(f)}`);
  try { fs.renameSync(f, dest); } catch { fs.copyFileSync(f, dest); fs.unlinkSync(f); }
  return { hits: r.hits, action: 'quarantined', dest };
}

function walk(p, out = []) {
  if (!fs.existsSync(p)) return out;
  const st = fs.statSync(p);
  if (st.isFile()) { out.push(p); return out; }
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    walk(path.join(p, e.name), out);
  }
  return out;
}
function scanPaths(paths) { const hits = []; for (const p of paths) for (const f of walk(p)) hits.push(...scanFile(f)); return hits; }

// Write a plugin output with every secret-shaped value redacted first. Reports what was removed on stderr
// (line and type only). Every bin tool writes its reports, data files and logs through this.
function writeFileSafe(file, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
  const r = processBuffer(buf, file, true), block = r.hits.filter(h => h.level === 'block');
  if (!r.redacted) throw new Error(`eci-analyze-app: refused to write ${path.basename(file)}: it holds ${block.length} secret-shaped value(s) in a format that cannot be redacted (shared rule 3).`);
  fs.writeFileSync(file, r.redacted);
  if (block.length) process.stderr.write(`eci-analyze-app: redacted ${block.length} secret-shaped value(s) in ${path.basename(file)} before writing (` + block.slice(0, 8).map(h => `line ${h.line} ${h.type}`).join('; ') + '). Shared rule 3: values are never written.\n');
  return block;
}

module.exports = { RULES, PLACEHOLDER, scanText, redactText, scanFile, redactFile, scanPaths, walk, writeFileSafe, decodeText, unzip, zip, SKIP_EXT };
