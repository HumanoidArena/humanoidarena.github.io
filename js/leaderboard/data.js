/**
 * The leaderboard's content: the numbers, what a view is, the filter groups, the training
 * labels, and how a value becomes a cell. Nothing here touches the document.
 *
 * `VIEWS` carries each view's columns, metric and cell builders, so the tabs, the panel markup
 * and the rows cannot disagree about what a column is. See `docs/leaderboard.md`.
 */

import { TASK_NAMES } from "../content.js";
import { cls, esc } from "../dom.js";

// Source: paper Table 1 (in-GMT evaluation, success rate in %, 60 episodes =
// 3 seeds x 20 trials). Task values are [mean, standard deviation]; hoiAvg /
// hsiAvg are the paper's printed suite averages — optional, and recomputed from
// the task values when omitted. Overall is always computed here.
export const LB_UPDATED = "2026-12-29";

// What "training" means on the leaderboard: how the evaluated policy covers the benchmark's
// seven tasks. Pre-training is a separate axis.
//   single — one policy per task (the row averages seven policies)
//   multi  — one policy trained on all seven tasks
//   agent  — a per-task coding agent compiles a program
export const TRAINING_MODES = {
  single: { label: "Single-task", detail: "One policy per task; the row averages the seven." },
  multi: { label: "Multi-task", detail: "One policy trained on all seven tasks." },
  agent: { label: "Agent", detail: "A coding agent explores each task and compiles a program." },
};

// One object per policy family. `logo` is the cited paper's first author's institution.
// HuGe ships three architectures; they share a paper, a repository and an institution.
const HUGE = {
  cite: "HuGe: Scaling Humanoid Generalist Vision-Language-Action Models with Egocentric Experience",
  logo: "./assets/images/orgs/westlake.png",
  logoTitle: "Westlake University (first author)",
  paper: "https://arxiv.org/abs/2610.34186",
  repo: "https://github.com/yliu-cs/HuGe",
};

export const LB_MODELS = {
  act: {
    name: "ACT",
    cite: "Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware",
    logo: "./assets/images/orgs/stanford.svg",
    logoTitle: "Stanford University",
    paper: "https://arxiv.org/abs/2304.13705",
    repo: "https://github.com/tonyzhaozh/aloha",
  },
  dp: {
    name: "DP",
    cite: "Diffusion Policy: Visuomotor Policy Learning via Action Diffusion",
    logo: "./assets/images/orgs/columbia.svg",
    logoTitle: "Columbia University (first author)",
    paper: "https://arxiv.org/abs/2303.04137",
    repo: "https://github.com/real-stanford/diffusion_policy",
  },
  fm: {
    name: "FM",
    cite: "Large Behavior Models and Atlas Find New Footing",
    logo: "./assets/images/orgs/boston-dynamics.svg",
    logoTitle: "Boston Dynamics",
    paper: "https://bostondynamics.com/blog/large-behavior-models-atlas-find-new-footing/",
    repo: "",
  },
  pi05: {
    name: "π0.5",
    cite: "π0.5: a vision-language-action model with open-world generalization",
    logo: "./assets/images/orgs/physical-intelligence.png",
    logoTitle: "Physical Intelligence",
    paper: "https://arxiv.org/abs/2504.16054",
    repo: "https://github.com/Physical-Intelligence/openpi",
  },
  wbwam: {
    name: "WB-WAM",
    cite: "WB-WAM: Heterogeneous Body-Hand Pre-training for Humanoid Loco-Manipulation",
    logo: "./assets/images/orgs/tsinghua.svg",
    logoTitle: "Tsinghua University (first author)",
    paper: "https://arxiv.org/abs/2609.34199",
    repo: "https://github.com/WB-WaM/WB-WAM-Official",
  },
  rax: {
    name: "RAX",
    cite: "Scaling Online Exploration for Robot Agents",
    logo: "./assets/images/orgs/harvard.svg",
    logoTitle: "Harvard University (first author)",
    paper: "https://arxiv.org/abs/2610.22496",
    repo: "https://github.com/robot-agent-exploration/rax",
  },
  hugeOft: { name: "HuGe-OFT", ...HUGE },
  hugeGr00t: { name: "HuGe-GR00T", ...HUGE },
  hugePi: { name: "HuGe-Pi", ...HUGE },
  kimodo: {
    name: "Kimodo-Policy",
    cite: "Kimodo-Policy: Learning Kinematic Action Models for Humanoid Loco-Manipulation",
    logo: "./assets/images/orgs/hkust-gz.svg",
    logoTitle: "HKUST(GZ) (first author)",
    paper: "https://arxiv.org/abs/2611.11554",
    repo: "https://github.com/kimodo-policy/kimodo-policy",
  },
  // Its project page is public; the paper and repository links are not yet available.
  gamma0: {
    name: "Gamma-Zero (γ0)",
    cite: "γ0: A Coarse-to-Fine World-Action Model for Humanoid Loco-Manipulation",
    logo: "./assets/images/orgs/gamma0.svg",
    logoTitle: "Gamma Robotics",
    paper: "https://gamma0-robotics.github.io/",
  },
};

const LB_ENTRIES = [
  // The benchmark's own baselines: one policy per task, per GMT.
  {
    model: "act", gmt: "TWIST2", training: "single", afr: 6.43, hoiAvg: 28.33, hsiAvg: 47.08,
    tasks: {
      football: [26.7, 6.2], doubledesk: [15.0, 8.2], ppbox: [43.3, 8.5],
      opendoor: [50.0, 4.1], sitsofa: [66.7, 10.3], boxing: [58.3, 10.3], visnavi: [13.3, 4.7],
    },
  },
  {
    model: "dp", gmt: "TWIST2", training: "single", afr: 10.48, hoiAvg: 35.56, hsiAvg: 55.83,
    tasks: {
      football: [46.7, 6.2], doubledesk: [10.0, 4.1], ppbox: [50.0, 0.0],
      opendoor: [68.3, 6.2], sitsofa: [73.3, 6.2], boxing: [51.7, 11.8], visnavi: [30.0, 4.1],
    },
  },
  {
    model: "fm", gmt: "TWIST2", training: "single", afr: 7.38, hoiAvg: 36.11, hsiAvg: 58.75,
    tasks: {
      football: [53.3, 8.5], doubledesk: [16.7, 8.5], ppbox: [38.3, 8.5],
      opendoor: [76.7, 2.4], sitsofa: [68.3, 6.2], boxing: [63.3, 9.4], visnavi: [26.7, 20.9],
    },
  },
  {
    model: "pi05", gmt: "TWIST2", training: "single", afr: 3.33, hoiAvg: 25.0, hsiAvg: 38.33,
    tasks: {
      football: [26.7, 4.7], doubledesk: [1.7, 2.4], ppbox: [46.7, 8.5],
      opendoor: [28.3, 9.4], sitsofa: [60.0, 4.1], boxing: [51.7, 8.5], visnavi: [13.3, 8.5],
    },
  },
  {
    model: "act", gmt: "SONIC", training: "single", afr: 8.57, hoiAvg: 30.56, hsiAvg: 60.42,
    tasks: {
      football: [16.7, 6.2], doubledesk: [18.3, 4.7], ppbox: [56.7, 6.2],
      opendoor: [78.3, 9.4], sitsofa: [73.3, 8.5], boxing: [56.7, 6.2], visnavi: [33.3, 2.4],
    },
  },
  {
    model: "dp", gmt: "SONIC", training: "single", afr: 8.33, hoiAvg: 52.22, hsiAvg: 65.83,
    tasks: {
      football: [45.0, 10.8], doubledesk: [36.7, 4.7], ppbox: [75.0, 4.1],
      opendoor: [85.0, 10.8], sitsofa: [78.3, 14.3], boxing: [76.7, 2.4], visnavi: [23.3, 6.2],
    },
  },
  {
    model: "fm", gmt: "SONIC", training: "single", afr: 5.71, hoiAvg: 41.67, hsiAvg: 48.33,
    tasks: {
      football: [13.3, 2.4], doubledesk: [38.3, 4.7], ppbox: [73.3, 6.2],
      opendoor: [70.0, 4.1], sitsofa: [15.0, 7.1], boxing: [70.0, 8.2], visnavi: [38.3, 14.3],
    },
  },
  {
    model: "pi05", gmt: "SONIC", training: "single", afr: 5.24, hoiAvg: 41.67, hsiAvg: 58.33,
    tasks: {
      football: [10.0, 4.1], doubledesk: [43.3, 6.2], ppbox: [71.7, 11.8],
      opendoor: [66.7, 6.2], sitsofa: [73.3, 2.4], boxing: [70.0, 0.0], visnavi: [23.3, 6.2],
    },
  },
  // WB-WAM (arXiv:2609.34199) evaluates on the benchmark under the same in-GMT protocol, with
  // SONIC for both demonstration collection and execution. Its paper reports no fall rate and
  // prints no suite averages, so both come from the task cells. Its seven HumanoidArena
  // checkpoints are post-trained separately, one per task (official repository).
  {
    model: "wbwam", gmt: "SONIC", training: "single",
    tasks: {
      football: [70.0, 8.2], doubledesk: [65.0, 4.1], ppbox: [86.7, 2.4],
      opendoor: [98.3, 2.4], sitsofa: [95.0, 4.1], boxing: [81.7, 2.4], visnavi: [76.7, 4.7],
    },
  },
  // RAX is a coding agent that reports one result per task at each task's largest exploration
  // budget, with no spread, fall rate or suite averages.
  {
    model: "rax", gmt: "SONIC", training: "agent",
    tasks: {
      football: [98.3], doubledesk: [56.7], ppbox: [83.3],
      opendoor: [100.0], sitsofa: [96.7], boxing: [100.0], visnavi: [93.3],
    },
  },
  // HuGe reports one self-evaluated result per task with no spread or fall rate; each variant
  // is one policy trained on all seven tasks, and the variants share the SONIC
  // controller.
  {
    model: "hugeGr00t", gmt: "SONIC", training: "multi",
    tasks: {
      football: [71.67], doubledesk: [15.0], ppbox: [81.67],
      opendoor: [95.0], sitsofa: [78.33], boxing: [68.33], visnavi: [56.67],
    },
  },
  {
    model: "hugePi", gmt: "SONIC", training: "multi",
    tasks: {
      football: [63.33], doubledesk: [11.67], ppbox: [76.67],
      opendoor: [88.33], sitsofa: [83.33], boxing: [68.33], visnavi: [63.33],
    },
  },
  // The printed HSI average (69.17) rounds differently from the task cells, so it is stored
  // explicitly.
  {
    model: "hugeOft", gmt: "SONIC", training: "multi", hoiAvg: 33.89, hsiAvg: 69.17,
    tasks: {
      football: [48.33], doubledesk: [0.0], ppbox: [53.33],
      opendoor: [75.0], sitsofa: [55.0], boxing: [73.33], visnavi: [73.33],
    },
  },
  // One policy trained on the seven tasks (the paper's Ours* row, Table 2).
  {
    model: "kimodo", gmt: "SONIC", training: "multi", afr: 4.3,
    tasks: {
      football: [40.0, 4.1], doubledesk: [38.3, 2.4], ppbox: [90.0, 4.1],
      opendoor: [95.0, 4.1], sitsofa: [96.7, 4.7], boxing: [68.3, 10.3], visnavi: [76.7, 8.5],
    },
  },
  // Gamma-Zero (γ0) reports both a single-task and a multi-task row under SONIC. The
  // printed suite averages are stored explicitly: recomputing them from the rounded task
  // cells would drift in the last digit for the multi-task row.
  {
    model: "gamma0", gmt: "SONIC", training: "single", hoiAvg: 81.67, hsiAvg: 87.5,
    tasks: {
      football: [81.7, 8.5], doubledesk: [68.3, 6.2], ppbox: [95.0, 0.0],
      opendoor: [96.7, 2.4], sitsofa: [88.3, 6.2], boxing: [83.3, 2.4], visnavi: [81.7, 8.5],
    },
  },
  {
    model: "gamma0", gmt: "SONIC", training: "multi", hoiAvg: 66.67, hsiAvg: 80.83,
    tasks: {
      football: [63.3, 6.2], doubledesk: [53.3, 4.7], ppbox: [83.3, 2.4],
      opendoor: [96.7, 2.4], sitsofa: [80.0, 7.1], boxing: [70.0, 10.8], visnavi: [76.7, 6.2],
    },
  },
];

/** The task keys behind each suite average, in column order. */
const SUITES = {
  hoi: ["football", "doubledesk", "ppbox"],
  hsi: ["opendoor", "sitsofa", "boxing", "visnavi"],
};

// Tracker-specific class names, written out so searching components.css for a rule also finds
// the code that applies it. A tracker missing here renders without its colour.
const GMT_CLASSES = {
  TWIST2: { row: "lb-row--twist2", bar: "lb-chart-row--twist2", chip: "lb-gmt--twist2" },
  SONIC: { row: "lb-row--sonic", bar: "lb-chart-row--sonic", chip: "lb-gmt--sonic" },
};

export function gmtClasses(gmt) {
  return GMT_CLASSES[gmt] || { row: "", bar: "", chip: "" };
}

// ── Cell builders ────────────────────────────────────────────────────────────

const MEDALS = ["🥇", "🥈", "🥉"];

function fmt(value, decimals) {
  return value.toFixed(decimals);
}

export function slug(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function rankCell(rank) {
  const medal = MEDALS[rank - 1];
  if (medal) return `<td class="lb-rank lb-rank-top">${medal}</td>`;
  return `<td class="lb-rank">${rank}</td>`;
}

export function logoImg(meta, extraClass) {
  if (!meta.logo) return "";
  return `<img class="${cls("lb-logo", extraClass)}" src="${esc(meta.logo)}" alt="" title="${esc(meta.logoTitle)}">`;
}

export function modelCell(entry) {
  const meta = LB_MODELS[entry.model];
  const name = meta.paper
    ? `<a class="lb-model-link" href="${esc(meta.paper)}" target="_blank" rel="noopener noreferrer" ` +
      `title="${esc(meta.cite)}">${esc(meta.name)}</a>`
    : `<span class="lb-model-name">${esc(meta.name)}</span>`;
  const repo = meta.repo
    ? `<a class="lb-repo" href="${esc(meta.repo)}" target="_blank" rel="noopener noreferrer">code</a>`
    : "";
  return `<td class="lb-model-col"><div class="lb-model-cell">${logoImg(meta)}<div class="lb-model-line">${name}${repo}</div></div></td>`;
}

export function gmtCell(entry) {
  return `<td><span class="${cls("lb-gmt", gmtClasses(entry.gmt).chip)}">${esc(entry.gmt)}</span></td>`;
}

export function trainingCell(entry) {
  const mode = TRAINING_MODES[entry.training];
  return `<td><span class="${cls("lb-training", `lb-training--${entry.training}`)}" ` +
    `title="${esc(mode.detail)}">${esc(mode.label)}</span></td>`;
}

export function numberCell(value, decimals, std, extraClass) {
  // A number the source does not report renders as a dash rather than a guess.
  if (typeof value !== "number") {
    return `<td class="${cls("lb-num", extraClass)}"><span class="lb-value">&mdash;</span></td>`;
  }
  let html = `<span class="lb-value">${fmt(value, decimals)}</span>`;
  if (typeof std === "number") {
    html += `<span class="lb-std">&plusmn;${fmt(std, 1)}</span>`;
  }
  return `<td class="${cls("lb-num", extraClass)}">${html}</td>`;
}

export function taskCell(entry, key) {
  return numberCell(entry.tasks[key][0], 1, entry.tasks[key][1]);
}

export function rowId(viewKey, entry) {
  // Training is part of the key: one model and GMT may hold both a single- and a multi-task
  // result once a paper reports both.
  return `lb-row-${viewKey}-${slug(entry.model)}-${slug(entry.gmt)}-${entry.training}`;
}

// ── Derived rows ─────────────────────────────────────────────────────────────

function meanOf(tasks, keys) {
  return keys.reduce((sum, key) => sum + tasks[key][0], 0) / keys.length;
}

// A displayed average prefers the paper's printed value, so the page matches Table 1; the
// recomputed ("precise") one breaks ties between entries showing the same number.
export const rows = LB_ENTRIES.map((entry) => {
  const hoiPrecise = meanOf(entry.tasks, SUITES.hoi);
  const hsiPrecise = meanOf(entry.tasks, SUITES.hsi);
  const hoi = typeof entry.hoiAvg === "number" ? entry.hoiAvg : hoiPrecise;
  const hsi = typeof entry.hsiAvg === "number" ? entry.hsiAvg : hsiPrecise;
  const total = SUITES.hoi.length + SUITES.hsi.length;
  return {
    entry,
    hoi,
    hsi,
    hoiPrecise,
    hsiPrecise,
    overall: (hoi * SUITES.hoi.length + hsi * SUITES.hsi.length) / total,
    overallPrecise: (hoiPrecise * SUITES.hoi.length + hsiPrecise * SUITES.hsi.length) / total,
  };
});

/** The rows the active filter choices show, in data order. Each filter's `"all"` keeps
 * every entry; every other choice is matched by its filter group's `matches`. */
export function rowsFor(selection) {
  return rows.filter((row) =>
    FILTER_GROUPS.every((group) => group.matches(row.entry, selection[group.key])));
}

// ── Views and filters ────────────────────────────────────────────────────────
// One view per entry. `metric` is what the bars show and the table sorts by; its unrounded
// twin (`<metric>Precise`) breaks ties.

const RANK_COLUMN = { label: "Rank" };
const MODEL_COLUMN = { label: "Model", cls: "lb-model-col" };
const GMT_COLUMN = { label: "GMT" };
const TRAINING_COLUMN = { label: "Training" };

/** A view for one task suite: a column per task, then the suite average. */
function suiteView({ key, label, suite, metric, averageLabel, caption }) {
  return {
    key,
    label,
    caption,
    chartAria: `${label} success rate comparison by policy and tracker`,
    columns: [RANK_COLUMN, MODEL_COLUMN, GMT_COLUMN, TRAINING_COLUMN]
      .concat(suite.map((taskKey) => ({ label: TASK_NAMES[taskKey], cls: "lb-num" })))
      .concat([{ label: averageLabel, cls: "lb-num" }]),
    metric: (row) => row[metric],
    tiebreak: (row) => row[`${metric}Precise`],
    cells: (row) =>
      trainingCell(row.entry) +
      suite.map((taskKey) => taskCell(row.entry, taskKey)).join("") +
      numberCell(row[metric], 2, undefined, "lb-emph"),
  };
}

export const VIEWS = [
  {
    key: "overall",
    label: "All",
    chartAria: "Success rate across all seven tasks, by policy and tracker",
    columns: [
      RANK_COLUMN,
      MODEL_COLUMN,
      GMT_COLUMN,
      TRAINING_COLUMN,
      { label: "HOI AVG", cls: "lb-num" },
      { label: "HSI AVG", cls: "lb-num" },
      { label: "All", cls: "lb-num" },
      { label: "AFR", cls: "lb-num" },
    ],
    metric: (row) => row.overall,
    tiebreak: (row) => row.overallPrecise,
    cells: (row) =>
      trainingCell(row.entry) +
      numberCell(row.hoi, 2) +
      numberCell(row.hsi, 2) +
      numberCell(row.overall, 2, undefined, "lb-emph") +
      numberCell(row.entry.afr, 2),
  },
  suiteView({
    key: "hoi",
    label: "HOI",
    suite: SUITES.hoi,
    metric: "hoi",
    averageLabel: "AVG",
    caption: "Human-Object Interaction (HOI) tasks — Football, DoubleDesk, P&PBox.",
  }),
  suiteView({
    key: "hsi",
    label: "HSI",
    suite: SUITES.hsi,
    metric: "hsi",
    averageLabel: "AVG",
    caption: "Human-Scene Interaction (HSI) tasks — OpenDoor, SitSofa, Boxing, VisNavi.",
  }),
];

// The filter groups behind the controls. Each has the options rendered in its radiogroup, the
// `matches` rule rowsFor applies, and the phrase the live region uses when the option is All.
// The first option ("all") of every group is the default.
export const FILTER_GROUPS = [
  {
    key: "gmt",
    controlId: "lb-filters",
    allSummary: "both trackers",
    options: [
      { value: "all", label: "All" },
      { value: "twist2", label: "TWIST2" },
      { value: "sonic", label: "SONIC" },
    ],
    matches: (entry, value) => value === "all" || slug(entry.gmt) === value,
  },
  {
    key: "training",
    controlId: "lb-training",
    allSummary: "all training modes",
    options: [
      { value: "all", label: "All" },
      ...Object.entries(TRAINING_MODES).map(([value, mode]) => ({ value, label: mode.label })),
    ],
    matches: (entry, value) => value === "all" || entry.training === value,
  },
];
