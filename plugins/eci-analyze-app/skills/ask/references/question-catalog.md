# Question catalog: what `ask` can answer, and how

Fifteen categories, from software fundamentals to enterprise architecture. Each row gives example questions at one depth level, the method (cheapest reliable first), the evidence to cite, and what to reuse. "Reuse" names an earlier assessment output to read first, or the procedure step to run on the scope asked about when going deeper. Procedures: A = `skills/analysis/references/procedure.md`, S = security, T = test, M = modernize, C = score, R = runbook.

A plain-language list of example questions for users is in `docs/questions-you-can-ask.md` at the repository root; keep the two in step when adding a category.

Levels: **L1** fact (seconds to 2 min) · **L2** explain or trace (2 to 10 min) · **L3** assess one area (10 to 40 min) · **L4** cross-cutting or enterprise (30 min or more; confirm first).

General methods that apply everywhere:
- **Locate**: Glob for file types and names, Grep for symbols, strings, table names and config keys; then read the hits that matter.
- **Trace**: start at the entry point (route, event handler, menu item, job, stored procedure) and follow calls, data access and external calls to the end, including error paths.
- **Count**: count with a command and quote it (for example `git ls-files '*.<ext>' | wc -l`), never by eye.
- **Judge**: state the standard you judge against (OWASP, SOLID, normal forms, 12-factor, C4, DORA, NIST and so on) and the evidence for each point.

## 1. Orientation
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | What does this repo do? What language, framework and database? How big is it? What version of .NET / Java / Node? | README, project and build files, package manifests; `git ls-files` counts by extension; cloc if present | A Step 2 inventory; A README |
| L1 | Where does it start? How do I build, run and test it? | Entry points (Main, Program, startup, server, app module), build scripts, CI files; mark steps "from the repo, not verified" | A part 01 "How to install, run and test"; R development runbook |
| L2 | Give me a tour of the codebase for a new developer | Folder map with one line each, the 5 to 10 files to read first, main flows named | A README, part documents, module pages |
| L2 | What changed recently, and who knows this code? | `git log --since`, `git shortlog -sn`, files changed most; Lore `repo_author_stats` | A Step 5 hotspots |

## 2. Code navigation
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | Where is X implemented? Where is this message or setting defined? | Grep symbol, string or key; list path:line hits, name the defining one | A code-analysis tables |
| L1 | Who calls this method / procedure / endpoint? What does it call? | Grep the name across code, SQL and config (reflection, string-built names); list callers with path:line; flag dynamic calls as "(possible)" | A Step 5b procedure ↔ caller map |
| L2 | What happens when a user does X (saves the main business record, logs in)? | Trace from UI or route to data and back; numbered steps with path:line; Mermaid flow | A flowcharts.json, module pages |
| L2 | What does this function / class do, and why is it written this way? | Read it and its callers; summarise inputs, outputs, side effects, rules; git blame for the history of odd parts | A module page |
| L3 | Is this code dead? Which features are unused? | No callers (static), not in menus or routes, not in config; for usage, Lore telemetry or logs if available; "(static only)" otherwise | A Step 5 dead-code list; A Step 5c usage |

## 3. Code quality fundamentals
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | Which are the most complex methods? Which files change most? | lizard (or the stack's tool) for cyclomatic and cognitive complexity; `git log --name-only` churn; hotspots = complexity × churn | A Step 5 metrics; Lore `repo_hotspots` |
| L2 | How is error handling done? Is logging consistent? | Grep catch/except patterns, empty catches, swallowed exceptions, logger use; a table of patterns with counts and examples | A Step 5d cross-cutting |
| L3 | Does this module follow SOLID / clean code? Is this design pattern used well? | Read the module; per principle: evidence of fit or breach (path:line), impact, smallest suggested change | `eci-module-reader` with a quality brief |
| L3 | How much duplication is there, and where? | jscpd or similar; top clones with paths and lines; what to extract | A Step 5 duplication |
| L3 | How should I refactor this class / method safely? | Read it, its callers and tests; steps in order (tests first, extract, rename, inject), risks, what tests to add | A Step 5g test gaps |
| L4 | How much technical debt is there, and what is it worth paying off first? | Hotspots, complexity tail, duplication, outdated dependencies, missing tests, rated by business risk; effort ranges | A Steps 5, 5g; C debt KPIs |

## 4. Data and database
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | How many tables / procedures / views? Which tables hold personal data? | Count from schema scripts, migrations or ORM models; Grep names | A Step 5b inventory |
| L1 | Which code reads or writes table T? | Grep the table name in code, SQL, ORM mappings, reports; list readers and writers with path:line | A Step 5b data-access map |
| L2 | Draw the data model for module X | Tables, keys, relations from scripts or models; Mermaid erDiagram | A Step 5b ERD |
| L2 | Where does field F come from and where does it go? | Trace writes and reads of the column through procedures, code and reports (lineage) | A Step 5b |
| L3 | What is wrong with the database design? Are indexes and keys right? | Normal forms, missing primary and foreign keys, unindexed foreign keys and filters, wide tables, nullable keys; read-only catalog queries only on an approved non-production copy | A Step 5b scoped to the tables asked |
| L3 | Which procedures or triggers are risky? | Dynamic SQL, cursors, nested triggers, OS or file access from SQL (xp_cmdshell, COPY … PROGRAM), database links (linked servers, DB links, foreign data wrappers), long procedures; complexity per procedure | A Step 5b; S M1 SQL rules |
| L3 | Where is personal or payment data stored? | Column names and types, code that writes them; names only, never values | S M7 data classification |
| L4 | Can we move from this database engine to another (or to a managed cloud database)? | Engine-specific features in use (counts), data access style, size; effort and risk ranges | A Step 5b portability; M Step 4 data |

## 5. UI
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | How many screens are there, and what are they? | Forms, pages, components, routes; list with paths | A Step 5c screen catalog |
| L2 | Which screens use table T? How do I get to screen S? | Screen ↔ data and navigation from menus, routes and code | A Step 5c maps |
| L3 | Is screen S accessible? How much business logic sits in screens? | Labels, keyboard use, contrast hints from markup; SQL or rules in UI code with path:line | A Step 5c accessibility and logic in screens |
| L4 | What would it take to move this UI to the web / a modern framework? | Screen count by complexity, logic in screens, controls used; effort ranges | M Step 4 UI |

## 6. APIs and integrations
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | What APIs does it expose? What external systems does it call? | Routes, controllers, service contracts; HTTP clients, SDKs, queues, file drops, SMTP, hidden calls in config and SQL (linked servers, DB links, foreign data wrappers, COPY … PROGRAM) | A Step 5d api-catalog; A Step 5e integrations |
| L2 | How does integration with X work (contract, mapping, auth)? | Trace the client code, mapping, credentials by location, schedule; sequence diagram | A Step 5e per-integration page |
| L3 | What breaks if system X is down or slow? Are there timeouts and retries? | Callers of X, timeout and retry settings, fallbacks, user-facing effect (blast radius) | A Step 5e reliability and blast radius |
| L3 | Is endpoint E secured? | Auth attributes or middleware, authorisation checks, input validation, rate limits | S M3 trust boundaries |
| L4 | How should integrations look in the target (API gateway, events, iPaaS)? | Current integrations by style and health; target pattern per integration | M Step 4 integration architecture |

## 7. Security
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | Where are passwords / keys kept? Which libraries have known vulnerabilities? | `eci-secret-scan` on the repo (locations and types only); Lore `repo_security` (Mend) for CVEs | S findings.json; S M4, M5 |
| L2 | How do login, sessions and permissions work? | Trace login, password storage, session handling, role checks; where checks are enforced or missing | S M3 |
| L3 | Is this app (or this endpoint) open to SQL injection / XSS / command injection? | Grep sinks; `eci-finding-verifier` agents on the hits; verdicts with source → sink | S M1 + finding verification |
| L3 | Threat-model feature X | STRIDE per trust boundary of the feature; mitigations present or missing | S M10 scoped |
| L3 | What is the security score? | Build or read the finding register; `eci-security-score` | S document K |
| L4 | How secure is the whole app, and what should we fix first? | Offer Stage S; a quick version = M1 + M4 + M5 + verification of Critical/High only, labelled "quick, not a full assessment" | Stage S |

## 8. Testing
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | What tests exist? What framework? How many? | Test projects and files, frameworks, counts by type (unit, integration, UI) | A Step 5g inventory |
| L2 | How would I test this change? | Code touched, existing tests nearby, new tests to write (cases listed), data needed | A Step 5g; T Step 4 test plan |
| L3 | What critical paths have no tests? Which tests are flaky or weak? | Map flows, rules and integrations to tests; test smells (no asserts, sleeps, order dependence); CI history if readable | A Step 5g coverage and traceability |
| L4 | Can we test this end to end? | Offer Stage T (it builds, runs and tests with approval) | Stage T |

## 9. Build, release and operations
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | How is it built and released? Which CI tool? | Build files, pipelines, installers, release folders | A Step 5f |
| L2 | How do I deploy / roll back / change a setting in production? | Pipelines, deployment scripts, config per environment; steps marked "from code" | R operations runbook |
| L3 | Are the quality gates and supply chain sound? Is the build reproducible? | Pinned versions, lock files, signing, checked-in binaries, gates, branch policies | A Step 5f; S M6, M9 |
| L3 | How would we know if feature X fails in production? | Logging, metrics, health checks, alerts around it | A Step 5d observability |
| L4 | What are our DORA numbers and how do we improve them? | Deploy frequency, lead time, change failure, restore time from git, pipelines and Jira (read-only), with gaps marked | A Step 5f DORA; C KPIs |

## 10. Performance and scalability
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L2 | Why might screen / endpoint X be slow? | Trace data access: queries in loops (N+1), unbounded selects, missing paging, synchronous external calls, large payloads | `eci-module-reader` with a performance brief |
| L3 | Is caching / concurrency handled correctly? | Caches and invalidation; shared state, locks, static mutable fields, async misuse, transaction scope | A Step 5d |
| L3 | What limits how far this scales? | Session state, single-instance assumptions, file system use, database hot spots, batch jobs | M Step 5 capacity |
| L4 | How much infrastructure would N users / M tenants need? | Sizing from data volumes and usage assumptions, ranges stated as assumed | M Step 5 sizing |

## 11. Change impact and estimation
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L2 | What is affected if I change X (method, table, column, API)? | Callers, data readers and writers, screens, reports, tests, other repos (Lore `dependency_cone`); a list with path:line | A maps; Lore |
| L3 | How long would feature F take? | Parts to change, by layer, with complexity of each; ranges (small, medium, large) and assumptions; not a commitment | A metrics; M effort method |
| L3 | What is the risk of upgrading library / framework L? | Where it is used (count), breaking changes in the target version (release notes, verified at run time), tests covering those uses | A Step 2 dependencies |
| L4 | How do we move from runtime A to runtime B (for example an old framework to the current LTS)? | APIs in use that changed, project formats, third-party support; phased path and effort ranges | M Step 7 convert path |

## 12. Architecture
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L2 | Draw the architecture | C4: context (users, external systems), containers (apps, services, databases), components of the main container; Mermaid diagrams | A part 01; A visual guide |
| L3 | Are layers respected? Which modules are too coupled? | Dependency graph from references and imports; layer rule breaches with path:line; coupling and cohesion per module | A Step 5 coupling |
| L3 | What is the domain model? What are the natural bounded contexts? | Entities and aggregates from data and code, language used by module, data shared across modules | A Step 4 modules |
| L3 | Write an architecture decision record for choice X | Context, options, decision, consequences, with evidence from the code | — |
| L4 | Is this a good architecture for the next five years? | Fit against quality attributes (change, scale, security, operability) with evidence; offer Stage M | Stage M |

## 13. Enterprise architecture
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L3 | How cloud-ready is it (12-factor)? | Each factor: met, partly, not, with evidence (config in environment, stateless processes, logs as streams, backing services, disposability) | M Step 1 readiness |
| L3 | Could it be multi-tenant? | Tenant keys in data, isolation in queries, configuration per customer, shared caches and files; options (database per tenant, schema, row level) | M Step 4 tenancy |
| L4 | Where are the seams for services (strangler pattern)? | Modules with low coupling and clear data ownership, integration points, order of extraction | M Steps 3, 4 |
| L4 | What should our data strategy be (reporting, analytics, data sharing)? | Current reporting load, duplication of data, integrations sharing data; target options | M Step 4 data |
| L4 | What availability, DR, RPO and RTO can we promise today? | Single points of failure, backups, failover, deployment model; gaps | S M10; M Step 5 |
| L4 | How do we stand against SOC 2 / GLBA / HIPAA / state privacy laws? | Map controls to evidence; frameworks verified at run time; "not legal advice" | C Steps 1, 5 |
| L4 | Build, buy or modernize? What would it cost (TCO)? | Options with effort, cost ranges, risks; assumptions labelled | M Steps 3, 6–8 |
| L4 | Where could AI help in this product? | Workflows with manual effort, data available, risk and governance | M Step 4 AI; C AI governance |
| L4 | How does this product compare with our others? | Read other products' `analysis/` outputs or the usage dashboard's counts; compare scores and stacks | C scorecards |

## 14. Delivery and people
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | Who owns module M? Who has changed it most? | `git shortlog -sn -- <path>`; Lore `repo_author_stats`; CODEOWNERS | — |
| L2 | What is the bus factor of this codebase? | Files and modules where one person made most changes; recent activity | A Step 5 hotspots |
| L3 | Is our Jira content compliant? Do tickets have acceptance criteria, are changes traced to commits, are security issues fixed in time, are there secrets in tickets? | The fixed controls J01–J21, read-only; for a quick answer score a sample of tickets on the controls asked about; offer the full check | `/eci-analyze-app:jira` |
| L2 | What tickets touch module M? What changed for ticket ABC-123? Which commits name no ticket? | `/eci-analyze-app:jira trace` (`trace.csv`: ticket, commits, files, modules) | jira skill |
| L3 | How fast do we deliver? Lead and cycle time, throughput, WIP, bug trend? What shipped in release R? Is the backlog healthy? | `/eci-analyze-app:jira metrics`, `release` or `backlog`, read-only; `eci-jira-insights` | jira skill |
| L3 | Which modules have the most defects? | Jira (read-only) bugs linked to modules or files, fix commits by path; defects per thousand lines | A Step 5d defect density |

## Out of scope for `ask`
- Running, building or installing the product, or testing it live: offer Stage T.
- Changing code: give the plan or a sketch in the answer; the user decides whether to make the change.
- Anything that leaves the machine (posting to Jira, Confluence, Teams): shared rule 2.

## 15. Suggestions and Jira drafts
| Level | Example questions | Method and evidence | Reuse |
|---|---|---|---|
| L1 | How many suggestions are open? What are the quick wins? | Read `analysis/suggestions/suggestions.json` or the report; counts by priority | `eci-suggestions` |
| L1 | Is there already a Jira ticket for X? | Jira search, read-only, in JIRA_PROJECTS by file, table, screen or finding | suggestion `existing_ticket` |
| L2 | Why is SG-… ranked Now? What is its evidence? | The suggestion's fields, `depends_on`, related findings; re-read the cited lines | — |
| L3 | What should we improve in area X / module M? | The area checklist in `references/suggestions.md` section 2, scoped; read the code behind each; return suggestions with every field | `/eci-analyze-app:suggest <area or module>`; matching procedure step |
| L3 | Write the Jira tickets for these suggestions | Draft tickets (files only) via the register and `eci-suggestions`; never create them | `jira-import.csv`, `jira-drafts.md` |
| L4 | What should we do in the next 90 days? Turn it all into a backlog | The whole register by wave, dependencies and epics; offer `/eci-analyze-app:suggest` | Stage outputs, register |

## Requests to change the product
eci-analyze-app never changes the product (shared rule 21). "Fix this", "refactor that", "upgrade the framework", "create the Jira tickets": answer with suggestions (`references/suggestions.md`: problem, evidence, suggested change with an illustration labelled "Suggested change (not applied)", effort, risk, acceptance checks, draft Jira ticket), and offer `/eci-analyze-app:suggest` for the full register and Jira drafts.
