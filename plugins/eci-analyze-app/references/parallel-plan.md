# Parallel plan: how each stage splits into parallel work

Shared rule 18 says when and how to work in parallel. This file says what runs side by side in each stage. A **wave** is a set of units that do not depend on each other; a wave starts only when the one before it is done. Within a wave, start every unit at once (several Agent calls in one message), up to `common.max_parallel` at a time.

Agents (in the plugin's `agents/` folder, called as `eci-analyze-app:<name>`):

| Agent | Writes files? | Model | Use for |
|---|---|---|---|
| `eci-module-reader` | No | sonnet | Reading one functional module; returns notes, risks, flowchart candidates, reading log |
| `eci-finding-verifier` | No | sonnet | Up to 15 scanner hits; returns verdicts with source → sink evidence |
| `eci-flowchart-author` | No | sonnet | Up to 6 functions; returns flowcharts.json entries |
| `eci-doc-reviewer` | No | haiku | One finished document; returns problems (secrets, numbers, evidence, language) |
| `eci-step-worker` | Only its output folder | inherit | One self-contained step, document, section or module's tests |
| `eci-stage-runner` | Only its stage's folders | inherit | A whole stage in the background (Stage S beside Stage T) |

The main session alone writes the shared files: `state.json`, `master.json`, `flowcharts/flowcharts.json`, `coverage/reading-log.csv`, `security/data/findings.json` and the usage record. Workers return what those files need; the main session merges it as each result arrives.

## Across stages

```
A ──► S ─┐
  └─► T ─┴─► M ──► C        runbook refresh beside C
```

- **A first.** Every other stage reads its inventory, modules and architecture.
- **S and T together.** After the A checkpoint, ask every Stage T question (run environment, licences, the install list for approval) and every Stage S question first. Then start Stage S in a `eci-stage-runner` agent in the background and run Stage T in the main session, because T needs the user for approvals and sign-ins. One checkpoint covers both when both finish.
- **M after S** (and after T when T was selected: M uses the test results). **C last.** The runbook refresh (mode refresh) runs in a `eci-step-worker` beside Stage C.
- Skip the overlap (run S then T) when `common.parallel` is `off`, when the user chose only one of the two, or when the machine is short of memory for building and running the app while scanning.

## Stage A: end-to-end analysis

| Wave | Units (each one agent unless marked main) |
|---|---|
| 1 | Main: Step 1 clean copy, Step 2 inventory. Start the long scripts (cloc, lizard, jscpd, metrics) in the background as soon as the copy exists. |
| 2 | `eci-module-reader` × each functional module (from the inventory). In the same wave, `eci-step-worker` × Step 5 code analysis, 5b database, 5c UI screens, 5d cross-cutting, 5e integrations, 5f delivery, 5g testing and QA. |
| 3 | Main: Step 3 README and Step 4 part documents from the module notes and step results (or one `eci-step-worker` per part document when there are more than 4 parts). `eci-flowchart-author` × each module's flowchart candidates. |
| 4 | Main: Step 5h reading coverage (merge every reading log). `eci-step-worker` × Step 6 visual guide, 6b catalogs, 6c runbook draft. |
| 5 | Main: Step 7 stitched document, Step 8 build (`eci-build-master`). `eci-doc-reviewer` × each document; fix what they report. |
| 6 | Main: Step 9 checks (`eci-check-outputs`, `eci-secret-scan`, `eci-render-check`). |

## Stage S: security

| Wave | Units |
|---|---|
| 1 | Main: Step 1 baseline. Methods in parallel: run M1 scan, M5 secret scan and M6 binary inventory as background scripts; `eci-step-worker` × M4 dependencies (SCA), M7 data classification, M8 configuration, M9 pipelines, M11 cross-check, M13 host scans (if given). |
| 2 | `eci-finding-verifier` × batches of 15 hits: every Critical and High hit, then Medium hits with a security-relevant sink. `eci-module-reader` with a security brief × each trust boundary for M3 and M2. |
| 3 | Main: Step 3 findings register (`security/data/findings.json`) from the verdicts; M10 threat model and M12 network view from the register. |
| 4 | `eci-step-worker` × documents A, C, D, E, F, G, I, J, L; main: K with `eci-security-score`; `eci-step-worker` × Step 5 deep dive for each Critical finding. |
| 5 | Main: H briefing slides (append the runner's `analysis/security/slides.json` to `analysis/deck/slides.json`) and Step 6 master entries. `eci-doc-reviewer` × each document. Step 7 checks. |

## Stage T: testing

| Wave | Units |
|---|---|
| 1 | Main: Step 1 how to build and run; ask for approval of the install list. |
| 2 | Main: Step 2 install and build (background), Step 3 database and seed data. In parallel, `eci-step-worker` × Step 4 test plan per module group. |
| 3 | `eci-step-worker` × writing the Playwright tests for each module (each in `testing/tests/<module>/`, with its own test users so runs do not collide). |
| 4 | Main: run the suite once with Playwright workers (`--workers`), record videos; re-run failures alone to rule out flakiness. |
| 5 | `eci-step-worker` × Step 6 report sections; Step 6b runbook verification in the main session (it runs the steps). Step 7 master entries, Step 8 checks. |

## Stage M: modernization

| Wave | Units |
|---|---|
| 1 | Main: Step 1 baseline, Step 2 vision and scope (asks the user). |
| 2 | `eci-step-worker` × Step 3 strategy options, Step 4 target design areas (architecture, tenancy, data, UI, mobile, AI), Step 5 capacity and infrastructure. |
| 3 | `eci-step-worker` × Step 6 redesign effort and Step 7 convert effort (they need waves 1–2). |
| 4 | Main: Step 8 comparison and recommendation, Step 9 execution pack. `eci-step-worker` × Step 10 documents; `eci-doc-reviewer` × each. Steps 11 and 12 in the main session. |

## Stage C: scorecard

| Wave | Units |
|---|---|
| 1 | `eci-step-worker` × Step 1 register groups (software standards, privacy and data, AI governance), each verified at run time; main: Step 2 evidence inventory. |
| 2 | Main: Step 3 KPI register. `eci-step-worker` × Step 4 score per domain and Step 5 matrix per framework. |
| 3 | Main: Step 6 governance model, Step 7 outputs; `eci-doc-reviewer` × each; Steps 8 and 9. Runbook refresh `eci-step-worker` beside this wave. |

## Runbook (`/eci-analyze-app:runbook`)
`eci-step-worker` × the development runbook and the operations runbook in parallel (when the audience is both); the main session merges `runbook/steps.csv`.

## Sizing the fan-out
- Small repository (under about 20,000 lines or 5 modules): run waves in the main session; use agents only for reading modules and verifying hits.
- Large repository: one `eci-module-reader` per module; split a module over 30,000 lines by folder.
- Never start more than `common.max_parallel` agents at once; queue the rest and start one as each finishes.

## Suggestions (every stage, and /eci-analyze-app:suggest)
Agents return suggestions in their reports (fields of `references/suggestions.md`); the main session merges them into `analysis/suggestions/suggestions.json` at the end of each wave, dedupes, and runs `eci-suggestions` before the stage finishes. `/eci-analyze-app:suggest` runs one `eci-step-worker` per area with thin coverage, all in one wave.
