---
name: start
description: Start or resume a full ECI application assessment of a repository. Interviews the user for inputs, then runs the five stages with a checkpoint after each, splitting each stage into parallel sub-agents and running security beside testing - end-to-end analysis, cyber security assessment, end-to-end testing with Playwright, modernization planning (convert vs redesign), and scores, KPIs and governance against US standards. Use when the user types /eci-analyze-app:start or asks to assess, analyse or review an application repo end to end.
argument-hint: "[group repo URL] [app key] (optional; or run it inside <clone>/<app>/)"
---

# Application assessment: start or resume

> Paths: `${CLAUDE_PLUGIN_ROOT}` means this plugin's folder (two levels above this skill's folder); `references/` means the folder next to this file.

You run a repeatable ECI process for any repository, in any language. The user should only have to answer questions and approve checkpoints.

## The five stages, in order
| # | Stage | Skill | Procedure |
|---|---|---|---|
| A | End-to-end analysis | `analysis` | `${CLAUDE_PLUGIN_ROOT}/skills/analysis/references/procedure.md` |
| S | Cyber security assessment | `security` | `${CLAUDE_PLUGIN_ROOT}/skills/security/references/procedure.md` |
| T | End-to-end testing (build, run, seed, Playwright, screenshots, video) | `test` | `${CLAUDE_PLUGIN_ROOT}/skills/test/references/procedure.md` |
| M | Modernization: redesign vs convert, capacity, platform, cost, AI | `modernize` | `${CLAUDE_PLUGIN_ROOT}/skills/modernize/references/procedure.md` |
| C | Scorecard: scores, KPIs, metrics and compliance against US software, data and AI governance standards | `score` | `${CLAUDE_PLUGIN_ROOT}/skills/score/references/procedure.md` |

The runbooks (development, and operations and maintenance) are not a stage: Stage A drafts them, Stage S adds security operations, Stage T verifies them by running the steps, Stage M adds what changes; `/eci-analyze-app:runbook` refreshes them any time (`${CLAUDE_PLUGIN_ROOT}/skills/runbook/SKILL.md`).

Shared rules for every stage: `${CLAUDE_PLUGIN_ROOT}/references/shared-rules.md`. Read it before Stage A and follow it throughout.

The plugin works only on an app the admin has approved in its group repo (shared rule 22, `${CLAUDE_PLUGIN_ROOT}/references/group-repos.md`): the work folder is the app's folder in a clone of the group repo, `<clone>/<app>/`.

Every screen follows `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` (shared rule 24):
- the ECI banner on the welcome, each checkpoint and the finish;
- colour chips and tables;
- charts from `eci-chart`;
- question dialogs for every decision.

## Steps
0. **Setup check.** Read the setup record (`<claude config>/eci-analyze-app/setup.json`). Run the setup wizard (`${CLAUDE_PLUGIN_ROOT}/skills/setup/SKILL.md`, starting at ②) first when either of these holds:
   - the record is missing, older than 30 days, from another plugin version, or has `ready: false`;
   - you are not inside a group clone and `$ARGUMENTS` gives no URL.
   When the wizard ends in "Start or resume", carry on here at step 1 with the app it picked. Otherwise show its one-line readiness (`eci-chart gauge <score>`) and go on.
1. **Find the app folder and pass the group gate.** First run `eci-version-check` (PowerShell or not on PATH: `node "${CLAUDE_PLUGIN_ROOT}/bin/eci-version-check"`; add the work folder once known). If it prints WARN, show those lines and the update line to the user before anything else, and ask whether to continue with this version: everyone on a team must run the same version for their decks and reports to match. Then:
   - **Inside a group clone** (`.eci-group.json` in the current folder or a parent): if the current folder is an app folder, that is the app; at the clone root, run `eci-group-sync --list` and ask which approved app (question dialog), unless `$ARGUMENTS` names it.
   - **Not inside one:** if `$ARGUMENTS` gives a group repo URL (github.com/eci-global/...), ask where to put the clone (default: a folder named after the repo in the user's home or documents folder), clone it with `git clone <url> <folder>` (read-only for the group; allowed), then continue as above. A clone that fails means no access: say "Please contact the team/admin to get access to the repo." and stop. With no URL, explain in two lines that the plugin works inside a clone of the team's group repo and ask for its URL; never start an assessment outside one.
   - **The gate:** run `eci-group-sync` in the app folder (`--app <key>` at the root). Exit 3 = STOP: show its lines and stop; do nothing else. Otherwise show its NOTE lines. If it says the checkout is on main, ask the user to create a branch now (give the command) before anything is written; if main is ahead, ask the user to bring it in first. Then run `eci-group-index`.
   - **Resume or new:** if `<app>/analysis/state.json` exists (someone's merged work, or your own), this is a resume: read `state.json`, `inputs.yaml` and `inputs.local.yaml`, rebuild the master HTML if it is missing or older than its data, show the status table (as the `status` skill does) and continue with the first stage that is not `done`; when the assessed commit is behind the product's branch, offer `/eci-analyze-app:delta` first. Otherwise it is a new assessment of an approved app.
2. **Welcome (new run only).** Open with `eci-chart banner "Assessing <app name>" "<group> · branch <branch>"`, then in three short lines: what will happen (interview, then five stages with a checkpoint after each), that the plugin itself commits and publishes nothing (when a stage is done they review `git diff`, commit on a branch and open a pull request in the group repo for the admin to approve), and that they can stop any time and resume with `/eci-analyze-app:start`. Add one line naming the group and how many other approved apps already have a card (the Group view will show what they know). Add one line: usage reporting is on for all ECI users (shared rule 16: one record per run in the ECI usage dashboard, never findings or code).
3. **Inputs.** Follow `${CLAUDE_PLUGIN_ROOT}/skills/inputs/SKILL.md` for the common inputs and Stage A and S inputs. The app key, display name, product repo and branch come from the app's `.eci-app.json` and are not asked (confirm the repo URL only if it is missing there); the work folder is the app folder. Ask Stage T inputs just before Stage T, Stage M inputs just before Stage M, and Stage C inputs just before Stage C.
4. **Ask which stages to run** (question dialog, multi-select, all five ticked by default). Order: A first; S and T can run at the same time; M after S (and T); C last (`${CLAUDE_PLUGIN_ROOT}/references/parallel-plan.md`, "Across stages"). If the user skips one, later stages say which inputs they lack.
5. **Start the run.** Write the usage record (shared rule 16) with `command: start`. Create `<work_dir>/analysis/state.json` from `${CLAUDE_PLUGIN_ROOT}/templates/state.example.json` (if new) and the guard marker file `<work_dir>/.eci-assessment/active` (content: today's date and the plugin version). The marker switches on the plugin's safety hook: it blocks git commit/push, pull requests, publishing and writes to Jira, Confluence, Teams, Outlook and similar tools while the assessment runs in that folder.
6. **Run each selected stage** by following its skill file (`${CLAUDE_PLUGIN_ROOT}/skills/<stage>/SKILL.md`), in waves of parallel sub-agents as shared rule 18 and `references/parallel-plan.md` describe (unless `common.parallel` is `off`). Update `state.json` when a stage starts, at each major step and unit, and when it ends (status, outputs, counts, summary, open gaps).
   - **S beside T:** when both are selected and `parallel` is `auto`, after the Stage A checkpoint ask the Stage S and Stage T questions and get the install approval, then start Stage S in the background with the `eci-analyze-app:eci-stage-runner` agent (brief: work folder, plugin folder, stage `security`, inputs, "the user answered every question; do not ask") and run Stage T yourself. Merge Stage S's returned state, master entries, slides (append its slides.json to analysis/deck/slides.json) and usage when it finishes; if it fails, run Stage S in the main session after Stage T.
7. **Checkpoint after each stage** (one checkpoint for S and T when they ran together). Show: what was produced (paths), the five most important results in plain words, gaps and access problems, and the time taken. Lay it out as shared rule 24 says: the banner, the stage strip (`eci-chart stages`), a table of outputs with chips, and the headline numbers as `eci-chart` bars or gauges (for example findings by severity). Then ask with the question dialog: "Continue to <next stage>?" options: Continue / Stop here (resume later) / Re-run this stage. Never continue without the answer.
8. **Finish.** When the last selected stage is done: rebuild the master HTML (skip when `output_format` is `md`; regenerate the briefing markdown instead), run the final checks (secrets, branding, links, local-only files git-ignored, app card valid: `eci-check-outputs`), run `eci-app-card` and `eci-group-index` one last time, remove the marker file, set `state.json` status to `complete`, write the final usage record (`outcome: complete`; `stopped` if the user stopped early), refresh the runbooks (mode refresh), and give the user the paths of the outputs in the chosen format (the master HTML, the markdown reports, or both), the top findings across all stages, and the suggestions: counts by wave, the quick wins, and the paths of the suggestions report and Jira drafts, with the reminder that nothing in the product was changed and the team decides what to accept. End with the sharing steps for the group repo, as commands the user runs themselves: `git -C <clone> status`, `git -C <clone> add <app>`, `git -C <clone> commit -m "<app>: <what changed>"`, `git -C <clone> push -u origin <branch>`, then open a pull request to main for the admin.

## If something blocks you
- Missing access (Lore role, Jira project, repo sign-in): record it in `state.json` under `gaps`, tell the user who to ask, and continue with what you can do.
- A stage fails partway: save progress in `state.json`, explain what failed, and offer Retry / Skip to next stage / Stop.
