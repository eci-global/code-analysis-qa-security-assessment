// Pull-request scope check for an eci-analyze-app group repo (shared rule 22). No dependencies beyond Node.js 18+.
// Rules (an admin listed in .eci-group.json on the base branch is exempt from 1-3):
//   1. every changed file is inside an app folder that is already approved on the base branch (<app>/.eci-app.json);
//      the repo's own files (.eci-group.json, .github/, docs/, README.md, .gitignore) change only through an admin;
//   2. one app folder per pull request;
//   3. <app>/.eci-app.json is never added, changed or removed (only an admin approves an app);
//   4. an app folder holds only generated reports, never code: the same allow list as .gitignore (md, html, json,
//      csv, xlsx, images, pdf, docx, pptx, txt, analysis/inputs.yaml, .eci-app.json), and nothing that is always
//      local (the product clone repo/, the marker, render screenshots, the group index, inputs.local.yaml), even force-added.
// Prints the app folder on the last line as APP=<key> (empty when the PR changes no app), exit 1 on a violation.
'use strict';
const { execFileSync } = require('child_process');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const base = process.env.BASE_SHA, head = process.env.HEAD_SHA || 'HEAD', actor = (process.env.ACTOR || '').toLowerCase();
if (!base) { console.error('BASE_SHA is not set'); process.exit(2); }
let group = {}; try { group = JSON.parse(git('show', `${base}:.eci-group.json`)); } catch { console.error('The base branch has no valid .eci-group.json.'); process.exit(1); }
const admins = (group.admins || []).map(s => String(s).replace(/^@/, '').toLowerCase());
const isAdmin = admins.includes(actor);
const approved = new Set(git('ls-tree', '-r', '--name-only', base).split('\n').map(f => (f.match(/^([^/]+)\/\.eci-app\.json$/) || [])[1]).filter(Boolean));
const changed = git('diff', '--name-status', '--no-renames', `${base}...${head}`).split('\n').filter(Boolean).map(l => { const [st, ...p] = l.split('\t'); return { st, file: p.join('\t') }; });
const errors = [];
const ALLOWED = /\.(md|html|json|csv|xlsx|png|jpe?g|svg|gif|webp|pdf|docx|pptx|txt)$/i;
const LOCAL = [/^[^/]+\/repo\//, /^[^/]+\/\.eci-assessment\//, /^[^/]+\/analysis\/coverage\/render\//, /^[^/]+\/analysis\/group\//, /^[^/]+\/analysis\/inputs\.local\.yaml$/, /(^|\/)(node_modules|\.eci-quarantine|playwright-report|test-results)\//];
const inApp = f => /^[^/]+\//.test(f) && !/^(\.github|docs)\//.test(f);
const allowedInApp = f => /^[^/]+\/\.eci-app\.json$/.test(f) || /^[^/]+\/analysis\/inputs\.yaml$/.test(f) || (ALLOWED.test(f) && !LOCAL.some(r => r.test(f)));
const apps = new Set();
for (const { st, file } of changed) {
  const top = file.includes('/') ? file.split('/')[0] : null;
  if (st !== 'D' && inApp(file) && !allowedInApp(file)) errors.push(`${file}: app folders hold only generated reports (md, html, json, csv, xlsx, images, pdf, docx, pptx, txt), never code or local files; remove it from the pull request (the reports link to the product's source)`);
  if (isAdmin) { if (top && approved.has(top)) apps.add(top); continue; }
  if (!top || !approved.has(top)) { errors.push(`${file}: outside an approved app folder; only an admin (${admins.join(', ') || 'none listed'}) changes the repo's own files or adds an app`); continue; }
  if (file === `${top}/.eci-app.json`) errors.push(`${file}: only an admin approves or changes an app`);
  apps.add(top);
}
if (!isAdmin && apps.size > 1) errors.push(`this pull request changes ${apps.size} apps (${[...apps].join(', ')}); open one pull request per app`);
for (const e of errors) console.log('ERROR  ' + e);
console.log(errors.length ? `${errors.length} problem(s).` : `OK  ${changed.length} file(s)${isAdmin ? ' (admin)' : ''}`);
console.log(`APP=${apps.size === 1 ? [...apps][0] : ''}`);
process.exit(errors.length ? 1 : 0);
