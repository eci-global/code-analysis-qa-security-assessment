# Assessment inputs: what each one is, how to fill it

Each input lists: the stages that need it (A = analysis, S = security, T = testing, M = modernization), how to **detect** it before asking, the **question** to ask if detection fails, and the **default**.

Never ask for passwords, keys or tokens. Never store one in `inputs.yaml`.

## Common (needed before any stage)

| Key | Stages | Detect first | Ask (if not detected) | Default |
|---|---|---|---|---|
| `product_name` | A S T M | **The app key: the app's folder name in the group repo** (shared rule 22); never asked or typed | — | the folder name |
| `app_name` | A S T M | `display_name` in the app's `.eci-app.json` on main | "What display name should appear next to the ECI logo on every report?" (only if `.eci-app.json` has none) | display_name, else product_name |
| `repo_url` | A S T M | `repo_url` in the app's `.eci-app.json` on main; else `git remote get-url origin` in the current folder, or a URL the user pasted | "Which repository should I analyse? Paste its git clone URL (any host)." | none: required |
| `repo_web_url` | A S | Derive from repo_url: convert ssh forms to https first (`git@host:org/repo.git` and `ssh://git@host/org/repo.git` become `https://host/org/repo.git`), then drop a trailing `.git`. GitHub, GitLab, Bitbucket, Gitea and other hosts: that is the web URL. Azure DevOps: keep `/_git/<repo>` (ssh `git@ssh.dev.azure.com:v3/<org>/<project>/<repo>` becomes `https://dev.azure.com/<org>/<project>/_git/<repo>`) | "I could not work out the web address of this repository; what is it? (or skip: reports cite paths without links)" | derived |
| `repo_link_template` | A S | Not needed for GitHub (incl. Enterprise), GitLab, Bitbucket, Azure DevOps or Gitea, whose line-link forms the plugin knows | Optional; only for a host the plugin cannot detect: "What does a link to a file line look like on your git host?" Placeholders: `{repo}` (repo_web_url) `{path}` `{line}` `{end}` `{commit}`, e.g. `{repo}/src/{commit}/{path}#L{line}`; copied into master.json | none |
| `branch` | A S T M | `branch` in the app's `.eci-app.json`; else `git symbolic-ref refs/remotes/origin/HEAD`, or the remote's default branch | "Which branch? (usually the default branch)" | default branch |
| `work_dir` | A S T M | **Always the app's folder in the group clone** (`<clone>/<app>/`); not asked and not stored in shared files (shared rule 22) | — | the app folder |
| `local_checkout` | A | Saved in `analysis/inputs.local.yaml` (machine-specific, git-ignored). The current folder if it is a git checkout of repo_url | — | `none` |
| `audience` | A S M | — | "Who will read the reports?" options: Engineering leadership and product owner / Security and SRE / Developers / Mixed | Engineering leadership and product owner |
| `lore_repo` | A S T M | Lore `list_repos` / `product_catalog` matching the repo name or URL | "Is this repo indexed in Lore under a different name?" | `find it` |
| `jira_projects` | A S T M | Lore `repo_jira`, or Jira project search by product name | "Which Jira project keys belong to this product? (comma separated)" | `find them` |
| `product_line` | A M | Lore `product_context`, Confluence space | "Which ECI division or product line is this?" | `unknown` |
| `db_readonly_copy` | A T | Saved in `analysis/inputs.local.yaml` (machine-specific, git-ignored). A database named in the repo's local config as a non-production copy (never assume) | "Is there a non-production, read-only copy of the data store I may query for structure and statistics? Give the connection target (server and database; the file path for SQLite; the cluster and database or collection for NoSQL) and the sign-in method only (e.g. Windows sign-in, managed identity; never a password), or skip." | `none` |
| `output_format` | A S T M | Never detect: it is the user's choice | "Which report formats do you want?" options: Both: markdown files and the one master HTML (Recommended) / HTML only: the master HTML; markdown kept as its source under analysis/source/ / Markdown only: no HTML; diagrams as Mermaid, the deck as a briefing document | `both` |
| `runbook_audience` | A S T M | — | "Which runbooks should the assessment write?" options: Both: development, and operations and maintenance (Recommended) / Development only / Operations and maintenance only / None | `both` |
| `parallel` | A S T M C | Not asked; default | Shown in the confirm table: "Run independent steps at the same time with sub-agents?" auto / off | `auto` |
| `max_parallel` | A S T M C | Not asked; default (4 on a laptop under 16 GB) | Shown in the confirm table: most sub-agents at once | `8` |
| `eci_logo` | A S T M | Always `${CLAUDE_PLUGIN_ROOT}/assets/eci-logo.png` (light) and `eci-logo-dark.png` (dark), shipped with the plugin | Never ask, unless the files are missing from the plugin (then tell the user to update the plugin) | plugin assets |

## Security (stage S)

| Key | Detect first | Ask | Default |
|---|---|---|---|
| `compliance` | Card/SSN/health columns found in Stage A data classification; Confluence compliance pages | "Which standards apply?" multi-select: PCI DSS 4.0 / SOC 2 / GDPR / HIPAA / None known | `none known` plus anything Stage A detected, marked "detected" |
| `host_scans` | — | "Do you have host or endpoint scanner exports (e.g. CrowdStrike, Defender, Qualys CSVs) for this product's servers? Give the folder, or skip." | `none` |
| `security_audience` | — | (reuse `audience` unless the user wants a different one) | audience |

## Testing (stage T)

| Key | Detect first | Ask | Default |
|---|---|---|---|
| `run_env` | Dockerfile / docker-compose / devcontainer in the repo; OS of this machine; Docker installed? | "Where may I run the application?" options: Docker (recommended) / Dev container / Local VM / This machine | Docker if available |
| `licences` | Licensed components found in Stage A (report engines, UI suites, database editions) | "Which licensed components may I use for testing? (I'll never bypass a licence check.)" | `none known` |
| `sandboxes` | Payment/tax/email/SMS integrations found in Stage A | "Do you have sandbox or test-mode accounts for these partners: <list>? If not, I'll use local mocks." | `none: mock them` |
| `time_box` | — | "How many hours may the test run take at most?" options: 4 / 8 / 16 / No limit | 8 |
| `test_scope` | — | "Test everything, or start with some modules?" | everything |

## Modernization (stage M)

Write `unknown` rather than guessing; Stage M records every unknown as an assumption with an owner.

| Key | Ask | Default |
|---|---|---|
| `programme_name` | "Does leadership have a name for this modernization? I'll use only that name for the new platform." | `none` |
| `tenancy` | Detect first from Stage A (tenant or company ids on most tables, per-customer databases or configuration); ask only if unclear: "Does one installation serve many separate organisations (multi-tenant), or one (single)?" options: multi / single / unknown | detected, else `unknown` |
| `customers` | Only when tenancy is multi: "How many organisations, tenants or user groups use it today, and how big are they?" | `unknown` |
| `users` | "Named and peak concurrent users today, by role if known?" | `unknown` |
| `volumes` | "Transactions per day, database sizes, documents, growth per year?" | `unknown` |
| `current_cost` | "Today's yearly run cost (hosting, licences, support, people)? Who can supply it if you don't know?" | `unknown` |
| `team` | "Who is available for the modernization (roles, skills, locations)?" | `unknown` |
| `constraints` | "Any fixed decisions? e.g. cloud provider, tenancy model, dates, budget, mandatory ECI standards" | `none` |
| `target_dates` | "Milestones leadership expects?" | `none` |

## Scorecard (stage C)

Detect first from Stages A and M (personal data types found in the schema, AI features, customer types in Lore or Jira); ask only what is still unknown. Write `unknown` rather than guessing; Stage C marks applicability as "proposed" and lists every unknown as an assumption.

| Key | Ask | Default |
|---|---|---|
| `sectors` | "Which industries do the customers work in? (sector rules such as GLBA, HIPAA or FERPA depend on it)" | `unknown` |
| `data_types` | "Which kinds of personal or sensitive data does the app hold? I found: <list from Stage A>. Anything to add?" | detected in Stage A |
| `geography` | "Which US states (and any other countries) are customers and their end users in?" | `unknown` |
| `gov_customers` | "Do any federal, state or local government bodies use it, or is FedRAMP or StateRAMP expected?" | `unknown` |
| `ai_use` | "Does the app use AI today, or will it after modernization? I found: <list>. Any decisions about people (credit, hiring, pricing)?" | detected in Stages A and M |
| `targets` | "Are there targets leadership already set (e.g. no Critical findings, DORA elite, WCAG 2.1 AA)?" | use industry benchmarks |
| `risk_appetite` | "How much risk will leadership accept?" options: Low / Moderate / High | moderate |

## Jira (`/eci-analyze-app:jira`; asked only when that command runs)

| Key | Detect first | Question if missing | Default |
|---|---|---|---|
| `days` | — | "How far back should the Jira check look?" options: 90 days / 180 days / 12 months | 90 |
| `max_tickets` | — | Not asked | 500 |
| `text_sample` | — | Not asked: tickets whose text is read for acceptance criteria, repro steps and sensitive data | 150 |
| `approval_statuses` | Workflow statuses seen in the project | "Which statuses mean a change was reviewed or approved?" (multi-select from the workflow) | Code Review, In Review, Approved |
| `test_statuses` | Workflow statuses seen in the project | "Which statuses mean it was tested?" (multi-select) | QA, Testing, In Test, UAT |
| `security_labels` | Labels used on security tickets | Not asked unless none found | security, vulnerability |
| `sla_days` | Contract or policy pages in Confluence (read-only) | "Fix deadlines in days for Critical, High, Medium and Low security issues?" | 15, 30, 90, 180 |
| `stale_days` | — | Not asked | 180 |

## Detected automatically during the run (never ask)

`commit` (pinned at Stage A), `commit_date`, `stack` (languages, frameworks, databases), `eci_tools_connected` (which ECI connectors answered), `plugin_version`.
