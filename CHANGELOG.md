# Changelog

## 0.31.0
One searchable page for the runbook and the security results, for every app.
- **New command: `/eci-analyze-app:explorer`** builds the **Operations and Security Explorer**, `analysis/explorer/<App>-Operations-and-Security-Explorer.html`: one offline HTML file (ECI logo embedded, light and dark, commit and build date in the footer).
  - **Global search** (`Ctrl K`, `/` or the header box) over runbook steps and sections, findings, suggestions, integrations and every document section. Exact id first, then id prefix, title words, then body counts, with a bonus for words found together; every word must match. `"exact phrase"`, `type:`, `sev:`, `status:` and `wave:` filters, short forms (db, pw, cvv, rollback…), counts per type, highlighted snippets, arrow keys and Enter.
  - **Views:** Overview (security score, findings by severity, runbook status, suggestion waves, integrations by risk, critical findings, riskiest operations, score by area; click a bar to filter), Runbook (section rail, step cards with copyable commands, status and "riskiest only" filters, a checklist kept in the browser only; one tab per runbook), Security (filterable, sortable table and a drawer per finding with evidence linked to the repository at the assessed commit, standards and the steps and suggestions that mention it), Suggestions, Integrations and Documents (the Stage S markdown, with a table of contents and sortable tables).
  - **Cross-links:** every id that exists in the page (V04, OPS-35, SG-SEC-001, INT-10) opens its drawer; "mentioned by" lists are computed. Deep links: `#view=…`, `#ref=V04`, `#view=docs&doc=…&a=…`, `#view=runbook&sec=n`; with no hash it opens the Overview.
  - **Nothing hard-coded per app:** the app name, commit and repository come from `inputs.yaml` and `state.json` (a user name in the URL is dropped); the documents from `security/*.md` (or `source/security/`), and the Stage A parts with `--parts` or when there is no Stage S; the riskiest operations from `state.json` `explorer.riskiest`, else the `steps.csv` `risk` column, else estimated from the runbook text (and marked so).
  - **Missing stages are hidden:** a view with no data (no runbook, no Stage S, no suggestions, no integrations) loses its tab, overview card and search type; a Stage A only folder still builds.
  - **Tool:** `bin/eci-build-explorer [work_dir] [--out <file>] [--parts]` (page drawn by `tools/eci-explorer.js` and `tools/eci-explorer.tpl`, reusing the markdown, path:line and runbook parsers). It prints counts and scans the page for secret shapes; exit 1 if a step has no body or a secret shape is found.
  - `runbook`, `security`, `suggest`, `test` and `delta` offer to rebuild the page when it exists; `status` shows a 🔗 line for it.
- **`eci-check-outputs`:** the Explorer (`analysis/explorer/*-Explorer.html`) is a companion page like the runbook page: neither counts against "exactly one HTML file, the master", and they are the only HTML allowed in markdown-only mode. The group repo's `--ci` check never counted HTML files, so it is unchanged.
- **Tests:** `tests/explorer.test.js` (run by the smoke test): every step has a body even with `#` comments inside code fences, search ranking, ids linked only when they exist, `<` escaped in the embedded data, placeholders replaced, the page script parses, hidden views, the riskiest-step rules and the companion-page rule.

## 0.30.1
- **Fix: `eci-check-outputs` reads structured finding evidence.** A finding whose evidence is `{"path": "a/b.cs", "line": "76-98"}` (or `file` / `start_line`, in `evidence` or `locations`) now counts as having a path and line. Before, only the text form `a/b.cs:76` counted, so a group repo's PR check failed on findings that did cite their code.

## 0.30.0
Runbooks you can work from, not just read.
- **A visual runbook page.** A new view type, `"type": "runbook"` (in `tools/eci-runbook-view.js`), turns a runbook and its `steps.csv` into a page the support team can work through:
  - **Dashboard:** a status donut, counts, a bar per section, and the riskiest operations.
  - **Finding a step:** a sticky list of sections with step counts, search, and filters by status and high risk.
  - **Step cards:** each step is a card in its status colour. Open it for the command on a dark block with a Copy button, a green "You should see" box, an amber "If not" box, notes and links to the source.
  - **Checklist mode:** tick steps off as you go; the ticks are kept in the browser.
  - **Prose sections** such as escalation tables stay as they are. The page works in light and dark, on a phone, and in print.
  - The master's Runbook view uses it. The same view can also be built as a runbook page of its own, next to the runbook.
- **Runbook procedure.** `steps.csv` gains an optional `risk` column (critical, high, medium or low). Steps are written as `### OPS-n Title` headings with a command block, then **You should see**, **If not** and **Source** bullets, so the cards fill in.
- **Fixes:**
  - `eci-check-outputs` accepts a `*-Runbook.html` page in `analysis/runbook/` beside the master.
  - The group-repo `.gitignore` ignores render-check screenshots in any `coverage/render/` folder under `analysis/`.

## 0.29.0
A guided way in, and replies that are easier to scan.
- **Setup wizard: `/eci-analyze-app:setup`.** An interactive wizard in five steps (① Welcome → ② Check → ③ Fix → ④ Pick app → ⑤ Go), with a question dialog at each step.
  - **Check:** it checks Node.js, git, a browser for the render check, whether the plugin is up to date with GitHub, and the companion eci-enterprise-forge plugin. It also checks the ECI connectors in the session (Lore, Jira and Confluence, Microsoft 365, GitHub) and access to the plugin repo, the group repo and the app's product repo. Each check gets 🟢 🟡 🔴 and a readiness gauge.
  - **Fix:** everything missing comes with a 🔗 link or a ▶️ command, and can be checked again. It names the group's admin when access is missing, and can clone the group repo.
  - **Pick app:** it shows the approved apps with their stage progress, findings and last update, as options with a preview card.
  - **Go:** it starts, resumes, asks or brings the app up to date. `start` runs the check by itself the first time, after 30 days, after an update, or when something was left to fix.
- **`eci-setup-check`:** the wizard's machine checks. It uses read-only `git ls-remote` only, gives a fix for every problem, writes a readiness page with the ECI logo (`--html`), and remembers your group clones and last app (`--save`). Group repos tagged with the GitHub topic `eci-analyze-group` are found by themselves when the GitHub CLI is signed in.
- **Colourful, tabular, charted replies (shared rule 24, `references/response-style.md`).**
  - The setup wizard, the start welcome, each checkpoint, the end of a run and `status` open with the real ECI logo.
  - The same colour always means the same thing: status 🟢🟡🔴⚪, severity 🟥🟧🟨🟦, waves, and stage strips `A🟢 S🟢 T⚪ M⚪ C⚪`.
  - Lists come as tables, and numbers come as charts.
  - Decisions go through question dialogs with previews.
- **`eci-chart`:** bars, strips, gauges, sparklines, stage chips, tables and the ECI banner as markdown, drawn the same way on every machine.
- `status` now shows its numbers as charts and offers the next step as a dialog. When the group check stops it, it points to the setup wizard.

## 0.28.4
The secret scan is fast enough, and quiet enough on real reports, to be a required check on group repos. On imported reports (about 110 MB, 200 to 320 files per app, a 17 MB master HTML) `eci-secret-scan` took close to two hours per app and blocked on 98 values, none of them secrets.
- **Speed: about 10 seconds per app instead of two hours, at half the memory.** The percent-encoding pattern backtracked over the multi-MB base64 blocks in the master HTML (91% of the time; 581 s for that one file, now 1.5 s); it and the e-mail and URL-password patterns now start only at the beginning of a run of characters. The check for already-covered runs was linear per run (quadratic on CSVs with 100k+ hits) and is now a binary search; the concatenation pass keeps its offsets in a typed array (peak memory about 600 MB down to about 350 MB). Nothing is skipped: every file is still scanned in full.
- **No longer blocks** (each still blocks when the value is real): values already masked, also when a JSON escape follows (`pwd = ***\"`); regex alternation in search patterns (`Password=|pwd=`); rule counters (`rule.conn_password=61|28`); code in suggested fixes (`Password = pwd`, `Password = dbPassword,`, `var pwd = await …`, `PASSWORD = NULL`, a backticked `file.sql:281` reference); a host:port before `@` in a URL-confusion example; and proof-of-concept snippets inside the `details` and `summary` text of OSV records (`security/out/osv-*.json`), which are now warnings marked "public advisory text" while every other field of those files still blocks.
- Security tests: new `tests/security/scan-speed-fp.test.js` with one test per false-positive class, near misses that must still block, and a timing test on a generated 30 MB folder.

## 0.28.3
The group repo's pull-request check no longer needs an organization owner.
- **Deploy key instead of a token.** `eci-group-check` reads the plugin repo with a read-only deploy key (`ECI_PLUGIN_DEPLOY_KEY`), which the plugin repo's admin can add. The fine-grained token it used before needs an organization owner's approval in organizations that require it. `docs/admin.md` gives the three steps (make the key pair, add the public key to the plugin repo, add the private key as the group repo's secret).
- **Admin guide:** a group with one admin keeps "bypass" allowed on main, because GitHub never lets you approve your own pull request; "Allow forking" greyed out means the organization already blocks forks.

## 0.28.2
The `plugin-eval` CI's `tools` job passes again on Linux. It had failed on every push to main since 0.23.0.
- **Bar values are no longer cut off.** On a horizontal `bars` slide the value column was a fixed 120px. With the wider fonts most Linux machines fall back to (DejaVu Sans), a value such as "310 commits" is 123px, so it was clipped and eci-render-check rightly failed slide 6 of the example deck ("content does not fit … +3px"). The column now grows to fit its value (`minmax(120px, max-content)`), so the deck looks the same on Windows, macOS and Linux. The check itself is unchanged.
- **Security tests run on any Node version.** The workflow and README now run `node --test plugins/eci-analyze-app/tests/security/*.test.js`. Node 22 and later read a bare folder argument as a module to load and fail.
- Runs for 0.23.0 to 0.26.0 failed in the smoke test for an earlier reason. Their logs need a sign-in, so it is unconfirmed, but it was most likely the render check's browser choice. Before 0.27.0 the check used the first browser found, and on GitHub's Ubuntu image that is Microsoft Edge. 0.27.0 tests each browser headless first. The same releases pass the smoke test on Linux today.

## 0.28.0
Group repos: one shared, approved assessment per app, and advice that draws on the other apps in the same product group. Until now every analyst kept a private copy of each analysis, the copies drifted, and nothing learned on one app reached the next.
- **The group repo is the registry.** Each product group has one private repo under github.com/eci-global (for example `field-services`) with one top-level folder per app. The folder name is the app's key. An app exists only when the admin has committed `<app>/.eci-app.json` to `main`; anyone on the team opens pull requests, and the admin approves them.
- **The plugin works only on approved apps.** New `eci-group-sync` runs first in every command: it fetches the group repo (read-only), checks the user can read it and that the app is approved on main, and otherwise stops with "Please contact the team/admin to get access to the repo." It also says when main has newer work for the app, when the analyst is on main, and which other branches are already changing the app. `/eci-analyze-app:start <group repo URL>` clones the repo and asks which approved app.
- **The work folder is the app's folder in the clone** (`<clone>/<app>/`). The app key, display name, product repo and branch come from `.eci-app.json` and are no longer asked. Machine-specific inputs move to the git-ignored `analysis/inputs.local.yaml`; `state.json` holds no absolute paths. **Reports only, never code:** the repo holds the master HTML, the markdown reports and their supporting data and images; the product's code and every script, test or query the stages generate stay local, and the reports link to the product's source on its git host.
- **Writes stay in the app's own folder.** While an assessment runs, the guard blocks writes to sibling apps and to the repo's own files, from shell commands and from file edits, also when Claude was opened at the clone root. The plugin still never commits, pushes, pulls or merges; it reminds the analyst to commit on a branch and open a pull request.
- **Group knowledge.** At the end of Stage A Claude writes `analysis/app-profile.json` (stack, databases, hosting, integrations, shared components, key packages, modules, lessons and traps, with evidence). New `eci-app-card` merges it with the stages' numbers into `analysis/app-card.json`; new `eci-group-index` reads every approved app's card from `origin/main` and writes `analysis/group/`: the master's **Group** view (shared integrations, databases, stack and components, version spread, common finding areas, suggestions already written elsewhere, lessons) and one matrix slide. Every skill uses it where it helps and cites the app, file, card date and main commit; cards older than 180 days are marked stale. Other apps' findings are never copied.
- **Template for the group repo** in `templates/group-repo/`: README, `.eci-group.json`, an allow-list `.gitignore` (app folders keep only md, html, json, csv, xlsx, images, pdf, docx, pptx and txt; the product clone, scripts, tests, queries, videos and the marker stay out), CODEOWNERS, a pull-request template, an admin guide, and the `eci-group-check` workflow (one approved app per pull request, no changes to the repo's own files or to approvals unless by an admin, no code or local files even when force-added, secret scan, analysis checks, app-card check, master HTML as a download).
- `eci-check-outputs` in a group clone checks that the local-only files are git-ignored and that a valid app card exists; `--ci` skips the checks that need the master or the product clone. Usage records carry the group.
- Smoke test: new group checks (gate allowed and refused, list, behind main, other branches, app card, card check, index from main only, guard on sibling apps and repo files). Security tests: new cases for writes outside the app folder.

## 0.27.0
Visual slides that look the same on every machine. Until now Claude wrote the deck as HTML by hand on every run, so two people got different, mostly text slides.
- **Slides are data.** Every stage writes its slides to `analysis/deck/slides.json` (`"slides": "deck/slides.json"` in master.json), and eci-build-master draws them with the plugin's own renderer (`tools/eci-slides.js`) and styles (`templates/eci-slides.css` on top of deck-style.css), in light and dark. 17 slide types: visual `kpis`, `bars` (horizontal or columns), `stacked`, `donut`, `heatmap` (5×5 risk map), `matrix` (coloured scores), `flow`, `layers` (architecture), `roadmap`, `compare`, `gallery`; text `messages`, `cards`, `table`, `list`; and `title` and `section`. Values can link to their evidence (`href`), every slide can name its `source` (linked in the footer), and every footer carries the plugin version, commit and date. `templates/slides.example.json` shows every type.
- **At least 60% of the deck is visual.** The builder warns when a deck is mostly text, when a slide holds more than its type allows (it cuts and says so) and when a type is unknown. Hand-written slide HTML still builds, with a warning.
- **Every procedure names the type of each slide:** the Stage A deck order (Step 8), the security briefing, testing, modernization, scorecard and runbook slides. A background stage runner returns its slides as a slides.json file that the main session appends. Shared rule 15 holds the contract.
- **eci-render-check checks the deck:** every slide is shown and measured, and a slide whose content does not fit its 1280×720 frame fails; hand-written slides fail (`--allow-legacy-slides` to accept them); a deck under 60% visual fails (`--min-visual`). It saves a screenshot of every slide. It now tests each installed browser and uses the first one that really renders headless (an installed but blocked Edge no longer stops it), and remembers it for a day.
- **New `eci-version-check`:** shows the plugin version in use, the newest copy on this machine, an old copy still installed under the former name, and the version that built the existing master (now recorded as `<html data-eci-version>`). `/eci-analyze-app:start` runs it first and asks before continuing on an older version; `/eci-analyze-app:status` shows it.
- Smoke test: 66 checks (new: every slide type drawn, version stamp, text-heavy deck, item limits, unknown type, legacy HTML, render check of the example deck, of a text deck, of legacy slides and of an overflowing slide, version check).

## 0.26.0
The plugin has no settings, so installing or enabling it asks nothing.
- The optional `team` setting is removed. Usage records keep the `team` field, left empty, and the dashboard groups by user.

## 0.25.0
Usage reporting is mandatory for all ECI users.
- The `usage_reporting` plugin setting is removed, so installing or enabling the plugin no longer asks about it. `team` stays as an optional setting.
- Shared rule 16, the start welcome and status now say that reporting is always on and what it records. It still records counts and durations only: never findings, code, file paths, repository URLs, secrets or customer data.
- The safety guard always allows the one usage-record write (the dashboard slug, `runs/` paths only) and still blocks every other dashboard write.

## 0.24.0
Security: the safety guard and the secret detector could be bypassed. Both are now deterministic code that covers Bash, PowerShell and MCP tool calls, and the secret detector runs on every path the plugin writes to. Nothing changes for stages that stay within the rules.
- **Safety guard rewritten in Node.js** (`hooks/eci-guard.js`, rules in `tools/eci-guard-rules.js`; `eci-guard.sh` now only starts it and blocks while an assessment runs if Node.js is missing). Hook input is parsed as JSON, so multi-line commands are checked line by line, and input it cannot read is blocked. Each command is checked in several normalized forms: quotes, backticks, `^` and backslash escapes removed, `$'\x..'` decoded, `$IFS` and empty expansions resolved. That closes `bash -c "git push"`, `powershell -Command`, `cmd /c`, `g'i't`, `` g`it ``, `git${IFS}push`, absolute paths, `git.exe` and `Start-Process git -ArgumentList push`.
  - git allows only read-only and local subcommands. Commit, push, merge, rebase, pull, clean, tag creation, aliases (`git -c alias.*`, `git config alias.*`, or an existing alias) and a computed or `xargs`-fed subcommand are blocked.
  - gh, glab, tea and hub allow read verbs only (`gh api` only with GET and no fields). az, aws, gcloud, gsutil and Jira CLI writes are blocked. So are publishing (npm publish, docker push, dotnet nuget push, twine, cargo, gem, mvn deploy, terraform apply, …), HTTP requests that send data to a host that is not this machine (curl, wget, httpie, Invoke-WebRequest/RestMethod, .NET web clients), email, and copies to other machines or network shares.
  - eval/Invoke-Expression, `powershell -EncodedCommand`, text piped into a shell, base64 decoding passed to a substitution, a program name hidden in a variable, alias or substitution, and inline interpreter code that starts programs are blocked.
  - Changes to the product now also cover cp, mv, rm, tee, Set-Content and redirection into repo/ or the local checkout.
  - The safety marker can be removed only by a single standalone command while no stage is running. A command that names the work folder from outside it (for example `git -C <work>/repo push`) is checked too.
  - MCP: the terminal tool's commands are checked like Bash. Operation names are split into words, including camelCase, against a longer list (push_files, db_str_replace, execute_sql, use_figma, feedback_submit, move_file, …); executeRead stays allowed. Auto-merge, starting or handing off sessions, moving to the cloud, computer-use input and RemoteTrigger are blocked. Browser clicks, typing and scripts are allowed only after the browser opened a local page.
  - The usage-record exception now needs the dashboard's own slug and runs/ paths, read from the parsed input.
- **Secret detector** (`tools/eci-secrets.js`, still reached through `eci-lib.js`).
  - The whole text is scanned, so a value on the line after its key, and lines longer than 20,000 characters, are covered.
  - String concatenation and line continuations are undone before scanning. Base64, base64url, hex and percent-encoded runs are decoded and scanned, two levels deep.
  - New shapes: URL passwords, Bearer and Basic auth headers, GitHub fine-grained, GitLab, AI-provider, Stripe live, Google, npm, SendGrid, Hugging Face and Atlassian tokens, Slack webhooks, Azure SAS signatures, PGP private keys, prefixed names (DB_PASSWORD, aws_secret_access_key) and unquoted YAML/env values.
  - Files: UTF-16 with or without BOM (PowerShell 5.1 output), docx/xlsx/pptx/zip, gzip and PDF streams are now read. Only images, media, fonts and executables are skipped. render/ is no longer skipped.
- **Every write path is covered, with redaction instead of printing.**
  - The secret guard scans every Write, Edit, MultiEdit and NotebookEdit while an assessment runs, at any path, relative ones included. New local override files in the product are the only exception. For Edit it scans the file as it will be after the edit, so a key assembled from several edits is caught.
  - A new PostToolUse hook, `eci-redact-outputs.js`, runs after Bash, PowerShell, file and MCP tool calls. It redacts to `***`, in place, every secret value in any new or changed file in the work folder (product, .git and node_modules excluded). Encoded runs are re-encoded, and docx/xlsx stay valid. Files that cannot be rewritten (PDF) move to `.eci-assessment/quarantine`. Change detection uses ctime, so a restored modification time does not hide a change.
  - Every bin tool writes its reports, data files and logs through `writeFileSafe`, which redacts before writing. `eci-secret-scan --redact` masks files in place.
  - Hook messages and tool output give only file, line, type and shape, never the value.
- **Tests:** `node --test plugins/eci-analyze-app/tests/security/` has 51 bypass tests (each fails on 0.23.0) and 6 control tests (allowed work stays allowed, values are never printed). The plugin-eval workflow now runs them.
- Known limits: secrets in screenshots and videos can't be detected. A script file that starts git itself is not seen by the command check: the skills run only the plugin's own tools. Text shown in tool output can't be removed from the conversation.

## 0.23.0
Generic for any application, stack, database engine, git host and business domain.
- **eci-build-master is a reusable tool with a documented contract** (README "Reusable tools" and the tool's header comment). New `--dir <folder>` mode builds a master from any folder of markdown, HTML, JSON and CSV with no manifest (`--print-manifest` shows the one it made). JSON arrays of objects and CSV files become sortable tables, other JSON shows as code, `{charts:[…]}` is the flowchart viewer. New optional master.json keys, with the old behaviour as the default: `name`, `title`, `subtitle`, `output`, `base_dir`, `brand` (own logos, or none), `lang`, `labels`, `id_links`, `id_pattern`, `embed` (header and control selectors of embedded pages), `repo_link_template`. Row IDs now also match longer keys such as PROJ-1234. Links from embedded pages resolve against the master's own folder, whatever it is called. With no documents, the Document button is left out. The output folder is created when missing.
- **path:line links** detect GitHub, GitHub Enterprise, Gitea, GitLab, Bitbucket and Azure DevOps from repo_web_url; `repo_link_template` (`{repo} {commit} {path} {line} {end}`) covers any other host. Severity colouring also knows Info.
- **eci-render-check works on any HTML file:** pass the file as an argument; for a single-page app pass `--hashes`; `--route-pattern` says which # links are routes; `--height` sets the window height. It finds the master through master.json "output", and finds the browser through CHROME_PATH, more install paths (Chromium, *-stable, snap, per-user Chrome) and PATH. The contract is documented in the README and the header comment.
- **eci-check-outputs** follows master.json "output". **eci-delta** knows file kinds across more stacks (Python, Go and Ruby test names; COBOL, Progress ABL, Dart, Elixir, F#, Groovy, Lua, R; server templates; iOS and Android layouts; more dependency, migration and pipeline files), and `--kinds` or `analysis/delta-kinds.json` adds your own.
- **Procedures without one product's shape:**
  - Business-domain words are now neutral. Posting rules are now "business rules". The ERP flowchart list is replaced by core transactions named from the modules found, with examples from several domains. Modules, families and roadmap phases are named from what Stage A finds.
  - The database parts give examples for several engines (SQL Server, Oracle, MySQL, PostgreSQL, NoSQL), including portability blockers per detected engine.
  - Any git host and CI system is named, not only Azure DevOps and GitHub.
  - Architecture and release parts say "not applicable" for libraries, CLIs, API-only services and batch systems.
  - Install and upgrade are described per delivery model.
  - Stage T seeds every entity Stage A found and tests through the API, CLI or library when there is no UI or data store.
  - Stage M has a new `modernization.tenancy` input (multi, single or unknown; detected first). Tenancy, mobile, customer forks and migration waves are now planned only when they apply.
  - The scorecard states that it covers the US by default and records other jurisdictions as a gap.
  - The standalone prompts carry the same changes.
- **Inputs:** any git clone URL, with web-URL derivation for every common host; an optional `common.repo_link_template`; the database target can be a server, a file or a cluster; the example inputs use neutral names and paths.
- **Examples:** the flowchart example mixes TypeScript, Python (ORM plus one procedure) and Go. The suggestion, question, Jira and README examples cover several domains. The analysis output `assemblies.csv` is now `packages.csv`.
- **Evals:** three new cases on other stacks: ask-l1-fact-python-pg and ask-l3-sqli-python-pg (a Flask booking service on PostgreSQL), and start-triggers-cli-nodb (a Go CLI with no database or UI; the run must not assume either). The smoke test adds checks for the builder and render-check contracts (folder mode, tables, options, git hosts, ID patterns, a plain page) and for eci-delta's file kinds.

## 0.22.0
- Renamed: the plugin is now **eci-analyze-app** (commands are /eci-analyze-app:start, /eci-analyze-app:ask and so on; folder plugins/eci-analyze-app). Every name it ships starts with eci-: the bin tools (already), the agents (eci-module-reader, eci-finding-verifier, eci-step-worker, eci-stage-runner, eci-flowchart-author, eci-doc-reviewer), the hook scripts (eci-guard.sh, eci-secret-guard.js, eci-session-start.js) and the shared tool library (tools/eci-lib.js). Draft Jira tickets now carry the label eci-analyze-app.
- Upgrading from 0.21.x: run `/plugin uninstall analyze-app@eci-code-assessment`, `/plugin marketplace update eci-code-assessment`, `/plugin install eci-analyze-app@eci-code-assessment`, then `/reload-plugins`. Work folders and analysis/ outputs from earlier runs keep working; nothing in them needs renaming.

## 0.21.2
- Master HTML, embedded pages: a page header that holds a search box or other control keeps the control and hides only its logo, title and meta line (0.21.1 hid the whole header, search box included).
- Embedded pages handle every # link themselves: a target on the page scrolls into view and its table row is highlighted (a bare #link used to reload the master inside the frame); only master routes (#s<n>, #view=, #doc-) go to the master; any other # stays the page's own route, so in-page routers keep working. Links handed to the master no longer also fire the page's own click handlers.
- Reading views: an ID in the first cell of a table row (V01, K3, SP10, ABC-123) becomes the row's anchor, and mentions of that ID elsewhere link to its row (same part first, else the only part that has it); the build summary counts the ID links. In-part #heading links get the part prefix, and the router falls back to a looser match, so GitHub-style anchors and file.md#id links reach the right heading or row. #view=<id>&<anchor> now also scrolls inside an embedded page.
- eci-render-check clicks up to 12 # links per embedded page and fails any the page does not handle, checks ID links reach their row, does not count a header row kept only for its search box as a second top bar, and reports # links with no target inside an embedded page as notes (page routes), not failures.

## 0.21.1
- Master HTML: links inside embedded pages now work. Every local link (../part.md, catalogs/x.md, sibling .html, links back to the master, #s<n> and #view= hashes) opens the matching view; a file that is not a view opens in a new tab from its real folder; web links open in a new tab. Before, only bare name.html links worked and the rest opened a broken page inside the frame.
- Master HTML: embedded pages no longer show a second header and logo (any page header is hidden, not only header.top), and the master can never render inside one of its own frames (it restores the frame and goes to the asked view instead of showing two top bars).
- eci-build-master warns about links that point to no view and no file; eci-render-check counts any page header when checking for one top bar.

## 0.21.0
- /eci-analyze-app:jira now does anything with Jira, still read-only, through modes (skills/jira/references/jira-modes.md): ask (any question about tickets, epics, owners), metrics (lead and cycle time, throughput, WIP, ageing, reopen rate), defects (by component and by code module, themes), trace (tickets, commits, files, modules; commits with no ticket, done work with no code), backlog (stale, unassigned, duplicates, epics without stories), release (contents and drafted release notes), drafts (tickets, epics and comments as files), link (map suggestions and findings to existing tickets) and check (the 21-control compliance check). With no mode it runs metrics and check.
- New tool eci-jira-insights: writes <PRODUCT>-Jira-Insights.md, insights.json and trace.csv from the ticket records and git history; refuses ticket text and secret shapes like eci-jira-check.
- Ticket records gain optional epic and transitions (status names and times only) for epic progress and cycle time. Usage records carry jira: {mode}. The question list and catalog gain Jira insight questions (178 questions).
- Checks: smoke checks for eci-jira-insights; a new eval case (jira-insights).

## 0.20.0
- New command /eci-analyze-app:jira: a read-only Jira compliance check with 21 fixed controls (skills/jira/references/jira-controls.md): ticket quality (description, acceptance criteria, reproducible bugs, priority, component, owner, resolution, release), change management (commits name a ticket, done work has linked code, reviewed or approved before done, tested before done), security (classified, fixed within deadlines by severity, nothing open past its deadline, restricted), data protection (no secrets, personal data or data dumps in tickets; zero tolerance, reported by key and type only) and flow (stale backlog, reopened bugs). Each control maps to the standards it gives evidence for (SOC 2, ISO 27001, SOX ITGC, PCI DSS, NIST SSDF, privacy laws; proposed applicability, not an audit opinion).
- New tool eci-jira-check: scores the controls from analysis/jira/tickets.json (metadata and booleans only; it refuses ticket text and secret shapes) plus the commits in the clean copy that name a ticket key; writes the report, jira-compliance.json, exceptions.csv and suggestion candidates for the register.
- New jira inputs (days, max tickets, text sample, approval and test statuses, security labels, fix deadlines, stale days), asked only when the check runs. The scorecard stage cites the Jira controls as evidence; status shows the result; the question list and catalog gain Jira compliance questions (174 questions).
- Checks: smoke checks for eci-jira-check and its suggestion candidates; a new eval case (jira-compliance).

## 0.19.1
- Questions you can ask: a 15th area, "Suggestions and Jira drafts" (15 example questions, 170 in all), and a matching category 15 in the question catalog.
- Usage records carry `counts.suggestions` as {open, now, next, later, quick_wins}; the usage dashboard adds a command filter, updates by size and what they found (delta), open suggestions by priority and by product, and a suggestions column in recent runs.

## 0.19.0
- eci-analyze-app is advisory only (new shared rule 21): it reads, measures and runs the product locally to observe it, and suggests. It never changes the product's code, tests, schema, data, configuration, pipelines, infrastructure, hosting or documents, never commits and never creates tickets. Asked to fix something, it gives the suggestion and a draft Jira ticket instead.
- Suggestions register (references/suggestions.md): one ranked list per assessment in analysis/suggestions/, across 20 areas (code, design, architecture, database, UI/UX, accessibility, security, testing, performance, build and release, infrastructure, hosting and cloud, operations, integrations, data and privacy, dependencies, documentation, delivery process and Jira, AI, cost), each with problem, evidence, suggested change, options, benefit, impact, effort, risk of change, confidence, owner, acceptance checks and a draft Jira ticket; areas with nothing to suggest say what was checked.
- New command /eci-analyze-app:suggest: builds or refreshes the register for every area or one area or module, fills thin areas with parallel agents, dedupes, links, checks Jira read-only for tickets that already cover a suggestion, and writes the Jira drafts.
- New tool eci-suggestions: validates the register, sets priority (Now, Next, Later) from impact and effort with Critical findings first and prerequisites pulled forward, flags quick wins, and writes the report, suggestions.csv, jira-import.csv (Jira CSV importer, epics first) and jira-drafts.md.
- Every stage adds its suggestions before it finishes; delta re-checks suggestions that cite changed files (done-observed when the code shows them done); ask gives improvements as suggestions and adds them on request; status and the final summary show suggestions by wave.
- Guards: the secret guard now blocks edits inside the clean copy and the user's checkout while an assessment runs (new untracked local override files for Stage T are allowed); the safety guard blocks git apply and revert, patch, and in-place shell edits inside repo/; eci-check-outputs fails when a tracked file in repo/ changed or the register is invalid or missing after a stage.
- Stage T observes and never fixes: override files are untracked, listed and deleted at the end; a failing build or test is a result and a suggestion. Runbook status "Fixed" is now "Corrected" (the runbook text, never the product); the old value is still accepted. Security wording says "suggested fix".
- Checks: smoke checks for eci-suggestions, the product-untouched check and the guards; a new eval case (suggest-no-fix) checks a request to fix code gets a suggestion and a draft ticket and leaves the code unchanged.

## 0.18.0
- New command /eci-analyze-app:delta (skills/delta): brings a finished assessment up to date. It moves the clean copy to the new commit, measures the change, asks once (update now, report only, or full re-run) and redoes only the touched scope in parallel waves: touched findings re-verified, changed modules re-read, touched flowcharts redrawn, touched runbook steps returned to From code, score and touched scorecard domains recomputed.
- New tool eci-delta: files changed by status, module (from the reading log) and kind (code, database, UI, config, dependencies, pipeline, tests, docs), the findings, flowcharts and runbook steps that cite them, the steps to re-run and a size (small, medium, large); writes analysis/delta/.
- New tool eci-snapshot: headline numbers for the assessed commit in analysis/history/, with trend.json and trend.md across all snapshots. Every stage now records its commit and saves a snapshot when it finishes.
- History is never deleted: findings gone from the code become fixed with fixed_in, new ones get found_in; state.json keeps a history of updates; the master gains Changes and Trend views.
- eci-security-score leaves out findings whose status is fixed, closed, rejected, resolved or false positive.
- New shared rule 20 (changes since the last assessment); usage records carry command delta with size and counts; status shows the assessed commit and trend; the session-start hook points to /eci-analyze-app:delta when a finished assessment is more than 14 days old.
- Checks: smoke checks for eci-delta and eci-snapshot on a two-commit sample; a new eval case (delta-report) checks the delta skill and tool are used and no stage is started.

## 0.17.0
- New command /eci-analyze-app:ask (skills/ask): answers any software engineering question about a repository at the depth it needs (L1 fact, L2 explain or trace, L3 assess one area, L4 cross-cutting or enterprise) with evidence, confidence and one go-deeper offer, instead of running a full stage. Also picks up plain-language questions about the code.
- Question catalog (skills/ask/references/question-catalog.md): 14 categories from fundamentals to enterprise architecture (orientation, navigation, code quality, data, UI, integrations, security, testing, build and operations, performance, change impact and estimation, architecture, enterprise architecture, delivery and people), about 70 question types, each with its method, evidence and the procedure step or tool to reuse.
- Reuse first: earlier assessment outputs are read before the code, with a check that they match the current commit; the cheapest reliable method is used, up to agents in parallel or a procedure step on the scope asked. L4 questions confirm scope and time first.
- L3 and L4 answers are kept in analysis/answers/ with an index, and shown as an Answers view in the master when it exists.
- New shared rule 19 (questions); usage records carry command ask with depth level and category, never the question; the usage dashboard shows questions by category and depth; status lists saved answers.
- Standalone Prompt 7 (ask) for agents without the plugin; three eval cases (ask-l1-fact, ask-l2-trace, ask-l3-sqli) that also check no stage is started for a question.

## 0.16.0
- Six sub-agents in agents/: eci-module-reader, eci-finding-verifier, eci-flowchart-author and eci-doc-reviewer (read-only, they return results) and eci-step-worker and eci-stage-runner (write only their own folders, never ask the user).
- The whole plugin works in parallel: new shared rule 18 and references/parallel-plan.md split every stage (A, S, T, M, C and the runbooks) into waves of independent units started together, up to max_parallel at a time, with background scripts for long scans.
- Stage S runs beside Stage T: after the analysis checkpoint the main session asks both stages' questions, starts Stage S in a background eci-stage-runner and runs Stage T with the user; one checkpoint covers both.
- One writer per shared file: only the main session writes state.json, master.json, flowcharts.json, reading-log.csv, findings.json and the usage record, merging what agents return. Every unit is tracked in state.json (parallel) and the task list; resume re-runs only units not done; a failed unit is retried once, then done in the main session.
- New inputs common.parallel (auto or off) and common.max_parallel (default 8), shown in the confirm table, not asked.
- The status skill shows units per stage; the session-start hook lists units not done and, after a compaction, says agents may still be running.
- Checks: tests/check-agents.js (frontmatter, read-only agents, plan names only real agents) in the smoke test; a new eval case (verifier-fanout) checks hits go to eci-finding-verifier and the fixed-command hit is rejected.

## 0.15.0
- Built-in tools (bin/, on the command path while the plugin is enabled; Node.js 18+), used by the procedures instead of scripts Claude writes each time:
  - eci-build-master: the one master HTML from analysis/master.json (views menu, #view= and #doc- deep links, doc-style, theme sync, table sorting, embedded legacy pages without a second top bar).
  - eci-render-check: shared rule 15 as code, in headless Edge or Chrome; screenshots and render-check.json under analysis/coverage/render/.
  - eci-secret-scan: secret, key, token and connection-string shapes (block) and emails, phone numbers, IP addresses (review); masked output only.
  - eci-security-score: the Stage S score method (areas, weights, caps, grades, wave projections).
  - eci-check-outputs: HTML count for the output format, git exclusion, secret shapes, state.json, finding evidence, runbook statuses.
- New hooks: a secret guard (PreToolUse on Write and Edit) that blocks secret-shaped values written into analysis/ while an assessment runs; a SessionStart hook that shows where the assessment stands and, after a compaction, tells Claude to re-read state.json, inputs.yaml and the shared rules.
- New shared rule 17 (plugin tools). Procedures for every stage now call the tools in their build and final-check steps; Stage S writes its finding register as security/data/findings.json.
- Evals (evals/, six cases with scaffolds: start, status, runbook, security score, output checks, secret guard), a no-model smoke test (tests/tools-smoke.sh) and a GitHub workflow (plugin-eval) that runs them.

## 0.14.0
- Usage dashboard: a shared page (claude.ai artifact) showing runs and people per week, teams, products, how far runs go (stage by stage), completion rate, median minutes per stage, commands, output formats, runbook audiences, plugin versions, languages, and recent runs.
- Each run keeps one record there (new shared rule 16): who ran it, team, product, command, stages with status and duration, output format, runbook audience, plugin version, model, stack, repository size and counts. Never findings, code, paths, URLs, host names or secrets.
- New plugin settings (userConfig): usage_reporting (on by default, can be switched off) and team.
- The safety hook allows exactly that write (the dashboard, collection runs/, while reporting is on) and still blocks every other publish or external write.
- start, every stage, runbook and status skills write or show the record; the welcome says reporting is on and how to turn it off.

## 0.13.0
- Runbooks for development and maintenance teams (new skill /eci-analyze-app:runbook and standalone Prompt 6):
  - Development runbook: prerequisites, setting up a machine, build, run, debug, test, code map, recipes for common changes, branching and release, known traps.
  - Operations and maintenance runbook: deploy, upgrade, rollback, configuration, monitoring with symptom → fix tables, scheduled jobs, database upkeep, integration and incident playbooks, disaster recovery, key and certificate rotation, a maintenance calendar, escalation.
  - Every step cites its source and carries a status: From code, Verified, Fixed, Failed or Needs site access. Only steps Stage T actually ran can be Verified. A steps register (runbook/steps.csv), a Runbook view and a deck slide.
- Built across the stages: Stage A drafts (Step 6c), Stage S adds security operations, Stage T verifies by running the steps (Step 6b), Stage M adds what changes after modernization; the start run refreshes them at the end.
- New input common.runbook_audience (both, developers, operations or none), asked in the interview.
- No secret values, personal data or real host names in the runbooks: settings and keys by name and location, people as role placeholders.

## 0.12.0
- The interview now always asks which report format you want: markdown files, the one master HTML, or both (new input `common.output_format`, default both). Shared rule 10 says what each choice means:
  - both: as before.
  - html: the master HTML is the deliverable; the markdown it is built from goes under analysis/source/.
  - md: no HTML; every view becomes a markdown document (one per functional module under analysis/modules/), the deck becomes a briefing in markdown, flowcharts and diagrams are Mermaid, screenshots are PNG files, long tables go to csv or xlsx.
- Every stage skips or adapts its master-HTML step to the choice; the render check runs only when HTML is produced. The format can be changed later with /eci-analyze-app:inputs.
- Standalone prompts 01 to 05 carry the same OUTPUT_FORMAT input and rule.

## 0.11.0
- New templates/doc-style.css for every reading view in the master (Document, module pages, reports, assessments, security pages, test report, modernization documents, scorecard): "On this page" contents list, readable spacing, tables as cards, severity shown with a coloured square and the word, light and dark following the master. deck-style.css is now for slides only.
- New shared rule 15 (rendering), from a real run where the security pages were hard to read: no slide CSS or overflow: hidden on a page that scrolls; no sticky table header that covers the first row (it hid the Critical row); navigation that never wraps (extra views in one "More views" menu); deep links #s<n> and #view=<id>; links between reports open the other view inside the master; pages embedded as views hide their own top bar, follow the master theme and route sibling links through the master.
- A render check in every stage's final checks: every view and slide, light and dark, at two widths; each view scrolls to its end, the first data row of every table is visible, one top bar, navigation on one line, links resolve; screenshots saved for review.
- Stage S adds a security score (document K and a slide): ten weighted areas, penalty = severity points × confidence, caps for open Critical, High and Medium findings, grades A to F, and projections along the remediation waves. Stage C uses it unchanged for D3 Application security. Security documents become views with a shared row of pills.
- Standalone prompts 01 and 02 carry the same changes.

## 0.10.0
- New ECI flowchart viewer in templates/flowcharts/ (eci-flowcharts.js, eci-flowcharts.css, data format, demo), based on the flowchart style of the first assessments: nine step types with their own shapes, colours and icons, legend, green yes / red no / dashed loop-back arrows, full node text, family and module filters with a cross-module entry, text filter, prev/next, zoom, show all, stable numbering, deep links, and a module-page renderer.
- Stage A must draw every flowchart with it (data in analysis/flowcharts/flowcharts.json, inlined into the master by the build script). README shows an example.

## 0.9.0
- Reading coverage (new shared rule 14 and Stage A Step 5h): scripts log every file they process (scan-log.csv) and Claude logs every file and line range it reads, by whom and for which outputs (reading-log.csv). A per-module report shows lines scanned vs lines read, whether the most complex and most changed files were read, outputs resting only on script output or search hits (marked "inferred"), and a High/Medium/Low confidence.
- New Reading Coverage report and a Reading coverage view in the master; confidence badges on module pages and flowchart cards; deck slide 17 shows it.
- Stage S reports only findings whose code was read (others listed as unconfirmed scanner hits); Stage M widens ranges for low-confidence modules; Stage C lowers domain confidence accordingly; every stage logs its reads and rebuilds the coverage.

## 0.8.1
- Flowchart rendering rules: node text is never cut off (labels wrap in full, nodes and rows grow to fit); each flowchart names its module(s) as links to their module pages, with a cross-module filter entry; stable numbering as charts are added; deep links to module pages and flowcharts; every count shown is computed from the data. "Functional modules" and "All flowcharts" get their own entries in the master's contents menu.

## 0.8.0
- One HTML file only: the master End-to-End-Analysis.html. The visual guide, code analysis, database, UI, cross-cutting, integrations, delivery and test assessments, security documents and briefing, test report, modernization documents and briefing, and the scorecard dashboard and briefing are now views or deck sections inside it, never separate HTML files. Markdown, xlsx, csv and json stay as data; test videos stay as .mp4 next to the master. Each stage checks there is exactly one .html under analysis/.
- Every functional module gets its own page in the master (screens, tables, integrations, reports, metrics, tests, defects, risks, screenshots) with all of its flowcharts drawn in place; a new Modules view and a Flowcharts view filterable by module.
- Flowcharts: no fixed 30-50 target; every module gets at least one, plus one per core transaction, lifecycle, batch run and integration. Each must be complete (trigger to every end state, every branch and error path, no placeholder nodes, code references on every node), tracked in flowchart-coverage.csv with no gaps allowed.

## 0.7.0
- Stage A gets a testing and quality assurance deep dive (Step 5g) for any test stack: test inventory by type and module, manual test cases, the test pyramid as it is, coverage per module and a traceability matrix from flows, rules, screens, integrations, procedures, jobs, reports and roles to tests; test smells (no assertions, skipped, sleeps, order dependence, real external calls); pass rate, duration and flaky tests over 90 days; test data (flags real personal data used in testing) and environments; tests in the pipeline; non-functional testing (performance, security, accessibility, upgrade and migration, DR); defect analytics (escape rate, reopen rate, clusters); QA process and people; testability per module; top 30 risk-ranked test gaps and the safety net to build first.
- New Test Assessment (md, html, xlsx), test coverage map in the visual guide, deck slide 10c.
- Stage T runs the repo's own suites first, extends the same traceability matrix, puts the top gaps first and writes results back; Stages S, M and C use the results.

## 0.6.0
- Stage A gets a build, CI/CD, release and deployment deep dive (Step 5f) for any toolchain: build inventory and dependency graph, reproducibility on a clean machine (checked-in binaries, machine-installed components, floating versions), package feeds and artifacts, every pipeline with triggers, agents, duration and 90-day success rate, a quality-gate matrix (enforced vs skippable), branching and forward-porting, versioning and release model, packaging, distribution and code signing, environments and deployment steps (manual vs automated), rollback and recovery, supply-chain integrity (SLSA level, SBOM, provenance, pipeline permissions), DORA metrics, and the bus factor of the release process.
- New Delivery Assessment (md, html, xlsx) with engineer-to-customer diagram, pipeline map and DORA tiles; deck slide 10b.
- Stage T compares its clean build with the assessment; Stages S, M and C use the results.

## 0.5.0
- Stage A gets an integrations deep dive (Step 5e): finds every external system and internal service, including hidden ones (direct database access, file drops, mailboxes, desktop automation, other ECI products, customer-built integrations); for each: category, pattern, protocol and version, contracts and field mappings, deprecated API versions, authentication and transport (secret locations only), reliability (timeouts, retries, idempotency, reconciliation), monitoring and support, data ownership and personal data shared with partners, tenancy and sandbox/production switching, blast radius, inbound surfaces, lifecycle and obligations, testability and incident history.
- Context, data-flow and sequence diagrams, a modules x integrations matrix, health per integration and the ten riskiest; new Integrations Assessment (md, html, xlsx) and deck slide 9a.
- Stage T tests every integration (with failure paths) against sandboxes or contract-based mocks; Stages S, M and C use the results.

## 0.4.0
- Stage A gets a UI screens deep dive (Step 5c) for any UI technology: inventory of every screen, dialog, report and template; menu tree and navigation map; per-screen anatomy and complexity class; business logic and SQL inside screens; duplicate and orphan screens; UI technology and third-party controls; consistency; accessibility (WCAG 2.1 AA / Section 508); localization; display and responsiveness; performance signals; usage and defects per screen with a keep/fix/merge/retire view; reports and outputs. New UI Assessment (md, html with screen gallery, xlsx) and a screen catalog in the visual guide.
- Stage A gets cross-cutting checks (Step 5d): configuration and feature flags, customer customizations, error handling and resilience, logging and observability, performance signals, API catalog, file interfaces, date/time/money handling, open-source licence compliance, documentation, developer experience, defect density, sustainability and cost signals; plus a "what else we looked for" coverage table.
- Stage T tests every screen id and feeds screenshots and run-time accessibility back; Stage S, M and C use the new outputs. Deck slides 8c–8e.

## 0.3.0
- Stage A gets a database deep dive (Step 5b) for any engine: inventory and counts of every object type (tables, views, procedures, functions, triggers, jobs, linked servers...), normalization table by table (1NF/2NF/3NF evidence, deliberate vs accidental denormalization), primary and foreign keys declared vs inferred, constraints, ER diagrams per module, indexing (missing, duplicate, queried-but-unindexed), data types, procedure call graph and unused objects, SQL practices (dynamic SQL, cursors, NOLOCK, error handling, transactions), how the app reaches the data, concurrency, history and retention, security and personal data in the database, multi-tenancy, schema change management and drift, operations, and portability blockers for cloud or engine moves.
- Static by default; read-only live catalog checks against the Stage T test database or a non-production copy named in the new optional input `db_readonly_copy`. Never production, never data values, never passwords.
- New Database Assessment report (md, html, xlsx) and CSVs; deck slides 8a and 8b; visual guide and table catalog extended; Stages S, M and C now use the database findings.
- README: visual overview with infographics.

## 0.2.0
- New final stage C, `/eci-analyze-app:score`: scores, KPIs and metrics across 13 domains, assessed against current US enterprise software development guidance (NIST SSDF and 800-218A, CISA Secure by Design, NIST CSF 2.0, SP 800-53, SLSA, SBOM, OWASP ASVS/SAMM, CISQ, DORA, Section 508/WCAG), data governance and privacy (NIST Privacy Framework, GLBA, HIPAA, SOX ITGC, state privacy and breach laws) and AI governance (NIST AI RMF and GenAI profile, federal policy, FTC, state AI laws, ISO 42001).
- Regulatory register verified at run time, evidence map, KPI register (xlsx), score caps for open Critical/High findings and unmet "must" requirements, confidence levels, projections per modernization path, compliance matrices, governance RACI, dashboard and `scorecard.json` for trends.
- The interview asks the scorecard inputs (sectors, data types, geography, government customers, AI use, targets, risk appetite) just before the stage.
- Standalone prompt 05 added.

## 0.1.1
- The official ECI logo (light and dark PNGs from ECI Marketing's "ECI Logo 2026" folder) now ships in `plugins/eci-analyze-app/assets/`; reports use it automatically and the interview no longer asks for a logo.
- README: install shown as three explicit steps (add marketplace, install, reload) with the expected result.

## 0.1.0 - first version
- `/eci-analyze-app:start` orchestrator with interview, four stages and checkpoints, resumable through `analysis/state.json`.
- Stages: end-to-end analysis, cyber security assessment, end-to-end testing with Playwright (screenshots and videos), modernization planning (convert vs redesign).
- `/eci-analyze-app:inputs` and `/eci-analyze-app:status`.
- Safety hook: while an assessment runs, blocks git commit/push, pull requests, publishing and writes to external tools.
- Shared rules, inputs schema, ECI branding, standalone prompts in `docs/standalone-prompts/`.
