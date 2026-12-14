# ECI flowchart viewer

The one way every assessment draws flowcharts, so all teams' reports look and work the same.

| File | What it is |
|---|---|
| `eci-flowcharts.js` | The viewer and SVG renderer (plain JavaScript, no dependencies, works offline) |
| `eci-flowcharts.css` | Its styles, scoped to `.eci-fc`, light and dark mode |
| `flowcharts.example.json` | The data format, with made-up example charts |
| `demo.html` | Preview of the template (serve the folder locally to open it; not an assessment output) |

## How a stage uses it

1. Write the charts as data: `analysis/flowcharts/flowcharts.json` in the format of `flowcharts.example.json` (groups, every functional module, charts with nodes, edges, module ids and code references).
2. The master's build script inlines `eci-flowcharts.css`, `eci-flowcharts.js` and the JSON into the one master HTML. Never link to them as files.
3. In the master: `ECIFlowcharts.mount(el, data)` for the Flowcharts view, and `ECIFlowcharts.moduleCharts(moduleId)` inside an element with class `eci-fc` on each module page. Use `ECIFlowcharts.count()` for any count shown in text.

## What you get

- Nine node types, each with its own shape, colour and icon, and a legend: start/end, user action, system step, decision, data/database, external system, document/output, AI, exception.
- Green arrows for yes, red for no, dashed arrows in an outer lane for loops back.
- Node text is never cut off: boxes and rows grow to fit.
- Filters by family, by module (with a cross-module entry) and by text; previous/next; zoom fit or 100%; show all.
- Each chart card shows its number (stable: F1, F2… follow the order in the data, so append new charts), family, module links and code references.
- Deep links: `#flowchart-F12` opens a chart; module chips link to `#module-<id>`.

## Data format

```json
{
  "groups":  { "sales": ["Sales", "--c4"] },
  "modules": [ { "id": "ORD", "name": "Orders" } ],
  "charts":  [ {
    "g": "sales", "t": "Order to invoice", "m": ["ORD"],
    "d": "One plain sentence on what the flow does.",
    "ref": "files · classes · procedures · tables",
    "n": [ ["s1", "s", "Customer places an order", 0, 1], ["d1", "d", "All lines in stock?", 1, 1] ],
    "e": [ ["s1", "d1"], ["d1", "p2", "No"] ]
  } ]
}
```

- Node: `[id, type, label, row, col]`; rows run top to bottom from 0, columns 0–3 with the main path in column 1; no two nodes share a row and column.
- Edge: `[from, to, label]`; label decisions (`Yes`/`No` or the real condition).
- Colours: `--c1` … `--c9` (indigo, sky, green, amber, red, purple, pink, teal, slate).
- Every node must come from the code; `ref` lists where.
