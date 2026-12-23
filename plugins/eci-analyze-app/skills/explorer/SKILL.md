---
name: explorer
description: Build or refresh the interactive Operations and Security Explorer of an assessed application - one offline, searchable HTML page that puts the operations and development runbooks, the security findings and Stage S documents, the suggestions and the integrations side by side, with a global search (Ctrl K), filters, drawers, cross-links between ids (V04, OPS-35, SG-SEC-001, INT-10), a checklist kept in the browser and deep links. Use when the user types /eci-analyze-app:explorer or asks for an explorer, a searchable or interactive page of the runbook and security results, or one page to share with the support or security team.
---

# Operations and Security Explorer

> Paths: `${CLAUDE_PLUGIN_ROOT}` means this plugin's folder (two levels above this skill's folder).

The Explorer is a companion page beside the master HTML: built only from what the stages already wrote, never from the product's code, and rebuilt whenever they change. It changes nothing in the product and nothing in the other reports.

Look and feel of the replies: `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` (shared rule 24). Open with `eci-chart banner "<app name>: Explorer" "<group> · <branch>"`.

## Group gate (first, every time)
Run `eci-group-sync` in the app folder (PowerShell or not on PATH: `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-group-sync"`). If it exits 3 (STOP), show its lines, including "Please contact the team/admin to get access to the repo.", and stop here: do nothing else. Otherwise show its NOTE lines (main ahead of this checkout, on main, other branches changing this app) (shared rule 22, `${CLAUDE_PLUGIN_ROOT}/references/group-repos.md`).

## Steps
1. **Find the assessment:** `analysis/state.json` or `analysis/inputs.yaml` in this folder or its parents (or the folder the user names). If none exists, say so and suggest `/eci-analyze-app:start`. Read [the shared rules](${CLAUDE_PLUGIN_ROOT}/references/shared-rules.md) and follow them.
2. **Say what it will hold**, as a table with status chips (rule 24): Runbook (`runbook/steps.csv` and the runbook markdown), Security (`security/data/findings.json`, score, Stage S documents), Suggestions (`suggestions/suggestions.json`), Integrations (`integrations/out/integrations.csv`), Documents. A missing part is ⚪ with the command that would add it (`/eci-analyze-app:runbook`, `/eci-analyze-app:security`, `/eci-analyze-app:suggest`, `/eci-analyze-app:analysis`); its tab is hidden in the page. If `output_format` is `md`, ask once with the question dialog whether to build this HTML page anyway (it is the only HTML allowed beside markdown-only outputs, because the user asked for it).
3. **Usage record** (shared rule 16): at the start, `command: explorer`; never findings text, paths or URLs.
4. **Build:** `eci-build-explorer` in the work folder (`node "${CLAUDE_PLUGIN_ROOT}/bin/eci-build-explorer" <work_dir>` in PowerShell). Add `--parts` when the user wants the Stage A part documents in the Documents view too. It writes `analysis/explorer/<App>-Operations-and-Security-Explorer.html` and prints the counts, the riskiest operations and where they came from, and a secret-shape scan of the page.
   - **Riskiest operations** come from `state.json` `explorer.riskiest` (a list of step ids the team chose), else the `risk` column of `steps.csv` (critical, high), else they are estimated from the runbook text and marked so in the page. If the user names the riskiest steps, write them to `state.json` `explorer.riskiest` and rebuild.
   - Exit 1 because **a step has no body:** the runbook markdown lost a step (often a `#` comment inside an unclosed code fence); fix the markdown with the runbook procedure and rebuild.
   - Exit 1 because of **a secret shape:** never print or copy the value. Fix the source document (mask the value as the security procedure says), rebuild, and never commit the page until the scan is clean.
5. **Secret scan:** `eci-secret-scan analysis/explorer`. BLOCK must be 0. WARN lines are usually the known false positives of Stage S documents (PCI DSS requirement numbers that look like IPv4 addresses, lists of line numbers that look like phone numbers); check that each one is in a source document too, and say so in one line.
6. **Render check** with screenshots outside the group repo: `eci-render-check analysis/explorer/<file>.html --out "<temp folder>" --route-pattern "^#(view=|ref=)" --hashes "#view=runbook,#view=security,#view=suggestions,#view=integrations,#view=docs"` (only the hashes of the views that exist). Fix every FAIL in the data, never by hand in the page.
7. **Checks:** `eci-check-outputs analysis` (the Explorer is a companion page and does not count against "exactly one HTML file").
8. **Record** in `state.json` under `explorer`: `{built (date), commit, plugin_version, file, counts: {steps, sections, findings, suggestions, integrations, documents}, riskiest, hidden}`, keeping `riskiest` if the team set it. Then update the usage record with the same counts (`counts.findings`, `counts.suggestions`) and `outcome`.
9. **Reply** (rule 24): the banner, a table of the views with their counts (hidden views ⚪ with the command that adds them), the five riskiest operations, the secret-scan and render-check results, and 🔗 the page. Add the 💡 tips: `Ctrl K` or `/` to search, `"exact phrase"`, `type:finding`, `sev:critical`, `status:site`, `wave:now`; ticks in the checklist stay in that browser only. In a group clone (shared rule 22), remind the user in one line to review `git diff`, commit the page on a branch with the reports it was built from, push and open a pull request for the admin (the plugin never does that).

## Keep it current
The page is a snapshot of the data it was built from (its footer shows the commit and build date). When `runbook`, `security`, `suggest`, `test` or `delta` finish and the page exists, they offer to rebuild it (one question, "Rebuild the Explorer" first). `status` shows a 🔗 line for it.

Never publish the page to an artifact, a wiki or any web host: it holds security findings and the labels and locations of secrets. Never commit, push or open pull requests.
