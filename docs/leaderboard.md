# Leaderboard

The leaderboard ranks policy–tracker pairs on the benchmark's in-GMT evaluation: success rate over
60 episodes (3 seeds × 20 trials), trained and evaluated with the same tracker. Entries come from
the benchmark's own paper and from papers that evaluate on it; each one names its source through
its model's `paper` link. Each entry also carries its training scope — one policy per task,
one policy trained on all seven tasks, or a per-task coding agent — so the ranking can be
read within one protocol. Adding an entry is a data edit — no markup, no build.

Four modules, by what each is for:

| File | Holds |
| --- | --- |
| `js/leaderboard/data.js` | The numbers, what a view is, the filter groups, the training labels, and how a value becomes a cell. Nothing here touches the document |
| `js/leaderboard/panels.js` | Painting: the panel skeleton, the chart bars, the table rows, the selection highlight, the motion |
| `js/leaderboard/control.js` | The segmented control that the view switcher and both filters are built from |
| `js/leaderboard/index.js` | The choices a reader makes, the announcements they produce, and the entry point |

`index.html` provides the heading, three empty containers (`#lb-tabs`, `#lb-filters`,
`#lb-training`), the empty-result message (`#lb-empty`) and the table legend. Everything else is
rendered.

## The DOM contract

```
#lb-panels                       one .lb-panel per view
  .lb-panel#lb-panel-overall     .lb-caption on the suite views only
    .lb-chart-card
      .lb-chart-head             scale row: Model · 0 · 50 · 100 · SR (%)
      .lb-chart#lb-chart-overall
    .lb-scroll > table.lb-table
      thead                      one <th> per entry in the view's `columns`
      tbody#lb-body-overall      rows rendered here
```

| Element | Id / selector |
| --- | --- |
| Controls | `lb-tabs` (views), `lb-filters` (GMT), `lb-training` (training) |
| View tabs | `lb-tab-overall`, `lb-tab-hoi`, `lb-tab-hsi` |
| Filter options | `[data-gmt="all" \| "twist2" \| "sonic"]`, `[data-training="all" \| "single" \| "multi" \| "agent"]` |
| Panels / charts / table bodies | `lb-panel-<view>`, `lb-chart-<view>`, `lb-body-<view>` |
| Rows | `lb-row-<view>-<model>-<gmt>-<training>`, e.g. `lb-row-overall-dp-sonic-single` |
| Training tags | `.lb-training` in every table row and chart row |
| Live region, date, empty result | `lb-live`, `lb-updated`, `lb-empty` |

Ids are derived as `lb-<kind>-<view key>`, so a new view needs no id bookkeeping.

## The data

`LB_UPDATED` is the date above the controls and the only copy of it. Both tables below live in
`data.js`; `VIEWS` and `FILTER_GROUPS` there are read by the controls, the panels and the tables, so a
label is declared once.

`LB_MODELS` — one object per policy family:

| Field | Meaning |
| --- | --- |
| `name` | Display name (`ACT`, `DP`, `FM`, `π0.5`) |
| `cite` | Optional. Full title, shown as the hover tooltip on the name when `paper` is set |
| `logo`, `logoTitle` | Optional. Organisation mark in `assets/images/orgs/`, following the first author or the model's own organisation, and the name in its tooltip. An entry without one renders without a tile |
| `paper` | Optional. Link for the model name; without one the name renders as plain text |
| `repo` | Optional repository link, rendered as a small `code` pill |

`LB_ENTRIES` — one object per evaluated policy–tracker pair:

| Field | Meaning |
| --- | --- |
| `model` | Key into `LB_MODELS` |
| `gmt` | `TWIST2` or `SONIC` |
| `training` | Required. `single`, `multi` or `agent` — the benchmark-stage training scope of this entry (see Training protocol) |
| `afr` | Optional. Average fall rate in % (lower is better) |
| `hoiAvg`, `hsiAvg` | Optional. The paper's printed suite averages; when present they are what the table shows |
| `tasks` | All seven, `[mean, std]` in % SR; `std` may be omitted when the source reports no spread |

Task keys group into two suites: `football`, `doubledesk`, `ppbox` are HOI; `opendoor`,
`sitsofa`, `boxing`, `visnavi` are HSI. `SUITES` holds those lists and `TASK_NAMES` the display
name of each key, so a column and its cells come from one place.

## Training protocol

`training` belongs to the entry: a paper can report both single-task and multi-task results,
and Kimodo-Policy does (the leaderboard carries its joint seven-task row). The value gives the
benchmark-stage training scope: how the evaluated policy covers the seven tasks.
Two entries with the same model and GMT but different scopes are separate rows; γ0 has both.

| Value | Tag | Meaning | Where it applies |
| --- | --- | --- | --- |
| `single` | Single-task | one policy per task; the row averages the seven | benchmark baselines ACT, DP, FM, π0.5 (Appendix E's task-specific policies) and WB-WAM (its official repo post-trains seven HumanoidArena checkpoints) |
| `multi` | Multi-task | one policy trained on all seven tasks | HuGe (each variant is one multitask policy) and Kimodo-Policy (the Ours* row, Table 2) |
| `agent` | Agent | a coding agent explores each task and compiles a program | RAX |

The benchmark paper's Appendix E and its merge-all comparison, the HuGe and Kimodo-Policy
benchmark sections, and the WB-WAM training guide state which scope produced each reported
row.

## Display rules

| Value | Rule |
| --- | --- |
| HOI AVG / HSI AVG | Mean of that suite's task means, unless `hoiAvg` / `hsiAvg` is given |
| All | `(3 × HOI AVG + 4 × HSI AVG) / 7` — the mean success rate across all seven tasks. The view and its column are labelled `All`; the metric is `overall` in the code |
| Ranks | Recomputed per view *and* per filter combination, so a SONIC + Multi-task table ranks 1–4 among those entries. Ties break on the recomputed (unrounded) average, keeping order deterministic |
| Medals | Ranks 1–3 show 🥇🥈🥉 |
| Precision | Task cells one decimal with `±` standard deviation; suite averages, All and AFR two decimals |
| Bar length | The view's own metric on a fixed 0–100 SR scale, with a 50 % tick, coloured by GMT |
| Training tag | The `training` value in title case, on a tinted chip in every table row and chart label, and on the training filter's labels: teal for Single-task, plum for Multi-task, ochre for Agent. The `Agent` chip is dashed: its artifact is a compiled program |
| Not reported | A number the source paper does not report renders as a dash. The page never fills a gap with a guess |

Storing `hoiAvg` / `hsiAvg` is what keeps a displayed average identical to the paper's printed one;
the recomputed average orders entries that print the same number.

## Tracker colours

`GMT_CLASSES` maps a tracker to the three class names it wears — its table row, its chart bar and
its GMT chip — written out rather than built from the tracker name, so searching `components.css`
for a rule also finds the code that applies it. A tracker missing from that table renders without
its colour instead of guessing one.

## Behaviour

**The controls** are the same segmented control, distinguished only by the colour of the
thumb: the view switcher is an ARIA tablist showing one panel at a time; the GMT and training
filters are ARIA radiogroups. Selection lives in the ARIA state alone — `aria-selected`,
`aria-checked` — so the styles, the thumb and the keyboard handling read one source. The thumb
slides between segments; the arrow keys and Home/End step through them.

**The filters are global**: both apply to every view at once, so switching views never changes
which entries are on screen. They combine (GMT and training mode) into one set. Changing either
re-renders every view, re-ranks inside the surviving set and redraws the charts. A combination
with no entries hides the panels and shows one `#lb-empty` message instead of three empty
charts.

**Charts.** Bars grow in sequence the first time a chart scrolls into view, and whenever a view
switch or filter change redraws it. Each bar is a button: choosing one scrolls its table row into
view, moves focus there, and leaves both tinted with the entry's GMT colour until another bar in
that view is chosen. Its label carries the tracker and the training tag alongside the model
name. A row selected before a filter hid it is remembered and re-highlighted when it returns.

**Motion.** A redraw rises the panel in while its bars grow back, on a critically damped curve
with no bounce. Under `prefers-reduced-motion` the growth, the thumb slide and the rise are
dropped; under `prefers-reduced-transparency` the chart card and logo tiles become solid.

**Announcements.** Every view switch and filter change writes a sentence such as "All view —
4 entries, SONIC, Multi-task." into the `aria-live` region, because a client-rendered redraw is
otherwise invisible to screen readers.

## Adding or changing an entry

1. **New policy family** — an object in `LB_MODELS`: `name`, `cite`, `paper`, an optional `repo`,
   and an optional `logo` / `logoTitle` once a cleared mark exists in `assets/images/orgs/`
   (square tile, see [assets.md](assets.md)).
2. **New result** — an object in `LB_ENTRIES`: the model key, the GMT, the required `training`
   scope (`single`, `multi` or `agent`), `afr` if the paper reports one, the seven `tasks` as
   `[mean, std]`, and `hoiAvg` / `hsiAvg` if it prints suite averages. All three of those are
   optional; WB-WAM reports none of them, so its suites and its All column come from the task
   cells, and RAX reports no spread or fall rate. Take `training` from the paper's benchmark
   section or its official training guide, and leave the evidence in the entry comment or PR.
3. **Changed numbers** — edit them in place. Suite averages, the All column, ranks, medals and bar
   lengths are recomputed on load.
4. **Set `LB_UPDATED`** to the date of the change.
5. **New view or column** — a `VIEWS` entry. `columns` is the header and `cells` the body, so both
   change together; a suite view gets the pair from `suiteView()`, driven by `SUITES`.
6. **New tracker** — three edits: the GMT group in `FILTER_GROUPS`, `GMT_CLASSES`, and its
   `--<tracker>` rules in `css/components.css`.

Reported numbers must come from the same protocol as the rest of the table (in-GMT, 60 episodes
per entry), and `training` must state how that policy was trained on the seven tasks; otherwise
the column is not comparable.
