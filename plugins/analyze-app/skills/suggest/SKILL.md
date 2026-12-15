---
name: suggest
description: Build or refresh the suggestions register of an ECI application assessment - evidence-based improvement suggestions across code, design, architecture, database, UI/UX, accessibility, security, testing, performance, build and release, infrastructure, hosting and cloud, operations, integrations, data and privacy, dependencies, documentation, delivery process and Jira, AI and cost - each with effort, risk, priority and a draft Jira ticket the team creates themselves. Never changes the product. Use when the user types /analyze-app:suggest, asks for recommendations, improvements, a backlog, Jira tickets or "what should we fix" for an application repo, or asks the plugin to fix something.
argument-hint: "[area or module, e.g. db, ui, hosting, Billing] (optional; default: every area)"
---

# Suggestions (advisory only)

> Paths: `${CLAUDE_PLUGIN_ROOT}` means this plugin's folder (two levels above this skill's folder).

analyze-app **suggests; it never changes the product** (shared rule 21). This command turns what the assessment found into one ranked register of suggestions with draft Jira tickets, following `${CLAUDE_PLUGIN_ROOT}/references/suggestions.md`. Read that file in full first, then the shared rules (`${CLAUDE_PLUGIN_ROOT}/references/shared-rules.md`), especially 2 (local only), 3 (no secret values), 5 (evidence), 14 (read before you claim), 18 (parallel work) and 21 (advisory only).

If the user asked you to **fix, change, patch, upgrade or refactor** something: say in one line that analyze-app is advisory and does not change the product, then give the suggestion for exactly what they asked (problem, evidence, suggested change with an illustration labelled "Suggested change (not applied)", effort, risk, acceptance checks, draft Jira ticket) and offer to add it to the register. Do not edit the product, even a one-line change. The team can make the change themselves, outside the plugin.

## Steps

1. **Find the assessment**: `analysis/state.json` in this folder or its parents. If none exists, say so, and offer either `/analyze-app:start` (full assessment) or a scoped run: the user names an area or module and you assess only that, from the code, with the method of the matching procedure step (catalog in `skills/ask/references/question-catalog.md`), before suggesting. Read `inputs.yaml` (constraints, audience, Jira projects) and the existing register `analysis/suggestions/suggestions.json` if any. Check the clean copy is at the assessed commit; if the code has moved on, say so and offer `/analyze-app:delta` first.
2. **Scope**: every area by default, or the area codes or modules in the argument (map words: "db" → DB, "ui", "ux" → UIUX and A11Y, "cloud", "hosting" → HOST and INFRA, "jira", "process" → PROC, and so on).
3. **Collect** candidate suggestions from the outputs, area by area (section 2 of the suggestions reference names the sources): findings, deep dives, module pages, test results, modernization documents, scorecard gaps, saved answers, runbook corrections. Turn each problem into a suggestion with every required field. Keep existing ids; never renumber.
4. **Fill gaps in parallel** (shared rule 18): for each area in scope with no or thin coverage, start one `step-worker` (or `module-reader` for a module) with a full brief: the area's checklist from section 2, the outputs to reuse, the files it may read, and "return suggestions as a table with every required field; change nothing". Verify each returned suggestion against the code (spot-check two per report) before it enters the register; drop what you cannot evidence, or keep it with confidence Low and what would confirm it.
5. **Dedupe and link**: merge overlaps (one finding, one suggestion), set `depends_on` (safety nets and prerequisites first), group into epics (themes), link to finding, test, KPI, module, screen and table ids.
6. **Check Jira read-only** (if Jira is connected and `JIRA_PROJECTS` is known): search for open tickets that already cover each High-impact suggestion; set `existing_ticket` where one does. Never create, edit or comment.
7. **Write and build**: write `analysis/suggestions/suggestions.json` (main session only), run `eci-suggestions` (`node "${CLAUDE_PLUGIN_ROOT}/bin/eci-suggestions"` in PowerShell); fix every ERROR and re-run. Add or refresh the **Suggestions** view in the master through `master.json` and `eci-build-master` (skip for `output_format: md`; the markdown report is the deliverable). Run `eci-secret-scan analysis/suggestions` and `eci-check-outputs analysis`.
8. **Usage record** (shared rule 16): `command: suggest`, `counts.suggestions` as `{open, now, next, later, quick_wins}`, never suggestion text.
9. **Reply**: the counts by wave and area, the five quick wins and the five highest-impact suggestions (id, title, effort), areas with nothing to suggest and why, and the paths of the report, `jira-import.csv` and `jira-drafts.md`. Close with: "Nothing in the product was changed. Review the suggestions with the team; accept or reject each, then create the tickets you want."

Never commit, push, open pull requests, or write to Jira or any ECI tool. Never set a suggestion to accepted or rejected unless the user tells you the team's decision; then record it with their reason.
