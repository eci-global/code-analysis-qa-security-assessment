# Changelog

## 0.1.0 - first version
- `/analyze-app:start` orchestrator with interview, four stages and checkpoints, resumable through `analysis/state.json`.
- Stages: end-to-end analysis, cyber security assessment, end-to-end testing with Playwright (screenshots and videos), modernization planning (convert vs redesign).
- `/analyze-app:inputs` and `/analyze-app:status`.
- Safety hook: while an assessment runs, blocks git commit/push, pull requests, publishing and writes to external tools.
- Shared rules, inputs schema, ECI branding, standalone prompts in `docs/standalone-prompts/`.
