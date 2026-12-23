// eci-analyze-app safety guard (PreToolUse on Bash, PowerShell, RemoteTrigger and every MCP tool).
// Active only while an assessment runs: a folder named .eci-assessment containing an entry named "active"
// exists in the session's working folder or one of its parents, or above any path the command names.
// While active it blocks: git writes (commit, push, merge, rebase, tags, aliases), git-host, cloud and
// issue-tracker CLI writes, publishing (npm publish, docker push, ...), HTTP requests that send data to another
// machine, remote copies, email, eval/encoded/piped-to-shell commands, inline interpreter code that starts
// programs, changes to the product (repo/), removing the marker while a stage runs, and MCP tools that write,
// publish, send or run something outside this machine. Rules: ../tools/eci-guard-rules.js.
// Exit 2 = block (reason on stderr). Exit 0 = no decision (normal permission flow). If the hook input cannot
// be read while an assessment runs, it blocks (fails closed).
'use strict';
const fs = require('fs'), path = require('path');
const R = require(path.join(__dirname, '..', 'tools', 'eci-guard-rules.js'));
const G = require(path.join(__dirname, '..', 'tools', 'eci-group.js'));

function findActive(start) {
  if (!start) return null;
  let d; try { d = path.resolve(start); } catch { return null; }
  for (let n = 0; n < 64; n++) {
    if (fs.existsSync(path.join(d, '.eci-assessment', 'active'))) return d;
    const p = path.dirname(d); if (p === d) return null; d = p;
  }
  return null;
}
function block(reason, active) {
  process.stderr.write(`eci-analyze-app safety guard: ${reason} is blocked while an assessment runs in ${active} (outputs stay local; nothing is committed, pushed, published or written to external tools, and the product is never changed). If you really need this, finish the assessment first, or the user can remove ${path.join(active, '.eci-assessment', 'active')} themselves.\n`);
  process.exit(2);
}

let input = '';
process.stdin.on('data', d => input += d);
process.stdin.on('end', () => {
  let j;
  try { j = JSON.parse(input); } catch {
    const act = findActive(process.cwd());
    if (act) block('A tool call the guard could not read', act);
    process.exit(0);
  }
  const cwd = j.cwd || process.cwd(), tool = String(j.tool_name || ''), ti = j.tool_input || {};
  const cmd = typeof ti.command === 'string' ? ti.command : tool === 'mcp__terminal__run_in_terminal' ? String(ti.command || '') : '';
  // The marker above the session folder, or above any folder the command names (git -C, cd, absolute paths).
  let active = findActive(cwd);
  const cands = new Set();
  if (cmd) for (const v of R.variants(cmd)) for (const t of R.tokens(v)) if (/[\\/]|^\.\.?$/.test(t) && !/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) cands.add(t);
  if (!active) for (const t of [...cands].slice(0, 64)) { try { active = findActive(path.resolve(cwd, t)); } catch {} if (active) break; }
  // A group clone (shared rule 22): an assessment running in any app folder of the clone guards the whole clone,
  // also from a session opened at the clone root or in a sibling app's folder.
  let groupRoot = active ? G.findGroupRoot(active) : null;
  if (!groupRoot) { groupRoot = G.findGroupRoot(cwd); if (!groupRoot) for (const t of [...cands].slice(0, 64)) { try { groupRoot = G.findGroupRoot(path.resolve(cwd, t)); } catch {} if (groupRoot) break; } }
  const allowedApps = groupRoot ? G.activeApps(groupRoot) : [];
  if (!active && allowedApps.length) active = allowedApps[0];
  if (!active) process.exit(0);

  const productRoots = [path.join(active, 'repo')];
  try { const L = require(path.join(__dirname, '..', 'tools', 'eci-lib.js')); const lc = ((L.readInputs(active).common || {}).local_checkout || '').trim(); if (lc && !/^(none|no|-)$/i.test(lc)) productRoots.push(path.resolve(active, lc)); } catch {}
  const ctx = { cwd, active, productRoots, groupRoot: allowedApps.length ? groupRoot : null, allowedApps };

  // Browser tools: remember the last page each browser opened, so clicks and typing are allowed only in a
  // local app (Stage T), never in a signed-in external site.
  const bfile = path.join(active, '.eci-assessment', 'browser.json');
  let bstate = {}; try { bstate = JSON.parse(fs.readFileSync(bfile, 'utf8')); } catch {}
  const server = tool.startsWith('mcp__') ? tool.slice(5).split('__')[0] : '';
  if (/^(Claude_Browser|claude-in-chrome|remote-devices)$/.test(server)) {
    const op = tool.slice(5 + server.length + 2).replace(/^(Claude_Browser|claude-in-chrome)__/, '');
    const url = typeof ti.url === 'string' ? ti.url : null;
    if (/^(navigate|preview_start)$/.test(op)) {
      let local = false;
      if (url && !/^(back|forward)$/i.test(url)) { const h = R.urlHosts(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : 'https://' + url)[0]; local = /^file:/i.test(url) || (h && R.LOCAL_HOST(h)); }
      else if (op === 'preview_start' && ti.name) local = true; // a dev server from .claude/launch.json
      bstate[server] = { local: !!local, at: new Date().toISOString() };
      try { fs.writeFileSync(bfile, JSON.stringify(bstate)); } catch {}
    } else if (/^(tabs_select|tabs_create|tabs_create_mcp|switch_browser|select_browser)$/.test(op)) {
      bstate[server] = { local: false, at: new Date().toISOString() };
      try { fs.writeFileSync(bfile, JSON.stringify(bstate)); } catch {}
    }
  }
  ctx.browserOriginLocal = s => !!(bstate[s] && bstate[s].local);

  let reason = null;
  if (tool === 'Bash' || tool === 'PowerShell') reason = R.checkCommand(cmd, ctx);
  else reason = R.checkTool(tool, ti, ctx);
  if (reason) block(reason, active);
  process.exit(0);
});
