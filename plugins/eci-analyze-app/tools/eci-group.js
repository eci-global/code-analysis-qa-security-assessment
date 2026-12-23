// Group repos (shared rules 22 and 23): one private GitHub repo per product group, one top-level folder per app.
// The folder name is the app's key; an app exists only when the admin has committed <app>/.eci-app.json to main.
// These helpers only read: git ls-tree, show, fetch, rev-list, for-each-ref, log, config --get. Nothing here
// commits, pushes, pulls or merges.
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');

const ALLOWED_HOST = 'github.com';
const ALLOWED_ORG = 'eci-global';
const MAIN = 'main';
const CONTACT = 'Please contact the team/admin to get access to the repo.';
const APP_KEY = /^[a-z0-9][a-z0-9-]{0,62}$/;
const GROUP_FILE = '.eci-group.json', APP_FILE = '.eci-app.json';

const isGitRoot = d => { try { return fs.existsSync(path.join(d, '.git')); } catch { return false; } };

// The clone root: the nearest folder at or above start that holds .eci-group.json and is a git checkout.
function findGroupRoot(start) {
  if (!start) return null;
  let d; try { d = path.resolve(start); } catch { return null; }
  for (let n = 0; n < 64; n++) {
    if (fs.existsSync(path.join(d, GROUP_FILE)) && isGitRoot(d)) return d;
    const p = path.dirname(d); if (p === d) return null; d = p;
  }
  return null;
}

// The app key for a folder inside the clone: its first path segment below the root ('' at the root itself).
function appKeyFor(root, dir) {
  const rel = path.relative(root, path.resolve(dir)).replace(/\\/g, '/');
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return '';
  return rel.split('/')[0];
}

// https://github.com/org/repo(.git), git@github.com:org/repo(.git), ssh://git@github.com/org/repo(.git)
function parseRemote(url) {
  const u = String(url || '').trim();
  let m = u.match(/^(?:https?|ssh|git):\/\/(?:[^@/]+@)?([^/:]+)(?::\d+)?\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/i);
  if (!m) m = u.match(/^(?:[^@/]+@)?([^/:]+):([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  return m ? { host: m[1].toLowerCase(), org: m[2], repo: m[3] } : null;
}
const allowedRemote = r => !!r && r.host === ALLOWED_HOST && r.org.toLowerCase() === ALLOWED_ORG;

function git(root, args, timeout = 30000) {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', timeout, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() + (r.error ? ' ' + r.error.message : '') };
}
const originUrl = root => git(root, ['config', '--get', 'remote.origin.url']).out;
const mainRef = () => `origin/${MAIN}`;
const hasRef = (root, ref) => git(root, ['rev-parse', '--verify', '--quiet', ref + '^{commit}']).ok;

// Approved apps: top-level folders on origin/main that hold .eci-app.json and have a valid key.
function listApps(root, ref = mainRef()) {
  const r = git(root, ['ls-tree', '-r', '--name-only', ref]);
  if (!r.ok) return [];
  const apps = new Set();
  for (const f of r.out.split(/\r?\n/)) { const m = f.match(/^([^/]+)\/\.eci-app\.json$/); if (m && APP_KEY.test(m[1])) apps.add(m[1]); }
  return [...apps].sort();
}
function showText(root, ref, file) { const r = git(root, ['show', `${ref}:${file}`]); return r.ok ? r.out : null; }
function showJson(root, ref, file) { const t = showText(root, ref, file); if (t == null) return null; try { return JSON.parse(t); } catch { return undefined; } }

// App folders in this clone where an assessment is running (a local, git-ignored marker).
function activeApps(root) {
  try { return fs.readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory() && fs.existsSync(path.join(root, e.name, '.eci-assessment', 'active'))).map(e => path.join(root, e.name)); }
  catch { return []; }
}

// True when abs is inside the clone but outside every allowed app folder (sibling apps and the clone root are read-only).
function outsideApps(root, allowed, abs) {
  const norm = p => path.resolve(p).replace(/\\/g, '/').toLowerCase();
  const a = norm(abs), r = norm(root);
  if (a !== r && !a.startsWith(r + '/')) return false;
  return !allowed.some(d => { const x = norm(d); return a === x || a.startsWith(x + '/'); });
}

module.exports = { ALLOWED_HOST, ALLOWED_ORG, MAIN, CONTACT, APP_KEY, GROUP_FILE, APP_FILE, findGroupRoot, appKeyFor, parseRemote, allowedRemote,
  git, originUrl, mainRef, hasRef, listApps, showText, showJson, activeApps, outsideApps };
