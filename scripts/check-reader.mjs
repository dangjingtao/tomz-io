import assert from "node:assert/strict";
import { assertLayout, browserFixture } from "./browser-fixture.mjs";

const essay = "/blogs/shared-thinking/matter-awakens/";
const longTitle = "/blogs/shared-thinking/mira-forge-local-ai-orchestrator/";
const mixed = "/blogs/developer-life/week-fourteen-power-outage-en/";
const routes = ["/", "/blogs/", essay, longTitle, mixed, "/weekly/014/", "/books/agent/preface/"];
await browserFixture(async ({ browser, tab, open, address }) => {
  console.log("Chromium", browser.version());
  for (const width of [390, 768, 1440]) {
    const page = await tab(width, { reducedMotion: "reduce" });
    for (const path of routes) {
      await open(page, path);
      await assertLayout(page);
      if (path === essay) {
        assert.equal(await page.locator(".byline .authors").innerText(), "Tomz Dang × Mira");
        assert.equal(await page.locator(".opening-image").count(), 0);
        const { size, measure, line, heading } = await page.evaluate(() => {
          const el = document.querySelector("[data-article-body]");
          const body = getComputedStyle(el);
          return {
            size: parseFloat(body.fontSize),
            measure: el.clientWidth,
            line: parseFloat(body.lineHeight),
            heading: getComputedStyle(document.querySelector("h1")).fontFamily,
          };
        });
        assert(size >= 16 && measure <= 720 && line / size >= 1.7 && /Serif|Songti/.test(heading));
        await page.keyboard.press("Tab");
        assert.equal(await page.locator(":focus").getAttribute("href"), "#main");
        await page.keyboard.press("Enter");
        await page.waitForSelector("main:focus");
        const theme = page.locator("[data-theme-toggle]");
        await theme.focus();
        await page.keyboard.press("Enter");
        assert(await page.locator("html.dark").count());
      }
      if (path === longTitle) {
        assert(await page.locator("html.dark").count(), "Theme persists across page transitions");
        assert(await page.locator(".markdown pre").count());
        await page.locator("[data-theme-toggle]").click();
      }
    }
    await open(page, "/");
    if (width === 390) {
      await page.locator("[data-menu]").focus();
      await page.keyboard.press("Enter");
      assert(await page.locator("#navigation a:focus").count());
      await page.keyboard.press("Escape");
      assert(await page.locator("[data-menu]:focus").count());
      assert(!(await page.locator("#navigation").isVisible()));
    }
    await page.keyboard.press("Control+k");
    await page.waitForURL(address("/search/"));
    await page.close();
    console.log(width + "px passed", routes.length, "pages, typography, keyboard and theme");
  }

  const paper = await tab(390, { javaScriptEnabled: false });
  await open(paper, "/");
  await paper.locator("#navigation a").first().click();
  await paper.locator(`.entry-list a[href$="matter-awakens/"]`).first().click();
  assert((await paper.locator("[data-article-body]").textContent()).includes("物质"));
  await paper.locator(".outline summary").click();
  await paper.locator(".folio-toc a").first().click();
  assert(await paper.locator(":target").count());
  await open(paper, "/not-a-real-page/", 404);
  assert.equal(await paper.locator("meta[name=robots]").getAttribute("content"), "noindex,nofollow");
  await paper.locator("main a").first().click();
  assert.equal(paper.url(), address("/"));
  await paper.close();
  console.log("No JS: home → blog → article → heading, 404 → home passed");
});
