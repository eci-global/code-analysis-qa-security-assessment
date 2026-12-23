# <group-name>: shared application assessments

This repo holds the eci-analyze-app assessments of the apps in one product group: one shared, approved copy per app instead of a private copy on each analyst's machine. Because the apps sit side by side, the plugin also reads what the other apps learned (their stack, integrations, findings, suggestions and lessons) and uses it in its advice.

## How it is organised

```
<group-repo>/
  .eci-group.json          the group's name and admins (set by the admin)
  <app-key>/               one folder per approved app; the folder name is the app's key
    .eci-app.json          the admin's approval: display name, product repo, who approved and when
    analysis/              the reports: master HTML, markdown, and their json, csv, xlsx and images (no code)
    repo/                  the product's code: local only, never committed
```

- **Only an admin adds an app** by committing `<app-key>/.eci-app.json` to `main`. The plugin refuses to work on any other app and says: "Please contact the team/admin to get access to the repo."
- **`main` changes only through pull requests** that an admin approves. Anyone on the team can open one.
- **One app per pull request.** The `eci-group-check` workflow enforces this, runs the secret scan and the analysis checks, and builds the master HTML as a downloadable artifact.
- **Reports only, never code.** An app folder holds the master HTML, the markdown reports and their supporting data and images. The product's code and every script, test or query the plugin generated stay on the analyst's machine; the reports link to the product's source on its git host. The `.gitignore` is an allow list that enforces this, and the pull-request check rejects anything else.

## Working on an app

1. Clone this repo once: `git clone https://github.com/eci-global/<group-repo>.git`
2. Open Claude Code in your app's folder (`<group-repo>/<app-key>/`) and create a branch first: `git switch -c <app-key>/<what-you-are-doing>`.
3. Run `/eci-analyze-app:start` (or any other command). Every command first checks with GitHub (`eci-group-sync`):
   - that you can read this repo, and that `<app-key>` is approved on `main`;
   - whether `main` has newer work for this app than your checkout (bring it in with `git pull` / `git merge origin/main` yourself);
   - whether someone else's branch is already changing this app.
4. When the plugin finishes, review `git diff`, commit, push your branch and open a pull request. The plugin never commits, pushes or opens pull requests itself.
5. The admin reviews and merges. From then on, every other app's assessment can learn from yours.

## Reading another app

Read, don't edit: while an assessment runs, the plugin's guard blocks writes outside your own app folder. The plugin reads the other apps' approved analyses from `origin/main` and summarises them in your master's **Group** view (`analysis/group/overlap.md`, rebuilt on every run).

## Sensitive content

This repo holds full assessments, security findings included. Access to the repo is the only thing that protects them: keep it private, give access only to the team, and never fork or copy it elsewhere. Secret values are never written (passwords, keys, tokens and connection strings appear as `***`), and the plugin and this repo's checks scan for them.
