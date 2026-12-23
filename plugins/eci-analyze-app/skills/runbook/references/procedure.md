# Runbooks: development, and operations and maintenance

Two practical guides that let a team that has never seen this application set it up, change it
safely, ship it, keep it running and recover it. They are assembled from the assessment's own
evidence, not written from memory: every step cites where it came from and says whether anyone
has actually run it.

## Inputs (fill these in)
- PRODUCT_NAME, APP_NAME, WORK_DIR, COMMIT, AUDIENCE: as for every stage
- RUNBOOK_AUDIENCE: <both | developers | operations | none> (which runbooks to write)
- OUTPUT_FORMAT: <both | html | md: markdown files, the master HTML, or both (shared rule 10)>
- MODE: <draft (after Stage A) | verify (after Stage T) | refresh (any time)>

## Ground rules (the shared rules apply; these are added)
- **Every step has a source and a status.** Source: path:line in the repository, a pipeline
  file, a Stage A/S/T/M document section, or a Jira/Confluence item (read-only). Status, one of:
  - `From code` (read in the code or pipeline, not yet run),
  - `Verified <date>` (Stage T ran it on a clean machine and it worked as written),
  - `Corrected <date>` (Stage T ran it, it failed as written, and the working step is shown,
    with what was wrong; only the runbook text is corrected, never the product),
  - `Failed <date>` (Stage T could not make it work; say what happened and who could help),
  - `Needs site access` (an operations step that can only be checked on a real environment;
    give the read-only check an operator can run).
  Never mark a step verified unless Stage T's logs show it ran.
- **Commands are copy-pasteable** in a code block, one action per step, with the expected
  result ("you should see …") and what to do if you don't.
- **No secret values, no personal data.** Settings, keys and passwords are named and located,
  never shown (`***`). People appear as roles with an owner placeholder (`<owner: team lead>`),
  never names, emails or phone numbers. Host names and addresses are placeholders
  (`<app-server>`), never the real ones.
- **Plain language** for the reader of each runbook: developers for the development runbook;
  support, SRE and maintenance engineers for the operations runbook. Explain every term in the
  glossary at the end.
- **Honest gaps.** Where the repository cannot tell (deployed configuration, real alert rules,
  backup schedules), say so in the step and list it in "What this runbook could not confirm".

## Step 1. Gather the evidence
Read these outputs (use whichever exist; note the missing ones):
- Stage A: README and Part 1 (system overview), the architecture part including "how to install,
  run and test" (section 2.3 and deck slide 10a), functional modules and their flowcharts, the
  database part and database assessment (jobs, maintenance, backups, growth), the UI assessment
  (navigation), the cross-cutting assessment (configuration, logging, observability, error
  handling), the integrations assessment (every INT id: health, monitoring, failure modes,
  blast radius), the delivery assessment (pipelines, quality gates, branching, versioning,
  packaging, signing, environments, deployment steps, rollback, DORA), the test assessment
  (suites, how to run them, flaky tests, gaps), code analysis (hotspots, bus factor, fragile
  code), reading coverage (confidence per module), catalogs (screens, tables, jobs, reports).
- Stage S: findings that change how the system must be run (secrets, TLS, exposed services),
  static-keys inventory (labels and locations only), the read-only SRE check scripts (Step 4G),
  the remediation roadmap.
- Stage T: the build and run log, the install list, seed data and test logins (created for the
  test only), environment set-up, every failure and its fix, test commands and durations.
- Stage M: the target platform and the migration waves, to say what will change.
Record every input you used in `runbook/sources.csv` (document, section, used for).

## Step 2. Development runbook (if RUNBOOK_AUDIENCE is both or developers)
`analysis/runbook/<PRODUCT_NAME>-Development-Runbook.md`, sections:
  1  In short: what the application is, its stack, the repository layout in one picture, and
     the five things a new developer must know first
  2  Prerequisites: tools and exact versions, licences, access to request (feeds, databases,
     repositories), operating system notes
  3  Set up a machine from scratch: clone, restore packages, configure (which settings, where
     they live, safe local values), create local data stores (if any) with seed data, first build
  4  Build: each build unit (solution, project, module, package), the order, the outputs, common build errors and fixes
  5  Run locally: start each part (UI, services, jobs), the URLs or entry points, test logins
     created for local use only, how to tell it is working
  6  Debug: attach a debugger, logs and where they go locally, tracing a screen or request
     through the layers (link the flowcharts), the data calls behind a screen or request
  7  Test: run every suite (unit, integration, UI, database), how long each takes, known flaky
     tests, how to add a test for a change, the safety-net gaps to be careful around
  8  Code map: each functional module, where its code, tables, screens and reports live, its
     owner placeholder, complexity and confidence; links to the module pages
  9  Making common changes safely, as recipes with the files to touch, the tests to add and the
     traps, only for the layers this app actually has: add a field end to end (data model, data
     access, logic, API, screen, report, as present), add a screen, add a report, add or change
     an API endpoint, command or integration call, add a scheduled job, change a stored
     procedure (only if the app uses them), change a setting
  10 Branching, versioning and release: the branch model, pull request rules and quality gates,
     how to cut a release and a hotfix, forward-porting, how version numbers are set
  11 Known traps: hotspots, fragile or hidden side effects, global state, areas with one
     knowledgeable person, generated code not to edit, security findings to respect while
     coding (link the Stage S findings)
  12 What this runbook could not confirm; glossary

## Step 3. Operations and maintenance runbook (if RUNBOOK_AUDIENCE is both or operations)
`analysis/runbook/<PRODUCT_NAME>-Operations-Runbook.md`, sections:
  1  In short: what runs where (deployment picture), the critical business flows and the
     hours they matter, the top five things that go wrong
  2  Environments and components: each environment, each deployed part (web, services, jobs,
     database, file shares, queues), what depends on what
  3  Deploy and upgrade: step by step for each part, pre-checks, post-checks (smoke test of the
     critical flows), database upgrade scripts and their order, expected downtime
  4  Rollback: per part, how far back, data considerations, how to decide to roll back
  5  Configuration: every setting that matters in operation, where it lives, its effect, safe
     ranges (names and locations only, never values); how to change one safely
  6  Monitoring and health: logs (where, format, what to search for), health checks, metrics,
     what normal looks like; then a table of symptom or alert → likely cause → checks → fix →
     escalate to (role). Mark where no monitoring exists today.
  7  Scheduled jobs and batch runs: each job, when it runs, what it does, how long it takes,
     how to tell it failed, how to rerun it safely, what to do about partial runs
  8  Database upkeep: backups and restore test, index and statistics maintenance, growth and
     purge or archive, integrity checks, long-running queries and blocking, with read-only
     check queries
  9  Integration playbooks: one per integration (INT id): what it does, how to tell it is down
     or slow, checks, safe retries or replays, partner contact (role placeholder), blast radius
  10 Incident playbooks: the top failure modes from the assessment (outage, slow system, data
     error, failed deployment, job failure, integration outage, security alert), each with
     detect → contain → fix → verify → follow up
  11 Disaster recovery: what must be restored, in which order, recovery point and time
     objectives if known (say "unknown" if not), and how to rehearse it
  12 Security operations: rotating keys, certificates, service passwords and connection
     strings (per K label and location, never the value), patching runtimes and dependencies,
     using the read-only SRE check scripts, what to do on a suspected breach
  13 Routine maintenance calendar: daily, weekly, monthly, quarterly and yearly tasks
     (certificates expiring, licence renewals, purges, restore tests, access reviews)
  14 Escalation and ownership: roles, owner placeholders, support tiers, vendor and partner
     contacts as role placeholders
  15 What this runbook could not confirm; glossary

## Step 4. Steps register
Write `analysis/runbook/steps.csv`: step id (DEV-n / OPS-n), runbook, section, the step in
short, command (masked), source, status, verified_on, notes, risk (critical, high, medium or low:
how badly the step can hurt if it goes wrong; outage or data loss is critical or high). Every
step in both runbooks has a row; the documents show the status as a badge next to each step and a summary at the top
(verified, corrected, from code, failed, needs site access).

## Step 5. Mode-specific work
- **draft** (after Stage A): write both runbooks from code and documents; every step starts as
  `From code` or `Needs site access`.
- **verify** (after Stage T): go through Stage T's logs; update the status of every step Stage T
  exercised (set-up, build, run, database and seed, tests, deploy to the test environment) and
  replace failed instructions with the ones that worked, keeping a note of what changed. Add
  steps Stage T needed that the draft missed.
- **refresh** (any time): add what later stages produced (Stage S security operations and
  findings, Stage M "what changes after modernization" at the end of each runbook), and
  re-check every source path:line against COMMIT; mark steps whose source moved or vanished.

## Step 6. Put it in the outputs
Follow OUTPUT_FORMAT (shared rule 10):
- HTML (html or both): a "Runbook" view in the master, built by the visual runbook view, never
  a plain markdown view. In the master manifest:
  `{"id": "runbook", "title": "Runbook", "type": "runbook", "file": "runbook/steps.csv",
  "docs": {"Development": "<dev runbook .md>", "Operations": "<ops runbook .md>"}}`
  (`"doc": "<file>"` for one runbook). It gives each runbook a tab with a status dashboard, a
  section rail, search, status and high-risk filters, step cards with copyable commands and
  "You should see" / "If not" callouts, and a checklist. To give the team a runbook page of its
  own, build a second manifest with only that view and `--out` next to the runbook (for example
  `analysis/runbook/<App>-Operations-Runbook.html`). For the cards to work, write each step as a
  `###` (or `####`) heading that starts with its id (`### OPS-12 Restart the service`), the
  command in a fenced block, then the bullets `- **You should see:**`, `- **If not:**`,
  `- **Source:**` and, when useful, `- **Notes:**` and `- **Risk:**`.
- One deck slide "How to run and maintain it" in analysis/deck/slides.json (a `stacked` slide: verified vs unverified steps, with the five
  riskiest operations and the gaps in its lede and note; never slide HTML, shared rule 15). Style and
  checks per shared rule 15.
- Markdown (md or both): the two documents above. In `html` mode they live under
  `analysis/source/runbook/`.

## Check before you finish
- Every step has a source and a status; no step is `Verified` without a Stage T log entry.
- Search both runbooks and steps.csv for secret values, personal data, real host names and IP
  addresses; mask anything found.
- Every command block is complete (no `...` placeholders except marked `<placeholders>`).
- Counts in the summary match steps.csv.
- Links to modules, flowcharts, findings and integrations resolve.

## Reply to me with
- Paths of the runbooks and steps.csv.
- Counts by status for each runbook.
- The five riskiest operations (the steps most likely to cause an outage or data loss).
- What could not be confirmed, and who could confirm it (as roles).
