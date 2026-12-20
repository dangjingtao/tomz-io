import assert from "node:assert/strict";
import axe from "axe-core";
import { assertLayout, browserFixture } from "./browser-fixture.mjs";

const article = "/blogs/shared-thinking/matter-awakens/";
const samples = [
  "/",
  "/blogs/",
  article,
  "/blogs/developer-life/week-fourteen-power-outage-en/",
  "/weekly/",
  "/weekly/014/",
  "/weekly/014/knuths-last-check/",
  "/books/",
  "/books/opc/",
  "/books/agent/preface/",
  "/books/huangyan/emergence/",
  "/projects/",
  "/works/",
  "/works/yuguang-vol-1/",
  "/authors/",
  "/authors/mira/",
  "/about/",
  "/submissions/",
  "/submissions/t-zt/",
  "/archive/",
  "/topics/",
  "/ideas/",
  "/search/",
];
const mobile = ["/", "/ideas/", "/weekly/014/", article, "/search/", "/works/yuguang-vol-1/"];

function luminance(hex) {
  assert.match(hex, /^#[\da-f]{6}$/i);
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((x) => {
      const channel = parseInt(x, 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function contrast(page, mode) {
  const { paper, ...ink } = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return Object.fromEntries(
      ["paper", "ink", "body", "muted", "muted-soft", "accent"].map((key) => [
        key,
        style.getPropertyValue("--" + key).trim(),
      ]),
    );
  });
  const ratios = Object.entries(ink).map(([key, value]) => {
    const [a, b] = [luminance(paper), luminance(value)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    assert(ratio >= 4.5, mode + " " + key + " " + ratio);
    return key + " " + ratio.toFixed(2);
  });
  console.log(mode, paper, ratios.join(", "));
}

await browserFixture(async ({ browser, tab, open }) => {
  console.log("Chromium", browser.version(), "axe", axe.version);
  const issues = [];
  const review = new Set();
  for (const [width, mode, paths] of [
    [1280, "light", samples],
    [390, "dark", mobile],
  ]) {
    const page = await tab(width, { colorScheme: mode, reducedMotion: "reduce" });
    for (const path of paths) {
      await open(page, path);
      await assertLayout(page);
      if (path === "/") {
        assert.equal(!!(await page.locator("html.dark").count()), mode === "dark");
        await contrast(page, mode);
      }
      await page.addScriptTag({ content: axe.source });
      const result = await page.evaluate(async () => {
        const { violations, incomplete } = await window.axe.run(document, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
          },
        });
        return {
          violations: violations.map(({ id, impact, nodes }) => ({
            id,
            impact,
            count: nodes.length,
            examples: nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
          })),
          review: incomplete.map((v) => v.id),
        };
      });
      for (const rule of result.review) review.add(rule);
      if (result.violations.length) issues.push({ width, path, violations: result.violations });
    }
    console.log(width, mode, paths.length, "sample pages inspected");
    await page.close();
  }
  console.log("Rules requiring human judgment", [...review].sort().join(", "));
  assert.deepEqual(issues, [], "Review the axe violations");

  // Reflow at the CSS width of a 1280px viewport zoomed to 400%. Diagrams,
  // tables and code may scroll inside their own containers, never the page.
  const page = await tab(320, { reducedMotion: "reduce" });
  for (const path of samples) {
    await open(page, path);
    await assertLayout(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await assertLayout(page);
    await page.setViewportSize({ width: 320, height: 900 });
  }
  await open(page, article);
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
  await page.waitForFunction(() => window.visualViewport.scale >= 1.99);
  assert(await page.locator("[data-article-body]").isVisible());
  console.log(
    "Passed 320 CSS px reflow and 200% root font on",
    samples.length,
    "pages, and 2× viewport zoom on article",
  );
});
