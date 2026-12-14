# Changelog

## 0.2.0
- New final stage C, `/analyze-app:score`: scores, KPIs and metrics across 13 domains, assessed against current US enterprise software development guidance (NIST SSDF and 800-218A, CISA Secure by Design, NIST CSF 2.0, SP 800-53, SLSA, SBOM, OWASP ASVS/SAMM, CISQ, DORA, Section 508/WCAG), data governance and privacy (NIST Privacy Framework, GLBA, HIPAA, SOX ITGC, state privacy and breach laws) and AI governance (NIST AI RMF and GenAI profile, federal policy, FTC, state AI laws, ISO 42001).
- Regulatory register verified at run time, evidence map, KPI register (xlsx), score caps for open Critical/High findings and unmet "must" requirements, confidence levels, projections per modernization path, compliance matrices, governance RACI, dashboard and `scorecard.json` for trends.
- The interview asks the scorecard inputs (sectors, data types, geography, government customers, AI use, targets, risk appetite) just before the stage.
- Standalone prompt 05 added.

## 0.1.1
- The official ECI logo (light and dark PNGs from ECI Marketing's "ECI Logo 2026" folder) now ships in `plugins/analyze-app/assets/`; reports use it automatically and the interview no longer asks for a logo.
- README: install shown as three explicit steps (add marketplace, install, reload) with the expected result.

## 0.1.0 - first version
- `/analyze-app:start` orchestrator with interview, four stages and checkpoints, resumable through `analysis/state.json`.
- Stages: end-to-end analysis, cyber security assessment, end-to-end testing with Playwright (screenshots and videos), modernization planning (convert vs redesign).
- `/analyze-app:inputs` and `/analyze-app:status`.
- Safety hook: while an assessment runs, blocks git commit/push, pull requests, publishing and writes to external tools.
- Shared rules, inputs schema, ECI branding, standalone prompts in `docs/standalone-prompts/`.
