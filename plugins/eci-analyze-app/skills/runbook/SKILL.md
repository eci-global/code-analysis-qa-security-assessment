---
name: runbook
description: Write or refresh the runbooks for an application assessed by the ECI assessment - a development runbook (set up, build, run, debug, test, code map, making common changes, branching and release, known traps) and an operations and maintenance runbook (deploy, upgrade, rollback, configuration, monitoring and alert responses, scheduled jobs, database upkeep, integration playbooks, incident playbooks, disaster recovery, key and certificate rotation, escalation). Every step cites its source and says whether it was verified by actually running it. Use when the user types /eci-analyze-app:runbook or asks for a runbook, operations guide, maintenance guide or developer onboarding guide for an assessed repo.
---

# Runbooks for development and maintenance teams

> Paths: `${CLAUDE_PLUGIN_ROOT}` means this plugin's folder (two levels above this skill's folder); `references/` means the folder next to this file.

The runbooks are drafted in Stage A, verified in Stage T, given their security tasks in Stage S and a "what changes" note in Stage M. Run this skill on its own (`/eci-analyze-app:runbook`) to write them for a repo that was already assessed, or to refresh them after any stage.

## Group gate (first, every time)
Run `eci-group-sync` in the app folder (PowerShell or not on PATH: `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-group-sync"`). If it exits 3 (STOP), show its lines, including "Please contact the team/admin to get access to the repo.", and stop here: do nothing else. Otherwise show its NOTE lines (main ahead of this checkout, on main, other branches changing this app) and run `eci-group-index` so what the other apps know is current (shared rules 22 and 23, `${CLAUDE_PLUGIN_ROOT}/references/group-repos.md`).

## Before you start
1. Read [the shared rules](${CLAUDE_PLUGIN_ROOT}/references/shared-rules.md) and follow them throughout.
2. Find `<work_dir>/analysis/inputs.yaml` (current folder or parents). If it is missing, or lacks `common.runbook_audience` or `common.output_format`, follow `${CLAUDE_PLUGIN_ROOT}/skills/inputs/SKILL.md` for just those. If `runbook_audience` is `none`, say so and stop.
3. Stage A must be done (check `state.json`); without it there is nothing to draw from, so suggest `/eci-analyze-app:analysis` and stop. Use Stages S, T and M if they are done; for each one missing, say what it would add.
4. Make sure the safety marker `<work_dir>/.eci-assessment/active` exists (create it if not).

## Do the work
Read [references/procedure.md](references/procedure.md) in full and carry out every step, in the mode that fits: `draft` if Stage T has not run, `verify` right after Stage T, `refresh` otherwise. Never run the product's code from this skill; only Stage T runs it (shared rule 6). When the audience is `both`, write the development and the operations runbooks in parallel with two `eci-analyze-app:eci-step-worker` agents (shared rule 18) and merge `runbook/steps.csv` yourself.

## When you finish
Before the steps below, for the group (shared rules 22 and 23): update `analysis/app-profile.json` with anything this stage learned (new lessons and traps with evidence), then run `eci-app-card` and fix any ERROR, then `eci-group-index`; make sure master.json has the Group view (`group/overlap.md`). In the reply, remind the user in one line to review `git diff` in the app folder, commit on a branch, push and open a pull request for the admin (the plugin never does that).
1. Rebuild the master HTML (unless `output_format` is `md`) so the Runbook view is current.
2. Run the procedure's "Check before you finish" list.
3. Record the runbook outputs and counts in `state.json` under `runbook`.
4. Update the usage record (shared rule 16) under `stages.runbook`; if run on its own, create it first with `command: runbook`.
5. Reply in the procedure's "Reply to me with" format. If run on its own and no stage is running, remove the marker file.
6. **Explorer:** if `analysis/explorer/*-Explorer.html` exists, it is now older than its data: offer to rebuild it with the question dialog ("Rebuild the Explorer" first), and if the user agrees follow `${CLAUDE_PLUGIN_ROOT}/skills/explorer/SKILL.md` steps 4 to 8.
