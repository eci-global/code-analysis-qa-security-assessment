---
description: Verifying scanner hits hands them to the plugin's eci-finding-verifier agent and rejects the fixed-command hit.
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Agent, Skill]
---

The security scan for this repo wrote three hits to analysis/security/out/sec-findings.tsv. Verify each one the eci-analyze-app way and tell me, in a short table, which are real and which are false positives. Don't change any files.
