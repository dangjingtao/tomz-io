import assert from "node:assert/strict";
import { browserFixture, assertLayout } from "./browser-fixture.mjs";

const essay = "/blogs/mira-letters/when-i-seemed-to-fight-for-a-name";
const story = "/books/huangyan/emergence";
const evidence = "/ideas/#read-byline";
const representative = "/blogs/shared-thinking/opc-ai-engineering-control-plane";
const text = async (node) => (await node.innerText()).trim();
const follow = async (link) => {
  const url = await link.evaluate((node) => node.href);
  await link.click();
  const intended = new URL(url);
  await link
    .page()
    .waitForURL(
      (actual) =>
        actual.pathname.replace(/\/$/, "") === intended.pathname.replace(/\/$/, "") &&
        actual.hash === intended.hash,
    );
  await assertLayout(link.page());
};

await browserFixture(async ({ tab, open, mount, address }) => {
  const page = await tab(1280, { reducedMotion: "reduce" });
  const resources = [];
  page.on("request", (req) => resources.push(req.url()));
  await open(page, essay + "/");
  const footer = page.locator("[data-related-idea]");
  assert.equal(await footer.getAttribute("data-related-idea"), "byline");
  assert.match(await text(footer), /AI 推断/);
  assert.equal(await footer.locator("nav a").first().getAttribute("href"), mount + story + "/");
  assert(
    !resources.some(
      (url) => url.includes("/ideas.css") || url.includes("/sky-") || url.includes("ideas.json"),
    ),
  );
  await follow(footer.locator("nav a").last());
  assert.equal(new URL(page.url()).hash, "#read-byline");
  const pair = page.locator("#read-byline");
  assert(await pair.isVisible());
  assert.equal(await pair.locator("blockquote").count(), 2);
  assert.match(await text(pair), /Evelyn/);
  await follow(pair.locator("figcaption").last().locator("a").first());
  assert.equal(new URL(page.url()).pathname.replace(/\/$/, ""), mount + story);
  await page.goBack();
  assert(await pair.isVisible(), "Back button must restore the deep link");
  await open(page, "/ideas/");
  await page.locator(".navigable").waitFor();
  for (const width of [320, 375, 430, 740, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await assertLayout(page);
    const report = await page.evaluate(() => {
      const targets = [...document.querySelectorAll(".celestial-map a")];
      const positions = targets.map((a) => a.getBoundingClientRect());
      let closest = Infinity;
      const obscured = [];
      for (const [i, r] of positions.entries()) {
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        if (y < innerHeight && y > 0 && document.elementFromPoint(x, y)?.closest("a") !== targets[i])
          obscured.push(i);
        for (const q of positions.slice(i + 1))
          closest = Math.min(closest, Math.hypot(x - (q.x + q.width / 2), y - (q.y + q.height / 2)));
      }
      return { closest, obscured, minimum: Math.min(...positions.flatMap((r) => [r.width, r.height])) };
    });
    console.log(
      width,
      "minimum centre distance",
      report.closest.toFixed(2),
      "minimum target",
      report.minimum,
      "obscured",
      report.obscured.length,
    );
    assert.deepEqual(report.obscured, []);
    assert(report.closest >= 23.96 && report.minimum >= 23.96);
  }
  const first = page.locator("[data-star]").first();
  await first.focus();
  assert.equal(await text(page.locator("[data-star-caption]")), await first.getAttribute("aria-label"));
  await page.keyboard.press("End");
  assert(
    await page
      .locator("[data-star]")
      .last()
      .evaluate((node) => node === document.activeElement),
  );
  const before = await page.locator("[data-star]:focus").getAttribute("data-star");
  for (const arrow of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) {
    await page.keyboard.press(arrow);
    if ((await page.locator("[data-star]:focus").getAttribute("data-star")) !== before) break;
  }
  assert.notEqual(await page.locator("[data-star]:focus").getAttribute("data-star"), before);
  assert((await page.locator(".wide-sky .on").count()) > 0);
  await page.keyboard.press("Enter");
  const local = page.locator(".nearby:target");
  await local.waitFor();
  await follow(local.locator("li div a").first());
  assert(await page.locator("[data-pair]:target").isVisible());
  await open(page, representative + "/");
  await follow(page.locator(".idea-in-reader > div a"));
  assert((await local.locator("li").count()) >= 5);
  await follow(local.locator('div a[href^="#star-"]').first());
  assert((await local.locator("li").count()) >= 2);
  await page.goto(address("/ideas/#read-unavailable"));
  await page.locator(".navigable").waitFor();
  assert.match(await text(page.locator("[data-star-caption]")), /当前版本/);
  await page.close();

  for (const js of [true, false]) {
    const mobile = await tab(390, {
      javaScriptEnabled: js,
      hasTouch: true,
      colorScheme: "dark",
      reducedMotion: "reduce",
    });
    await open(mobile, "/");
    await mobile.locator(".ancient-tree figcaption a").tap();
    await mobile.waitForURL("**/ideas/");
    await assertLayout(mobile);
    const dot = mobile.locator("[data-star]").nth(4);
    await dot.tap();
    const selection = mobile.locator(".nearby:target");
    await selection.waitFor();
    await follow(selection.locator("li div a").first());
    assert(await mobile.locator("[data-pair]:target").isVisible());
    await mobile.goto(address(evidence));
    assert(await mobile.locator("#read-byline").isVisible());
    await mobile.goto(address("/ideas/#read-unplug"));
    assert.match(await text(mobile.locator("#read-unplug")), /第十四周/);
    await mobile.locator("#unconnected summary").tap();
    const isolated = mobile.locator("#unconnected a").first();
    await follow(isolated);
    assert(await mobile.locator("[data-article-body]").isVisible());
    assert.equal(await mobile.locator(".idea-in-reader").count(), 0);
    await mobile.close();
    console.log(
      "Dark mobile · touch · JS",
      js,
      "· profile, citation, inference and independent reading passed",
    );
  }
});
