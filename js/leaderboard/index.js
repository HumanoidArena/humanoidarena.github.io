/**
 * Leaderboard wiring: the choices a reader makes (which view, tracker and training mode),
 * the announcements they produce, and the entry point that ties the data to the panels.
 */

import { mountControl, trackThumbPositions } from "./control.js";
import { FILTER_GROUPS, LB_UPDATED, VIEWS, rowsFor } from "./data.js";
import { mountPanels, redrawMotion, renderPanels, revealChartsOnScroll, selectRow } from "./panels.js";

// The view on screen, so a filter change knows what to animate.
let activeViewKey = VIEWS[0].key;

// The filters are global: they apply to every view, so switching views never changes which
// entries are on screen. One value per group, every group starting on its first (All) option.
const activeFilters = Object.fromEntries(
  FILTER_GROUPS.map((group) => [group.key, group.options[0].value])
);

const tabAttributes = (view, selected) =>
  `id="lb-tab-${view.key}" role="tab" aria-selected="${selected}" aria-controls="lb-panel-${view.key}"`;

const filterAttributes = (group) => (option, selected) =>
  `role="radio" aria-checked="${selected}" data-${group.key}="${option.value}"`;

function activeViewName() {
  const view = VIEWS.find((candidate) => candidate.key === activeViewKey);
  return view ? `${view.label} view` : "View";
}

// "SONIC, Multi-task", or a group's own phrase when its option is All ("both trackers").
function filterSummary() {
  return FILTER_GROUPS.map((group) => {
    const value = activeFilters[group.key];
    if (value === "all") return group.allSummary;
    return group.options.find((option) => option.value === value).label;
  }).join(", ");
}

// The tables are drawn client-side, so a redraw is otherwise invisible to a screen reader.
function announce(prefix) {
  const live = document.getElementById("lb-live");
  if (!live) return;
  const count = rowsFor(activeFilters).length;
  live.textContent = `${prefix} — ${count} ${count === 1 ? "entry" : "entries"}, ${filterSummary()}.`;
}

function startControls(tabControl, filterControls) {
  const panels = VIEWS.map((view) => document.getElementById(`lb-panel-${view.key}`));

  mountControl(tabControl, VIEWS, tabAttributes, (index) => {
    panels.forEach((panel, i) => {
      if (panel) panel.hidden = i !== index;
    });
    activeViewKey = VIEWS[index].key;
    redrawMotion(activeViewKey);
    announce(activeViewName());
  });

  FILTER_GROUPS.forEach((group, groupIndex) => {
    mountControl(filterControls[groupIndex], group.options, filterAttributes(group), (optionIndex) => {
      activeFilters[group.key] = group.options[optionIndex].value;
      renderPanels(rowsFor(activeFilters));
      redrawMotion(activeViewKey);
      announce(activeViewName());
    });
  });

  trackThumbPositions([tabControl, ...filterControls]);
}

export function startLeaderboard() {
  const panelHost = document.getElementById("lb-panels");
  const tabControl = document.getElementById("lb-tabs");
  const filterControls = FILTER_GROUPS.map((group) => document.getElementById(group.controlId));
  if (!panelHost || !tabControl || filterControls.some((control) => !control)) return;

  mountPanels(panelHost);
  startControls(tabControl, filterControls);

  const updated = document.getElementById("lb-updated");
  if (updated) updated.textContent = LB_UPDATED;

  document.querySelectorAll(".lb-chart").forEach((chart) => {
    chart.addEventListener("click", (event) => {
      const button = event.target.closest(".lb-chart-row");
      if (!button || !chart.contains(button)) return;
      selectRow(button, button.getAttribute("data-target"), chart.id.replace("lb-chart-", ""));
    });
  });

  renderPanels(rowsFor(activeFilters));
  revealChartsOnScroll();
}
