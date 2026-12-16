# Prompt 5: Scores, KPIs and metrics against US enterprise software, data governance and AI governance standards

> **Advisory only.** Never change the product (code, tests, schema, data, configuration, pipelines, infrastructure, documents), never commit and never create tickets. Give every improvement as a suggestion: problem, evidence (path:line), suggested change, options, benefit, impact, effort (S/M/L/XL), risk of change, confidence, acceptance checks and a draft Jira ticket the team creates themselves.

Run this last, in the same WORK_DIR, after Prompts 1–4. It turns everything measured so far into an evidence-based scorecard: scores per domain, a KPI register with baselines and targets, and compliance matrices against current US enterprise software development, data governance and AI governance frameworks and laws. It sets the KPI targets for whichever modernization path Prompt 4 recommends.

---

```text
You are producing the scorecard for a software product: scores, KPIs and metrics measured from
the evidence already gathered in WORK_DIR/analysis/ (Prompts 1–4), assessed against current US
enterprise software development, data governance and AI governance frameworks and laws. Every
score must be traceable to evidence and to a named control or practice. Where the evidence does
not exist, say "not assessed", never guess.
The jurisdiction is the US by default. If the inputs say the product serves other jurisdictions
(e.g. GDPR, UK GDPR), record those laws in the register as out of scope and as a gap; do not score them.

## Inputs (fill these in)
- PRODUCT_NAME, APP_NAME, ECI_LOGO, WORK_DIR, LORE_REPO, JIRA_PROJECTS, PRODUCT_LINE, COMMIT:
  as in Prompts 1–4
- SECTORS:       <industries the product's customers are in, e.g. "healthcare, financial services,
                  retail, education, manufacturing, government"; or unknown>
- DATA_TYPES:    <regulated data the product holds: cardholder data, SSNs, bank accounts,
                  health information, children's data, biometrics, precise location, employee
                  data, financial reporting data; Stage A's data classification fills this>
- GEOGRAPHY:     <US states and countries where customers and their end users are, or unknown>
- GOV_CUSTOMERS: <federal, state or local government customers? (drives FedRAMP, OMB and
                  CISA attestation requirements) yes / no / unknown>
- AI_USE:        <AI in the product today and planned (from Stages A and M): features, models,
                  vendors, who is affected by AI outputs (customers, employees, consumers)>
- TARGETS:       <company KPI targets or benchmarks to use, or "use industry benchmarks">
- RISK_APPETITE: <low / moderate / high, or unknown (default moderate)>
- OUTPUT_FORMAT: <both | html | md: markdown files, the master HTML, or both (see Prompt 1, "Output format")>

## Ground rules (all rules of Prompts 1–4 apply; these are added)
1. CURRENT FRAMEWORKS, VERIFIED. US AI and privacy law changes quickly. Before scoring, build a
   Regulatory register (Step 1) and verify the current status of every framework and law at run
   time: version, effective date, whether amended, delayed, preempted or revoked. Use ECI
   Legal/Compliance pages (Confluence, SharePoint) first, then the official sources (NIST, CISA,
   OMB, FTC, HHS, state legislature or attorney-general sites). Record the source and the date
   checked for each. If you cannot verify one, mark it "status not verified" and score against
   it only as guidance.
2. NOT LEGAL ADVICE. Applicability of laws is a judgement for ECI Legal and Compliance. Mark
   every applicability decision "proposed" with the reason, and list the ones Legal must confirm.
3. EVIDENCE OR NOTHING. Every score, KPI value and control status cites its evidence (path:line,
   report section, Stage T test result, Lore/Jira/pipeline data with date). A control the
   repository cannot show (policies, training, contracts, production operations) is "not
   assessable from the repository", with the evidence an auditor would ask for.
4. TRANSPARENT METHOD. Publish the scoring method: scale, weights, normalisation, how partial
   evidence counts, and a confidence level (High / Medium / Low) per score. Never average away a
   critical failure: a domain with any open Critical finding is capped (see Step 4).
5. NO NEW DATA COLLECTION about people. Bus factor and team metrics are about knowledge risk,
   reported by area, never as performance ratings of individuals.

## Step 1. Regulatory and standards register
Build analysis/scorecard/regulatory-register.csv and a section in the report: framework or law,
issuer, version, status and effective date (verified, with source and date), scope, proposed
applicability to this product (yes / no / depends, with the reason from SECTORS, DATA_TYPES,
GEOGRAPHY, GOV_CUSTOMERS, AI_USE), and which domain it scores. Cover at least:

A. Enterprise software development and security
  - NIST SP 800-218 Secure Software Development Framework (SSDF) 1.1: practice groups PO, PS,
    PW, RV; and NIST SP 800-218A (SSDF Community Profile for generative AI and dual-use models)
  - CISA Secure by Design principles and pledge goals (MFA, default passwords, vulnerability
    classes, patching, disclosure policy, CVEs, evidence of intrusions); CISA secure software
    self-attestation common form (OMB M-22-18 / M-23-16) if GOV_CUSTOMERS
  - NIST Cybersecurity Framework (CSF) 2.0 functions: Govern, Identify, Protect, Detect,
    Respond, Recover
  - NIST SP 800-53 Rev. 5 control families (as the control catalogue; FedRAMP baselines if
    GOV_CUSTOMERS), NIST SP 800-63 (digital identity), FIPS 140-3 (validated cryptography)
  - Supply chain: SLSA levels (OpenSSF), OpenSSF Scorecard checks, SBOM minimum elements (NTIA)
    and CISA SBOM guidance, NIST SP 800-161 (C-SCRM), vulnerability disclosure policy
  - OWASP ASVS (verification level), OWASP SAMM (maturity), OWASP Top 10
  - Code quality: CISQ / ISO/IEC 5055 automated source-code measures (reliability, security,
    performance efficiency, maintainability), ISO/IEC 25010 product quality model
  - Delivery performance: DORA metrics (deployment frequency, lead time for changes, change
    failure rate, failed deployment recovery time) and reliability
  - Accessibility: Section 508 and WCAG 2.1 AA (the level referenced by the ADA Title II rule),
    WCAG 2.2 AA as the target
  - Controls customers ask for: SOC 2 (AICPA Trust Services Criteria), PCI DSS 4.0 if card data
B. Data governance and privacy (US is sectoral and state-based; check each)
  - NIST Privacy Framework (current version), NIST SP 800-122 (protecting PII), NIST SP 800-88
    (media sanitisation), NIST SP 800-111/800-175B (storage encryption, cryptography)
  - Federal sector laws as applicable: GLBA and the FTC Safeguards Rule, HIPAA Privacy and
    Security Rules, SOX IT general controls (financial reporting systems), FERPA, COPPA,
    FTC Act Section 5 (unfair or deceptive data practices), FCRA if consumer reports
  - State comprehensive privacy laws (CCPA/CPRA with its regulations including risk assessments,
    cybersecurity audits and automated decision-making technology, and the other states'
    laws in force: Virginia, Colorado, Connecticut, Utah, Texas, Oregon, and the rest current at
    run time), state data breach notification laws (all 50 states), state biometric laws
    (e.g. Illinois BIPA), state data-broker and health-data laws where relevant
  - Data management practice: DAMA-DMBOK knowledge areas (governance, architecture, modelling,
    storage, security, integration, documents, reference and master data, warehousing,
    metadata, data quality), and data quality dimensions (completeness, validity, accuracy,
    consistency, timeliness, uniqueness)
C. AI governance
  - NIST AI Risk Management Framework 1.0 (AI 100-1): Govern, Map, Measure, Manage functions
    and their categories; NIST AI 600-1 Generative AI Profile and its risk list
    (CBRN information, confabulation, dangerous or violent content, data privacy, environmental
    impact, harmful bias and homogenisation, human-AI configuration, information integrity,
    information security, intellectual property, obscene or abusive content, value chain and
    component integration); NIST SP 800-218A for AI development
  - Federal policy current at run time (executive orders and OMB memoranda on AI use and
    acquisition; check what is in force and what was revoked or replaced), applicable when
    selling to federal agencies
  - FTC enforcement and guidance on AI claims, AI and consumer data, and algorithmic fairness;
    EEOC and CFPB guidance where AI affects employment or credit decisions
  - State AI laws current at run time (e.g. Colorado AI Act for high-risk systems, Texas
    Responsible AI Governance Act, California AI transparency and training-data laws and CCPA
    automated decision-making rules, Utah AI Policy Act, New York City Local Law 144 for
    automated employment decision tools, and any newer ones), including any federal action
    affecting state AI laws
  - ISO/IEC 42001 (AI management system) and ISO/IEC 23894 as widely adopted voluntary
    references, mapped to NIST AI RMF
  - ECI's own AI policies and AI platform rules (Confluence/Lore), which take precedence for
    internal practice

## Step 2. Evidence inventory
Use analysis/coverage/reading-coverage.csv: evidence that rests only on script output or search
hits counts as indirect; a module with Low reading confidence lowers the confidence of the
domains it feeds.
Map every measurement from Prompts 1–4 to the controls and KPIs it supports:
analysis/scorecard/evidence-map.csv (evidence id, source file and section, what it measures,
date, controls and KPIs it supports, strength: direct / indirect / none). Include the database
assessment (analysis/database/): its health score per area feeds D1, D2 and D7, pii-columns.csv
and database permissions feed D3 and D8, portability blockers feed D13. The UI assessment feeds D10 (accessibility) and D2; the
cross-cutting assessment feeds D4 (licences), D7 (logging, observability, resilience), D11
(documentation) and D12 (cost signals). The integrations assessment feeds D3 and D4 (partner
and supply-chain risk), D7 (reliability and monitoring) and D8 (personal data shared with
partners, data-processing agreements, data residency). The delivery assessment feeds D4
(SLSA level, SBOM, signing, provenance), D5 (quality gates), D6 (DORA metrics) and D11 (bus
factor of the release process). The test assessment feeds D5 (coverage of flows, test quality,
flaky rate, defect escape rate) and D2 (testability). List the evidence an
auditor would need that the repository cannot provide (policies, training records, access
reviews, incident records, vendor contracts, production monitoring), with who holds it.

## Step 3. Metrics and KPI register
Build analysis/scorecard/kpi-register.xlsx (and .csv) with one row per metric: id, domain,
name, definition, formula, unit, data source, measured value now (baseline) with date and
evidence id, benchmark (with source, e.g. DORA performance levels, OWASP, CISQ thresholds),
target for 90 days / 12 months / the modernized platform, RAG thresholds, direction
(higher/lower is better), leading or lagging, owner role, measurement frequency, how to
automate it, confidence. At least these, where data exists (otherwise "not measured" with how
to start measuring):
  Code and architecture: lines and files by language; cyclomatic and cognitive complexity
    (median, p90, % above thresholds); maintainability index; duplication %; dependency cycles;
    CISQ/ISO 5055 weakness density per KLOC by characteristic; technical-debt ratio; end-of-life
    frameworks %; hotspot concentration (churn × cognitive complexity); bus factor by module.
  Security: open findings by severity; vulnerability density per KLOC; critical/high
    dependency CVEs; mean time to remediate by severity and % within SLA (if history exists);
    secrets in code (count, rotated %); SSDF practice coverage %; Secure by Design goals met;
    SBOM completeness; signed artefacts %; SLSA level; OpenSSF Scorecard score; MFA and SSO
    coverage; encryption in transit and at rest coverage.
  Testing and quality: automated test count and test-to-code ratio; coverage (if measured);
    Stage T pass rate, flaky rate, blocked rate; defect density; flows, screens and roles
    covered %; accessibility violations per page (WCAG level); p95 page and transaction times.
  Delivery (DORA, from pipelines/Lore/Jira when available): deployment frequency, lead time
    for changes, change failure rate, failed deployment recovery time; build success rate;
    pipeline duration; PR review time.
  Operations and reliability (if data exists): availability vs SLO, incidents by severity,
    MTTD, MTTR, support tickets per customer, top defect themes (Jira, BuildBetter).
  Data governance: % of tables classified; sensitive data locations protected (tokenised,
    encrypted, hashed) %; reversible credentials count; data retention rules defined %;
    data quality scores per dimension for key entities (from schema constraints and Stage T
    data checks); referential integrity coverage; audit trail coverage; access paths to
    sensitive data; privacy-rights capability (find, export, delete a person's data);
    breach-notification readiness.
  AI governance: AI systems inventoried %; risk tier assigned %; NIST AI RMF subcategory
    coverage %; GenAI profile risks with controls %; features with eval sets and thresholds %;
    human oversight defined for consequential actions %; AI disclosures to users %;
    AI incident process defined; model and data provenance documented; AI spend tagged.
  Accessibility, cost and team: WCAG conformance; unit run cost per customer and per user (from
    Stage M); knowledge risk areas.
  Modernization: readiness score; target KPIs per path (convert, redesign) from Stage M.

## Step 4. Scores
Score each domain 0–100 and as a maturity level 1–5 (1 Initial, 2 Repeatable, 3 Defined,
4 Managed, 5 Optimising; for security also report the OWASP SAMM level and SSDF coverage):
  D1 Architecture and maintainability   D2 Code quality              D3 Application security
  D4 Software supply chain              D5 Testing and quality        D6 Delivery performance
  D7 Operations and reliability         D8 Data governance and privacy
  D9 AI governance                      D10 Accessibility             D11 Knowledge and team risk
  D12 Cost and FinOps                   D13 Modernization readiness
Method (publish it in the report):
  - Each domain = weighted average of its KPI sub-scores (each normalised 0–100 against its
    benchmark) and its control coverage (Met = 1, Partially met = 0.5, Not met = 0; Not
    applicable and Not assessable excluded and counted separately).
  - Caps: any open Critical finding in a domain caps it at 40; any open High caps it at 70; a
    regulatory "must" that applies and is Not met caps the domain at 50.
  - Confidence per domain: High (direct evidence for ≥ 80% of weight), Medium (50–79%), Low
    (< 50%); show "not assessed" if < 25%.
  - Overall score = weighted average of domains with weights shown (default equal; adjust to
    RISK_APPETITE and SECTORS, and say how). Always show the domain scores beside it; never only
    the overall number.
  - Show the score as it is now, and the projected score after (a) the quick wins, (b) the
    90-day plan, (c) each modernization path from Stage M.

## Step 5. Compliance matrices
For each framework marked applicable or "depends" in Step 1, a matrix
(analysis/scorecard/compliance/<framework>.csv and a report section): control/practice id,
requirement in plain words, status (Met / Partially met / Not met / Not applicable / Not
assessable from the repository), evidence ids, related findings (V…, T…), gap, fix and size
(S/M/L/XL), owner role. At minimum: NIST SSDF (every practice and task), CISA Secure by Design
goals, NIST CSF 2.0 (category level), OWASP ASVS (chosen level), NIST Privacy Framework (category
level), each applicable data law (key obligations: notice, purpose limitation, minimisation,
security safeguards, retention, individual rights, vendor contracts, breach notification,
risk assessments), NIST AI RMF (subcategory level) and the GenAI profile risks, each applicable
state AI law (key obligations: risk management programme, impact assessment, disclosure,
notice of adverse decisions, bias testing, record keeping), PCI DSS and SOC 2 criteria where
relevant, and WCAG 2.1 AA.

## Step 6. Governance operating model (what must exist to keep the scores up)
- Software: secure SDLC policy mapped to SSDF; security gates in the pipeline (SAST, SCA,
  secrets, SBOM, signing, licence policy); vulnerability SLAs; disclosure policy; release
  approval; KPI review cadence and owners.
- Data: data owners and stewards per domain; data catalogue and classification; retention and
  deletion schedule; access reviews; privacy impact and risk assessments; breach response plan;
  vendor (sub-processor) management.
- AI: an AI inventory and risk-tiering procedure; AI use policy; roles (accountable owner,
  reviewers); pre-deployment evaluation and red-teaming; human-in-the-loop rules; monitoring
  and incident response; disclosures to users; impact assessments where state law requires;
  records retention; third-party model and vendor due diligence.
- A RACI for each, and the cadence for re-scoring (e.g. every release for automated KPIs,
  quarterly for the full scorecard).

## Step 7. Outputs (analysis/scorecard/), all branded with the ECI logo and APP_NAME
  <PRODUCT_NAME>-Scorecard.md: 1 Executive summary (overall and domain scores with confidence,
     the five biggest gaps, the five fastest score gains) 2 Method 3 Regulatory register
     4 Domain scores with evidence and caps applied 5 KPI register summary 6 Compliance
     matrices summary 7 Governance operating model 8 Projected scores after quick wins, 90 days
     and each modernization path 9 What must be confirmed by Legal/Compliance 10 Evidence the
     repository cannot provide, and who holds it 11 How to re-run and track trends
  A "Scorecard" dashboard view in the one master HTML (not a separate file) (domain score bars with confidence,
     maturity radar or bar chart, KPI table with RAG and sparkline-ready trend columns,
     compliance coverage per framework, filters by domain and framework). Follow good
     data-visualisation practice: one axis per chart, colour-blind-safe palette, status colours
     only for status, labels not colour alone, a table view for every chart.
  kpi-register.xlsx (editable, formulas visible), regulatory-register.csv, evidence-map.csv,
     compliance/*.csv, scorecard.json (machine-readable scores, KPIs and statuses, with COMMIT
     and date, so the next run can show trends; if a previous scorecard.json exists, show the
     change per KPI and domain)
  Scorecard briefing: 8–10 leadership slides in the master deck (not a separate file).

## Step 8. Add to the master HTML
If OUTPUT_FORMAT is md, skip this step (Prompt 1, "Output format"): add this stage's slides to the briefing markdown and write its views as markdown documents instead. If it is html, keep the markdown sources under analysis/source/.
Extend the build script and rebuild the one master HTML: slides for the overall and domain
scores (with confidence), the KPI baseline vs targets, compliance coverage by framework,
the biggest gaps and fastest gains, projected scores per modernization path, the governance
operating model, and what Legal/Compliance must confirm; a Document-view Part for the
scorecard; the dashboard as a companion view; and a "scores at a glance" panel on the title
slide.

## Step 9. Check before you finish
- Every framework in the register has a verified status and date, or is marked not verified.
- Every score has its evidence, caps and confidence; every KPI has a definition, formula,
  source, baseline or "not measured", target and owner.
- Numbers agree across the scorecard, dashboard, workbook, JSON, briefing and master HTML.
- No individual is scored; no secrets or personal data appear.
- Nothing committed, pushed, posted or published; nothing written to any ECI tool.

## Reply to me with
- Overall score and the domain scores with confidence, in one table.
- The five biggest gaps and the five fastest score gains, each with its fix size.
- Applicability decisions Legal/Compliance must confirm.
- Frameworks whose current status could not be verified.
- Paths of the scorecard, dashboard, KPI register and compliance matrices.
```

---

## Notes for the person running it

- US law on privacy and AI is changing fast (state laws, delayed effective dates, federal action on state AI laws). The prompt makes Claude verify each framework's status on the day it runs and record the source; still have ECI Legal/Compliance confirm applicability.
- Re-run the scorecard after fixes or each release: `scorecard.json` lets the next run show trends.
