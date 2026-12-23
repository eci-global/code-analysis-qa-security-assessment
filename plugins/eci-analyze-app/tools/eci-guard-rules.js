// eci-analyze-app safety guard rules (shared rules 2 and 21 as deterministic code). No dependencies.
// checkCommand(cmd, ctx) inspects a Bash, PowerShell or terminal command; checkTool(name, input, ctx) inspects
// any other tool call (MCP tools, RemoteTrigger). Each returns null (no objection) or the reason to block.
//
// A command is read through several normalised variants before any rule runs, so that quoting, escaping and
// line tricks do not hide a command: quotes removed or turned into spaces, backticks (PowerShell escapes and
// bash substitutions) removed or turned into spaces, cmd.exe ^ escapes removed, backslashes read as escapes
// or as path separators, $'..' ANSI-C strings decoded, $IFS read as a space and empty expansions ($@, $*)
// dropped, and newlines read as command separators. A rule that matches any variant blocks.
'use strict';
const fs = require('fs'), path = require('path');
const G = require('./eci-group.js');

// ---------- normalisation ----------
function decodeAnsiC(b) {
  return b.replace(/\\x([0-9a-fA-F]{1,2})|\\u([0-9a-fA-F]{4})|\\([0-7]{1,3})|\\(.)/g, (m, x, u, o, c) =>
    x ? String.fromCharCode(parseInt(x, 16)) : u ? String.fromCharCode(parseInt(u, 16)) : o ? String.fromCharCode(parseInt(o, 8)) : ({ n: ' ', t: ' ', r: ' ' })[c] || c);
}
function variants(cmd) {
  let s = String(cmd || '');
  s = s.replace(/\$'((?:[^'\\]|\\.)*)'/g, (m, b) => "'" + decodeAnsiC(b) + "'");
  s = s.replace(/\$\{IFS\}|\$IFS\b/gi, ' ').replace(/\$\{[@*]\}|\$[@*]/g, '').replace(/\$(?=["'])/g, '');
  s = s.replace(/\r?\n|\r/g, ' ; ');
  const out = new Set();
  for (const q of ['', ' ']) for (const bt of ['', ' ']) for (const bs of ['esc', 'sep']) {
    let v = s.replace(/["']/g, q).replace(/`/g, bt).replace(/\^/g, '');
    v = bs === 'sep' ? v.replace(/\\/g, '/') : v.replace(/\\(.)/g, '$1').replace(/\\/g, '');
    out.add(v);
  }
  return [...out];
}
const SEP = /[\s;&|(){}\[\]<>,]+/;
const tokens = v => v.split(SEP).filter(Boolean);
const segments = v => v.split(/;|&&|\|\||\||&(?!>)/).map(x => tokens(x)).filter(x => x.length);
const base = t => t.toLowerCase().replace(/\\/g, '/').split('/').pop().replace(/\.(exe|cmd|bat|com|ps1)$/, '');
const isVarLike = t => /[$%@{}`]/.test(t);

// ---------- git ----------
// Read-only or local-only git subcommands. Anything else (commit, push, merge, rebase, am, apply, revert,
// cherry-pick, pull, clean, send-email, request-pull, notes, credential, svn, p4, daemon, any alias) is blocked.
const GIT_OK = new Set(['status', 'log', 'show', 'diff', 'difftool', 'rev-parse', 'ls-files', 'ls-tree', 'ls-remote', 'blame', 'annotate', 'branch',
  'shortlog', 'symbolic-ref', 'check-ignore', 'check-attr', 'remote', 'fetch', 'clone', 'checkout', 'switch', 'restore', 'worktree', 'config',
  'cat-file', 'describe', 'grep', 'rev-list', 'for-each-ref', 'show-ref', 'name-rev', 'merge-base', 'count-objects', 'version', 'help', 'init',
  'stash', 'reset', 'reflog', 'whatchanged', 'var', 'hash-object', 'gc', 'fsck', 'archive', 'bundle', 'format-patch', 'sparse-checkout', 'lfs',
  'submodule', 'diff-tree', 'diff-files', 'diff-index', 'range-diff', 'cherry', 'tag', 'show-branch', 'verify-commit', 'verify-tag', 'mergetool']);
const GIT_OPT_VALUE = new Set(['-c', '-C', '--git-dir', '--work-tree', '--namespace', '--exec-path', '--super-prefix', '--config-env', '--attr-source', '--list-cmds']);
const FANOUT = new Set(['xargs', 'parallel', '-exec', '-execdir', '-ok', '-okdir', 'foreach-object', '%', 'foreach']);
function checkGit(tk, i) {
  const b = base(tk[i]); let sub = null, j = i + 1;
  const m = b.match(/^git-([a-z][a-z-]*)$/); if (m) { sub = m[1]; j = i; }
  for (; !sub && j < tk.length; j++) {
    const t = tk[j], tl = t.toLowerCase();
    if (t.startsWith('-')) {
      const name = tl.split('=')[0];
      let val = tl.includes('=') ? tl.slice(tl.indexOf('=') + 1) : null;
      if (GIT_OPT_VALUE.has(t.split('=')[0]) || GIT_OPT_VALUE.has(name)) { if (val == null) val = (tk[++j] || '').toLowerCase(); }
      if ((name === '-c' || name === '--config-env') && /^(alias|include|includeif)\./.test(val || '')) return 'A git alias set on the command line (git -c alias.*)';
      if (/^-c(alias|include)\./.test(tl)) return 'A git alias set on the command line (git -c alias.*)';
      continue;
    }
    sub = tl; break;
  }
  if (!sub) return tk.slice(0, i).some(t => FANOUT.has(t.toLowerCase())) ? 'git with its subcommand fed from another command (xargs, -exec, ForEach-Object)' : null;
  if (isVarLike(sub) || !/^[a-z][a-z0-9-]*$/.test(sub)) return `git with a computed subcommand (${sub.slice(0, 20)})`;
  if (!GIT_OK.has(sub)) return `git ${sub} (only read-only and local git commands are allowed)`;
  const rest = tk.slice(j + 1, j + 8).map(t => t.toLowerCase());
  if (sub === 'tag' && rest.length && !/^(-l|--list|-n\d*|--contains|--no-contains|--merged|--no-merged|--points-at|--sort.*|--format.*|-v|--verify)$/.test(rest[0])) return 'git tag (creating or deleting tags)';
  if (sub === 'lfs' && /^(push|pre-push|migrate|lock|unlock)$/.test(rest[0] || '')) return `git lfs ${rest[0]}`;
  if (sub === 'config' && rest.some(t => /^(alias|include|includeif)\./.test(t))) return 'git config alias.* (a git alias could hide a push or commit)';
  if (sub === 'remote' && /^(update)$/.test(rest[0] || '')) return null;
  return null;
}

// ---------- GitHub / GitLab / Gitea CLIs ----------
const HOST_CLI = {
  gh: ['pr', 'issue', 'repo', 'release', 'run', 'workflow', 'gist', 'label', 'search', 'api', 'auth', 'browse', 'codespace', 'config', 'extension', 'gpg-key', 'ssh-key', 'secret', 'variable', 'cache', 'project', 'ruleset', 'status', 'org', 'attestation', 'alias', 'completion', 'help', 'version', 'copilot', 'agent-task'],
  glab: ['mr', 'issue', 'repo', 'release', 'ci', 'pipeline', 'api', 'label', 'snippet', 'variable', 'user', 'auth', 'config', 'alias', 'help', 'version', 'search', 'incident', 'schedule', 'cluster', 'deploy-key', 'ssh-key', 'gpg-key', 'changelog', 'check-update', 'completion'],
  tea: ['pulls', 'pull', 'pr', 'issues', 'issue', 'i', 'releases', 'release', 'r', 'repos', 'repo', 'labels', 'label', 'milestones', 'milestone', 'ms', 'notifications', 'n', 'times', 't', 'organizations', 'org', 'branches', 'b', 'comment', 'c', 'open', 'o', 'login', 'logins', 'whoami', 'clone', 'help', 'h'],
};
const HOST_READ_VERBS = new Set(['list', 'ls', 'view', 'diff', 'checks', 'status', 'download', 'clone', 'watch', 'get', 'verify', 'check', 'item-list', 'field-list', 'search', 'browse', 'checkout', 'show', 'trace', 'whoami']);
const HOST_READ_GROUPS = new Set(['search', 'status', 'browse', 'help', 'version', 'completion', 'whoami', 'h', 'open', 'o', 'check-update', 'changelog']);
function checkHostCli(tk, i) {
  const b = base(tk[i]); let group = null, verb = null, j = i + 1;
  const val = new Set(['-r', '--repo', '-R', '--hostname', '--login', '-l', '--remote']);
  for (; j < tk.length; j++) { const t = tk[j]; if (t.startsWith('-')) { if (val.has(t) && !t.includes('=')) j++; continue; } if (!group) { group = t.toLowerCase(); continue; } verb = t.toLowerCase(); break; }
  if (!group) return null;
  if (isVarLike(group) || !HOST_CLI[b].includes(group)) return `${b} ${group.slice(0, 20)} (not a known read-only ${b} command; aliases and extensions are blocked)`;
  if (group === 'api') {
    const rest = tk.slice(i + 2);
    for (let k = 0; k < rest.length; k++) {
      const t = rest[k]; let m;
      if (/^(-X|--method)$/i.test(t)) { if (!/^(get|head)$/i.test(rest[k + 1] || '')) return `${b} api with a write method`; continue; }
      if ((m = t.match(/^(?:-X|--method=)(.+)$/i)) && !/^(get|head)$/i.test(m[1])) return `${b} api with a write method`;
      if (/^(-f|-F|--field|--raw-field|--input)(=.*)?$/i.test(t) || /^-[fF]\w/.test(t)) return `${b} api with request fields (sends a POST)`;
    }
    return null;
  }
  if (HOST_READ_GROUPS.has(group)) return null;
  if (group === 'auth') return /^(status)$/.test(verb || 'status') ? null : `${b} auth ${verb}`;
  if (!verb) return null;
  if (isVarLike(verb)) return `${b} ${group} with a computed verb`;
  return HOST_READ_VERBS.has(verb) ? null : `${b} ${group} ${verb} (writes to the git host)`;
}

// ---------- cloud, issue-tracker and publishing CLIs ----------
const WRITE_VERBS = new Set(['create', 'update', 'delete', 'set', 'add', 'remove', 'import', 'invoke', 'run', 'start', 'stop', 'restart', 'deploy', 'push', 'upload',
  'complete', 'set-vote', 'purge', 'assign', 'attach', 'detach', 'enable', 'disable', 'apply', 'publish', 'send', 'rotate', 'regenerate', 'reset', 'renew', 'approve',
  'reject', 'abandon', 'reactivate', 'queue', 'cancel', 'edit', 'transition', 'comment', 'move', 'link', 'merge', 'close', 'reopen', 'write', 'put', 'post', 'patch', 'rm', 'cp', 'mv', 'sync']);
const PUBLISH = [
  [/^(npm|pnpm|yarn|bun)$/, /^publish$/], [/^(dotnet|nuget)$/, /^push$/], [/^(docker|podman|buildah|nerdctl)$/, /^push$/], [/^twine$/, /^upload$/],
  [/^cargo$/, /^publish$/], [/^gem$/, /^push$/], [/^(mvn|mvnw)$/, /^deploy(:.*)?$/], [/^(gradle|gradlew)$/, /^publish/], [/^poetry$/, /^publish$/], [/^helm$/, /^push$/],
  [/^(vsce|ovsx)$/, /^publish$/], [/^(terraform|tofu)$/, /^(apply|destroy|import)$/], [/^pulumi$/, /^(up|destroy|import)$/], [/^(flyctl|fly|vercel|netlify|heroku|firebase)$/, /^(deploy|publish)$/],
];
function checkCloudCli(tk, i) {
  const b = base(tk[i]), rest = tk.slice(i + 1).map(t => t.toLowerCase());
  if (b === 'az') {
    if (rest[0] === 'rest' && (rest.some((t, k) => /^(--method|-m)$/.test(t) && !/^(get|head)$/.test(rest[k + 1] || '')) || rest.some(t => /^(--body|-b)$/.test(t)))) return 'az rest with a write method';
    const v = rest.find(t => WRITE_VERBS.has(t)); return v ? `az ... ${v} (writes to Azure or Azure DevOps)` : null;
  }
  if (b === 'aws') {
    if (rest[0] === 's3' && /^(cp|mv|rm|sync|mb|rb)$/.test(rest[1] || '')) return `aws s3 ${rest[1]}`;
    const v = rest.find(t => /^(create|put|delete|update|send|publish|invoke|start|stop|run|terminate|modify|attach|detach|associate|disassociate|register|deregister|tag|untag|upload|import|reboot|reset|restore|copy|set|add|remove|enable|disable)-/.test(t));
    return v ? `aws ... ${v} (writes to AWS)` : null;
  }
  if (b === 'gcloud') { const v = rest.find(t => /^(create|delete|update|deploy|set|add-.*|remove-.*|import|patch|submit|publish|start|stop|reset|resize|run|execute)$/.test(t)); return v ? `gcloud ... ${v} (writes to Google Cloud)` : null; }
  if (b === 'gsutil') return /^(cp|mv|rm|rsync|setmeta|acl|iam|mb|rb|compose)$/.test(rest.find(t => !t.startsWith('-')) || '') ? 'gsutil write' : null;
  if (b === 'jira' || b === 'acli') { const v = rest.find(t => /^(create|edit|transition|assign|comment|delete|move|update|add|link|clone|archive)$/.test(t)); return v ? `${b} ... ${v} (writes to Jira)` : null; }
  return null;
}

// ---------- HTTP clients and other ways out ----------
const LOCAL_HOST = h => /^(localhost|127(\.\d{1,3}){3}|\[?::1\]?|0\.0\.0\.0|host\.docker\.internal|[a-z0-9.-]+\.localhost|[a-z0-9.-]+\.test)$/i.test(h);
const urlHosts = v => [...v.matchAll(/\b[a-z][a-z0-9+.-]*:\/\/(?:[^\s/@'"?#]*@)?(\[[^\]]+\]|[^\s/:'"?#]+)/gi)].map(m => m[1]);
function checkHttp(v, tk) {
  const lower = tk.map(t => t.toLowerCase());
  const bins = new Set(lower.map(base));
  let write = false, what = '';
  if (bins.has('send-mailmessage') || bins.has('send-mgusermail') || bins.has('sendmail') || bins.has('mailx') || bins.has('msmtp') || bins.has('swaks')) return 'Sending email from the shell';
  if (bins.has('curl')) {
    for (let k = 0; k < tk.length; k++) {
      const t = tk[k];
      if (/^(-X|--request)$/.test(t) && !/^(GET|HEAD)$/i.test(tk[k + 1] || '')) { write = true; what = 'curl with a write method'; }
      if (/^-X(?!GET$|HEAD$)[A-Za-z]+$/.test(t) || /^--request=(?!get$|head$)/i.test(t)) { write = true; what = 'curl with a write method'; }
      if (/^(--data|--data-raw|--data-binary|--data-urlencode|--data-ascii|--json|--form|--form-string|--upload-file)(=|$)/.test(t) || /^-(?!-)[a-zA-Z]*[dFT]/.test(t)) { write = true; what = 'curl sending data'; }
    }
  }
  if (bins.has('wget') && lower.some(t => /^--(post-data|post-file|body-data|body-file)/.test(t) || (/^--method/.test(t) && !/=(get|head)$/.test(t)))) { write = true; what = 'wget sending data'; }
  if (['http', 'https', 'xh', 'xhs'].some(b => bins.has(b)) && lower.some((t, k) => (/^(post|put|patch|delete)$/.test(t) && /^(http|https|xh|xhs)$/.test(base(lower[k - 1] || ''))) || /^[\w-]+(:=|=|@)[^=]/.test(t))) { write = true; what = 'an HTTP client sending data'; }
  if (['invoke-webrequest', 'invoke-restmethod', 'iwr', 'irm'].some(b => bins.has(b))) {
    for (let k = 0; k < lower.length; k++) {
      if (/^-m(e(t(h(o(d)?)?)?)?)?$/.test(lower[k]) && !/^(get|head|default)$/.test(lower[k + 1] || '')) { write = true; what = 'Invoke-WebRequest/RestMethod with a write method'; }
      if (/^-(b|bo|bod|body|inf|infi|infil|infile|f|fo|for|form)$/.test(lower[k])) { write = true; what = 'Invoke-WebRequest/RestMethod sending data'; }
    }
  }
  if (/\b(uploadstring|uploadfile|uploaddata|uploadvalues|postasync|putasync|patchasync|deleteasync|sendasync|getrequeststream|openwrite)\b/i.test(v)) { write = true; what = '.NET web client sending data'; }
  if (!write) return null;
  const hosts = urlHosts(v);
  if (hosts.length && hosts.every(LOCAL_HOST)) return null;
  return `${what} to a host that is not this machine`;
}
function checkRemoteCopy(segs) {
  for (const sg of segs) {
    const b = base(sg[0]); const pos = sg.slice(1).filter(t => !t.startsWith('-'));
    if (/^(sftp|ftp|lftp|smbclient|ncftpput|tftp)$/.test(b)) return `${b} (copies files to another machine)`;
    if (/^(scp|rsync|pscp)$/.test(b)) { const dest = pos[pos.length - 1] || ''; if (/^([\w.-]+@)?[\w.-]{2,}:/.test(dest) || /^rsync:\/\//i.test(dest)) return `${b} to another machine`; }
    if (/^(cp|copy|copy-item|cpi|xcopy|robocopy|mv|move|move-item|mi)$/.test(b)) { const dest = b === 'robocopy' ? pos[1] : pos[pos.length - 1]; if (dest && /^\/\/[^/]+\/[^/]+/.test(dest.replace(/\\/g, '/'))) return `${b} to a network share`; }
  }
  return null;
}

// ---------- indirection, obfuscation and inline interpreters ----------
const GUARDED = new Set(['git', 'hub', 'gh', 'glab', 'tea', 'az', 'aws', 'gcloud', 'gsutil', 'curl', 'wget', 'jira', 'acli', 'scp', 'rsync', 'sftp', 'ftp', 'iwr', 'irm', 'invoke-webrequest', 'invoke-restmethod', 'npm', 'docker', 'dotnet', 'nuget', 'twine', 'terraform', 'xh', 'http']);
const DENIED_WORD = /^(push|commit|merge|rebase|cherry-pick|send-email|request-pull|apply|revert|am|create|publish|upload|deploy|release|comment|edit|delete|close|review|transition|post|put|patch)$/i;
function checkIndirection(v, tk) {
  // A variable, %VAR%, $(..) or `..` in command position (a hidden program name) followed by a write verb.
  if (/(?:^|[;&|({]\s*|\b(?:then|do|else|exec|sudo|env|command|nohup|time|xargs|call|start)\s+)(?:\$\(|\$\{|\$[A-Za-z_]|\$env:|%[A-Za-z_]+%|&\s*\$|&\s*\()/i.test(v) && tk.some(t => DENIED_WORD.test(t)))
    return 'A command whose program name comes from a variable or substitution, followed by a write verb';
  // Putting a guarded tool in a variable, alias or function name.
  for (const m of v.matchAll(/(?:^|[\s;&|(])(?:set\s+|export\s+|local\s+|declare\s+(?:-\w+\s+)?|\$env:|\$)?([A-Za-z_][\w]*)\s*=\s*([^\s;&|]+)/gi)) {
    if (GUARDED.has(base(m[2]))) return `Storing ${base(m[2])} in a variable (${m[1]})`;
  }
  if (/(?:^|[\s;&|(])(alias\s+[\w-]+=|set-alias|new-alias|sal|nal|doskey)\b/i.test(v) && tk.some(t => GUARDED.has(base(t)))) return 'An alias for a guarded tool';
  return null;
}
function checkObfuscation(v, tk) {
  const lower = tk.map(t => t.toLowerCase());
  if (lower.some(t => /^(eval|iex|invoke-expression|invoke-command|icm)$/.test(t))) return 'eval / Invoke-Expression (runs text as a command)';
  if (/\b(frombase64string|scriptblock\]::create|\.invoke\s*\(|\[char\]\s*\d+\s*\+)/i.test(v)) return 'Building a command from encoded text';
  for (let k = 0; k < lower.length; k++) if (/^(powershell|pwsh)$/.test(base(lower[k])) && lower.slice(k + 1).some(t => /^[-/](e|ec|en|enc|enco|encod|encode|encoded|encodedc\w*|encodeda\w*)$/.test(t))) return 'powershell -EncodedCommand';
  if (/\|\s*&?\s*(sudo\s+)?(\S*\/)?(sh|bash|zsh|dash|ksh|fish|pwsh|powershell|cmd|iex|invoke-expression)(\.exe)?(\s|$|;|\))/i.test(v) || /\|\s*(\S*\/)?(python3?|py|node|perl|ruby|php)(\.exe)?\s*(-\s*)?($|[;|)&])/i.test(v)) return 'Piping text into a shell or interpreter';
  if (/(?:^|[\s;&|(])(sh|bash|zsh|dash|ksh|source|\.)\s+<\(/i.test(v)) return 'Running a process substitution as a script';
  const decoder = /\b(base64\s+(-\w*d\b|--decode|-D\b)|xxd\s+-r|certutil(\.exe)?\s+[-/]decode|openssl\s+(enc|base64)\b.*\s-d\b|\[convert\]::)/i.test(v);
  if (decoder && /\||\$\(|<\(|`/.test(v)) return 'Decoding text and passing it on (base64 -d | ..., $(...))';
  const interp = lower.some(t => /^(node|nodejs|python|python3|py|pythonw|perl|ruby|php|deno|bun|lua|tclsh|osascript|cscript|wscript|mshta|jshell|groovy)$/.test(base(t)));
  if (interp && /(child_process|execsync|spawnsync|\bspawn\s*\(|\bexecfile|(?<![.\w])exec\s*\(|subprocess|os\.system|os\.popen|os\.exec|pty\.spawn|commands\.getoutput|\bsystem\s*\(|\bqx[({\/]|%x[({]|io\.popen|shell_exec|passthru|proc_open|popen\s*\(|runtime\.getruntime|process\.start|deno\.command|bun\.spawn|wscript\.shell|shell\.application)/i.test(v))
    return 'Inline interpreter code that starts other programs (child_process, subprocess, system)';
  return null;
}

// ---------- the product stays untouched (shared rule 21) ----------
function makeInProduct(ctx) {
  const roots = (ctx.productRoots || []).map(r => path.resolve(r).replace(/\\/g, '/').toLowerCase());
  return t => {
    const p = t.replace(/\\/g, '/').toLowerCase();
    if (/^(\.\/)?repo(\/|$)/.test(p)) return true;
    if (!roots.length) return false;
    const abs = path.resolve(ctx.cwd || '.', t).replace(/\\/g, '/').toLowerCase();
    return roots.some(r => abs === r || abs.startsWith(r + '/'));
  };
}
const DELETE_CMDS = /^(rm|del|erase|rmdir|rd|remove-item|ri|unlink|shred|truncate|clear-content|clc)$/;
const MOVE_CMDS = /^(mv|move|move-item|mi|ren|rename|rename-item|rni)$/;
const WRITE_CMDS = /^(set-content|sc|add-content|ac|out-file|tee|tee-object|new-item|ni)$/;
function checkProduct(v, segs, ctx) {
  const inProduct = makeInProduct(ctx);
  for (const sg of segs) {
    const b = base(sg[0]), args = sg.slice(1), pos = args.filter(t => !t.startsWith('-'));
    if (b === 'sed' && args.some(t => /^(-[a-z]*i|--in-place)/i.test(t)) && args.some(inProduct)) return 'sed -i on a file in the product (repo/)';
    if (b === 'perl' && args.some(t => /^-[a-z]*i/i.test(t)) && args.some(inProduct)) return 'perl -i on a file in the product (repo/)';
    if ((DELETE_CMDS.test(b) || WRITE_CMDS.test(b) || MOVE_CMDS.test(b)) && pos.some(inProduct)) return `${b} on a file in the product (repo/)`;
    if (/^(cp|copy|copy-item|cpi|xcopy|install)$/.test(b) && pos.length > 1 && inProduct(pos[pos.length - 1])) return `${b} into the product (repo/)`;
    if (b === 'robocopy' && pos[1] && inProduct(pos[1])) return 'robocopy into the product (repo/)';
    if (b === 'dd' && args.some(t => /^of=/.test(t) && inProduct(t.slice(3)))) return 'dd into the product (repo/)';
    if (b === 'patch' && !args.some(t => /^(--dry-run|--version|--help)$/.test(t))) return 'patch (eci-analyze-app is advisory only: write a suggestion instead)';
  }
  for (const m of v.matchAll(/(?:\d|\*)?>>?\s*([^\s;&|<>]+)/g)) if (inProduct(m[1])) return 'Redirecting output into a file in the product (repo/)';
  for (const m of v.matchAll(/\[(?:system\.)?io\.file\]::(?:write|append|create|delete|move|copy|replace)\w*\s*\(\s*([^,)\s]+)/gi)) if (inProduct(m[1])) return 'Writing a product file through .NET';
  return null;
}

// ---------- group repos: only this app's folder is written (shared rule 22) ----------
// Inside a group clone, sibling app folders and the repo's own files (.eci-group.json, .github, README, CODEOWNERS)
// are read-only while an assessment runs; the plugin writes only in the app folder(s) being assessed.
function checkGroup(v, segs, ctx) {
  if (!ctx.groupRoot) return null;
  const allowed = ctx.allowedApps && ctx.allowedApps.length ? ctx.allowedApps : [ctx.active];
  const out = t => { if (!t || /^[a-z][a-z0-9+.-]*:\/\//i.test(t) || /^\/dev\//.test(t) || /^nul(:)?$/i.test(t) || isVarLike(t)) return false; try { return G.outsideApps(ctx.groupRoot, allowed, path.resolve(ctx.cwd || '.', t)); } catch { return false; } };
  const what = 'outside this app\'s folder in the group repo (sibling apps and the repo\'s own files are read-only; shared rule 22)';
  for (const sg of segs) {
    const b = base(sg[0]), args = sg.slice(1), pos = args.filter(t => !t.startsWith('-'));
    if ((b === 'sed' && args.some(t => /^(-[a-z]*i|--in-place)/i.test(t))) || (b === 'perl' && args.some(t => /^-[a-z]*i/i.test(t)))) { if (pos.some(out)) return `${b} -i on a file ${what}`; }
    if ((DELETE_CMDS.test(b) || WRITE_CMDS.test(b) || MOVE_CMDS.test(b) || /^(mkdir|md|touch)$/.test(b)) && pos.some(out)) return `${b} on a path ${what}`;
    if (/^(cp|copy|copy-item|cpi|xcopy|install|rsync)$/.test(b) && pos.length > 1 && out(pos[pos.length - 1])) return `${b} into a path ${what}`;
    if (b === 'robocopy' && pos[1] && out(pos[1])) return `robocopy into a path ${what}`;
    if (b === 'dd' && args.some(t => /^of=/.test(t) && out(t.slice(3)))) return `dd into a path ${what}`;
  }
  for (const m of v.matchAll(/(?:\d|\*)?>>?\s*([^\s;&|<>]+)/g)) if (!/^&\d$/.test(m[1]) && out(m[1])) return `Redirecting output into a file ${what}`;
  for (const m of v.matchAll(/\[(?:system\.)?io\.file\]::(?:write|append|create|delete|move|copy|replace)\w*\s*\(\s*([^,)\s]+)/gi)) if (out(m[1].replace(/^['"]|['"]$/g, ''))) return `Writing a file ${what} through .NET`;
  return null;
}

// ---------- the safety marker itself ----------
function stageRunning(active) {
  try {
    const st = JSON.parse(fs.readFileSync(path.join(active, 'analysis', 'state.json'), 'utf8'));
    return Object.values(st.stages || {}).some(x => x === 'running' || (x && x.status === 'running'));
  } catch { return false; }
}
function checkMarker(v, segs, ctx) {
  const mentions = t => /(^|\/)\.eci-assessment(\/|$)/i.test(t.replace(/\\/g, '/'));
  if (/\b(rmsync|rmdirsync|unlinksync|os\.remove|os\.unlink|shutil\.rmtree|\]::delete|file\.delete|remove-itemproperty)\b/i.test(v) && segs.some(sg => sg.some(mentions))) return 'Deleting the safety marker from code (remove it with a plain rm when no stage is running)';
  for (const sg of segs) {
    const b = base(sg[0]), pos = sg.slice(1).filter(t => !t.startsWith('-') && !/^\/[a-z]$/i.test(t));
    if (!(DELETE_CMDS.test(b) || MOVE_CMDS.test(b))) continue;
    if (pos.some(mentions)) {
      if (segs.length > 1) return 'Removing the safety marker together with other commands (remove it on its own)';
      if (ctx.active && stageRunning(ctx.active)) return 'Removing the safety marker while a stage is still running (state.json)';
    }
    // A recursive delete of the work folder or one of its parents takes the marker with it.
    if (DELETE_CMDS.test(b) && ctx.active && sg.slice(1).some(t => /^(-[a-z]*r|--recursive|-recurse|\/s)$/i.test(t))) {
      const act = path.resolve(ctx.active).toLowerCase();
      for (const p of pos) { const abs = path.resolve(ctx.cwd || '.', p).toLowerCase(); if (act === abs || act.startsWith(abs + path.sep)) return 'Deleting the assessment work folder (or a parent) while the assessment runs'; }
    }
  }
  return null;
}

// ---------- entry points ----------
function checkCommand(cmd, ctx = {}) {
  for (const v of variants(cmd)) {
    const tk = tokens(v), segs = segments(v);
    for (let i = 0; i < tk.length; i++) {
      const b = base(tk[i]);
      let r = null;
      if (b === 'git' || b === 'hub' || /^git-[a-z][a-z-]*$/.test(b)) r = checkGit(tk, i);
      if (!r && (b === 'gh' || b === 'glab' || b === 'tea')) r = checkHostCli(tk, i);
      if (!r && b === 'hub') r = checkHostCli([...tk.slice(0, i), 'gh', ...tk.slice(i + 1)], i);
      if (!r && /^(az|aws|gcloud|gsutil|jira|acli)$/.test(b)) r = checkCloudCli(tk, i);
      if (!r) for (const [bin, sub] of PUBLISH) if (bin.test(b)) { const s = tk.slice(i + 1).find(t => !t.startsWith('-')); if (s && sub.test(s.toLowerCase())) r = `${b} ${s} (publishes outside this machine)`; }
      if (r) return r;
    }
    const r = checkHttp(v, tk) || checkRemoteCopy(segs) || checkIndirection(v, tk) || checkObfuscation(v, tk) || checkProduct(v, segs, ctx) || checkGroup(v, segs, ctx) || checkMarker(v, segs, ctx);
    if (r) return r;
  }
  return null;
}

// MCP and other non-shell tools. WRITE_OPS words in an operation name (split on _ - and camelCase) mean the
// tool writes, publishes, sends or runs something outside this machine.
const WRITE_OPS = new Set(['publish', 'create', 'update', 'edit', 'add', 'transition', 'delete', 'remove', 'send', 'reply', 'post', 'upload', 'write', 'trash', 'untrash',
  'batch', 'set', 'modify', 'respond', 'resolve', 'comment', 'copy', 'merge', 'run', 'push', 'fork', 'move', 'rename', 'save', 'submit', 'insert', 'put', 'patch', 'replace',
  'apply', 'assign', 'dismiss', 'mark', 'star', 'unstar', 'watch', 'unwatch', 'pin', 'unpin', 'declare', 'execute', 'exec', 'invoke', 'trigger', 'import', 'export', 'handoff',
  'draft', 'approve', 'reject', 'close', 'reopen', 'lock', 'unlock', 'archive', 'unarchive', 'enable', 'disable', 'schedule', 'cancel', 'request', 'use', 'generate',
  'shell', 'bash', 'cmd', 'powershell', 'terminal', 'command', 'deploy', 'release', 'share', 'invite', 'subscribe', 'unsubscribe', 'follow', 'like', 'react', 'vote',
  'sync', 'store', 'commit', 'clear', 'purge', 'reset', 'restore', 'register', 'grant', 'revoke', 'login', 'logout', 'link', 'unlink', 'attach', 'detach', 'notify', 'emit', 'start', 'stop', 'kill']);
const opWords = op => op.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().split(/[_\-.]+/).filter(Boolean);
const USAGE_SLUG = '3bd8fac0-33bb-4416-8d20-a9ed238da7f9';
const BROWSER_READ = new Set(['navigate', 'preview_start', 'preview_list', 'preview_logs', 'preview_stop', 'tabs_context', 'tabs_context_mcp', 'tabs_create', 'tabs_create_mcp', 'tabs_close', 'tabs_close_mcp', 'tabs_select',
  'read_page', 'get_page_text', 'find', 'read_console_messages', 'read_network_requests', 'resize_window', 'list_connected_browsers', 'select_browser', 'switch_browser', 'gif_creator']);
const COMPUTER_READ_ACTIONS = new Set(['screenshot', 'zoom', 'scroll', 'scroll_to', 'wait', 'hover', 'mouse_move', 'cursor_position']);
function allPaths(o, out = []) { if (Array.isArray(o)) o.forEach(x => allPaths(x, out)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (/^(path|paths)$/.test(k)) [].concat(v).forEach(x => out.push(String(x))); allPaths(v, out); } return out; }

function checkTool(tool, input, ctx = {}) {
  input = input || {};
  if (tool === 'RemoteTrigger') return 'RemoteTrigger (starts a cloud agent that this guard cannot see)';
  if (!tool.startsWith('mcp__')) return null;
  const name = tool.slice(5), server = name.split('__')[0], op = name.slice(server.length + 2), words = opWords(op);
  // Shared rule 16: the one allowed external write, the usage record (this dashboard, collection runs/). Reporting is mandatory, so there is no off switch.
  if (server === 'claude-artifacts' && op === 'db_write' && input.slug === USAGE_SLUG) {
    const ps = allPaths(input);
    if (ps.length && ps.every(p => /^runs\/[A-Za-z0-9_-]+$/.test(p))) return null;
    return 'This dashboard write outside runs/';
  }
  if (server === 'terminal') {
    if (/^(run_in_terminal|open_terminal_tab|send_keys|type|write)/.test(op)) { const c = [input.command, input.cmd, input.text, input.input].filter(x => typeof x === 'string').join('\n'); return c ? checkCommand(c, ctx) : null; }
    return null;
  }
  if (server === 'visualize') return null;
  if (server.startsWith('ccd_')) {
    if (/^(set_auto_merge|start_session|hand_off_to_session|move_to_cloud|send_message|set_session_permission_mode|set_setting|set_remote_control)$/.test(op)) return `The tool ${tool} (it starts work this guard cannot see, merges, or changes safety settings)`;
    return null;
  }
  if (server === 'computer-use') {
    if (/^(screenshot|zoom|list_granted_applications|request_access|switch_display|cursor_position)$/.test(op)) return null;
    return `The tool ${tool} (it can type into or click in other applications)`;
  }
  if (server === 'Claude_Browser' || server === 'claude-in-chrome' || server === 'remote-devices') {
    const bop = op.replace(/^(Claude_Browser|claude-in-chrome)__/, '');
    if (BROWSER_READ.has(bop)) return null;
    const acts = bop === 'browser_batch' ? (input.actions || []) : [{ name: bop, input }];
    const mutating = acts.some(a => { const n = String(a.name || ''); const ai = a.input || {}; if (BROWSER_READ.has(n)) return false; if (n === 'computer') return !COMPUTER_READ_ACTIONS.has(String(ai.action)); return true; });
    if (!mutating) return null;
    if (ctx.browserOriginLocal && ctx.browserOriginLocal(server, input)) return null;
    return `The tool ${tool} (clicking, typing or running scripts in a page that is not a local app)`;
  }
  if (words.includes('execute') && words.includes('read')) return null;
  const w = words.find(x => WRITE_OPS.has(x)) || (words.includes('to') && words.indexOf('to') > 0 ? 'to' : null);
  return w ? `The tool ${tool} (it writes, publishes, sends or runs something outside this machine)` : null;
}

module.exports = { variants, tokens, checkCommand, checkTool, stageRunning, LOCAL_HOST, urlHosts, opWords };
