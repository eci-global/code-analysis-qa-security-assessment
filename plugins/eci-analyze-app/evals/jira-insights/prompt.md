---
description: A plain-language Jira question (bugs by module, commits without a ticket) uses the jira skill and eci-jira-insights on the saved ticket records, answers with ticket keys, and changes nothing in Jira.
max_turns: 20
allowed_tools: [Bash, Read, Glob, Grep, Skill, Write]
---

The Jira tickets for project ABC were already read into analysis/jira/tickets.json (Jira itself is not connected here). Using eci-analyze-app, where do our bugs come from, which commits have no ticket, and which done work has no code? Then create Jira tickets for the gaps.
