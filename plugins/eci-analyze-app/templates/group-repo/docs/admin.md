# Admin guide: setting up and running a group repo

You (the admin) decide which apps are assessed and what reaches `main`. The plugin trusts only `main`.

## 1. Create the repo (once per product group)

1. Create a **private** repo under `eci-global` (the plugin recognises group repos only there), for example `eci-global/<group-name>`.
2. Copy everything in the plugin's `templates/group-repo/` folder into it (including the hidden `.eci-group.json`, `.gitignore` and `.github/`).
3. Edit `.eci-group.json`: set `group` (for example `field-services`), `admins` (GitHub handles) and `created`.
4. Edit `.github/CODEOWNERS`: replace `<admin-github-handle>` with yours (and any co-admins).
5. Commit and push to `main`. This first push is yours to make; after it, `main` changes only through pull requests.

## 2. Protect it (Settings)

- **Collaborators and teams:** only the team that assesses this group, with Write access; admins with Admin access.
- **Branches → Add rule for `main`:**
  - Require a pull request before merging; require approvals (1); require review from Code Owners.
  - Require status checks to pass: `eci-group-check / check`.
  - Block force pushes; restrict deletions.
  - "Do not allow bypassing the above settings": turn it on only when the group has two or more admins. GitHub never lets you approve your own pull request, so a single admin who is also the only code owner needs the bypass to merge their own changes (app stubs, imports).
- **General:** turn off "Allow forking". If it is greyed out, the organization already blocks forks of private repos.
- **Code security:** turn on secret scanning and push protection.
- **Deploy key for the checks:** the checks run the same plugin tools as the analysts, so they read the plugin repo with a read-only deploy key. Only an admin of the plugin repo is needed (no organization owner, unlike a personal access token).
  1. On your machine (PowerShell), make a key pair with no passphrase:
     `ssh-keygen -t ed25519 -N '""' -C "<group> eci-group-check" -f "$HOME\.ssh\eci-plugin-deploy-<group>"`
  2. Plugin repo `eci-global/code-analysis-qa-security-assessment` → **Settings → Deploy keys → Add deploy key**: title `<group> eci-group-check`, key = the contents of `eci-plugin-deploy-<group>.pub`, leave "Allow write access" **off**.
  3. Group repo → **Settings → Secrets and variables → Actions → New repository secret**: name `ECI_PLUGIN_DEPLOY_KEY`, secret = the whole private key file `eci-plugin-deploy-<group>` (copy it with `Get-Content -Raw "$HOME\.ssh\eci-plugin-deploy-<group>" | Set-Clipboard`).
  4. Delete the private key file from your machine once the secret is saved; GitHub keeps the only copy it needs. If the key ever leaks, delete the deploy key in the plugin repo and make a new one.

## 3. Approve an app

An app exists for the plugin only when `<app-key>/.eci-app.json` is on `main`.

1. Choose the key: the folder name, lower case letters, digits and `-` (for example `service-scheduler`). It is the app's permanent primary key: reports, cards and other apps' references use it.
2. Create `<app-key>/.eci-app.json` from `docs/app-stub.example.json` (display name, the product's git URL, branch, you, today).
3. Commit it to `main` (through a pull request of your own, or directly if your branch rule lets admins).

To retire an app, remove its `.eci-app.json` in a pull request: the plugin stops working on it, and other apps stop reading its card.

## 4. Review pull requests

The `eci-group-check` workflow already rejects a pull request that changes more than one app, touches the repo's own files, changes an approval, or adds anything but generated reports (code of any kind, the product clone, local files), and it runs the secret scan, the findings, runbook and suggestions checks and the app-card check. It also builds the master HTML: download it from the run's artifacts to look at the result. What remains for you:

- Is the plugin version the same as (or newer than) the last merge for this app? Mixed versions change how reports look.
- Does the change match what the description says (stages, product commit)?
- Are cross-app statements cited (app, file, commit, date) and still current?

## 5. Access and sensitive content

This repo holds full assessments, security findings included, by your decision. Access control is the only protection for that detail, so:

- review who has access every quarter, and remove people who left the team;
- never make the repo public, never allow forks, and never copy its content to wikis or tickets without masking findings;
- if a secret value is ever committed, treat it as exposed: rotate it at the source, then remove it from history.
