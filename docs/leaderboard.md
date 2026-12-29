# Leaderboard

The leaderboard compares policy–tracker pairs on HumanoidArena's in-GMT evaluation: success rate
(SR) over 60 episodes (3 seeds × 20 trials), with the same general motion tracker for training
and deployment. It covers the seven benchmark tasks, grouped as HOI (Football, DoubleDesk,
P&PBox) and HSI (OpenDoor, SitSofa, Boxing, VisNavi).

An entry is one evaluated model at one tracker and one training scope. The page has three views —
All, HOI and HSI — each with a chart and a ranked table, plus two global filters: GMT and
training. `LB_UPDATED` is the date above the controls and the only copy of it.

## Files

| File | Responsibility |
| --- | --- |
| `js/leaderboard/data.js` | Entries, models, views, filter groups, training labels and cell builders. Pure data and formatting |
| `js/leaderboard/panels.js` | DOM output: the panel skeleton, chart bars, table rows, selection highlight and redraw motion |
| `js/leaderboard/control.js` | The segmented control shared by the view switcher and both filters |
| `js/leaderboard/index.js` | Filter state, announcements and the leaderboard entry point |

`index.html` provides the heading, empty containers for the three controls (`#lb-tabs`,
`#lb-filters`, `#lb-training`), the empty-result message (`#lb-empty`) and the legend.
Everything else is rendered by the modules above.

## DOM contract

```
#lb-panels                     one .lb-panel per view
  .lb-panel#lb-panel-<view>
    .lb-caption                suite views only
    .lb-chart-card
      .lb-chart-head           scale row: Model · 0 · 50 · 100 · SR (%)
      .lb-chart#lb-chart-<view>
    .lb-scroll > table.lb-table
      thead                    one <th> per entry in `columns`
      tbody#lb-body-<view>     rows in ranked order
```

| Element | Id / selector |
| --- | --- |
| Views | `lb-tabs`; tabs `lb-tab-overall`, `lb-tab-hoi`, `lb-tab-hsi` |
| Filter groups | `lb-filters` (GMT), `lb-training` (training) |
| Filter options | `[data-gmt="all" \| "twist2" \| "sonic"]`, `[data-training="all" \| "single" \| "multi" \| "agent"]` |
| Panels, charts, bodies | `lb-panel-<view>`, `lb-chart-<view>`, `lb-body-<view>` |
| Rows | `lb-row-<view>-<model>-<gmt>-<training>`, e.g. `lb-row-overall-dp-sonic-single` |
| Training tags | `.lb-training` on each table row and chart bar |
| Status | `lb-live` (announcements), `lb-empty` (no matching entries), `lb-updated` (date) |

View keys are `overall`, `hoi` and `hsi`. Panel, chart and body ids follow the view key. A row id
also carries the training scope, so one model at one GMT can hold several rows. `#lb-panels` is
hidden while `#lb-empty` is shown.

## Data

`LB_MODELS` — one object per policy family:

| Field | Meaning |
| --- | --- |
| `name` | Display name (e.g. `ACT`, `π0.5`) |
| `cite` | Optional. Full title; the name's hover tooltip when `paper` is set |
| `paper` | Optional. Link for the model name — a paper or project page; without it the name is plain text |
| `repo` | Optional. Repository link, rendered as a small `code` pill |
| `logo`, `logoTitle` | Optional. Organisation mark in `assets/images/orgs/` and its hover name. An entry without `logo` has no tile |

`LB_ENTRIES` — one object per evaluated model at one GMT and one training scope:

| Field | Meaning |
| --- | --- |
| `model` | Key into `LB_MODELS` |
| `gmt` | `TWIST2` or `SONIC` |
| `training` | Required. `single`, `multi` or `agent` — the benchmark-stage training scope of the entry |
| `tasks` | Required. One `[mean, std]` pair per task in % SR; `[mean]` when the source reports no spread |
| `hoiAvg`, `hsiAvg` | Optional. The source's printed suite averages; when present they are what the table shows |
| `afr` | Optional. Average fall rate in % (lower is better) |

The task keys are `football`, `doubledesk`, `ppbox` (HOI) and `opendoor`, `sitsofa`, `boxing`,
`visnavi` (HSI). `SUITES` holds those groups and `TASK_NAMES` their display names, so a column
and its cells come from one place.

## Training scope

`training` describes how the evaluated policy covers the seven benchmark tasks. It is set on
each entry, so a model can have rows at more than one scope.

| Value | Label | Definition |
| --- | --- | --- |
| `single` | Single-task | One policy per task; the row averages the seven |
| `multi` | Multi-task | One policy trained on all seven tasks |
| `agent` | Agent | A coding agent explores each task and compiles a program |

The benchmark baselines (ACT, DP, FM, π0.5) and WB-WAM use `single`; the three HuGe variants
and Kimodo-Policy use `multi`; RAX uses `agent`. Gamma-Zero (γ0) reports both a `single` and a
`multi` row.
The value comes from the paper's benchmark section or official training guide, and describes
the benchmark-stage task scope; pre-training data is a separate axis.

## Display rules

| Value | Rule |
| --- | --- |
| Sorting | Each view sorts by its `metric` descending; `tiebreak` settles ties on the unrounded value |
| HOI AVG / HSI AVG | Mean of that suite's task means, unless `hoiAvg` / `hsiAvg` is given |
| All | `(3 × HOI AVG + 4 × HSI AVG) / 7` — the mean success rate across all seven tasks. The view and its column are labelled `All`; the metric is `overall` in code |
| Ranks and medals | Computed for the visible set of the active view and filters. Ranks 1–3 show 🥇🥈🥉 |
| Precision | Task cells one decimal with `±` standard deviation; suite averages, All and AFR two decimals |
| Bar length | The view's own metric on a fixed 0–100 SR scale, with a 50 % tick, coloured by GMT |
| Training tag | The value's label on a tinted chip in every table row and chart label: teal for Single-task, plum for Multi-task, ochre for Agent. The Agent chip is dashed; training filter labels use the neutral segmented-control type, matching GMT |
| Not reported | A number the source does not report renders as a dash |

`hoiAvg` / `hsiAvg` keep the displayed average identical to the source's printed number; the
recomputed mean sorts entries that show the same value.

## Colour

`GMT_CLASSES` maps each tracker to the three class names it wears: its table row, chart bar and
GMT chip. SONIC uses the accent blue and TWIST2 the warm orange. A tracker without a mapping
renders without its colour.

Training tags use their own hues on the chip and the chart label: teal for Single-task, plum for
Multi-task, ochre for Agent. The Agent chip has a dashed outline. The text names the scope; the
hue is a scanning aid. The training filter options stay neutral and match the GMT filter.

## Behaviour

**Controls.** The view switcher is an ARIA tablist and shows one panel at a time; the GMT and
training filters are ARIA radiogroups. Selection lives in `aria-selected` and `aria-checked`
alone; the styles, the thumb and the roving tab index read that state. The thumb slides between
segments; the arrow keys and Home/End step through the options.

**Filters.** Both are global and combine: a row must match the selected GMT and the selected
training scope. A change re-renders every view, re-ranks the visible set and redraws the charts.
Switching views keeps the filters. A combination with no entries hides `#lb-panels` and shows
`#lb-empty`.

**Charts.** Bars grow on first intersection and on every redraw. Each bar is a button: choosing
one scrolls and focuses its table row and leaves both highlighted in the entry's GMT colour,
until another bar in that view is chosen. A row selected before a filter hid it is remembered
and re-highlighted when it returns. The bar label names the model, GMT, training scope and score.

**Motion.** A redraw lifts the panel in while its bars grow back, on a critically damped curve.
`prefers-reduced-motion` replaces this with a short fade; `prefers-reduced-transparency` makes
the chart card and logo tiles solid.

**Announcements.** View and filter changes write the visible count and active choices to
`aria-live`, e.g. "All view — 4 entries, SONIC, Multi-task."; "both trackers" and "all training
modes" stand in for an All choice.

## Adding or changing an entry

1. **New policy family** — add an object to `LB_MODELS`: `name`, plus optional `cite`, `paper`,
   `repo`, `logo` and `logoTitle`. Without `paper` the model name is plain text.
2. **New result** — add an object to `LB_ENTRIES` with `model`, `gmt`, `training`, the seven
   `tasks` as `[mean, std]` pairs (or `[mean]` when no spread is reported), and any reported
   `afr`, `hoiAvg` / `hsiAvg`. Store printed suite averages explicitly: they are the displayed
   value, and the recomputed mean breaks ties. Set `training` from the source's benchmark
   section or training guide.
3. **Set `LB_UPDATED`** to the date of the change.
4. **New view** — add to `VIEWS`: `key`, `label`, `columns`, `metric`, `tiebreak`, `cells`,
   `chartAria` and optional `caption`. The renderer writes the Rank, Model and GMT cells before
   calling `cells`, so `cells` starts with the training tag and then the metric cells; `columns`
   lists every header. `suiteView()` builds the HOI/HSI pair from `SUITES`.
5. **New tracker** — extend the GMT group in `FILTER_GROUPS` with its options and `matches`;
   add its entry to `GMT_CLASSES` and its `--<tracker>` rules to `css/components.css`.
6. **New training scope** — add it to `TRAINING_MODES`; the training filter options are generated
   from that table. Add its `.lb-training--<value>` hue variables to `css/components.css`.

Numbers must use the in-GMT protocol — same tracker for training and evaluation, 60 episodes
per entry — to sit beside the existing rows.
