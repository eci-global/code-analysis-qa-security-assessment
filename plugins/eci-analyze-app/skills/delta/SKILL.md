---
name: delta
description: Bring an existing ECI application assessment up to date with the latest code by re-assessing only what changed since the assessed commit - changed files by module and kind, findings re-verified (fixed, still open, new), flowcharts and runbook steps that cite changed files, the security score recomputed, and a trend across runs. Use when the user types /eci-analyze-app:delta, or asks to refresh, update or re-run an assessment on a newer commit, or what changed since the last assessment.
argument-hint: "[commit, branch or tag to compare to] (optional; default: latest on the assessed branch)"
---

# Delta: update an assessment to the latest code

> Paths: `${CLAUDE_PLUGIN_ROOT}` means this plugin's folder (two levels above this skill's folder).

Re-assess only what changed since the assessed commit, so an assessment stays current for a fraction of the cost of a full run. Follow the shared rules (`${CLAUDE_PLUGIN_ROOT}/references/shared-rules.md`), especially 2 (local only), 3 (no secret values), 5 (evidence), 17 (tools), 18 (parallel work) and 20 (delta).

## Group gate (first, every time)
Run `eci-group-sync` in the app folder (PowerShell or not on PATH: `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-group-sync"`). If it exits 3 (STOP), show its lines, including "Please contact the team/admin to get access to the repo.", and stop here: do nothing else. Otherwise show its NOTE lines (main ahead of this checkout, on main, other branches changing this app) and run `eci-group-index` so what the other apps know is current (shared rules 22 and 23, `${CLAUDE_PLUGIN_ROOT}/references/group-repos.md`). When you finish, run `eci-app-card` and `eci-group-index` again, and remind the user in one line to review `git diff`, commit on a branch, push and open a pull request for the admin.

## Before you start
1. Find `analysis/state.json` (current folder or parents). If there is none, say there is no assessment to update and offer `/eci-analyze-app:start`, or `/eci-analyze-app:ask` for a single question. Stop.
2. Read `state.json` (the assessed `commit`, stages done) and `inputs.yaml`. Make sure the safety marker `<work_dir>/.eci-assessment/active` exists.
3. **Save a snapshot of the current numbers before changing anything**, if none exists for the assessed commit: `eci-snapshot --label "before delta"` (PowerShell: `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-snapshot"`).

## Steps
1. **Move the clean copy forward.** In `<work_dir>/repo`: `git fetch origin`, then `git checkout --detach <target>`, where the target is `$ARGUMENTS` or `origin/<branch>` from inputs. Confirm `git status` shows no changes. If credentials are needed, ask the user to sign in; never type credentials. If the target is the assessed commit, say nothing changed and stop.
2. **Measure the change**: `eci-delta` (writes `analysis/delta/delta-<base>-<head>.md` and `.json`). It lists files by kind and module, the findings, flowcharts and runbook steps that cite changed files, and the procedure steps to re-run.
3. **Show the plan and ask once** (question dialog): the size of the change (small, medium, large), modules touched, items to re-check, steps to re-run with a rough time, and the choice: **Update now** / **Report only** (keep the delta report, change nothing else) / **Full re-run instead** (when the change is large: more than about a third of the files, a new framework or a restructure, offer `/eci-analyze-app:start` instead). Never continue without the answer.
4. **Re-assess the changed scope, in parallel waves** (shared rule 18; agents get the delta file list and only the steps that apply):
   - **Findings:** a `eci-finding-verifier` per batch of touched findings: each becomes still open, fixed (the code no longer has the problem; give the commit), changed (moved or different severity) or not checkable. Then scan the changed files with the Stage S methods that apply (M1, M4 for dependency changes, M5 for secrets, M8 for config) and verify new hits: they become new findings with new ids. Update `security/data/findings.json` (status, `fixed_in`, `found_in` for new ones; never delete a finding).
   - **Code and modules:** `eci-module-reader` per changed module; update the module pages, catalogs, database, UI, integrations, delivery or testing sections the delta lists, only where the code changed. Re-run the stage scripts saved in `tools/` on the changed files and refresh their CSVs.
   - **Flowcharts:** `eci-flowchart-author` for each touched flowchart: confirm it still matches, or redraw it. Add flowcharts for new major functions.
   - **Runbooks:** touched steps go back to `From code` until Stage T verifies them again; refresh their text (runbook mode refresh).
   - **Reading log:** append what was read, as in every stage (shared rule 14).
   - **Suggestions**: re-check every suggestion whose evidence cites a changed file: `done-observed` with `done_in` when the code shows it done, evidence updated when it moved, new suggestions for new problems (shared rule 21); run `eci-suggestions`.
5. **Recompute**: `eci-security-score` (fixed findings no longer count), the scorecard domains the delta touches (Stage C method, only those domains), and counts quoted anywhere.
6. **Record**: set `state.json` `commit` to the new head and add an entry to `state.json` `history` (base, head, date, size, summary). Save the new snapshot and trend: `eci-snapshot --label "delta <base7>..<head7>"`.
7. **Report**: write `analysis/delta/<PRODUCT_NAME>-Changes-<head7>.md`:
   - **In short**: what changed in plain words, what got better, what got worse, the score before → after.
   - **Findings**: fixed, still open, new, changed (tables with path:line).
   - **Modules and flowcharts** updated; **runbook steps** needing verification.
   - **Trend** (from `analysis/history/trend.md`): score, open Critical/High/Medium and coverage across every run.
   - **What was not re-checked** and why; when a full re-run is due.
   If HTML is produced, add "Changes" and "Trend" views and update the affected views in `analysis/master.json`, then `eci-build-master`; run `eci-render-check` and `eci-check-outputs`.
8. **Usage record** (shared rule 16): `command: delta` with `delta: {size, files_changed, findings_fixed, findings_new}` and `counts.suggestions`.
9. **Reply**: the In short section, the score before → after, the paths, and one offer: verify the touched runbook steps (Stage T), or a full re-run if it is due.

## Explorer
If `analysis/explorer/*-Explorer.html` exists and anything was updated, offer to rebuild it before the reply ends (question dialog, "Rebuild the Explorer" first; `${CLAUDE_PLUGIN_ROOT}/skills/explorer/SKILL.md` steps 4 to 8), so its commit and data match the new state.

## Never
- Delete history: findings are closed with a status, snapshots and delta reports are kept.
- Re-run whole stages without asking; the point is to touch only what changed.
- Change the repository: only the clean copy's checkout moves.
