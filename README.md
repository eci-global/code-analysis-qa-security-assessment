# analyze-app: ECI application assessment for Claude Code

One command takes any application repository through a complete, repeatable assessment:

| Stage | What you get |
|---|---|
| **A. End-to-end analysis** | README and architecture (including how to install, run and test), functional modules, database, integrations, build and release, code metrics (cyclomatic and cognitive complexity, maintainability, coupling, hotspots, bus factor), a visual guide with a flowchart for every major function, current-state catalogs, and one master HTML deck |
| **S. Cyber security assessment** | Every security finding with evidence, traceability to security and engineering principles, risk register, single points of failure, static-keys inventory (no secret values), network view, fixes with T-shirt sizes |
| **T. End-to-end testing** | The app built and run locally with a seeded database and test logins, tested with Playwright; a report with screenshots of every screen, a video per test and a video of the whole test cycle |
| **M. Modernization** | Target enterprise architecture, capacity and sizing, infrastructure, platform, software stack, AI integration, cost model, effort to redesign vs effort to convert, and a recommendation |

Claude interviews you for the inputs, works out everything it can by itself (repo, branch, Lore, Jira, stack), and runs the stages one at a time, stopping after each for your OK. Everything stays on your machine: nothing is committed, pushed or published.

Works for any language and stack. Uses ECI tools when you have them connected: Lore, Jira and Confluence, GitHub Enterprise, Azure DevOps, BuildBetter, Microsoft 365.

## Install (once)

You need Claude Code: the **Code** tab in the Claude desktop app, or the `claude` CLI. You also need read access to this repository (sign in to GitHub on your machine first, e.g. `gh auth login`, because Claude Code can't prompt for a password when it fetches plugins).

Type these in the Code tab's message box (or the CLI). **Both steps are needed**: the first only adds the catalog, the second installs the plugin.

**Step 1: add the marketplace**

```
/plugin marketplace add eci-global/code-analysis-qa-security-assessment
```

**Step 2: install the plugin**

```
/plugin install analyze-app@eci-code-assessment
```

**Step 3: load it**

```
/reload-plugins
```

You should see `1 plugin · 7 skills · 1 hook` (counts of other plugins you have are added to these). If it says `0 plugins`, step 2 was skipped. Prefer menus? Type `/plugin`, open the marketplace **eci-code-assessment**, and install **analyze-app**.

**Update later:** `/plugin marketplace update eci-code-assessment`, then `/reload-plugins`.

The official ECI logo ships with the plugin (`plugins/analyze-app/assets/`), so every report is branded without you supplying anything.

## Use

1. Open a folder in Claude Code: an empty folder for the assessment, or your checkout of the repository.
2. Type **`/analyze-app:start`** (optionally followed by the repo URL).
3. Answer the questions (clickable options; about 2 minutes).
4. After each stage, read the summary and click **Continue**, **Stop here** or **Re-run**.
5. Open the master HTML it gives you at the end.

Close the app any time; type `/analyze-app:start` in the same folder to carry on where you stopped.

| Command | What it does |
|---|---|
| `/analyze-app:start` | Start or resume the full assessment |
| `/analyze-app:status` | Show progress, reports and open gaps |
| `/analyze-app:inputs` | Review or change your answers |
| `/analyze-app:analysis` | Run only Stage A |
| `/analyze-app:security` | Run only Stage S |
| `/analyze-app:test` | Run only Stage T |
| `/analyze-app:modernize` | Run only Stage M |

## What it will and won't do

- **Stays local.** Reports go to the work folder you choose. While an assessment runs there, a safety hook blocks `git commit`/`push`, pull requests, publishing, and writes to Jira, Confluence, Teams, Outlook and similar tools.
- **No secrets in reports.** Passwords, keys and tokens are recorded by location only, never by value. It never asks for your passwords.
- **Asks before** installing anything (Stage T shows one install list for approval), signing in, or contacting anything outside your machine. Stage T runs the app on localhost with mocks for payments, email and partners.
- **Read-only with ECI tools.** It reads Lore, Jira, Confluence, GitHub and the others; it never writes to them.
- **Honest numbers.** Every claim has a file and line or a reproducible count; modernization numbers are labelled measured, derived, assumed or judged, with ranges.

## Time and cost

Expect a few hours for a medium repository and longer for large ones; Stage T depends on how hard the app is to build and run. Claude uses sub-agents for big repositories, which uses more tokens: run it on one repo first to get a feel.

## For admins: install for everyone

Claude Enterprise admins can make the marketplace and plugin available to all users through managed settings (claude.ai admin console → Organization settings → Claude Code → Managed settings, or the `managed-settings.json` file), using `extraKnownMarketplaces` for `eci-global/code-analysis-qa-security-assessment` and `enabledPlugins` for `analyze-app@eci-code-assessment`. Users still need read access to this repository.

## Without the plugin

The four stage prompts are in [docs/standalone-prompts/](docs/standalone-prompts/): fill in the inputs at the top and paste one into Claude Code.

## Repository layout

```
.claude-plugin/marketplace.json        marketplace "eci-code-assessment"
plugins/analyze-app/
  .claude-plugin/plugin.json           plugin manifest
  skills/start|status|inputs|analysis|security|test|modernize/SKILL.md
  skills/<stage>/references/procedure.md   the full procedure for each stage
  skills/inputs/references/inputs-schema.md
  references/shared-rules.md           rules every stage follows
  hooks/hooks.json, hooks/guard.sh     the safety hook
  templates/                           inputs and state templates, deck style
  assets/                              the official ECI logo goes here
docs/standalone-prompts/               the prompts for use without the plugin
```

## Feedback

Open an issue with the **Feedback or problem** template. Maintainer: Badrinarayanan Rangarajan.
