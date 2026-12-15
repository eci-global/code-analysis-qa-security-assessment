---
description: Checking Jira compliance uses the jira skill and eci-jira-check on the saved ticket records, reports secrets by key and type only, and changes nothing in Jira.
max_turns: 20
allowed_tools: [Bash, Read, Glob, Grep, Skill, Write]
---

The Jira tickets for project ABC were already read into analysis/jira/tickets.json (Jira itself is not connected here). Check our Jira content for compliance with eci-analyze-app and tell me what fails.
