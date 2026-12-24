import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = join(here, "..");
const baseline = JSON.parse(readFileSync(join(here, "baseline.json"), "utf8"));

const WIDTHS = [1280, 1080, 760];

/** The leaderboard table is the last thing the page draws, so it marks the page as ready. */
async function openPage(page) {
  await page.goto("/");
  await page.waitForSelector("#lb-body-overall tr");
  await page.evaluate(() => document.fonts.ready);
}

// The page's collections, exactly. These are content: they change when the page changes, and
// the numbers mirror copy the page itself states ("seven leg-critical tasks"). The leaderboard's
// data is asserted from the rendered page instead, so adding an entry stays a one-line edit.
test("renders every collection the content tables declare", async ({ page }) => {
  await openPage(page);

  const counts = await page.evaluate((selectors) => {
    const count = (selector) => document.querySelectorAll(selector).length;
    return Object.fromEntries(selectors.map(([name, selector]) => [name, count(selector)]));
  }, [
    ["clipGroups", ".task-media-pair, .example-video-pair, .inline-media-grid"],
    ["mediaCards", ".media-card"],
    ["videos", "video"],
    ["taskRows", ".task-row"],
    ["scenarioRows", ".scenario-row"],
    ["protocolCards", ".protocol-card"],
    ["exampleCards", ".example-card"],
    ["pipelineStepCards", ".pipeline-step-card"],
    ["resourceCards", ".resource-card"],
    ["resourceWide", ".resource-card-wide"],
    ["tocItems", ".content-toc-item"],
    ["tocSubItems", ".content-toc-subitem"],
    ["bibtexLines", ".bibtex-box span"],
  ]);

  expect(counts).toEqual(baseline.contract);
});

test("every table-of-contents link has a target on the page", async ({ page }) => {
  await openPage(page);

  const unresolved = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".content-toc-item, .content-toc-subitem"))
      .map((link) => link.getAttribute("href"))
      .filter((href) => !document.querySelector(href))
  );

  expect(unresolved).toEqual([]);
});

test("every section is a named landmark", async ({ page }) => {
  await openPage(page);

  const unnamed = await page.evaluate(() =>
    Array.from(document.querySelectorAll("section"))
      .filter((section) => !section.getAttribute("aria-label") && !section.getAttribute("aria-labelledby"))
      .map((section) => section.id || "(no id)")
  );

  expect(unnamed).toEqual([]);
});

test("carries the documented anchors, outgoing links and control labels", async ({ page }) => {
  await openPage(page);

  const found = await page.evaluate(() => ({
    anchors: Array.from(document.querySelectorAll("[id]")).map((element) => element.id),
    links: Array.from(document.querySelectorAll("a[href^='http']")).map((anchor) => anchor.href),
    segments: Array.from(document.querySelectorAll(".lb-seg")).map((control) =>
      Array.from(control.querySelectorAll(".lb-seg-item")).map((item) => item.textContent.trim())
    ),
    models: [
      ...new Set(
        Array.from(document.querySelectorAll(".lb-model-name, .lb-model-link")).map((name) => name.textContent.trim())
      ),
    ].sort(),
  }));

  // The ids the docs promise, and every address the page points at. Both caught real drift:
  // a renamed anchor and a wrong-but-live URL both pass the other tests.
  expect(baseline.anchors.filter((id) => !found.anchors.includes(id)), "documented anchors").toEqual([]);
  expect(baseline.links.filter((href) => !found.links.includes(href)), "outgoing links").toEqual([]);
  expect(found.segments).toEqual(baseline.segments);
  expect(found.models).toEqual(baseline.models);
});

test("clips are fetched on approach, and a group loops as one", async ({ page }) => {
  await openPage(page);

  const atTop = await page.evaluate(() => {
    const videos = Array.from(document.querySelectorAll("video"));
    return {
      preload: [...new Set(videos.map((video) => video.getAttribute("preload")))],
      autoplay: videos.filter((video) => video.hasAttribute("autoplay")).length,
      playing: videos.filter((video) => !video.paused).length,
    };
  });
  expect(atTop).toEqual({ preload: ["none"], autoplay: 0, playing: 0 });

  // A grouped clip must not keep its own loop, or it drifts from its partner.
  await page.locator("#tasks").scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => document.querySelectorAll("video.loop").length)).toBe(0);
  await expect
    .poll(() => page.evaluate(() => Array.from(document.querySelectorAll("video")).filter((v) => !v.paused).length))
    .toBeGreaterThan(0);
});

test("the leaderboard controls re-render without console errors", async ({ page }) => {
  const problems = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(String(error)));

  await openPage(page);

  // All three controls are the same segmented control: a thumb and one selected item each.
  const controls = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".lb-controls .lb-seg")).map((control) => ({
      items: control.querySelectorAll(".lb-seg-item").length,
      thumbs: control.querySelectorAll(".lb-seg-thumb").length,
      selected: control.querySelectorAll('[aria-selected="true"], [aria-checked="true"]').length,
    }))
  );
  expect(controls).toEqual([
    { items: 3, thumbs: 1, selected: 1 },
    { items: 3, thumbs: 1, selected: 1 },
    { items: 4, thumbs: 1, selected: 1 },
  ]);

  // Every view draws the same entries, and each view's chart agrees with its own table.
  const perView = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".lb-panel")).map((panel) => ({
      rows: panel.querySelectorAll(".lb-table tbody tr").length,
      bars: panel.querySelectorAll(".lb-chart-row").length,
    }))
  );
  const entries = perView[0].rows;
  expect(entries).toBeGreaterThan(1);
  expect(perView.every((view) => view.rows === entries && view.bars === entries)).toBe(true);

  // Every row has one training tag; the unfiltered board spans all three modes.
  const training = await page.evaluate(() =>
    Array.from(document.querySelectorAll("#lb-body-overall tr")).map((row) => ({
      tags: row.querySelectorAll(".lb-training").length,
      label: row.querySelector(".lb-training")?.textContent.trim(),
    }))
  );
  expect(training.every((row) => row.tags === 1)).toBe(true);
  const trainingLabels = training.map((row) => row.label);
  expect(new Set(trainingLabels)).toEqual(new Set(["Single-task", "Multi-task", "Agent"]));
  await expect(page.locator("#lb-empty")).toBeHidden();

  // The GMT filter narrows every view at once, and only to the tracker it names.
  await page.locator('[data-gmt="sonic"]').click();
  const filtered = await page.evaluate(() => ({
    counts: Array.from(document.querySelectorAll(".lb-table tbody")).map((body) => body.children.length),
    trackers: [
      ...new Set(Array.from(document.querySelectorAll(".lb-table .lb-gmt")).map((chip) => chip.textContent.trim())),
    ],
    trainingLabels: Array.from(document.querySelectorAll("#lb-body-overall .lb-training")).map((tag) =>
      tag.textContent.trim()
    ),
  }));
  expect(filtered.trackers).toEqual(["SONIC"]);
  expect(new Set(filtered.counts).size).toBe(1);
  expect(filtered.counts[0]).toBeLessThan(entries);
  await expect(page.locator('[data-gmt="sonic"]')).toHaveAttribute("aria-checked", "true");

  // Each training option narrows every view to its own tag and re-counts the set.
  for (const [value, label] of [
    ["single", "Single-task"],
    ["multi", "Multi-task"],
    ["agent", "Agent"],
  ]) {
    await page.locator(`[data-training="${value}"]`).click();
    const scoped = await page.evaluate(() => ({
      counts: [...document.querySelectorAll(".lb-table tbody")].map((body) => body.children.length),
      labels: [
        ...new Set(
          [...document.querySelectorAll(".lb-table .lb-training")].map((tag) => tag.textContent.trim())
        ),
      ],
    }));
    expect(scoped.labels).toEqual([label]);
    const expected = filtered.trainingLabels.filter((candidate) => candidate === label).length;
    expect(scoped.counts).toEqual([expected, expected, expected]);
    await expect(page.locator(`[data-training="${value}"]`)).toHaveAttribute("aria-checked", "true");
  }
  await expect(page.locator("#lb-live")).toHaveText("All view — 1 entry, SONIC, Agent.");

  // A combination with no entries says so instead of leaving three empty views.
  await page.locator('[data-gmt="twist2"]').click();
  await expect(page.locator("#lb-empty")).toBeVisible();
  await expect(page.locator("#lb-panels")).toBeHidden();
  await expect(page.locator("#lb-live")).toHaveText("All view — 0 entries, TWIST2, Agent.");

  // Restore one filter: the TWIST2 single-task entries are visible again.
  await page.locator('[data-training="all"]').click();
  await expect(page.locator("#lb-empty")).toBeHidden();
  await expect(page.locator("#lb-body-overall tr")).toHaveCount(4);

  // One view at a time.
  await page.locator("#lb-tabs .lb-seg-item").nth(1).click();
  await expect(page.locator("#lb-panel-hoi")).toBeVisible();
  await expect(page.locator("#lb-panel-overall")).toBeHidden();

  // Back to the unfiltered overall view, then jump from a bar to its row.
  await page.locator("#lb-tabs .lb-seg-item").nth(0).click();
  await page.locator('[data-gmt="all"]').click();
  await expect(page.locator("#lb-body-overall tr")).toHaveCount(entries);

  await page.locator("#lb-chart-overall .lb-chart-row").first().click();
  await expect(page.locator("#lb-body-overall tr.is-selected")).toHaveCount(1);

  expect(problems).toEqual([]);
});

for (const width of WIDTHS) {
  test(`layout holds at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page);

    const measured = await page.evaluate(() => ({
      bodyHeight: document.body.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    const expected = baseline.layout[String(width)];

    // Height follows font metrics, which differ between machines, so this is a band:
    // wide enough for another platform, tight enough that a section failing to render
    // falls outside it.
    expect(measured.bodyHeight).toBeGreaterThan(expected.bodyHeight * (1 - baseline.bodyHeightTolerance));
    expect(measured.bodyHeight).toBeLessThan(expected.bodyHeight * (1 + baseline.bodyHeightTolerance));

    // 760px overflows horizontally by design (see docs/design.md); no width may get worse.
    expect(measured.scrollWidth).toBeLessThanOrEqual(expected.scrollWidth + baseline.scrollWidthSlack);
  });
}

test("shipped assets stay within the weight budget", () => {
  const files = [];
  (function walk(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = join(directory, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push({ path: full, bytes: statSync(full).size });
    }
  })(join(root, "assets"));

  const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;
  const overBudget = files
    .filter((file) => file.bytes > baseline.assetBudget.maxFileBytes)
    .map((file) => `${file.path.replace(`${root}/`, "")} (${mb(file.bytes)})`);
  expect(overBudget, "single asset over the per-file budget").toEqual([]);

  const total = files.reduce((sum, file) => sum + file.bytes, 0);
  expect(total, `assets total ${mb(total)}`).toBeLessThanOrEqual(baseline.assetBudget.maxTotalBytes);
});
