# Group repos: one shared, approved assessment per app

eci-analyze-app works only inside a **group repo**: one private GitHub repo under `eci-global` per product group (for example `field-services`), with one top-level folder per app. The folder name is the app's key. This file is the detail behind shared rules 22 (the gate) and 23 (group knowledge). The admin's side is in `templates/group-repo/docs/admin.md`.

## 1. The layout

```
<clone>/                       a clone of github.com/eci-global/<group-repo>
  .eci-group.json              {group, admins, created}: set by the admin
  <app>/                       the work folder (WORK_DIR) for one app
    .eci-app.json              the admin's approval: {app, display_name, repo_url, branch, approved_by, approved_on}
    analysis/                  the assessment, shared through pull requests
      app-card.json            this app's card for the other apps (eci-app-card)
      app-profile.json         what Claude records for the card (section 4)
      inputs.local.yaml        machine-specific inputs (git-ignored)
      group/                   what the other apps know (eci-group-index; git-ignored)
    repo/                      the product's clean copy (git-ignored)
    .eci-assessment/           the safety marker (git-ignored)
```

**Reports only, never code.** The repo holds what the plugin generated for people to read: the master HTML, the markdown reports, and their supporting data and images (json, csv, xlsx, png, jpg, svg, gif, webp, pdf, docx, pptx, txt), plus `analysis/inputs.yaml` and `.eci-app.json`. The reports link to the product's source on its git host (path:line at the assessed commit), so no code is copied. The template's `.gitignore` is an allow list that enforces this, and the repo's pull-request check rejects anything else even when force-added (`eci-check-outputs` checks the `.gitignore`). So these stay on the analyst's machine: the product clone (`repo/`), every script, test or query the stages generated (`.ps1`, `.js`, `.ts`, `.py`, `.sql`, `.sh`, Playwright specs and their configs: their results are in the reports), test videos and traces, render-check screenshots, the group index, `inputs.local.yaml` and the marker.

## 2. The gate (shared rule 22)

`eci-group-sync` runs first in every command. It fetches the group repo (read-only), then checks, in order:

| Check | If it fails |
|---|---|
| The folder is inside a clone that has `.eci-group.json` | STOP |
| The clone's origin is `github.com/eci-global/<repo>` | STOP |
| `git fetch origin` works (the user can read the repo) | STOP |
| `origin/main` exists and holds a valid `.eci-group.json` | STOP |
| `<app>/.eci-app.json` exists on `origin/main` | STOP, listing the approved apps |

On STOP (exit 3) show its lines, including **"Please contact the team/admin to get access to the repo."**, and do nothing else: no interview, no stage, no answer, no usage record. Never work around the gate (another folder, a made-up app folder, a local `.eci-app.json` that is not on main, editing `.eci-group.json`).

On OK it also reports, as NOTE lines to show the user:
- `main` has newer commits for this app than the checkout: ask the user to bring them in (`git pull` on main, or `git merge origin/main` on their branch) before adding to the analysis. The plugin never pulls, merges, commits or pushes.
- The checkout is on `main`: ask the user to create a branch first (the note gives the command).
- Other branches already change this app: show who and when, and suggest they agree who updates what.

## 3. Inputs in a group repo

- `common.product_name` is the app key (the folder name) and is never asked or typed. `common.app_name` defaults to `display_name` from `.eci-app.json`; `common.repo_url` and `common.branch` default to its `repo_url` and `branch`.
- `common.work_dir` is not stored: it is always the app folder (`<clone>/<app>`).
- Machine-specific values go to `analysis/inputs.local.yaml` (git-ignored), same keys: `common.local_checkout`, `common.db_readonly_copy`. Read both files; the local one wins for these keys.
- `state.json` holds no absolute paths (no `work_dir`): stage status, commit, steps, outputs and summaries only, so it is the same for everyone.

## 4. The app card and the profile (shared rule 23)

At the end of Stage A, write `analysis/app-profile.json` (Claude writes it, from what the stage found; update it in later stages when they learn more). Then every stage runs `eci-app-card`, which merges the profile with the stages' numbers into `analysis/app-card.json` and validates it (`eci-app-card --check` in CI).

```json
{
 "summary": "one or two plain sentences: what the app does and for whom",
 "tenancy": "multi | single | unknown",
 "stack": [{"name": ".NET Framework", "version": "4.8", "role": "web and services"}],
 "databases": [{"name": "SQL Server", "version": "2019", "objects": "212 tables, 640 procedures"}],
 "hosting": [{"name": "on-premises IIS", "notes": "customer-hosted"}],
 "integrations": [{"id": "INT-01", "name": "Tax rate service", "kind": "REST", "direction": "out"}],
 "shared_components": [{"name": "ECI identity service", "version": "2.3"}],
 "key_packages": [{"name": "Newtonsoft.Json", "version": "9.0.1"}],
 "modules": [{"name": "Scheduling", "summary": "dispatch board and technician calendar"}],
 "lessons": [{"text": "The nightly invoice job holds table locks for 40 minutes; run reports after 03:00", "evidence": "runbook OPS-31; jobs/Invoice.cs:118"}],
 "traps": [{"text": "Changing a price recomputes open work orders through a trigger", "evidence": "db/triggers/trg_price.sql:5"}]
}
```

Rules for the profile:
- Use the **public or common name** of a system, so the same integration or component gets the same name in every app: "Tax rate service", not the variable or host name. Never host names, URLs, connection strings, keys or customer names (shared rule 3).
- **Lessons** are what another team would want to know before they hit the same thing: an approach that worked, a trap, a fix that held, a measurement. Each has evidence in this app (path:line at the assessed commit, a finding, suggestion, test or runbook id). 3 to 10 per app is plenty.
- Keep it short: the card is read by every other app in the group.

## 5. Group knowledge (shared rule 23)

`eci-group-index` reads every approved app's `app-card.json` from `origin/main` (never another person's unmerged branch, never a sibling's working files) and writes `analysis/group/`: `index.json`, `overlap.md` (the master's **Group** view) and `slide.json` (one matrix slide). Run it after `eci-group-sync` at the start of a command and again after `eci-app-card` at the end of a stage.

Use it where it helps the advice:

| Command | What to take from the group |
|---|---|
| analysis | Integrations, databases and components other apps share with this one; the version spread; lessons and traps about the same systems |
| security | Finding areas other apps share; how they fixed the same pattern (their suggestion ids) |
| test | Test approaches and fixtures that worked for the same stack or integration |
| modernize | Target stacks and patterns already chosen for sibling apps, shared components to reuse or retire together, the order apps could move in |
| score | The group's spread of scores and grades as context, never as this app's evidence |
| runbook | Integration and incident playbooks, jobs and traps for the same systems |
| suggest | Suggestions already written elsewhere for the same areas ("learned elsewhere") |
| ask | Any question that mentions another app, a shared system, or "how do other apps do X" |

Every cross-app statement:
- **cites** the sibling app, the file and the card's date, and the main commit it was read at: "(from `<app>`'s card on main abc12345, card 2026-11-02; their suggestion SG-INTEG-004)". For more than the card says, read the sibling's file with `git show origin/main:<app>/analysis/<file>` and cite that path and line;
- is **advice, not evidence**: it says what another app found or did; anything about this app still needs this app's own evidence;
- flags **staleness**: a card older than 180 days is marked stale; say so;
- never **copies** another app's findings, flowcharts or suggestions into this app's registers; reference them by app and id, and write this app's own suggestion when it applies here.

## 6. Sharing the work

The analyst, not the plugin, shares the work: review `git diff` in the app folder, commit on a branch, push, open a pull request. The admin reviews and merges; the repo's `eci-group-check` workflow checks scope (one approved app, no repo files, no approval changes, nothing local), secrets, the analysis and the app card, and builds the master HTML as an artifact. At the end of every stage, remind the user of these steps in one short line.
