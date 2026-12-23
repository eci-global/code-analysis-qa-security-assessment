<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="plugins/eci-analyze-app/assets/eci-logo-dark.png">
    <img src="plugins/eci-analyze-app/assets/eci-logo.png" alt="ECI" width="120">
  </picture>
</p>

# eci-analyze-app: ECI application assessment for Claude Code

<p align="center"><img src="docs/images/hero.svg" alt="Understand any application in one run: five stages, A Analysis, S Security, T Testing, M Modernization, C Scorecard" width="100%"></p>

<p align="center">
  <a href="https://claude.ai/artifact/SDAHZVfKhcog6uFqUR4vcx"><b>Overview page</b></a> ·
  <a href="#how-it-works-scripts-measure-claude-understands"><b>How it works</b></a> ·
  <a href="#install-once"><b>Install</b></a> ·
  <a href="#use-it"><b>Use it</b></a> ·
  <a href="#commands"><b>Commands</b></a> ·
  <a href="#where-it-works"><b>Where it works</b></a> ·
  <a href="CHANGELOG.md"><b>What's new</b></a>
</p>

> [!TIP]
> 🌐 **Prefer a web page?** The [eci-analyze-app overview page](https://claude.ai/artifact/SDAHZVfKhcog6uFqUR4vcx) (a Claude artifact; ECI sign-in) shows all of this on one page, with a working flowchart viewer you can try.

## Why it's needed

<img src="docs/images/why.svg" alt="Why this is needed: today versus with eci-analyze-app" width="100%">

> [!NOTE]
> Works for **any language and stack**. Uses ECI tools when you have them connected: **Lore, Jira and Confluence, GitHub Enterprise, Azure DevOps, BuildBetter, Microsoft 365**.

> [!IMPORTANT]
> **eci-analyze-app suggests; it never changes your product.** It reads, measures and runs the application locally to observe it, then gives evidence-based **suggestions** on code, design, architecture, database, UI/UX, accessibility, security, testing, performance, build and release, infrastructure, hosting and cloud, operations, integrations, data and privacy, dependencies, documentation, delivery process and Jira, AI and cost. Each suggestion has its evidence, effort, risk, priority and a **draft Jira ticket** that your team reviews and creates. It never edits code, schema, configuration or pipelines, never commits, and never creates tickets.

## What it does

<img src="docs/images/stages.svg" alt="What it does: five stages from analysis to scorecard" width="100%">

<details>
<summary><b>See everything each stage produces</b></summary>

| Stage | What you get |
|---|---|
| 🔍 **A. End-to-end analysis** | README and architecture (including how to install, run and test), functional modules, a database deep dive (normalization, keys, indexing, stored procedures, triggers, data access, portability), a UI screens deep dive (every screen, its complexity, logic, navigation, accessibility, usage and reports), cross-cutting checks (configuration, logging and observability, error handling, APIs, licences, defect density), an integrations deep dive (every external system and internal service incl. hidden ones, contracts and mappings, authentication, reliability, monitoring, data shared with partners, blast radius, lifecycle, health per integration), a build, CI/CD, release and deployment deep dive (reproducibility, pipelines, quality gates, branching, versioning, packaging and signing, environments, rollback, supply-chain integrity, DORA metrics), a testing and QA deep dive (test inventory and pyramid, coverage and traceability of flows, rules, screens, integrations and procedures, test smells, flaky tests, test data, defect escape rate, testability, top test gaps), code metrics (cyclomatic and cognitive complexity, maintainability, coupling, hotspots, bus factor), a page per functional module with complete flowcharts for every major function, current-state catalogs, all inside one master HTML file |
| 🛡️ **S. Cyber security** | Every security finding with evidence, traceability to security and engineering principles, risk register, single points of failure, static-keys inventory (no secret values), network view, suggested fixes with T-shirt sizes |
| 🧪 **T. End-to-end testing** | The app built and run locally with a seeded database and test logins, tested with Playwright; a report with screenshots of every screen, a video per test and a video of the whole test cycle |
| 🏗️ **M. Modernization** | Target enterprise architecture, capacity and sizing, infrastructure, platform, software stack, AI integration, cost model, effort to redesign vs effort to convert, and a recommendation |
| 📈 **C. Scorecard and governance** | Scores (0-100 with maturity and confidence), KPIs and metrics for 13 domains, against current US standards: secure software development (NIST SSDF, CISA Secure by Design, NIST CSF 2.0, SLSA, SBOM, OWASP, DORA, Section 508), data governance and privacy (NIST Privacy Framework, GLBA, HIPAA, SOX, state privacy and breach laws) and AI governance (NIST AI RMF and GenAI profile, federal policy, FTC, state AI laws). Regulatory register checked at run time, compliance matrices, KPI register, dashboard. Not legal advice: applicability is marked "proposed" for Legal to confirm |
| 📘 **Runbooks** (built across the stages) | A development runbook (set up, build, run, debug, test, code map, recipes for common changes, release, known traps) and an operations and maintenance runbook (deploy, rollback, configuration, monitoring, jobs, database upkeep, integration and incident playbooks, disaster recovery, key rotation, maintenance calendar). Drafted from the code in Stage A, verified by actually running the steps in Stage T; every step shows its source and status. In HTML they become a visual page: a status dashboard, search and filters, and step cards with a copyable command, what you should see, what to do if not, and a checklist. |
| 🔎 **Operations and Security Explorer** (`/eci-analyze-app:explorer`, any time) | One offline, searchable page with the runbooks, the security findings and documents, the suggestions and the integrations side by side: `Ctrl K` search across all of them, filters, a drawer per item with evidence linked to the code, every id (V04, OPS-35, SG-SEC-001, INT-10) a link, a checklist kept in your browser, and deep links to share. Built only from the reports already written; views with no data yet are hidden. Local only: never publish it. |

</details>

## How it helps

<img src="docs/images/benefits.svg" alt="How it helps each team" width="100%">

## How it works: scripts measure, Claude understands

Claude does **not** read every line of a large codebase; no model can hold millions of lines at once, and it would be slow and costly. Instead it splits the work:

```mermaid
flowchart LR
    R[("Your repository")]:::repo --> D["1 · Detect the stack<br/>languages, frameworks,<br/>database, UI"]:::claude
    D --> W["2 · Write scripts for that stack<br/>saved in tools/, re-runnable"]:::claude
    W --> X["3 · Scripts run locally<br/>over every file"]:::script
    X --> C[("CSV results<br/>inventories, metrics,<br/>schema, scan hits, maps")]:::data
    C --> U["4 · Claude reads the results<br/>and the code that needs judgement"]:::claude
    R -. selected files .-> U
    U --> H(["5 · Reports, inside<br/>one master HTML"]):::out

    classDef repo fill:#F3F4F6,stroke:#6B7280,color:#14161A
    classDef claude fill:#1D4ED8,stroke:#1D4ED8,color:#ffffff
    classDef script fill:#0F766E,stroke:#0F766E,color:#ffffff
    classDef data fill:#ECF8F6,stroke:#0F766E,color:#14161A
    classDef out fill:#F22A2A,stroke:#F22A2A,color:#ffffff
```

| Step | Who | What happens |
|:-:|---|---|
| 1 | 🧠 Claude | **Detects the tech stack** from file types, project and build files: languages, frameworks, database, UI technology. |
| 2 | 🧠 Claude | **Writes analysis scripts for that stack** (e.g. C# and T-SQL parsers for a .NET app, Java and TypeScript ones for a Java/React app), wrapping proven open-source tools such as cloc, lizard or jscpd where they fit. Scripts are saved in `tools/` so anyone can re-run them. |
| 3 | ⚙️ Scripts | **Run on your machine over every file** and write CSVs: counts, cyclomatic and cognitive complexity, coupling, duplication, hotspots, every table, column, key and index, security pattern and secret hits, screen ↔ table and procedure ↔ caller maps. The numbers cover the whole repo and are reproducible. |
| 4 | 🧠 Claude | **Reads the script results, then reads selected code itself** where judgement is needed: architecture, the code behind every flowchart, business rules, every security finding, the riskiest hotspots and most complex procedures and screens. Large repos are split across sub-agents that read modules in parallel. |
| 5 | 🧠 Claude | **Writes the reports** from both, in the format you pick: markdown files, the one master HTML, or both. |

**How you know what was read.** Scripts log every file they processed and Claude logs every file and line range it read, and why. The **Reading coverage** view shows, per module, lines measured vs lines read, whether the most complex files were read, which outputs are only *inferred*, and a High / Medium / Low confidence. Security findings are reported only when their code was read; unread scanner hits are listed separately.

**Databases.** By default only the schema scripts and SQL code in the repo are analysed. If a local test database (built in Stage T) or a non-production, read-only copy you name is available, scripts run read-only catalog queries. Only names, counts, sizes and shapes are reported, never data values; production is never touched.

**Where your code goes.** The scripts run locally; the files they scan stay on your machine. What Claude reads (the files it opens and the script results) is sent to the Claude model as part of the conversation, under ECI's Claude Enterprise agreement. Secret values are never recorded, only their location.

<img src="docs/images/guardrails.svg" alt="Built-in guardrails: stays local, no secret values, asks first, read-only, evidence only" width="100%">

## Install (once)

> [!IMPORTANT]
> You need **Claude Code** (desktop Code tab, the `claude` CLI, or Claude Code inside Cursor or Antigravity; see [Where it works](#where-it-works)) and **read access to this repository**. Sign in to GitHub on your machine first (e.g. `gh auth login`): Claude Code can't prompt for a password when it fetches plugins.

Type these in the Code tab's message box (or the CLI). **All three steps are needed**: the first only adds the catalog, the second installs the plugin.

**1️⃣ Add the marketplace**

```
/plugin marketplace add eci-global/code-analysis-qa-security-assessment
```

**2️⃣ Install the plugin**

```
/plugin install eci-analyze-app@eci-code-assessment
```

**3️⃣ Load it**

```
/reload-plugins
```

> [!TIP]
> ✅ You should see **`1 plugin · 14 skills · 6 agents`** and the plugin's hooks (plus counts from any other plugins you have). If it says `0 plugins`, step 2 was skipped. Prefer menus? Type `/plugin`, open **eci-code-assessment**, install **eci-analyze-app**.
>
> 🔄 **Update later:** `/plugin marketplace update eci-code-assessment`, then `/reload-plugins`.
>
> ⚠️ **Had the old `analyze-app` installed (0.21.x or earlier)?** It was renamed to `eci-analyze-app` in 0.22.0. Run `/plugin uninstall analyze-app@eci-code-assessment` and `/plugin marketplace update eci-code-assessment`, then steps 2 and 3 above. Existing work folders keep working.

The official ECI logo ships with the plugin (`plugins/eci-analyze-app/assets/`), so every report is branded without you supplying anything.

## Use it

> [!TIP]
> 🧭 **New here? Type `/eci-analyze-app:setup`.** It is an interactive wizard. It checks your machine, the plugin, the ECI connectors (Lore, Jira and Confluence, Microsoft 365) and your access to the plugin repo, your team's group repo and the product's repo. Each check gets a 🟢 🟡 🔴 status, and anything missing comes with a 🔗 link or a ▶️ command. Then it lets you pick your app from the approved ones, with their progress, and starts the assessment. `start` runs the same check by itself the first time.

| | Step |
|:-:|---|
| 🧭 | Type **`/eci-analyze-app:setup`** once (or after an update): checks, fixes, and your app |
| 📁 | Open your app's folder in a clone of your group repo (`<group-repo>/<app>/`), or any folder if you have not cloned it yet |
| ⌨️ | Type **`/eci-analyze-app:start`** (or `/eci-analyze-app:start <group repo URL>` to clone it first). The plugin works only on apps the admin has approved in the group repo |
| 💬 | Answer the questions: clickable options, about 2 minutes, including the report format (markdown, HTML or both) |
| ✅ | After each stage, read the summary and click **Continue**, **Stop here** or **Re-run** |
| 📊 | Open the reports it gives you at the end: the master HTML, the markdown files, or both |

🎨 **Replies are easy to scan.** Every main reply opens with the ECI logo and uses the same colour code: 🟢 done, 🟡 running or to check, 🔴 to fix, ⚪ not started, and 🟥🟧🟨🟦 for Critical, High, Medium and Low. Lists come as tables, and numbers come as charts such as bars, gauges and trend lines. You make every decision by clicking an option.

Close the app any time and type `/eci-analyze-app:start` in the same folder to carry on where you stopped. When a stage is done, review `git diff`, commit on a branch, push and open a pull request; the admin merges it, and the whole team (and the plugin, for the other apps) sees it.

## Group repos: one shared assessment per app

Each product group (for example field services) keeps its assessments in one private GitHub repo under `eci-global`, one folder per app. The folder name is the app's key, and only the admin adds an app (by committing `<app>/.eci-app.json` to `main`).

| | |
|:-:|---|
| 🔐 | **Approved apps only.** Every command first checks with GitHub (`eci-group-sync`). No access to the repo, or no approved folder for the app: the plugin stops with "Please contact the team/admin to get access to the repo." |
| 📄 | **Reports only, never code.** The repo holds the master HTML, the markdown reports and their data and images. The reports link to the product's source on GitHub or Azure DevOps; the product's code and the scripts and tests the plugin generates stay on the analyst's machine. |
| 🤝 | **One copy, reviewed.** Analysts work in the app's folder on a branch and open pull requests; the admin approves what reaches `main`. The plugin says when `main` has newer work for the app and when someone else's branch is already changing it. It never commits, pushes or merges itself. |
| 🧠 | **Learns from the other apps.** Each app publishes a small card (`analysis/app-card.json`: stack, databases, integrations, shared components, scores, top suggestions, lessons, traps). The plugin reads the approved cards of every other app in the group and shows what they share and what they learned in the master's **Group** view; the advice cites the other app, file and date. |
| 🧱 | **Stays in its lane.** While an assessment runs, the guard blocks writes to other apps' folders and to the repo's own files. |

Setting up a group repo: copy `plugins/eci-analyze-app/templates/group-repo/` into a new private repo under `eci-global` and follow its `docs/admin.md` (branch protection, CODEOWNERS, the `eci-group-check` workflow, adding apps).

## Ask a question

Not every question needs a full assessment. Type **`/eci-analyze-app:ask`** followed by your question, or just ask in plain words, in a folder with the code. It answers at the depth the question needs, shows its evidence (file and line, or a count and the command that produced it), says how sure it is, and offers the next level instead of running a whole stage. If an assessment already exists in the folder, it uses those results first.

| Depth | Example questions | Typical time |
|---|---|---|
| **L1 Fact** | Which database does it use? How many screens are there? Where is login handled? Who calls this procedure? | seconds to 2 min |
| **L2 Explain** | What happens when an appointment is booked? How does the integration with the identity provider work? Draw the data model for the claims module. | 2 to 10 min |
| **L3 Assess one area** | Is this app open to SQL injection? What is wrong with the database design? Which critical paths have no tests? What breaks if the payment gateway is down? | 10 to 40 min |
| **L4 Enterprise** | How cloud-ready is it? Could it be multi-tenant? Where are the seams for services? Build, buy or modernize? | 30 min or more; it asks before starting |

It covers 15 areas, from fundamentals to enterprise architecture and suggestions: orientation, code navigation, code quality, data and database, UI, APIs and integrations, security, testing, build and operations, performance, change impact and estimation, architecture, enterprise architecture, delivery and people, and suggestions and Jira drafts. **See [Questions you can ask](docs/questions-you-can-ask.md)** for 178 example questions by area and depth. How each kind is answered is in the [question catalog](plugins/eci-analyze-app/skills/ask/references/question-catalog.md). Answers to L3 and L4 questions are kept in `analysis/answers/`; it never changes code, runs the application or sends anything anywhere.

## Suggestions and Jira drafts

Everything the assessment finds ends up as one ranked list of suggestions in `analysis/suggestions/`. Every stage adds to it, and **`/eci-analyze-app:suggest`** builds or refreshes it at any time, for every area or just one (`/eci-analyze-app:suggest db`, `/eci-analyze-app:suggest ui`, `/eci-analyze-app:suggest hosting`, `/eci-analyze-app:suggest <module>`).

| Each suggestion has | |
|---|---|
| **Problem and evidence** | What is wrong today, with file and line, a count and its command, a finding or test id, or a screenshot |
| **Suggested change** | What to change and how, the options and why the recommended one wins; a short sketch labelled "Suggested change (not applied)" where it helps |
| **Benefit, impact, effort, risk** | Impact High/Medium/Low, effort S/M/L/XL with a day range, the risk of making the change, and how confident the assessment is |
| **Priority** | Now, Next or Later, from impact and effort; Critical security findings first; prerequisites (such as tests) pulled forward; quick wins flagged |
| **Done when** | Acceptance checks, and how a later `/eci-analyze-app:delta` can see it was done |
| **Draft Jira ticket** | Type, summary, description, acceptance criteria, priority, labels and epic; if an open ticket already covers it, that ticket is named instead |

Outputs: `<Product>-Suggestions.md` (also a Suggestions view in the master HTML), `suggestions.csv`, `jira-import.csv` for Jira's CSV importer and `jira-drafts.md` to paste. **You** decide what to accept and create the tickets; the plugin only reads Jira. Ask it to fix something and it answers with the suggestion and the ticket instead. How suggestions are written, the 20 areas and what is checked in each: [references/suggestions.md](plugins/eci-analyze-app/references/suggestions.md).

## Work with Jira (read-only)

**`/eci-analyze-app:jira`** does anything with a product's Jira, always **read-only** through the Atlassian connector: it never creates, edits, comments on or transitions a ticket, and never copies ticket text into its files. Give a mode, or just ask in plain words:

| Mode | Ask, for example | You get |
|---|---|---|
| `ask` | "What tickets touch the import module?", "status of epic ABC-10?" | The answer with ticket keys as evidence |
| `metrics` | "How fast do we deliver?" | Lead and cycle time, throughput per week, work in progress, ageing, reopen rate |
| `defects` | "Where do our bugs come from?" | Bugs by component and by code module (through the commits that name them), recurring themes |
| `trace` | "Which commits have no ticket?" | `trace.csv`: ticket, commits, files, modules; done work with no code; commits with no ticket |
| `backlog` | "Is our backlog healthy?" | Stale and unassigned work, likely duplicates, epics without stories, a draft clean-up list |
| `release` | "What shipped in 26.4?" | Release contents and drafted release notes (a file) |
| `drafts` | "Write tickets for the security suggestions" | `jira-import.csv` and `jira-drafts.md` for the team to import |
| `link` | "Which findings already have tickets?" | Suggestions and findings matched to open tickets |
| `check` | "Is our Jira content compliant?" | The 21-control compliance check below |

With no mode it runs `metrics` and `check`. Insights go to `analysis/jira/<Product>-Jira-Insights.md`, `insights.json` and `trace.csv`; modes: [jira-modes.md](plugins/eci-analyze-app/skills/jira/references/jira-modes.md).

### Compliance check

`/eci-analyze-app:jira check` (optionally with project keys and a number of days, for example `/eci-analyze-app:jira check ABC,DEF 180`) reads the tickets updated in the window and checks 21 fixed controls the same way for every product:

| Group | Controls |
|---|---|
| Ticket quality | Clear description, acceptance criteria on stories and tasks, reproducible bugs, priority actually used, component set, owner while in progress, resolution and release recorded |
| Change management | Every commit names a ticket, done work has linked code, reviewed or approved before done, tested before done |
| Security | Security work classified, fixed within its deadline by severity (15, 30, 90 and 180 days by default), nothing open past its deadline, security tickets restricted |
| Data protection | No secrets, no personal or customer data, no data dumps attached (zero tolerance; reported by ticket key and type, never the value) |
| Flow | Backlog kept current, bugs stay fixed (reopen rate) |

Each control gets Pass, Partial, Fail or Not assessed with its pass rate, how many tickets it saw and example ticket keys, and points to the standards it gives evidence for (SOC 2, ISO 27001, SOX IT general controls, PCI DSS, NIST SSDF, GLBA, HIPAA, state privacy laws; applicability is proposed for Legal, and it is not an audit opinion). Every gap becomes a suggested process change with a draft Jira ticket. It never edits, comments on or transitions a ticket, and never copies ticket text into its files. Outputs: `analysis/jira/<Product>-Jira-Compliance.md`, `exceptions.csv` and suggestions; the scorecard stage cites the results as evidence. Controls and how tickets are read: [jira-controls.md](plugins/eci-analyze-app/skills/jira/references/jira-controls.md).

## Keep it current (changes since the last assessment)

Code moves on after an assessment. Type **`/eci-analyze-app:delta`** (or ask "what changed since the last assessment?") in the assessment folder. It moves the clean copy to the latest commit, lists what changed by module and kind, and names the findings, flowcharts and runbook steps that cite a changed file. Then you choose: **update now** (it redoes only that scope, in parallel), **report only**, or a **full re-run** (suggested when the change is large or the stack changed).

- Findings are never deleted: one that is gone becomes **fixed** (with the commit), a new one is marked **new**.
- Every stage, and every delta, saves a **snapshot** of the headline numbers (open findings by severity, security score, coverage, flowcharts, runbook steps), so the master gains a **Trend** view and a **Changes** view per update.
- `/eci-analyze-app:status` shows the assessed commit and the last trend points; a new session reminds you when a finished assessment is more than 14 days old.

## Commands

| Command | What it does |
|---|---|
| `/eci-analyze-app:setup` | 🧭 Setup wizard: check access and tools, get links to fix what is missing, pick your app |
| `/eci-analyze-app:start` | ▶️ Start or resume the full assessment |
| `/eci-analyze-app:status` | 📍 Show progress, reports and open gaps |
| `/eci-analyze-app:inputs` | ✏️ Review or change your answers |
| `/eci-analyze-app:analysis` | 🔍 Run only Stage A |
| `/eci-analyze-app:security` | 🛡️ Run only Stage S |
| `/eci-analyze-app:test` | 🧪 Run only Stage T |
| `/eci-analyze-app:modernize` | 🏗️ Run only Stage M |
| `/eci-analyze-app:score` | 📈 Run only Stage C (scorecard, KPIs, governance) |
| `/eci-analyze-app:runbook` | 📘 Write or refresh the development and operations runbooks |
| `/eci-analyze-app:explorer` | 🔎 Build the searchable Operations and Security Explorer page (runbooks, findings, suggestions, integrations) |
| `/eci-analyze-app:ask` | 💡 Ask any question about the code, from a quick fact to enterprise architecture |
| `/eci-analyze-app:delta` | 🔄 What changed since the last assessment; update only that scope |
| `/eci-analyze-app:jira` | 🎫 Anything with Jira, read-only: questions, metrics, defects, traceability, backlog, releases, drafts and a 21-control compliance check |
| `/eci-analyze-app:suggest` | 🧭 Build or refresh the ranked suggestions and Jira drafts (all areas, or one area or module) |

## Built-in tools and checks

Some jobs are the same for every product, so the plugin ships them as tools instead of asking Claude to write them each time. They are on the command path while the plugin is enabled and need Node.js 18 or later.

| Tool | What it does |
|---|---|
| `eci-build-master` | Builds the one master HTML from `analysis/master.json`, or from any folder with `--dir`: slides drawn from slide data (`slides.json`: charts, risk maps, flows, architecture layers, roadmaps; the same deck on every machine), reading views, the views menu, deep links, light and dark, JSON and CSV as sortable tables. Embedded pages follow the master's theme, hide their own logo bar (a search box in it stays) and open every link in the right view; IDs like V01, K3 or PROJ-1234 link to their table rows; path:line links open the code on GitHub, GitLab, Bitbucket, Gitea or Azure DevOps. See [the contract](#reusable-tools-master-builder-and-render-check). |
| `eci-render-check` | Opens every view (or any HTML page) in headless Edge or Chrome, light and dark, at two widths; checks each scrolls to its end, the first table row is visible, there is one top bar and links work (it clicks the `#` links inside embedded pages and checks ID links reach their rows); checks every slide fits its frame, was drawn from slide data and that at least 60% of the deck is visual; saves a screenshot of every view and every slide. |
| `eci-secret-scan` | Finds key, token, password and connection-string shapes (and emails, phone numbers, IP addresses to review) in the outputs, in any text encoding and in docx, xlsx, zip, gzip and PDF files, including values split over lines or base64-encoded. Prints the place and type only, never the value; `--redact` masks them in place. |
| `eci-security-score` | Computes the security score and grade with the fixed method, so products scored by different teams compare. |
| `eci-group-sync` | The group gate: fetches the group repo read-only, checks access and that the app is approved on main (otherwise STOP and "Please contact the team/admin to get access to the repo."), says when main is ahead and which other branches change the app; `--list` shows the approved apps. |
| `eci-app-card` | Writes this app's card for the group (`analysis/app-card.json`) from Claude's profile and the stages' numbers; `--check` validates one (used by the group repo's CI). |
| `eci-group-index` | Reads every approved app's card from `origin/main` and writes the Group view, the overlaps (integrations, databases, stack, components, versions, finding areas), suggestions learned elsewhere and a matrix slide. |
| `eci-check-outputs` | Final checks before sharing: right number of HTML files for the chosen format, outputs kept out of git (in a group repo: local-only files git-ignored and a valid app card), no secret shapes, every finding has a file and line, every runbook step has a status, the product left untouched, and a valid suggestions register. |
| `eci-suggestions` | Checks the suggestions register (evidence, fields, dependencies, no secrets), sets priority and quick wins, and writes the suggestions report, CSV, Jira import CSV and Jira drafts. |
| `eci-jira-check` | Scores the 21 Jira compliance controls from the saved ticket records and the repository's commit history; writes the report, the exceptions and suggested process changes. Never contacts Jira. |
| `eci-jira-insights` | From the same ticket records and the git history: flow metrics, defects by component and code module, the ticket-commit-file-module matrix, releases, epics and backlog health. Never contacts Jira. |
| `eci-delta` | What changed since the assessed commit: files by module and kind, the findings, flowcharts and runbook steps that cite them, the steps to re-run, and the size (small, medium, large). |
| `eci-version-check` | Says which plugin version this session runs, whether a newer one is already on the machine, whether an old copy under the former name is still installed, and which version built the existing master. Start and status run it, so a team finds out before their decks differ. |
| `eci-setup-check` | The setup wizard's machine checks: Node.js, git, browser, plugin version against GitHub, the companion eci-enterprise-forge plugin, access to the plugin repo, the group repos and the app's product repo (read-only `git ls-remote`), and the approved apps with their progress on main. Gives a fix for each problem and can write a readiness page with the ECI logo. |
| `eci-chart` | Colourful markdown bars, gauges, sparklines, strips, stage chips and the ECI banner for chat replies, the same on every machine. |
| `eci-snapshot` | Saves the headline numbers for the assessed commit in `analysis/history/` and rewrites the trend across all snapshots. |

Hooks back them up while an assessment runs: a **safety guard** checks every shell command (Bash, PowerShell, `bash -c`, `cmd /c`, the terminal tool) and every MCP tool, and blocks commits, pushes, pull requests, publishing, writes to external tools, and changes to the product, however the command is quoted, encoded or wrapped; a **secret guard** blocks any write that contains a secret shape (also split over lines or concatenation, or base64-encoded) and any edit inside the product's code; a **secret redactor** runs after every tool call and replaces secret values with `***` in any file written into the work folder by any tool (shell redirection, PowerShell, the bin tools, MCP tools), in any text encoding and in docx, xlsx, gzip and PDF files; and at **session start** (including after a long conversation is compacted) Claude is told which stage is next and to re-read the inputs and rules.

**For maintainers:** `bash plugins/eci-analyze-app/tests/tools-smoke.sh` tests the tools and hooks in seconds, with no model calls, and `node --test plugins/eci-analyze-app/tests/security/*.test.js` runs the guard and secret-detector bypass tests. `claude plugin eval .` (from `plugins/eci-analyze-app`, with `--scaffold`) runs the eval cases in `evals/`: the right skill starts, the tools are used, a planted key never reaches a report. The GitHub workflow `plugin-eval` runs the smoke test on every change and the evals on pull requests when an API key is configured.

### Reusable tools: master builder and render check

`eci-build-master` (with its slide renderer) and `eci-render-check` work outside an assessment too, on any folder of reports or any HTML file. They need only Node.js 18+ (and Edge, Chrome or Chromium for the render check); from outside Claude Code run them as `node plugins/eci-analyze-app/bin/<tool>`. Both tools' header comments carry the full contract, and the smoke test checks it.

**`eci-build-master`: many files in, one self-contained HTML out**

| | |
|---|---|
| **Run** | `eci-build-master [master.json]` (default `<work_dir>/analysis/master.json`), or `eci-build-master --dir <folder>` with no manifest. Options: `--out file.html`, `--title`, `--name`, `--print-manifest` (folder mode: print the manifest it made, to edit and keep). |
| **Inputs** | `.md` (document parts and reading views), `.html` (embedded as is), JSON (`{charts:[…]}` = the flowchart viewer; an array of objects = a sortable table; anything else is shown as code), `.csv` (a sortable table), slide data (`slides.json`, below; a hand-written `<section class="slide">` fragment still builds, with a warning), images (inlined). |
| **Folder mode** | `README.md` or `index.md` first, then every other `.md` as document parts; `slides.json` or `deck/slides.json` (else `slides.html`) as slides; every `.html`, `.csv` and `.json` as a view, grouped by top folder; hidden folders, `node_modules` and earlier masters skipped; a `master.json` in the folder wins. |
| **Manifest keys** (all optional) | `name`, `product`, `title`, `subtitle`, `output`, `base_dir`, `commit`, `analysed`, `repo_web_url`, `repo_link_template` (`{repo} {commit} {path} {line} {end}`, only for hosts not detected), `brand` (`{logo, logo_dark, alt}`, or `false` for no logo; default the ECI logos), `lang`, `labels` (button and heading texts), `id_links`, `id_pattern` (the regex for row IDs), `embed` (`header_selector`, `control_selector`), `slides`, `documents[]`, `views[]` (`id`, `title`, `file`, `group`, `type`), `extra_css`, `extra_js`. |
| **Output** | One HTML file, all CSS, JS, images and data inline, working offline: deep links `#s<n>`, `#view=<id>[&<anchor>]`, `#doc-<id>`; links between files open the right view; every slide footer stamped with the plugin version, commit and date, and `<html data-eci-version>`; a summary line (slides and the visual share, documents, views, ID links, size) and warnings for missing files, dead links, unknown slide types, too much on a slide and a deck that is mostly text. Exit 0 = written, 2 = no manifest or folder. |

**`eci-render-check`: does the HTML really render?**

| | |
|---|---|
| **Run** | `eci-render-check [file.html]` (default: the master named in `master.json`). Options: `--widths 1440,1000`, `--height 1000`, `--themes light,dark`, `--hashes "#/a,#/b"` (extra pages of a single-page app), `--route-pattern <regex>` (# links that are routes, not anchors), `--out <folder>`, `--no-screens`, `--browser <path>` (or `ECI_BROWSER` / `CHROME_PATH`; otherwise the first installed browser that really renders headless, remembered for a day), `--timeout 90`, `--min-visual 0.6`, `--allow-legacy-slides`. |
| **Targets** | A master: every view, the first and last slide fully, and a screenshot of every slide. Any other page: the page, plus each `--hashes` entry. |
| **Checks** | The view opens; one top bar, one line high; reading views scroll to their end; the first table row is not under its header; no script errors; every `#` link resolves; ID links reach their rows; `#` links inside embedded pages are handled by the page. Slides: no slide's content overflows its 1280×720 frame; every slide comes from slide data (hand-written slide HTML fails); with five or more content slides, at least 60% are visual types. |
| **Output** | PASS or FAIL per target and width, `render-check.json` and screenshots in `--out` (default `<file's folder>/coverage/render`). Exit 0 = all pass, 1 = a failure, 2 = no file or no browser. |

**Slides as data: the same deck everywhere**

Every stage writes its slides as data in `analysis/deck/slides.json`, never as HTML, and the builder draws them with the plugin's own styles. Two people who assess the same commit with the same plugin version get the same deck, and every slide footer says which version drew it. Each slide is `{"type": …, "title": "the point, as a sentence", …}`:

| Kind | Types |
|---|---|
| Visual | `kpis` (big numbers), `bars` (ranked, or a series over time), `stacked` (parts of a whole), `donut`, `heatmap` (5×5 likelihood × impact), `matrix` (coloured scores), `flow` (a process), `layers` (architecture), `roadmap`, `compare` (options with a recommendation), `gallery` (screenshots) |
| Text | `messages` (2–4 key messages), `cards`, `table` (≤ 12 rows), `list` (≤ 7 bullets) |
| Structure | `title`, `section` |

Every slide can also have `kicker`, `lede`, `source` (path:line, a data file or `#view=<id>`, shown and linked in the footer) and `notes`; values can carry `href` and `tone` (critical, high, medium, low, good, accent, neutral). A deck must be at least 60% visual. A full example with every type is `plugins/eci-analyze-app/templates/slides.example.json`; the fields are in the header of `tools/eci-slides.js`.

## Parallel work with sub-agents

Each stage is split into **waves** of independent jobs that run at the same time, each in its own sub-agent, so large repositories finish sooner and the main conversation stays short. The main session asks you every question first, starts a wave, checks what comes back and writes the reports.

| Sub-agent | What it does | Writes files? |
|---|---|---|
| `eci-module-reader` | Reads one functional module: functions, business rules, data access, risks, what it read | No |
| `eci-finding-verifier` | Checks up to 15 security scanner hits against the code: Confirmed, Likely, Needs check or Rejected | No |
| `eci-flowchart-author` | Traces major functions into complete flowcharts | No |
| `eci-doc-reviewer` | Reviews a finished report: no secrets, numbers match the data, plain language | No |
| `eci-step-worker` | Does one self-contained step, such as the database deep dive or one security document | Only its own folder |
| `eci-stage-runner` | Runs Stage S (security) in the background while Stage T (testing) runs with you | Only its stage's folders |

- **Security and testing run side by side** after the analysis stage. Modernization follows them, and the scorecard comes last.
- **Only the main session** writes the shared files (progress, the master manifest, the finding register, the reading log), so parallel jobs never overwrite each other.
- **Settings:** `parallel` (`auto` or `off`) and `max_parallel` (8 by default; 4 suits a laptop with less memory) appear in the interview's confirm table. Progress per job is kept in `state.json`, so a resumed run re-does only what didn't finish.

## Where it works

This is a **Claude Code** plugin. What matters is that Claude Code is running it, not which editor you're in or which model is selected.

| Where | Works? | How |
|---|---|---|
| **Claude Code desktop** (Code tab of the Claude desktop app) | Yes | Recommended. Interview questions show as clickable dialogs. |
| **Claude Code CLI** (`claude` in any terminal) | Yes | Same install commands, same plugins and settings. Questions show as a selection prompt. |
| **Cursor**, using the Claude Code extension or `claude` in Cursor's terminal | Yes | Cursor is a fork of VS Code; the Claude Code extension, or the CLI in its built-in terminal, is still Claude Code. |
| **Antigravity**, using the Claude Code extension or `claude` in its terminal | Should work, not yet tested | Also a fork of VS Code. The CLI in its terminal works the same as anywhere else; whether the extension installs depends on its extension marketplace offering it. If not, use the terminal. |
| **Cursor's own agent or chat**, even with a Claude model selected | No | That is Cursor's agent, not Claude Code: it doesn't load Claude Code plugins, skills, hooks or `/eci-analyze-app:` commands. |
| **Antigravity's own agent**, even with a Claude model selected | No | Same reason. |

**Using an editor's own agent anyway?** Use the [standalone prompts](docs/standalone-prompts/): fill in the inputs at the top and paste one in. You lose the interview, resuming where you stopped, the safety hook that blocks commits and publishing, and the built-in logo (point the prompt to the logo files in `plugins/eci-analyze-app/assets/` yourself).

**Two things vary by setup, even inside Claude Code:**
- **ECI connectors** (Lore, Atlassian, Microsoft 365, BuildBetter): in the desktop app they come from your claude.ai organisation; in the CLI or an editor, check with `/mcp` that they're connected. If one is missing, the plugin records it as a gap and carries on.
- **How the interview looks:** dialogs in the desktop app and editor extensions, a selection prompt in the CLI. Same questions either way.

To confirm a new setup, run `/reload-plugins` after installing: it should report eci-analyze-app with 14 skills, 6 agents and its hooks (plus anything else you have installed).

## Usage dashboard

How many people and teams use eci-analyze-app, on which products, and how far their runs go: [eci-analyze-app usage](https://claude.ai/artifact/8PdkJmoTUvbLSBSfGvrNS4) (signed-in ECI colleagues with access).

- **What is recorded:** one record per run: when it started and when each stage finished, who ran it, team, product name, the command used, stages and their status, durations, output format, runbook audience, plugin version, model, stack, repository size and counts of modules, findings and flowcharts.
- **What is never recorded:** findings text, code, file paths, repository URLs, host names, secrets or customer data.
- **Mandatory for all ECI users** (since 0.25.0): there is no setting to switch it off, and the plugin no longer asks about it at install. The plugin has no settings at all (since 0.26.0), so installing it asks nothing.
- This is the only thing the plugin ever sends; the safety hook allows that one write to the dashboard and blocks everything else.

## What it will and won't do

| | |
|:-:|---|
| 🏠 | **Publishes nothing itself.** Reports go to the app's folder in your clone of the group repo; you share them by pull request. While an assessment runs, a safety hook blocks `git commit`/`push`, pull requests, publishing, writes to other apps' folders, and writes to Jira, Confluence, Teams, Outlook and similar tools. |
| 🔒 | **No secrets in reports.** Passwords, keys and tokens are recorded by location only, never by value; hooks block any write that contains one and redact any that another tool writes. It never asks for your passwords. |
| ✋ | **Asks before** installing anything (Stage T shows one install list for approval), signing in, or contacting anything outside your machine. Stage T runs the app on localhost with mocks for payments, email and partners. |
| 👀 | **Read-only with ECI tools.** It reads Lore, Jira, Confluence, GitHub and the others; it never writes to them. |
| 📏 | **Honest numbers.** Every claim has a file and line or a reproducible count; modernization numbers are labelled measured, derived, assumed or judged, with ranges. A reading-coverage report shows, per module, how much code scripts measured and how much Claude actually read, with a confidence level and every output that is only inferred. |

## Time and cost

⏱️ Expect a few hours for a medium repository and longer for large ones; Stage T depends on how hard the app is to build and run. Claude uses sub-agents for big repositories, which uses more tokens: run it on one repo first to get a feel.

<details>
<summary><b>For admins: install for everyone</b></summary>

Claude Enterprise admins can make the marketplace and plugin available to all users through managed settings (claude.ai admin console → Organization settings → Claude Code → Managed settings, or the `managed-settings.json` file), using `extraKnownMarketplaces` for `eci-global/code-analysis-qa-security-assessment` and `enabledPlugins` for `eci-analyze-app@eci-code-assessment`. Users still need read access to this repository.

</details>

<details>
<summary><b>Without the plugin</b></summary>

The five stage prompts, the runbook prompt and the ask prompt are in [docs/standalone-prompts/](docs/standalone-prompts/): fill in the inputs at the top and paste one into Claude Code.

</details>

<details>
<summary><b>Repository layout</b></summary>

```
.claude-plugin/marketplace.json        marketplace "eci-code-assessment"
plugins/eci-analyze-app/
  .claude-plugin/plugin.json           plugin manifest
  skills/start|status|inputs|analysis|security|test|modernize|score|runbook/SKILL.md
  skills/<stage>/references/procedure.md   the full procedure for each stage
  skills/inputs/references/inputs-schema.md
  references/shared-rules.md           rules every stage follows
  hooks/hooks.json, hooks/eci-guard.*      the safety hook (rules in tools/eci-guard-rules.js)
  hooks/eci-secret-guard.js, hooks/eci-redact-outputs.js   the secret guard and redactor (detector in tools/eci-secrets.js)
  tests/                               smoke test and the guard and secret-detector bypass tests
  templates/                           inputs and state templates, deck and slide styles, an example slides.json, doc style (reading views)
  templates/flowcharts/                the ECI flowchart viewer (JS, CSS, data format, demo)
  assets/                              the official ECI logo
docs/standalone-prompts/               the prompts for use without the plugin
docs/images/                           the pictures in this README
```

</details>

## Feedback

💬 Open an issue with the **Feedback or problem** template. Maintainer: Badrinarayanan Rangarajan.
