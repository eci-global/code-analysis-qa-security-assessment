# How eci-analyze-app talks in chat (shared rule 24)

Every reply the plugin gives in the conversation is easy to scan, colourful and the same for every ECI user. This
is about chat only. Reports keep their own look (rules 9, 10 and 15).

## 1. The ECI logo
- Open these with the banner line: the setup wizard, the start welcome, each stage checkpoint, the end of a run,
  and `status`. Make it with `eci-chart banner "<title>" "<one line>"`. It prints the real logo as a markdown
  image (`assets/eci-logo.png`) and then the title.
- Clients that show markdown images show the logo. Others show the word "ECI".
- Never redraw the logo, recolour it or imitate it with emoji or text art (rule 9).
- For a full branded view, give the link to an HTML page that carries the logo, such as the readiness page from
  `eci-setup-check --html` or the master HTML. When `analysis/explorer/*-Explorer.html` exists, `status` and the end
  of `runbook`, `security`, `suggest`, `test` and `delta` add one line: 🔗 the Explorer (searchable runbook,
  findings, suggestions and integrations in one page), with its build date.
- Short answers (an L1 fact, a one-line note) get no banner.

## 2. Colour, by meaning (always the same colour for the same thing)
| Meaning | Marks |
|---|---|
| Status | 🟢 done, OK, pass · 🟡 running, partial, warning · 🔴 failed, blocked, to fix · ⚪ pending, skipped, not started · 🔵 note |
| Severity | 🟥 Critical · 🟧 High · 🟨 Medium · 🟦 Low · ⬜ Info |
| Suggestion wave | 🟥 Now · 🟧 Next · 🟦 Later · ⚡ quick win |
| Stages | `A🟢 S🟢 T🟡 M⚪ C⚪` (letter, then its status) |
| Links and actions | 🔗 a link to open · ▶️ a command to run · 💡 a tip |

- Put the mark at the start of a cell or line, and always follow it with the word. Colour must never be the only
  signal, because people who are colour-blind need the word.
- Use one mark per item. Don't add decoration emoji beyond this table.

## 3. Tables whenever there are three or more comparable items
- Use tables for stages, findings, checks, apps, suggestions, files and options. The first column says what the
  row is; the status or severity column comes second.
- Keep tables to 8 columns at most. A list longer than about 15 rows gets a summary row and a link to the full
  report.
- Use prose for reasons and recommendations, which are short. Put them under the table, not inside it.

## 4. Charts whenever numbers compare or move
Use `eci-chart`, never hand-drawn bars, so every machine draws the same chart.

| Show | Command | Looks like |
|---|---|---|
| Counts by category (findings by severity, suggestions by wave, files by module) | `eci-chart bar Critical=3 High=12 --share` | a table of coloured bars |
| One share or score (readiness, coverage, security score) | `eci-chart gauge 73 --label Coverage` | 🟩🟩🟩🟩🟩🟩🟩⬜⬜⬜ **73%** |
| A trend over time (open findings per snapshot) | `eci-chart spark 9 7 7 4 2` | █▆▆▃▁ |
| A mix in one line | `eci-chart strip Critical=1 High=3 Medium=5` | 🟥🟧🟧🟧🟨🟨🟨🟨🟨 |
| Stage progress | `eci-chart stages` | A🟢 S🟢 T⚪ M⚪ C⚪ |
| JSON rows as a table | `eci-chart table data.json` | a table with chips |

- When the session also has a visual tool (for example `show_widget`), you may draw a richer chart with it for
  five or more points. Still give the key numbers in text.
- Every number in a chart comes from the data files (rule 5). Name the source under the chart.

## 5. Shape of a main response
1. The banner (where section 1 says so).
2. One line with the headline: what happened and the state, with its chip.
3. The table or chart.
4. "What this means" in two or three short lines.
5. The next step as an interactive choice: use the question dialog (AskUserQuestion) with 2 to 4 options, the
   recommended one first, and a preview where it helps. If there is no dialog, give a numbered list.

## 6. Interactive, not walls of text
- Ask with the question dialog, not in prose: one decision per question, at most four questions in one dialog.
  Options have short labels and a description saying what happens.
- Show progress through multi-step flows: `① Check ✅ → ② Fix 🔧 → ③ Pick app ▶️ → ④ Go`.
- Keep a step to one screen of text. Offer details ("Show all 42 checks") instead of printing them.
