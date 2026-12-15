# Jira compliance controls

A fixed list of controls, so every product's Jira is checked the same way. Jira is **read only**: the check reads tickets and their history, and never creates, edits, comments on, transitions or deletes anything (shared rule 2). Every gap becomes a suggestion (shared rule 21).

Standards in the last column are where a control usually gives evidence. Whether a framework applies to the product is **proposed** for Legal and Compliance to confirm, as in Stage C; this is not legal advice and not an audit opinion.

## 1. The ticket record

Read tickets with the Jira connector's read-only search (JQL), with their change history. For each ticket, write one record into `analysis/jira/tickets.json`. **Never copy ticket text** into it: record only the fields below. Text fields are reduced to booleans and types by reading them.

```json
{ "meta": { "projects": ["ABC"], "jql": "project in (ABC) AND updated >= -90d ORDER BY updated DESC",
            "days": 90, "total_found": 812, "fetched": 500, "sampled": true, "fetched_at": "2026-12-15T10:00:00Z",
            "text_read": 120 },
  "tickets": [
    { "key": "ABC-123", "type": "Bug", "status": "Done", "status_category": "Done", "priority": "High",
      "created": "2026-10-01", "updated": "2026-11-02", "resolved": "2026-10-20", "resolution": "Fixed",
      "labels": ["security"], "components": ["Billing"], "fix_versions": ["26.4"], "assignee": true,
      "security_level": false, "severity": "High", "statuses_seen": ["To Do", "In Progress", "Code Review", "QA", "Done"],
      "reopened": 0, "description_len": 640, "ac": null, "repro": true,
      "sensitive": [{ "field": "description", "type": "password" }], "attachments_flagged": 0, "commits": 2 } ] }
```

| Field | How to fill it |
|---|---|
| `status_category` | Jira's category: `To Do`, `In Progress` or `Done`. |
| `statuses_seen` | Every status the ticket passed through, from the change history, oldest first. |
| `reopened` | How many times it went from a Done status back to an open one. |
| `description_len` | Characters in the description (0 if empty). |
| `ac` | Stories and Tasks: `true` if the description or an acceptance-criteria field has testable acceptance criteria, `false` if not, `null` if not read. |
| `repro` | Bugs: `true` if it has steps to reproduce and expected vs actual result, `false` if not, `null` if not read. |
| `sensitive` | Each secret or personal-data value seen in summary, description or comments: field and type only (`password`, `api-key`, `token`, `connection-string`, `private-key`, `card-number`, `ssn`, `customer-email`, `phone`, `address`, `health`). Never the value. Empty array if none; `null` if not read. |
| `attachments_flagged` | Attachments whose names suggest logs, dumps, database backups or data exports (`.log`, `.bak`, `.sql`, `.csv`, `.dmp`, `dump`, `export`). |
| `commits` | Linked commits from the development panel if the connector shows it; otherwise leave it out and the tool counts commits in the repository that mention the key. |
| `epic` | Optional: the parent epic's key. Used by `eci-jira-insights` for epic progress. |
| `transitions` | Optional: `[{ "to": "<status>", "at": "<date or time>" }]` from the change history, oldest first. Used for cycle time (first move to an in-progress status until resolved). Status names only, never comments. |

**Sampling:** take every ticket updated in the window up to `jira.max_tickets` (default 500), newest first; read the text of at most `jira.text_sample` of them (default 150: every security-labelled ticket and every Bug first, then a spread of the rest), and leave `ac`, `repro` and `sensitive` as `null` for the others. Record the counts in `meta`. The report always says how many tickets each control saw.

## 2. The controls

Pass rate = tickets that meet the control ÷ tickets it applies to (and that have the data). **Pass** ≥ 95%, **Partial** ≥ 80%, **Fail** below 80%. Controls marked *zero tolerance* pass only with no exceptions. **Not assessed** when no ticket has the data.

| Id | Control | Applies to | Meets it when | Usually evidence for |
|---|---|---|---|---|
| J01 | Clear description | All | `description_len` ≥ 30 | Process quality |
| J02 | Acceptance criteria | Story, Task | `ac` is true | SOC 2 CC8.1 (authorised, designed changes); NIST SSDF PW.1 |
| J03 | Reproducible bugs | Bug | `repro` is true | Quality; ISO 9001-style defect handling |
| J04 | Priority set | All | priority set; also flags when one value covers more than 80% of tickets (priority not really used) | Process quality |
| J05 | Component or module | All, when the project uses components | at least one component | Traceability |
| J06 | Owner while in progress | In Progress or Done | `assignee` true | SOC 2 CC1.3 (responsibility) |
| J07 | Release recorded | Done Bug, Story, Task | at least one fix version | Release traceability; SOX ITGC change management |
| J08 | Commits reference a ticket | Commits in the window (repository) | the commit message names a key of the projects | SOC 2 CC8.1; ISO 27001 A.8.32; SOX ITGC; PCI DSS 6.5.1; NIST SSDF PS.3 |
| J09 | Done work has linked code | Done Bug, Story, Task | `commits` > 0, or a commit in the repository names the key | SOC 2 CC8.1; traceability |
| J10 | Reviewed or approved before done | Done Bug, Story, Task | `statuses_seen` includes an approval status (`jira.approval_statuses`) before Done | SOC 2 CC8.1; SOX ITGC; PCI DSS 6.5.1 |
| J11 | Tested before done | Done Bug, Story, Task | `statuses_seen` includes a test status (`jira.test_statuses`) before Done | SOC 2 CC8.1; NIST SSDF PW.8 |
| J12 | Resolution recorded | Done | `resolution` set | Process quality |
| J13 | Security issues classified | Tickets that look like security work (security label, security level, or "vulnerab", "CVE", "XSS", "injection" in the summary as read) | security label or security level set | NIST SSDF RV.1; CISA Secure by Design |
| J14 | Security fixes within the deadline | Resolved security tickets | days from created to resolved ≤ the deadline for its severity or priority (`jira.sla_days`: Critical 15, High 30, Medium 90, Low 180 by default) | NIST SSDF RV.2; PCI DSS 6.3.3; customer contracts |
| J15 | No security work past its deadline | Open security tickets | age ≤ the deadline for its severity | NIST SSDF RV.2 |
| J16 | Security tickets restricted | Security tickets, when the project has security levels | `security_level` true | SOC 2 CC6.1 |
| J17 | No secrets in tickets *(zero tolerance)* | Tickets with text read | no `sensitive` entry of a secret type | SOC 2 CC6.1; NIST SSDF PS.1; GLBA Safeguards Rule |
| J18 | No personal or customer data in tickets *(zero tolerance)* | Tickets with text read | no `sensitive` entry of a personal-data type | GLBA; HIPAA (if PHI); state privacy laws (proposed) |
| J19 | No data dumps attached | All | `attachments_flagged` is 0 | Data protection |
| J20 | Backlog kept current | Open tickets | updated in the last 180 days (`jira.stale_days`) | Process quality |
| J21 | Bugs stay fixed | Done Bugs | `reopened` is 0 (reports the reopen rate) | Quality; DORA change failure rate |

## 3. After the check

- Spot-check three exceptions per failed control against Jira before reporting them.
- Each failed or partial control becomes a suggestion (area `PROC`; `SEC` for J13–J16; `DATA` for J17–J19) with the counts and up to ten ticket keys as evidence, a suggested process change (a required field, a workflow status, a template, a commit-message hook, an automation rule, a clean-up of the listed tickets), effort, and a draft Jira ticket for the team. For J17 and J18 the suggestion is to remove or restrict the content and rotate any exposed secret; the plugin never edits the tickets.
- Name the team's own conventions when they differ (for example approval recorded in pull requests, not Jira): record the control as **Not assessed in Jira** with where the evidence lives, rather than Fail.
