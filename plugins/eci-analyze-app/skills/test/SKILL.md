---
name: test
description: Stage T of the ECI application assessment - install dependencies, build and run the existing application locally, create its data stores (if any) with synthetic seed data and test logins, test everything with Playwright (plus a desktop driver for non-web UIs; API, CLI or library interfaces when there is no UI), and report findings with screenshots, per-test videos and a full test-cycle video. Use when the user types /eci-analyze-app:test or asks to run and test an application end to end.
---

# Stage: End-to-end testing

> Paths: `${CLAUDE_PLUGIN_ROOT}` means this plugin's folder (two levels above this skill's folder); `references/` means the folder next to this file.

Run this stage of the ECI application assessment, on its own (`/eci-analyze-app:test`) or as part of `/eci-analyze-app:start`.

## Group gate (first, every time)
Run `eci-group-sync` in the app folder (PowerShell or not on PATH: `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-group-sync"`). If it exits 3 (STOP), show its lines, including "Please contact the team/admin to get access to the repo.", and stop here: do nothing else. Otherwise show its NOTE lines (main ahead of this checkout, on main, other branches changing this app) and run `eci-group-index` so what the other apps know is current (shared rules 22 and 23, `${CLAUDE_PLUGIN_ROOT}/references/group-repos.md`).

## Before you start
1. Read [the shared rules](${CLAUDE_PLUGIN_ROOT}/references/shared-rules.md) and follow them throughout.
2. Find `<work_dir>/analysis/inputs.yaml` (current folder or parents). If it is missing or lacks the common and testing inputs, follow `${CLAUDE_PLUGIN_ROOT}/skills/inputs/SKILL.md` for just those.
3. Stages A and S should be done (check state.json); Stage T uses their flowcharts, test scenarios, screen-to-table map (if the app has screens) and security findings. If missing, tell the user and offer to run them first.
4. Make sure the safety marker `<work_dir>/.eci-assessment/active` exists (create it if not), and mark this stage `running` in `<work_dir>/analysis/state.json` (create it from `${CLAUDE_PLUGIN_ROOT}/templates/state.example.json` if missing).

## Do the work
Read [references/procedure.md](references/procedure.md) in full and carry out every step in it, in order (independent steps run side by side in waves, as below), with the inputs from `inputs.yaml` in place of the CAPITAL names. Do not skip steps to save time; if a step can't be done, record why in `state.json` gaps and in the report. Work in parallel waves (shared rule 18): the waves for this stage are in `${CLAUDE_PLUGIN_ROOT}/references/parallel-plan.md`; ask the user everything a wave needs before starting it, brief each agent fully, and merge their results into the shared files yourself. If you are running inside the `eci-stage-runner` agent, follow that agent's rules for state and the master.

## When you finish
Before the steps below, for the group (shared rules 22 and 23): update `analysis/app-profile.json` with anything this stage learned (new lessons and traps with evidence), then run `eci-app-card` and fix any ERROR, then `eci-group-index`; make sure master.json has the Group view (`group/overlap.md`). In the reply, remind the user in one line to review `git diff` in the app folder, commit on a branch, push and open a pull request for the admin (the plugin never does that).
0. Add this stage's suggestions to `analysis/suggestions/suggestions.json` (shared rule 21, `${CLAUDE_PLUGIN_ROOT}/references/suggestions.md` sections 2 and 5: every area this stage covers, each with evidence, effort and a draft Jira ticket; keep existing ids) and run `eci-suggestions`; fix every error. Confirm the clean copy is unchanged (`git -C repo status --porcelain --untracked-files=no` is empty). This stage changed nothing in the product.
1. Rebuild the master HTML so this stage's results (and the Suggestions view) are in it.
2. Run the procedure's own "Check before you finish" list.
3. Mark the stage `done` in `state.json` with outputs, headline numbers and gaps, and record the assessed commit in `state.json` `commit`; then run `eci-snapshot --label "test"` so the trend has a point for it (shared rule 20).
4. Update the usage record (shared rule 16): this stage's status, minutes and counts; if run on its own, create the record first with `command: test`.
5. Reply in the procedure's "Reply to me with" format. If you were started by `/eci-analyze-app:start`, hand back to it for the checkpoint; if run on its own and no later stage is running, remove the marker file.
6. **Explorer:** if `analysis/explorer/*-Explorer.html` exists, it is now older than its data: offer to rebuild it with the question dialog ("Rebuild the Explorer" first), and if the user agrees follow `${CLAUDE_PLUGIN_ROOT}/skills/explorer/SKILL.md` steps 4 to 8.
