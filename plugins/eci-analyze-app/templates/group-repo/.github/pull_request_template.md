## Analysis update

App folder: `<app>/` (one app per pull request)

- [ ] Ran with eci-analyze-app version: `x.y.z` (the same version as the last merge, or newer)
- [ ] Started from the latest `main` (eci-group-sync showed no newer commits for this app)
- [ ] For an existing analysis: ran `/eci-analyze-app:delta` (what changed since the assessed commit)
- [ ] `eci-check-outputs` passes (secret scan, findings with path:line, runbook steps, suggestions, app card)
- [ ] Rebuilt the master HTML (`eci-build-master`) and `eci-render-check` passed
- [ ] Only generated reports: md, html and their data and images; no code (the reports link to the product's source)
- [ ] No secret values: passwords, keys, tokens and connection strings are masked as `***`

### What changed
<!-- stages run or refreshed, product commit assessed, headline numbers that moved -->

### Notes for the reviewer
<!-- anything that needs the admin's judgement -->
