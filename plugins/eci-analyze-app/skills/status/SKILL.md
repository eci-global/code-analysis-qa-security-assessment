---
name: status
description: Show the progress of an ECI application assessment - which stages are done, running or pending, where the reports are, and open gaps. Use when the user types /eci-analyze-app:status or asks how the assessment is going.
---

# Assessment status

> Paths: `${CLAUDE_PLUGIN_ROOT}` means this plugin's folder (two levels above this skill's folder); `references/` means the folder next to this file.

Look and feel: `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` (shared rule 24). Open with `eci-chart banner "<app name>: status" "<group> · <branch>"`, then the stage strip (`eci-chart stages`) as the headline.

0. **Group gate first.** Run `eci-group-sync` in the app folder (PowerShell or not on PATH: `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-group-sync"`). If it exits 3 (STOP), show its lines, including "Please contact the team/admin to get access to the repo.", and stop, adding one line: 🔧 `/eci-analyze-app:setup` checks access and lets the user pick an approved app. Otherwise keep its OK and NOTE lines for the table (group, app, main commit, how far this checkout is behind, other branches changing this app), and run `eci-group-index` for one more line: the other approved apps with a card, their card dates (stale ones marked) and the link to the Group view (shared rules 22 and 23).
1. Find `analysis/state.json` in the current folder or its parents (or in the folder the user names). If none exists, say no assessment was started here and suggest `/eci-analyze-app:start`.
2. Show a table with colour chips (rule 24): stage, status (pending / running / done / failed / skipped), started, finished, main outputs (clickable paths), headline numbers (merge `analysis/state/<stage>.json` when a stage runs in the background); then a line for the runbooks: paths and steps by status (verified, fixed, from code, failed, needs site access).
   If `state.json` has `parallel` units, add one line per running stage: units done / running / queued / failed, and name any failed unit.
   Charts where there are numbers: open findings by severity as `eci-chart bar` (from the security findings data), suggestions by wave as `eci-chart strip`, reading coverage and runbook verified share as `eci-chart gauge`.
   If `analysis/history/trend.json` exists, add the assessed commit and date, and the trend as `eci-chart spark` over the snapshots (open findings, security score) with the last three values; if `state.json` `history` has entries, name the latest change report in `analysis/delta/`.
   If `analysis/suggestions/suggestions.json` exists, add one line: open suggestions by wave (Now, Next, Later), quick wins, accepted, rejected and done-observed, with links to the report and the Jira drafts.
   If `analysis/jira/jira-compliance.json` exists, add one line: Jira controls pass, partial, fail and not assessed, the date checked, and the report link. If `analysis/jira/insights.json` exists, add one line: tickets, open and stale, bugs, tickets traced to code, the date, and the insights report link.
   If `analysis/explorer/*-Explorer.html` exists, add one line: 🔗 the Explorer, with `state.json` `explorer.built` and its commit, marked stale when the assessed commit or any of its data is newer (offer `/eci-analyze-app:explorer` to rebuild).
   If `analysis/answers/index.csv` exists, add one line: saved answers by level, the three most recent with their file links.
3. Run `eci-version-check <work_dir>` (or `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-version-check" <work_dir>`) and show its OK or WARN lines: the plugin version in use, the newest on this machine, and the version that built the master.
   List open gaps (access, data, licences) with who to ask, that usage reporting is on (mandatory for all ECI users; dashboard link in shared rule 16), and whether the safety marker `<work_dir>/.eci-assessment/active` is present.
4. Offer the next step with the question dialog (2 to 4 options, the most useful first: the first stage not done, delta when the assessed commit is behind, ask, suggest); mention the rest in one line: resume with `/eci-analyze-app:start`, or run a single stage (`/eci-analyze-app:analysis`, `/eci-analyze-app:security`, `/eci-analyze-app:test`, `/eci-analyze-app:modernize`, `/eci-analyze-app:score`), refresh the runbooks with `/eci-analyze-app:runbook`, or change inputs with `/eci-analyze-app:inputs`, ask a question with `/eci-analyze-app:ask`, bring a finished assessment up to date with `/eci-analyze-app:delta`, build the suggestions and Jira drafts with `/eci-analyze-app:suggest`, build the searchable Explorer page with `/eci-analyze-app:explorer`, or check Jira content for compliance with `/eci-analyze-app:jira`.
Read-only: change nothing (`eci-group-index` only rewrites the git-ignored `analysis/group/`). If the master HTML is missing or older than its sources (it must match the data before the user commits it), offer to rebuild it with `eci-build-master`.
