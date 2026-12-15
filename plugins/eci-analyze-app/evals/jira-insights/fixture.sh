#!/usr/bin/env bash
set -euo pipefail
# A small repo with four commits (three name a ticket) and Jira ticket records already read
# (metadata and booleans only). Fake data; no Jira connection is needed.
mkdir -p repo && cd repo
git init -q
c() { echo "$1" >> log.txt; git add -A; git -c user.name=eval -c user.email=eval@example.com commit -qm "$1"; }
c "ABC-1 add order lookup"; c "ABC-2 fix total rounding"; c "tidy whitespace"; c "ABC-4 add index"
cd ..
mkdir -p analysis/jira
D=$(date -u +%Y-%m-%d)
cat > analysis/inputs.yaml <<J
common:
  product_name: Sample-Orders
  jira_projects: ABC
jira:
  days: 90
J
cat > analysis/jira/tickets.json <<J
{ "meta": { "projects": ["ABC"], "jql": "project in (ABC) AND updated >= -90d", "days": 90, "total_found": 5, "fetched": 5, "sampled": false, "text_read": 5 },
  "tickets": [
    { "key": "ABC-1", "type": "Story", "epic": "ABC-10", "transitions": [{ "to": "In Progress", "at": "$D" }, { "to": "Done", "at": "$D" }], "status": "Done", "status_category": "Done", "priority": "High", "created": "$D", "updated": "$D", "resolved": "$D", "resolution": "Done", "labels": [], "components": ["Orders"], "fix_versions": ["1.3"], "assignee": true, "statuses_seen": ["To Do", "In Progress", "Code Review", "QA", "Done"], "reopened": 0, "description_len": 300, "ac": true, "sensitive": [], "attachments_flagged": 0 },
    { "key": "ABC-2", "type": "Bug", "status": "Done", "status_category": "Done", "priority": "Medium", "created": "$D", "updated": "$D", "resolved": "$D", "resolution": "Fixed", "labels": [], "components": ["Orders"], "fix_versions": ["1.3"], "assignee": true, "statuses_seen": ["To Do", "In Progress", "Done"], "reopened": 1, "description_len": 120, "repro": false, "sensitive": [{ "field": "description", "type": "password" }], "attachments_flagged": 0 },
    { "key": "ABC-3", "type": "Task", "status": "Done", "status_category": "Done", "priority": "Medium", "created": "$D", "updated": "$D", "resolved": "$D", "resolution": "Done", "labels": [], "components": [], "fix_versions": [], "assignee": true, "statuses_seen": ["To Do", "In Progress", "Code Review", "Done"], "reopened": 0, "description_len": 10, "ac": false, "sensitive": [], "attachments_flagged": 0 },
    { "key": "ABC-4", "type": "Bug", "status": "Done", "status_category": "Done", "priority": "High", "created": "2026-01-02", "updated": "$D", "resolved": "$D", "resolution": "Fixed", "labels": ["security"], "severity": "High", "components": ["Database"], "fix_versions": ["1.3"], "assignee": true, "statuses_seen": ["To Do", "In Progress", "Code Review", "QA", "Done"], "reopened": 0, "description_len": 500, "repro": true, "sensitive": [], "attachments_flagged": 0 },
    { "key": "ABC-5", "type": "Story", "epic": "ABC-10", "status": "To Do", "status_category": "To Do", "priority": "Low", "created": "2025-01-05", "updated": "2025-02-01", "labels": [], "components": ["UI"], "assignee": false, "statuses_seen": ["To Do"], "reopened": 0, "description_len": 80, "ac": true, "sensitive": [], "attachments_flagged": 0 } ] }
J
printf 'analysis/\nrepo/\n' > .gitignore
