# Questions you can ask eci-analyze-app

Open a folder with the code in Claude Code and type `/eci-analyze-app:ask` followed by your question, or just ask in plain words. The questions below are examples: change the names (the screen, table, service, module) to the ones in your application. Ask in your own words; you don't need to match these exactly.

**Depth** tells you roughly how long an answer takes and how much it reads:

| Depth | What you get | Typical time |
|---|---|---|
| **L1 Fact** | One fact, count or location, with the file and line | seconds to 2 min |
| **L2 Explain** | How something works end to end, often with a small diagram | 2 to 10 min |
| **L3 Assess** | A judgement on one area, feature or module, with evidence and suggested changes | 10 to 40 min |
| **L4 Enterprise** | A view across the whole system or its future, with options and ranges | 30 min or more; it asks before starting |

Every answer ends with how sure it is, what it did not read, and the next step if you want to go deeper (often a full stage such as security or modernization). If an assessment has already run in the folder, answers use its results first.

What it will not do for a question: change code (it suggests changes instead; see area 15), run or install the application (that is the testing stage, with your approval), or send anything outside your machine.

The method behind each kind of question is in the [question catalog](../plugins/eci-analyze-app/skills/ask/references/question-catalog.md).

---

## 1. Getting oriented

| Depth | Question |
|---|---|
| L1 | What does this application do, and who uses it? |
| L1 | Which languages, frameworks and versions does it use? |
| L1 | Which database does it use, and which version? |
| L1 | How big is the codebase: files, lines and projects? |
| L1 | Where does the application start (its entry points)? |
| L1 | Which third-party libraries does it depend on? |
| L1 | Which runtime version does it target, and is that version still supported? |
| L2 | How do I build, run and test it on my machine? |
| L2 | Give me a tour of the codebase for a new developer. |
| L2 | Which ten files should I read first to understand it? |
| L2 | What changed in the last three months, and where? |
| L2 | Who knows this code best? |
| L2 | What does the folder structure mean? |

## 2. Finding your way around the code

| Depth | Question |
|---|---|
| L1 | Where is login handled? |
| L1 | Where is the claim payout amount calculated? |
| L1 | Where is this error message defined? |
| L1 | Which code reads the setting `PaymentTimeout`? |
| L1 | Who calls this method or stored procedure? |
| L1 | What does this function call? |
| L1 | Where is this API endpoint implemented? |
| L2 | What happens, step by step, when a user books an appointment? |
| L2 | What does this class do, and why is it written this way? |
| L2 | Trace a request from the screen to the database and back. |
| L2 | How does the nightly inventory reorder work in the code? |
| L2 | How are background jobs scheduled and run? |
| L3 | Which code is dead or never called? |
| L3 | Which features look unused? |

## 3. Code quality and fundamentals

| Depth | Question |
|---|---|
| L1 | Which are the most complex methods? |
| L1 | Which files change most often? |
| L1 | Where are the biggest classes and methods? |
| L2 | How is error handling done across the code? |
| L2 | Is logging consistent? |
| L2 | Which design patterns does this code use? |
| L3 | Does the scheduling module follow SOLID principles? |
| L3 | How much duplicated code is there, and where? |
| L3 | How should I refactor this class safely? |
| L3 | Is this module well designed? What would you change? |
| L3 | Where are the code smells in this module? |
| L3 | Are naming and coding conventions consistent? |
| L3 | Which parts are hardest to change safely, and why? |
| L4 | How much technical debt is there, and what should we pay off first? |

## 4. Data and the database

| Depth | Question |
|---|---|
| L1 | How many tables, views and stored procedures are there? |
| L1 | Which tables hold personal data? |
| L1 | Which code reads or writes the Tickets table? |
| L1 | Which tables have no primary key? |
| L1 | Which foreign keys are missing an index? |
| L2 | Draw the data model for the bookings module. |
| L2 | Where does this field come from, and where does it go? |
| L2 | How is data changed by triggers? |
| L2 | How does the application connect to the database? |
| L3 | What is wrong with the database design? |
| L3 | Are the indexes and keys right for the main queries? |
| L3 | Which stored procedures or triggers are risky? |
| L3 | Where is personal or payment data stored? (names only, never values) |
| L3 | Is the database normalized? Where isn't it, and does it matter? |
| L4 | What would it take to move to another database engine, or to a managed cloud database? |

## 5. Screens and user interface

| Depth | Question |
|---|---|
| L1 | How many screens are there, and what are they? |
| L1 | Which screens use the Inventory table? |
| L1 | Which reports does the application produce? |
| L2 | How do I get to the new booking screen? |
| L2 | What happens behind the Save button on this screen? |
| L2 | Draw the navigation map of the application. |
| L3 | How much business logic is inside the screens? |
| L3 | Is this screen accessible (keyboard, labels, contrast)? |
| L3 | Which screens are the most complex? |
| L4 | What would it take to move this UI to the web or a modern framework? |

## 6. APIs and integrations

| Depth | Question |
|---|---|
| L1 | What APIs does the application expose? |
| L1 | Which external systems does it call? |
| L1 | Are there hidden integrations (file drops, email, database links (linked servers, DB links, FDW), scheduled jobs)? |
| L2 | How does the integration with the identity provider work? |
| L2 | What data do we send to partners, and how? |
| L2 | How are the APIs authenticated? |
| L3 | What breaks if the payment gateway is down or slow? |
| L3 | Do the integrations have timeouts, retries and fallbacks? |
| L3 | Is this endpoint properly secured? |
| L3 | Which integration is the riskiest, and why? |
| L4 | How should integrations look in the future (API gateway, events, integration platform)? |

## 7. Security

| Depth | Question |
|---|---|
| L1 | Where are passwords, keys and connection strings kept? (locations only) |
| L1 | Which libraries have known vulnerabilities? |
| L1 | Is any secret committed in the repository? |
| L2 | How do login, sessions and passwords work? |
| L2 | How are permissions and roles checked? |
| L2 | How is sensitive data encrypted, at rest and in transit? |
| L3 | Is this application open to SQL injection? |
| L3 | Is it open to cross-site scripting or command injection? |
| L3 | Is this scanner finding real or a false positive? |
| L3 | Threat-model the file upload feature. |
| L3 | What is the security score, and what would raise it fastest? |
| L3 | Is user input validated on this screen or endpoint? |
| L4 | How secure is the whole application, and what do we fix first? |

## 8. Testing and quality

| Depth | Question |
|---|---|
| L1 | What tests exist, and which frameworks do they use? |
| L1 | How many unit, integration and UI tests are there? |
| L2 | How would I test this change? |
| L2 | How do I run the tests? |
| L2 | What test data do the tests use? |
| L3 | Which critical paths have no tests? |
| L3 | Which tests are flaky or weak? |
| L3 | How testable is this module, and what makes it hard? |
| L3 | Which business rules are not covered by any test? |
| L4 | Can we test this application end to end? (offers the testing stage) |

## 9. Build, release and operations

| Depth | Question |
|---|---|
| L1 | How is the application built and released? |
| L1 | Which CI/CD tool and pipelines does it use? |
| L1 | How are versions numbered? |
| L2 | How do I deploy it? |
| L2 | How do I roll back a bad release? |
| L2 | How do I change a setting in each environment? |
| L2 | How would we know if this feature fails in production? |
| L2 | Write the runbook steps for restoring the database. |
| L3 | Are the quality gates in the pipeline good enough? |
| L3 | Is the build reproducible? Is the supply chain sound? |
| L3 | Are logging and monitoring good enough to support it? |
| L4 | What are our DORA metrics, and how do we improve them? |

## 10. Performance and scalability

| Depth | Question |
|---|---|
| L2 | Why might this screen, endpoint or CLI command be slow? |
| L2 | Where are queries run inside loops? |
| L2 | Which operations are the heaviest? |
| L3 | Is caching used correctly? |
| L3 | Is this code thread-safe? |
| L3 | Are transactions used correctly? |
| L3 | What limits how far this application scales? |
| L4 | How much infrastructure would 5,000 users or 100 customers need? |

## 11. Change impact and estimation

| Depth | Question |
|---|---|
| L2 | What is affected if I change this method, table, column or API? |
| L2 | Which screens, reports and tests touch this table? |
| L2 | Which other repositories depend on this code? |
| L3 | Roughly how long would adding this feature take? |
| L3 | What is the risk of upgrading this library or framework? |
| L3 | What would break if we removed this module? |
| L4 | How do we move from this runtime to the current long-term-support version? |
| L4 | What is the safest order to modernize the modules? |

## 12. Architecture

| Depth | Question |
|---|---|
| L2 | Draw the architecture (users, systems, applications, databases). |
| L2 | Show the main components and how they talk to each other. |
| L2 | How does data flow through the system? |
| L3 | Are the layers respected? Where are they broken? |
| L3 | Which modules are too tightly coupled? |
| L3 | What is the domain model? |
| L3 | What are the natural boundaries between business areas? |
| L3 | Write an architecture decision record for this choice. |
| L4 | Is this a good architecture for the next five years? |

## 13. Enterprise architecture

| Depth | Question |
|---|---|
| L3 | How cloud-ready is this application (12-factor)? |
| L3 | Could it become multi-tenant? What stands in the way? |
| L3 | What would containerizing it involve? |
| L4 | Where are the seams to split it into services (strangler pattern)? |
| L4 | What should our data and reporting strategy be? |
| L4 | What availability and disaster recovery can we promise today (RPO, RTO)? |
| L4 | How do we stand against SOC 2, GLBA, HIPAA or state privacy laws? (not legal advice) |
| L4 | Should we rebuild, convert or buy? What would each cost? |
| L4 | Where could AI help users of this product, and what are the risks? |
| L4 | How does this product compare with our other assessed products? |
| L4 | What should the target platform and stack be? |

## 14. Delivery and people

| Depth | Question |
|---|---|
| L1 | Who owns this module? Who changed it most? |
| L1 | How many people worked on this code in the last year? |
| L2 | What is the bus factor of this codebase? |
| L2 | Which areas does only one person understand? |
| L3 | Which modules have the most defects? |
| L3 | Which parts change most and break most? |
| L3 | What do the open Jira bugs say about the weak spots? |
| L3 | Is our Jira content compliant with our process and audit needs? |
| L3 | Are all our commits traced to Jira tickets? |
| L2 | Which Jira tickets touched the claims module, and which commits and files did they change? |
| L3 | What is our lead time, cycle time and throughput by ticket type, and is the bug inflow rising? |
| L3 | Which Jira tickets look stale or duplicated, and which epics have no stories? |
| L3 | What shipped in release 26.4? Draft the release notes. |
| L3 | Are security tickets fixed within their deadlines? |
| L3 | Do any Jira tickets contain passwords, keys or personal data? (keys and types only, never values) |

## 15. Suggestions and Jira drafts

eci-analyze-app never changes the product. Questions like these get evidence-based suggestions with effort, priority and draft Jira tickets for the team to create; `/eci-analyze-app:suggest` builds the whole list, optionally for one area or module.

| Depth | Question |
|---|---|
| L1 | How many suggestions are open, and how many are Now, Next and Later? |
| L1 | What are the quick wins? |
| L1 | Is there already a Jira ticket for this problem? |
| L2 | Why is this suggestion ranked Now? What does it depend on? |
| L2 | What is the evidence behind this suggestion? |
| L2 | Which suggestions did the last update mark as done? |
| L3 | What should we improve in the database? |
| L3 | What would you change in the UI and user experience of the ticket screens? |
| L3 | What should we change in our build and release pipeline? |
| L3 | Give me the suggestions for the <module> module. |
| L3 | Write the Jira tickets for the security suggestions. |
| L3 | Fix the SQL injection in the bookings route. (you get the suggestion and a ticket; the code is not changed) |
| L4 | What should we do in the next 90 days, in order? |
| L4 | Where should we host it, and what would moving cost? |
| L4 | Turn the whole assessment into a prioritised backlog with epics. |
