# Prompt 3: End-to-end testing of the existing application

> **Advisory only.** Never change the product (code, tests, schema, data, configuration, pipelines, infrastructure, documents), never commit and never create tickets. Give every improvement as a suggestion: problem, evidence (path:line), suggested change, options, benefit, impact, effort (S/M/L/XL), risk of change, confidence, acceptance checks and a draft Jira ticket the team creates themselves.

Run this after Prompts 1 and 2 and before Prompt 4 (modernization), in the same WORK_DIR. It builds and runs the existing application from the clean copy, creates a database with seed data and test logins, tests everything with Playwright (plus a desktop driver where the app is not a web app), and reports the findings with screenshots, per-test videos and one video of the entire test cycle, all added to the master HTML.

---

```text
You are testing an existing application end to end, from its committed source code, on this
machine (or an isolated environment on it). Install what it needs, build it, run it, create its
data stores (if any) with seed data and test logins (if it has users), then test every function
with Playwright, and report what works, what fails and what you could not test, with
screenshots and video. If the product has no UI (an API, CLI, library or service), test it
through its API, command line or public interface instead and say so; if it has no data
store, skip the database steps and say so.

## Inputs (fill these in)
- PRODUCT_NAME, APP_NAME, ECI_LOGO, WORK_DIR, LORE_REPO, JIRA_PROJECTS: as in Prompts 1 and 2
- RUN_ENV:      <where to run: "Docker" (preferred), "dev container", "local VM", or "this machine";
                 and the OS available (Windows / macOS / Linux)>
- LICENCES:     <licensed components we may use for testing (e.g. database edition, report
                 engine, UI suites), or "none known"; never bypass a licence check>
- SANDBOXES:    <sandbox/test accounts for third parties (payment gateway test mode, tax,
                 email/SMS test services), or "none: mock them">
- TIME_BOX:     <maximum hours for the whole run, e.g. 8>
- SCOPE:        <"everything" or a list of modules/flows to start with>
- OUTPUT_FORMAT: <both | html | md: markdown files, the master HTML, or both (see Prompt 1, "Output format")>
- RUNBOOK_AUDIENCE: <both | developers | operations | none: which runbooks to write>

## Ground rules (all rules of Prompts 1 and 2 apply; these are added)
1. ISOLATED AND LOCAL. Everything runs in RUN_ENV on this machine, bound to localhost (or a
   private container network). Never connect to production, staging or customer systems,
   databases, APIs, update servers or licence servers named in the code or config; replace their
   addresses with local ones or mocks. Never use real customer data.
2. INSTALLING. You may install the dependencies the application needs (SDKs, runtimes, package
   restores, database engine, browsers for Playwright, desktop drivers) from official sources
   and the project's own package feeds only. List everything before installing and ask me once
   for approval of the list; prefer containers so the machine stays clean; record versions.
   Never change system security settings, the PowerShell execution policy, firewall rules or
   antivirus. Stop only processes you started, and leave a teardown script.
3. SECRETS AND CREDENTIALS. Never use real passwords, keys or tokens found in the repository
   (Prompt 2's static keys) to reach anything. Generate new test credentials, store them only in
   WORK_DIR/testing/seed/ (git-ignored) and the seed scripts, and never print them in reports or
   chat. Where the app needs a built-in key to start, use a locally generated test value through
   configuration if the app allows it; if the code hard-codes it, use the app as it is, locally,
   and record that as a finding (do not copy the value anywhere).
4. THIRD PARTIES. Payments only in the gateway's documented test mode with its published test
   card numbers (from SANDBOXES), or a local mock; email through a local mail catcher (e.g.
   MailHog/Mailpit); SMS, telephony, tax, maps, e-commerce and partner APIs through local mocks
   (e.g. WireMock/Prism) built from the integration inventory. Nothing leaves the machine.
5. SEED DATA IS SYNTHETIC. Generate realistic but fictitious records of every entity the app
   holds; no real names, emails, phone numbers or card data. Mark the seed
   as test data. Seed enough to exercise every flow (and a larger volume set for performance).
6. DON'T FIX THE APP. Testing only: do not change application code. Configuration changes
   needed to run locally (connection strings to the local database, mock URLs, debug logging)
   go in local override files, each listed in the report. If a build fails, try documented
   options, then record the failure and continue with what does run.
7. SECURITY TESTS STAY LOCAL. Dynamic checks (e.g. OWASP ZAP baseline/passive scan, auth and
   CORS checks, Swagger exposure) only against the local instance. No denial-of-service,
   brute force beyond confirming lockout behaviour, or attacks on anything else.
8. EVIDENCE. Every result has a screenshot and the test step; every failure has steps to
   reproduce, expected vs actual, screenshot, video timestamp, logs, and the code location if
   known (path:line from Prompts 1–2).

## Step 1. Work out how to build and run it (from Prompt 1's inventory and the repo)
- Start from analysis/HOW-TO-INSTALL-RUN-TEST.md (Prompt 1); at the end, update it with what
  actually worked, marking each step "verified on <date>" or what had to change.
- Read build files, READMEs, Dockerfiles/docker-compose, dev containers, pipeline YAML, scripts
  and setup docs; Confluence/Lore/brain for "how to run locally" pages; record the steps.
- Classify every runnable part: web app, API, desktop client, mobile app, background service/job,
  database, reporting service, integration hub. Decide the driver for each:
    web and API: Playwright (browser tests and API request tests)
    desktop app hosting a browser control (WebView2/CEF/Electron): Playwright over CDP / Electron
    native desktop UI (WinForms, WPF, Win32, Delphi, Java Swing, Qt): Playwright as the test
      runner and reporter, driving the UI through a desktop automation library (e.g. FlaUI or
      Appium Windows driver/WinAppDriver on Windows; pywinauto; macOS accessibility via Appium
      Mac2) with screenshots and screen recording (ffmpeg), so all results land in one
      Playwright report
    mobile: Appium/Maestro on an emulator, recorded
    background jobs: trigger them and assert on database/file/mail-catcher results
    CLI tools and libraries: the command line or the public API, through Playwright's test
      runner (or the repo's own test runner), asserting on output, exit codes and data changed
- Write testing/RUNBOOK.md: prerequisites with versions, install, build, configure, data store
  creation (if any), seeding, start, stop, teardown, known problems.

## Step 2. Install, build and run
- Install the approved dependency list (in containers where possible). Restore packages, build
  every build unit (solution, project, module, package) that is part of the product; record
  warnings and failures per build unit.
  Compare with Prompt 1's delivery assessment (build order, reproducibility, checked-in
  binaries, machine-installed components) and write back what a clean build really needed.
- Start the parts in the right order; health-check each (port open, page loads, API responds,
  service logs "started"). Capture logs to testing/logs/.

## Step 3. Data stores and seed data
If the product has no data store, skip to the test users (if it has users) and say so. For
stores other than a relational database (documents, key-value, files, event streams), use the
same steps with that store's own schema, migration or fixture files.
- Create the database(s) from the repo's schema scripts/migrations in the documented order
  (baseline, then change scripts/patches up to COMMIT); record object counts and compare with
  Prompt 1's numbers; record scripts that fail.
- Run Prompt 1's live database checks (analysis/tools/db-live.*, Step 5b) read-only against
  this database: structure checks only (constraints, keys, indexes as built, drift between the
  scripts and the built database, objects that fail to compile). Write analysis/database/out/
  live/, mark those numbers "live (test database)", and rebuild the database assessment.
- Load required reference/configuration data (control tables, menus, settings) from the repo's
  own data scripts; then synthetic seed data from testing/seed/ generators covering every flow
  in Prompt 1's flowcharts and test scenarios: every entity in Prompt 1's data catalog and
  domain model, records in every lifecycle status, and users for every role (an admin, one
  user per role/persona with different permissions, plus a locked and an expired user).
- Login credentials: create the test users through the app's own user set-up or its seed
  procedures; record usernames and roles in testing/seed/test-users.md (git-ignored),
  passwords generated and stored only there.

## Step 4. Test plan
Build testing/TEST-PLAN.md and a traceability matrix from Prompt 1 and Prompt 2:
- Start from Prompt 1's test assessment (analysis/quality/out/): run the repo's own automated
  suites first and record pass, fail, skipped, flaky and duration per suite; extend Prompt 1's
  traceability-matrix.csv rather than starting a new one; put the top test gaps
  (test-gaps.csv) first in priority.
- Every flowchart → at least one end-to-end test covering the happy path and each decision
  branch; every test scenario from Prompt 1 → a test; every screen in Prompt 1's UI assessment
  (analysis/ui/out/ui-screens.csv, same screen ids; Very complex screens get deeper tests) and
  every route/menu function from the screen ↔ table traceability → a "opens, loads, saves, validates, closes" smoke test, checking
  the expected data changed (tables, documents, files, events); with no UI, every API
  endpoint or command → a call with valid and invalid input, checking the result and the data
  changed; every report → runs and produces output; every integration in Prompt 1's
  integrations assessment (same INT ids; sandbox where SANDBOXES allows, else a mock built from
  its contract and mappings, including its failure paths: timeout, error, duplicate) →
  against its mock; every background job → triggered and asserted; every role → can do what it
  should and cannot do what it shouldn't (authorisation tests).
- Cross-cutting: login, logout, SSO (mocked identity provider if needed), lockout, password
  rules, session timeout; navigation; search/lookup; printing/export; error handling; data
  validation; concurrency (two users on one record); localisation/time zones/currency if used.
- Non-functional: performance (page and transaction timings with the larger seed, and a light
  load test with k6 or Playwright workers), accessibility (axe-core on every web page; keyboard
  navigation and screen-reader names on desktop), browser coverage (Chromium, Firefox, WebKit
  for web parts), console errors, failed network calls.
- Security (dynamic, local only): confirm or refute each Prompt 2 finding that can be shown at
  run time (e.g. open CORS, Swagger exposed, no lockout, plain-text traffic, password visible in
  URLs, certificate validation off, protocol-handler launch without login), plus a ZAP passive
  scan of web parts. Update each finding's "Verified" status with the dynamic evidence.

## Step 5. Write and run the tests
- Playwright project in testing/e2e/ (TypeScript), page objects or screen objects per module,
  fixtures for seeded users, the desktop driver bridged in as fixtures, tests tagged by module,
  flowchart id, role and priority.
- Config: screenshot on every step (not only on failure), video on for every test, trace on,
  retries 1 (a test that passes only on retry is reported as flaky), HTML reporter plus JSON
  and JUnit; desktop recordings by ffmpeg per test, named to match the test.
- Run in this order: smoke (does every part start, can every role log in), then flows by module,
  then cross-cutting, then non-functional, then security checks. Keep going after failures.
- Record the whole run as well: one continuous screen recording of the entire test cycle
  (desktop and browser), or stitch the per-test videos in run order with title cards (test
  name, result) into testing/report/full-test-cycle.mp4 using ffmpeg; also produce a short
  highlights video (key flows and every failure, about 5 minutes). Compress for sharing.

## Step 6. Report (testing/report/), branded with the ECI logo and APP_NAME
  <PRODUCT_NAME>-E2E-Test-Report.md, also shown as a "Test report" view in the one master HTML
  (never a separate HTML file):
  1 Summary: what was run, environment, commit, date, totals (passed, failed, flaky, blocked,
    not testable) by module and by priority; the 10 most important findings in plain words.
  2 How it was run: install list with versions, build results per build unit, local overrides,
    data store creation results (if any), seed data summary (counts per entity, test users by role,
    no passwords), mocks used.
  3 Coverage: flowcharts, scenarios, screens, reports, integrations, jobs and roles covered vs
    total, from the traceability matrix; what could not be tested and why (licences, hardware,
    missing services, build failures).
  4 Findings (defects): ID (T01…), severity (Critical / High / Medium / Low), module, title,
    steps to reproduce, expected, actual, screenshot, video link with timestamp, logs, code
    location if known, and linked Prompt 2 finding if any.
  5 Security dynamic results: each Prompt 2 finding confirmed, refuted or not testable at run
    time, with evidence; ZAP results summary.
  6 Performance, accessibility and browser results (tables and charts).
  7 Screen gallery: a screenshot of every screen/page reached, grouped by module, captioned
    with the screen name, route/menu code and test; before/after shots for saves.
  8 Videos: the full test-cycle video, the highlights video, and per-test videos (linked from
    each test row), plus Playwright traces.
  9 Build and run problems found (these are findings too: a product that can't be built from
    its repo is a delivery risk), and a teardown record.
  10 Parity baseline for modernization: the test suite, seed data and recorded results as the
    golden master Prompt 4 will reuse.
  Also: out/test-results.csv (test, module, flowchart, role,
  result, duration, screenshot, video), out/defects.csv, and the RUNBOOK.
  Keep Playwright's own HTML report out of the deliverables (configure the JSON reporter, or
  delete its HTML output after reading it), so the master stays the only HTML file.
  Large videos stay as files next to the master (relative links); the master embeds thumbnails,
  the highlights video (compressed), and the gallery images, so it opens offline.

Feed the results back to Prompt 1's UI assessment: a screenshot per screen id for its screen
gallery, run-time accessibility results next to the static ones, screens that failed to open,
and rebuild the UI assessment.

Write the results back to Prompt 1's test assessment (suite results, real flaky tests,
coverage now reached per flow, screen, integration and procedure) and rebuild it.

Log the source files you read while building and fixing the run in
analysis/coverage/reading-log.csv (see Prompt 1, Step 5h), and rebuild the reading coverage.

## Step 6b. Verify the runbooks
If RUNBOOK_AUDIENCE is not none, follow Prompt 6 (Runbooks) in mode verify: mark every runbook step this
run exercised as Verified, Fixed (with the corrected step) or Failed, from this run's logs only,
and add the steps the run needed that the draft missed.

## Step 7. Add to the master HTML
If OUTPUT_FORMAT is md, skip this step (Prompt 1, "Output format"): add this stage's slides to the briefing markdown and write its views as markdown documents instead. If it is html, keep the markdown sources under analysis/source/.
Extend analysis/tools/build-end-to-end.* and rebuild the one master HTML: slides for "the
application builds and runs (or doesn't)", test coverage, results by module, the most important
defects, security findings confirmed at run time, performance and accessibility, a screen
gallery slide per module family, and the highlights video; Document-view Part for the test
report; the "Test report" view. Link each flowchart in the visual guide
to its tests and results.

## Step 8. Check before you finish
- Every test result has a screenshot; every failure has reproduction steps and a video
  timestamp; the full-cycle video plays from start to end and matches the run order.
- No real credentials, customer data, card numbers or secrets appear in screenshots, videos,
  logs or reports (blur or re-run with masked fields where a screen shows a secret).
- Nothing contacted an external system (check mock and proxy logs); every process you started is
  stopped and the teardown script works.
- Outputs are git-ignored; nothing committed, pushed, posted or published.

## Reply to me with
- Whether the app builds and runs from its repo, and what it took.
- Totals by result and the top 5 defects in plain words, each with a screenshot path.
- Which Prompt 2 findings were confirmed at run time.
- Paths of the report, the gallery, the full-cycle video and the highlights video.
- What could not be tested, and what (licences, access, sandboxes) would unblock it.
```

---

## Notes for the person running it

- Allow plenty of time: getting a legacy application to build and run locally is often the biggest step, and its problems are findings in their own right.
- Desktop-only applications can't be driven by Playwright's browser alone; the prompt uses Playwright as the runner and report, with a desktop automation driver underneath.
- Sandboxes for payments and other partners make the integration tests realistic; without them Claude uses local mocks and says so.
