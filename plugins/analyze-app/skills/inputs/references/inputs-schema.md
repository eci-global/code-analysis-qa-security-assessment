# Assessment inputs: what each one is, how to fill it

Each input lists: the stages that need it (A = analysis, S = security, T = testing, M = modernization), how to **detect** it before asking, the **question** to ask if detection fails, and the **default**.

Never ask for passwords, keys or tokens. Never store one in `inputs.yaml`.

## Common (needed before any stage)

| Key | Stages | Detect first | Ask (if not detected) | Default |
|---|---|---|---|---|
| `product_name` | A S T M | Repo name, README title, Lore `product_catalog` / `product_context` | "What short name should the reports use for this product? (used in file names)" | Repo name |
| `app_name` | A S T M | Same as product_name | "What display name should appear next to the ECI logo on every report?" | product_name |
| `repo_url` | A S T M | `git remote get-url origin` in the current folder, or a URL the user pasted | "Which repository should I analyse? Paste the Azure DevOps or GitHub clone URL." | none: required |
| `repo_web_url` | A S | Derive from repo_url (strip `.git`; for Azure DevOps keep `/_git/<repo>`) | — | derived |
| `branch` | A S T M | `git symbolic-ref refs/remotes/origin/HEAD`, or the remote's default branch | "Which branch? (usually the default branch)" | default branch |
| `work_dir` | A S T M | The current folder if it is empty or already holds `analysis/`; otherwise suggest a new sibling folder | "Where should I keep the clean copy and the reports? Pick a folder you own; it stays local." | `<current folder>/<product_name>-assessment` |
| `local_checkout` | A | The current folder if it is a git checkout of repo_url | — | `none` |
| `audience` | A S M | — | "Who will read the reports?" options: Engineering leadership and product owner / Security and SRE / Developers / Mixed | Engineering leadership and product owner |
| `lore_repo` | A S T M | Lore `list_repos` / `product_catalog` matching the repo name or URL | "Is this repo indexed in Lore under a different name?" | `find it` |
| `jira_projects` | A S T M | Lore `repo_jira`, or Jira project search by product name | "Which Jira project keys belong to this product? (comma separated)" | `find them` |
| `product_line` | A M | Lore `product_context`, Confluence space | "Which ECI division or product line is this?" | `unknown` |
| `eci_logo` | A S T M | `${CLAUDE_PLUGIN_ROOT}/assets/eci-logo.svg` (or `.png`) if it exists | "Where is the official ECI logo file (SVG or PNG from ECI brand assets)? I won't draw or download one." | plugin asset if present; otherwise required before the first report is built |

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
| `customers` | "How many customer companies (tenants) use it today, and how big are they?" | `unknown` |
| `users` | "Named and peak concurrent users today, by role if known?" | `unknown` |
| `volumes` | "Transactions per day, database sizes, documents, growth per year?" | `unknown` |
| `current_cost` | "Today's yearly run cost (hosting, licences, support, people)? Who can supply it if you don't know?" | `unknown` |
| `team` | "Who is available for the modernization (roles, skills, locations)?" | `unknown` |
| `constraints` | "Any fixed decisions? e.g. cloud provider, tenancy model, dates, budget, mandatory ECI standards" | `none` |
| `target_dates` | "Milestones leadership expects?" | `none` |

## Detected automatically during the run (never ask)

`commit` (pinned at Stage A), `commit_date`, `stack` (languages, frameworks, databases), `eci_tools_connected` (which ECI connectors answered), `plugin_version`.
