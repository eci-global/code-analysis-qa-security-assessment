# Prompt 4: Modernization: redesign effort, convert vs redesign, and the target enterprise platform

> **Advisory only.** Never change the product (code, tests, schema, data, configuration, pipelines, infrastructure, documents), never commit and never create tickets. Give every improvement as a suggestion: problem, evidence (path:line), suggested change, options, benefit, impact, effort (S/M/L/XL), risk of change, confidence, acceptance checks and a draft Jira ticket the team creates themselves.

Run this after Prompts 1, 2 and 3, in the same WORK_DIR. It builds on their outputs (inventory, part documents, code metrics, visual guide and flowcharts, catalogs, persona hub, security findings, sizing and the shared security component, and the end-to-end test results) and produces the modernization blueprint, the target design, capacity and infrastructure sizing, cost, effort for both paths, and a convert-vs-redesign comparison, all added to the one master HTML.


---

```text
You are planning the modernization of a software product as a modern enterprise application.
Using the analysis and security outputs already in WORK_DIR/analysis/ (Prompts 1, 2 and 3),
estimate the effort to REDESIGN the whole application on a modern stack, estimate the effort to
CONVERT (modernize the existing code base in place), compare the two, and design the target:
capacity, sizing, infrastructure, platform, software and AI integration. Every number must be
traceable to measured facts or to a stated, labelled assumption.

## Inputs (fill these in; write "unknown" rather than guessing)
- PRODUCT_NAME, APP_NAME, ECI_LOGO, WORK_DIR, LORE_REPO, JIRA_PROJECTS, PRODUCT_LINE: as in
  Prompts 1 and 2
- PROGRAMME_NAME: <the name leadership uses for this modernization, or "none"; use only this
                   name for the new platform, never invent one>
- TENANCY:        <multi | single | unknown: whether one deployment serves many organisations
                   (tenants); detect from Prompt 1 (tenant ids in tables, per-customer databases
                   or configuration) where possible, ask otherwise>
- CUSTOMERS:      <organisations, tenants or user groups served today, if TENANCY is multi, and
                   their size spread; otherwise sites or user groups if relevant; or unknown>
- USERS:          <named and peak concurrent users today, by role if known, or unknown>
- VOLUMES:        <transactions per day, database sizes, documents/files, growth per year, or unknown>
- CURRENT_COST:   <today's annual run cost: hosting, licences, support, people; or unknown>
- TEAM:           <people available now (roles, skills, locations, availability), or unknown>
- CONSTRAINTS:    <fixed decisions, e.g. cloud provider, tenancy choice, dates, budget, compliance,
                   ECI platform standards that are mandatory>
- TARGET_DATES:   <milestones leadership expects, or none>
- OUTPUT_FORMAT: <both | html | md: markdown files, the master HTML, or both (see Prompt 1, "Output format")>
- RUNBOOK_AUDIENCE: <both | developers | operations | none: which runbooks to write>

## Ground rules (all rules of Prompts 1, 2 and 3 apply; these are added)
1. LOCAL ONLY, branded with the ECI logo and APP_NAME, outputs in WORK_DIR/analysis/modernization/.
2. MEASURED vs JUDGED. Label every number as Measured (with source and date), Derived (with the
   formula), Assumed (in the assumptions register, with owner and how to replace it) or Judged
   (expert estimate, with range). Never present an assumption as a fact, and never use a
   fictional or sample dataset as if it were real; where real data is missing, say so and list
   it under "Data we still need".
3. RANGES, NOT POINTS. Effort, cost and dates are given as low / likely / high, with the method
   (three-point/PERT; optional Monte Carlo) and the confidence level.
4. FIXED DECISIONS STAY FIXED. If CONSTRAINTS records a decision (e.g. tenancy model), design to
   it; you may show the cost of alternatives, clearly marked, but don't switch the design.
5. ECI FIRST. Check ECI's platform standards and shared services before choosing any component
   (Lore product_catalog, product_context, brain/tomes, skills; Confluence architecture pages;
   templates on GitHub Enterprise/Azure DevOps): identity (e.g. Nexus/Auth0), UI component library
   and design system, starter templates, AI gateway, observability, CI/CD patterns, cloud
   landing zones, event patterns used by other ECI products. Reuse them; explain any departure.
   Record facts as dated and sourced; flag where ECI standards are unclear or unknown.
6. SECURITY BY DESIGN. Every finding from Prompt 2 must appear in the target design with the
   control that removes it (its "Prevent in a rebuild" column), and in the convert path with the
   fix and its size.

## Step 1. Baseline from Prompts 1, 2 and 3 (no new guessing)
Build analysis/modernization/out/baseline.tsv with the measured size of the product:
modules and families, screens/routes, menu functions, tables (by kind and domain), stored
procedures/queries (by module and complexity), business rules (calculations, validations,
state transitions), integrations,
background jobs, reports and documents, flowcharts, test scenarios, lines of code by language,
cyclomatic and cognitive complexity distributions, duplication, dependency cycles,
end-of-life frameworks, security findings by severity, customisations if found (custom menus,
report variants, per-customer code or projects), and team signals (authors, bus factor, hotspots).
From Prompt 3 add: whether the app builds and runs from its repo and what it took, test
results by module, defects by severity, findings confirmed at run time, measured performance
(page and transaction timings) and accessibility results. Use the test suite, seed data and
recorded results as the parity baseline (golden master) for both paths.
Then a Modernization readiness scorecard: for each dimension (architecture, code quality,
data model, security, test safety net, build and release, documentation and knowledge,
team and ownership, customer customisation (n/a for single-tenant or SaaS products without
per-customer code), integration surface) a score 1–5 with evidence
and what it means for convert vs redesign.

## Step 2. Vision, goals and scope
- Vision and measurable goals (e.g. time to onboard a customer, release frequency, uptime,
  page response p95, cost per tenant or per user, security findings closed, AI tasks automated).
- Guiding principles (cloud-native, API-first, secure by default, multi-tenant if TENANCY is
  multi, configurable not forked, observable, accessible (WCAG 2.2 AA), internationalisation, AI-ready data).
- Scope boundaries: in, out, later; what NOT to rebuild (candidates, with usage evidence);
  extension model, if customers or user groups need to tailor the product (what they can
  change without code: fields, forms, workflows, documents, rules; and the escape hatch). Only
  if Prompt 1 found customer forks or code customisations: state that they must not return.

## Step 3. Strategy options (assess every one, then recommend)
Assess these against the baseline: Retain; Rehost (lift and shift); Replatform (e.g. move to
cloud database/containers with minimal change); CONVERT / Refactor in place (upgrade frameworks
and runtimes, automated or AI-assisted code translation, UI conversion to web, keep or migrate
the database, fix the security findings); Re-architect incrementally (strangler fig: new
services in front of the old system, module by module, with coexistence); REDESIGN / Rebuild
(greenfield on a modern stack, users, tenants or sites moved in waves, if applicable); Replace (buy a SaaS/COTS product or
reuse another ECI product); and Hybrid combinations. For each: what it fixes, what it leaves
(architecture debt, security findings, data model), effort, cost, risk, time to first value,
user disruption. Also assess client options (web, desktop shell around web, native mobile,
offline) and backend options (modular monolith vs microservices; languages/frameworks).

## Step 4. Target design (for the redesign path)
Write each as its own document and add it to the blueprint:
  4.1 Target architecture: logical architecture (transactional core plus edge services, or the
      chosen shape); domain decomposition: legacy modules → bounded contexts, with a mapping
      table; module anatomy; reusable data and business services shared by UI, API, jobs,
      integrations and AI agents; event-driven design with an outbox; API-first contracts
      (one schema source generating API docs, clients and AI tool definitions); coexistence
      mechanics if a strangler is used; or migration waves if not; key architecture decisions as
      an ADR backlog (decision, options, recommendation, owner, deadline).
  4.2 Tenancy (skip with one line when TENANCY is single): options (pooled with row-level
      security, hybrid with dedicated databases for large tenants, database per tenant,
      cost-optimised per tenant) with isolation, compliance, noisy-neighbour, migration,
      operations and cost per month for each; design to CONSTRAINTS.
  4.3 Identity and authorisation: SSO through ECI identity, MFA, permissions-based RBAC that
      logically covers every table (normalised roles, permissions, data scopes), enforced in the
      database (row-level security) and the services, with a CI check that no table is left
      uncovered; audit trail for every change.
  4.4 Data: start from Prompt 1's database assessment (normalization and key findings,
      inferred relationships, portability-blockers.csv, logic held in procedures and triggers
      and where it moves); target data model (normalised; schemas by bounded context; conventions every table
      follows: keys, audit columns, tenant id if multi-tenant, soft delete, money as exact decimal, time zones);
      key table definitions (DDL); diagrams; the kinds of store needed (transactional, shared
      platform data, documents/files, analytics/search); volumes, partitioning and indexes;
      legacy → target table mapping; feature coverage; database-engine conversion specifics
      (types, collations, procedural code); sensitive data handled by design (tokens for card
      data if held, column encryption for personal data, no reversible passwords).
  4.5 Business logic migration: per feature, a pipeline from legacy code (procedures, rule
      engines, UI logic) to services: extract rules → write tests from the flowcharts and rules
      (golden-master/characterisation tests) → implement → prove parity on real (anonymised)
      data and against Prompt 3's recorded test results; what happens to each stored procedure (rewrite, merge, drop, keep temporarily).
  4.6 Data migration factory: repeatable per migration unit (customer, tenant, region, or a
      single cut-over): profile, cleanse, map, convert, validate (counts, totals, sample
      comparisons), rehearse, cut over, roll back; sensitive data handling during migration;
      waves and cohort selection when there is more than one unit.
  4.7 UI and experience: who we design for (personas from the persona hub), design principles,
      surfaces (web, desktop shell, mobile, customer portal, messages), information architecture,
      core journeys, screen archetypes and patterns, ECI design system and component library,
      front-end architecture, backend gaps the UI needs, research and validation plan. Start
      from Prompt 1's UI assessment: screens by complexity class, duplicates to merge, orphans
      and unused screens to retire, logic to move out of screens, reports to rebuild or drop.
  4.8 Mobile (only if Prompt 1 found mobile or field use, or CONSTRAINTS ask for it; otherwise
      one line saying why it is skipped): apps for the personas Prompt 1 found, offline-first
      for those who work without a connection (sync, conflict rules, and the device features
      they need, e.g. camera, barcode, signature, GPS, push); relationship to existing mobile
      assets.
  4.9 Reporting and documents: operational reports, printable documents, analytics/BI, report
      variants consolidated into templates; if found, customers or users who read the database
      directly (give them a supported data access path).
  4.10 Integrations: an integration hub; every existing integration (Prompt 1's INT ids and
      health) mapped to its target (API, events, webhooks, file), API gateway and event
      platform, reliability patterns (outbox, idempotency, retries, dead-letter), partner
      migration plan with the order of cut-over and how both old and new run side by side;
      effort per integration by pattern and health.
  4.11 AI integration (a full design, not a list):
      - AI feature catalog by persona, each with the user value, data needed, model task
        (extract, classify, summarise, generate, plan, act), autonomy level (suggest / draft /
        act with approval / act), success measure, and size.
      - AI platform architecture: ECI AI gateway (model routing, keys, quotas, logging); default
        model and fallbacks; business services exposed to agents as tools through an MCP server
        generated from the same contracts, with the same permissions and audit as users;
        retrieval (search index, embeddings) over tenant- and permission-scoped data; agent workflows for
        back-office tasks; prompt and context management; caching.
      - Guardrails: tenant isolation (if multi-tenant) in every AI call, permission checks on every tool call,
        human approval for money and customer-facing actions, PII handling, prompt-injection
        defences (data from documents/emails treated as data), output validation, audit.
      - Evaluations: per-feature eval sets and acceptance thresholds, regression evals in CI,
        online quality monitoring.
      - Data foundations required (clean master data, event history, document store, ontology
        of the domain), and AI-assisted development of the platform itself (coding agents in the
        delivery process, with review rules).
      - AI cost model: tokens per task × tasks per user per day × users, by model, with caching;
        expected, high and worst case (24/7, most expensive model, no caching); per-tenant or
        per-team token budgets and alerts; how AI spend is tagged to the product.
  4.12 Security and compliance by design: map every Prompt 2 finding and principle (SP1–16,
      EP1–17) to the control in the target; compliance (COMPLIANCE from Prompt 2: e.g. PCI DSS
      scope reduction through tokenisation, SOC 2 controls, GDPR); secrets in a vault; signed
      builds; supply-chain controls; threat model of the target.
  Use Prompt 1's reading coverage: estimates for modules with Low confidence get wider ranges and
  an assumption with an owner; log any code you read in analysis/coverage/reading-log.csv.
  4.13 Quality strategy: start from Prompt 1's test assessment (top test gaps, testability by
      module, defect hot spots) and the safety net it recommends; test pyramid, contract tests,
      parity suites, performance and load tests,
      accessibility tests, security tests in CI, test data management.
  4.14 Observability and operations: logs, metrics, traces through ECI's observability platform,
      SLOs and error budgets, alerting, runbooks, on-call, incident management.
  4.15 Developer experience: start from Prompt 1's delivery assessment (DORA baseline, gate
      matrix, manual steps, rollback); repository layout (monorepo or not), CI/CD with preview
      environments per pull request, trunk-based development, feature flags, signed desktop and
      mobile builds, development on any OS, coding standards and quality gates.
  4.16 New features: by persona (from the feature catalog), first-release shortlist, and radical
      or future features (e.g. an autonomous back office run by agents), each with value and size.
  4.17 Feature parity inventory: every current feature with its target, phase, and parity test.

## Step 5. Capacity, sizing, infrastructure, platform and software
  5.1 Workload model: tenants (if multi-tenant), named and concurrent users by role,
      transactions per day by type, peak hour and peak day patterns, batch windows found in
      Prompt 1 (e.g. nightly imports, settlement runs, report generation), API and integration
      traffic, documents/files, data volume and growth (3 and
      5 years). From measured data first (Lore usage_metrics/telemetry, database sizes if
      provided, Jira, BuildBetter); assumptions otherwise, labelled.
  5.2 Capacity and sizing per tier, derived from the workload with formulas shown: API and web
      containers (requests/s per instance, instances at peak, autoscaling rules), background
      workers, database (instance class, vCPU/RAM, storage, IOPS, connections, read replicas,
      per-tenant or pooled if multi-tenant), cache, search, queues/streams, object storage and CDN, mobile sync,
      AI calls per minute. Include headroom and the load tests that will confirm the numbers.
  5.3 Availability and resilience: SLOs, RPO/RTO per data class, multi-AZ, backups and restore
      tests, disaster recovery region, degradation modes, data residency.
  5.4 Infrastructure: cloud services per tier, networking and segmentation, environments (dev,
      test, staging, prod, DR, per-PR previews), infrastructure as code, landing zone and
      account structure, cost tagging; ECI platform fit (what ECI already runs that we reuse).
  5.5 Platform services: identity, API gateway, messaging, scheduling, file service, search,
      notifications (email/SMS/push), document generation, AI gateway, feature flags, secrets,
      observability, audit.
  5.6 Software stack table: layer, choice, alternatives considered, why, ECI standard (yes/no),
      licence (policy: e.g. no GPL/AGPL), maturity, team skills available.
  5.7 Cost model (technology): monthly and yearly run cost per scenario (at least: recommended
      tenancy; the tenancy in CONSTRAINTS; cost-optimised with commitments; large scale),
      including non-production environments, DR, commonly missed costs (data transfer, logs,
      backups, support plans), AI/LLM, licences, contingency; 3-year view with growth;
      one-time costs (migration, parallel run, load tests); unit costs per named user and per
      tenant or customer where that applies; how cost scales with users; comparison with CURRENT_COST. Build it as an xlsx
      with every input editable and formulas visible, plus a summary in the blueprint.

## Step 6. Effort: REDESIGN path
- Size units from the baseline per bounded context: screens/journeys (counted by Step 5c
  complexity class, after removing screens marked merge or retire), tables, procedures and
  rules (weighted by cognitive complexity), integrations, reports/documents, jobs, mobile
  features, AI features, data migration objects, parity tests.
- Productivity assumptions per unit type, with a range and source, and an explicit
  AI-assisted development factor (low/likely/high; labelled Judged until measured in Phase 0).
- Add the non-feature work: platform and foundations, security and compliance, data migration
  factory, migration waves (users, tenants or sites, if applicable), UI design system, testing and parity, DevOps/SRE, docs and
  training, programme management, hypercare, and parallel run of the old system.
- Team topology (stream-aligned teams per bounded context, platform team, enabling teams),
  roles and counts, ramp-up and availability; ways of working and governance.
- Roadmap: Phase 0 discovery and foundations (with a walking skeleton and measured velocity),
  then phases by business value, named from Prompt 1's module families (e.g. a minimal core
  first, then the remaining families in order of value), migration waves if applicable,
  critical path, dependencies, milestones.
- Output: effort by bounded context and phase in person-months (low/likely/high), T-shirt
  sizes (S ≤ 2 weeks, M 2–6 weeks, L 6 weeks–3 months, XL > 3 months), calendar duration
  for the team topology, and people cost if rates are given.

## Step 7. Effort: CONVERT path
Size the in-place modernization from the same baseline:
- Framework/runtime upgrade per project (from the end-of-life list), with breaking-change
  estimates; UI conversion (e.g. desktop forms to web) by screen complexity; automated or
  AI-assisted translation where applicable, with a review and test cost; database: keep,
  upgrade, or move engine; remove dangerous patterns (dynamic code loading, open remote
  channels); performance retrofits, and multi-tenancy retrofits if TENANCY is multi; cloud
  hosting changes.
- All Prompt 2 findings: their fix sizes, using the shared security component where it applies.
- Test safety net needed before converting (characterisation tests from the flowcharts and
  rules), since today's automated tests may be thin.
- What conversion does NOT fix (architecture debt, data model, customer forks if found,
  scalability, AI readiness), and the cost of carrying it for 3–5 years.
- Output in the same units and ranges as Step 6, with a roadmap.
Also size the HYBRID path (strangler: convert/stabilise the old core while new modules are built
around it) if Step 3 found it credible.

## Step 8. Convert vs redesign comparison
- A side-by-side table: one-time effort and cost; 3-year and 5-year total cost of ownership
  (build + run + carry-over of legacy); time to first user value; time to full parity;
  delivery risk; user disruption and migration risk; security outcome (which findings are
  fixed by design vs patched); compliance scope; scalability and performance; tenancy (if multi-tenant);
  AI readiness; maintainability and change speed after delivery; talent and hiring; ECI platform
  alignment; reversibility (what happens if we stop halfway).
- Weighted scoring with the weights stated and agreed criteria; a sensitivity analysis (which
  assumptions flip the answer: productivity, AI factor, customer or user count, parity scope).
- Recommendation, with KPIs and stop criteria (the measured signals in Phase 0 that would make
  us switch path), and what must be true for it to succeed.

## Step 9. Execution pack
- Risks and mitigations (with likelihood × impact), single points of failure (people,
  knowledge, systems, suppliers) as an xlsx workbook.
- Blind spots and open decisions (Act now / Plan before build), each with owners and evidence.
- Decisions needed (ADR backlog), first 30/60/90 days, kickoff pack, legacy quick wins that pay
  off whatever we decide (from Prompt 2's S-sized fixes).
- Open questions and "data we still need, and who it unlocks", with an owner for each.
- Asks and dependencies (access, approvals, people, ECI services, e.g. an identity set-up
  request), and a friction log to keep adding to.
- Delivery plan (what we deliver, approach, starting point, platform fit, milestones, asks,
  cost baseline, risks, team and availability, friction log, technical appendix with current
  stack, proposed stack, reusable service layers, modules and business services, database today
  and target).
- Leadership product plan: plan, dates and owners through the next milestone and what we need
  from each role; open risks and stop rules; what is shown vs designed vs still open; top open
  questions and who answers each; what is still missing; technical challenges; cost baseline.

## Step 10. Documents to produce (analysis/modernization/), all branded
  <PRODUCT_NAME>-Modernization-Blueprint.md (Part A context; Part B the product today, summarised
     from Prompts 1–3; Part C source code analysis summary and readiness scorecard; Part D the
     target design, Steps 2–5; Part E execution, Steps 6–9; appendices: glossary, key file
     index, legacy → new entity mapping, Lore snapshot, legacy engineering rules to keep while
     maintaining the old system, Jira insights, the flowcharts, the table catalog)
  <PRODUCT_NAME>-Redesign-Plan.md (the greenfield plan: goals, what we replace, rollout waves,
     architecture, stack, data, business logic, migration factory, scope by phase, platform fit,
     security, quality, team and AI-assisted development, risks, decisions, KPIs and stop
     criteria, first 90 days, open questions)
  <PRODUCT_NAME>-Convert-Plan.md and <PRODUCT_NAME>-Convert-vs-Redesign.md
  <PRODUCT_NAME>-Target-Database-Design.md (with diagrams and DDL; also a view in the master HTML)
  <PRODUCT_NAME>-UI-Design-Plan.md
  <PRODUCT_NAME>-AI-Integration-Design.md
  <PRODUCT_NAME>-Capacity-and-Infrastructure.md
  <PRODUCT_NAME>-Feature-Catalog.md (also a view in the master HTML), extended: Part B updates and new features by
     persona; Part C what not to rebuild; Part D first-release shortlist; Part E questions for
     product and design partners; Part F radical and future features
  Screen ↔ table traceability (from Prompt 1) extended with a target bounded-context column
  <PRODUCT_NAME>-Cost-Model.xlsx and <PRODUCT_NAME>-Effort-Model.xlsx (editable inputs, visible
     formulas, scenarios, low/likely/high)
  <PRODUCT_NAME>-Single-Points-of-Failure.xlsx (updated for the transition)
  <PRODUCT_NAME>-Delivery-Plan.md and <PRODUCT_NAME>-Product-Plan.md (+ .docx if asked)
  Modernization briefing: a 15–20 slide decision section for leadership in the master deck
  (not a separate file)
  Update the persona hub with the modernization view for each audience.
  If RUNBOOK_AUDIENCE is not none, follow Prompt 6 (Runbooks) in mode refresh to add "What changes after
  modernization" to the end of each runbook (per migration wave: steps that change or retire).

## Step 11. Add to the master HTML
If OUTPUT_FORMAT is md, skip this step (Prompt 1, "Output format"): add this stage's slides to the briefing markdown and write its views as markdown documents instead. If it is html, keep the markdown sources under analysis/source/.
Extend analysis/tools/build-end-to-end.* and rebuild the one master HTML: slides for the
readiness scorecard, strategy options, the recommended target architecture, tenancy options and
cost (if multi-tenant), capacity and infrastructure, the stack, AI integration, effort for redesign and convert
(ranges), the comparison and recommendation, roadmap and waves, team, cost baseline, risks and
stop criteria, decisions needed, and what we need from leadership; Document-view Parts for every
modernization document; embedded companion views for the HTML documents and model summaries.

## Step 12. Check before you finish
- Every number is labelled Measured / Derived / Assumed / Judged, and every assumption is in the
  register with an owner. Totals in the master, blueprint, models and briefing agree.
- Every Prompt 2 finding appears in both paths. Every current feature appears in the parity
  inventory. Every legacy table maps to a target table or "drop" with reason.
- The fixed decisions in CONSTRAINTS were respected; alternatives are marked as such.
- Open every HTML file: branding present, no overflow, broken links or console errors.
- Nothing committed, pushed, posted or published; nothing written to any ECI tool.

## Reply to me with
- The recommendation in three sentences, with effort and cost ranges for convert, redesign
  (and hybrid if assessed), and time to first value for each.
- The five assumptions that most change the answer, and the data that would replace them.
- Decisions needed from leadership, with dates.
- Access or data gaps, and who to ask.
```

---

## Notes for the person running it

- Run Prompts 1, 2 and 3 first; this prompt reads their outputs and does not redo them.
- The effort numbers are only as good as the productivity assumptions. Phase 0's walking skeleton should measure real velocity and replace the Judged factors.
- If leadership has already chosen a path, put it in CONSTRAINTS: Claude still sizes the other path for comparison, clearly marked.
