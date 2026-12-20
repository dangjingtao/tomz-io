import assert from "node:assert/strict";
import { browserFixture, assertLayout } from "./browser-fixture.mjs";

await browserFixture(async ({ tab, open, mount }) => {
  let links;
  for (const width of [390, 768, 1440]) {
    const touch = width === 390;
    const page = await tab(width, { hasTouch: touch, reducedMotion: "reduce" });
    await open(page, "/");
    await assertLayout(page);
    const control = page.locator("[data-stars]");
    await control.waitFor();
    const sky = await control.boundingBox();
    const copy = await page.locator(".frontispiece > div").boundingBox();
    assert(sky && copy && (copy.x + copy.width <= sky.x + 1 || copy.y + copy.height <= sky.y + 1));
    assert(Math.abs(sky.width / sky.height - 1.5) < 0.01, "Natural image ratio retained");
    const lit = () =>
      page.locator(".ancient-tree polyline").evaluateAll(async (lines) => {
        await Promise.all(lines.flatMap((l) => l.getAnimations().map((a) => a.finished)));
        return lines.filter((l) => +getComputedStyle(l).opacity > 0.1).length;
      });
    assert.equal(await lit(), 0);
    const duration = await page
      .locator(".ancient-tree polyline")
      .first()
      .evaluate((l) => getComputedStyle(l).transitionDuration);
    assert(parseFloat(duration) < 0.01, "Reduced motion respected");
    if (touch) {
      await control.tap();
      assert.equal(await control.getAttribute("aria-pressed"), "true");
      assert.equal(await lit(), 6);
      await control.tap();
    } else {
      await page.mouse.move(sky.x + (sky.width * 596) / 825, sky.y + (sky.height * 62) / 550);
      const near = await lit();
      assert(near > 0 && near < 6, "Only nearby stars should light up");
      await page.mouse.move(sky.x + 1, sky.y + sky.height - 1);
      assert.equal(await lit(), 0);
      await page.mouse.move(2, 4);
    }
    assert.equal(await lit(), 0);
    await control.focus();
    await page.keyboard.press("Enter");
    assert.equal(await lit(), 6);
    await page.keyboard.press("Escape");
    assert.equal(await lit(), 0);
    const getLinks = (p) =>
      p.locator(".home-writing h3 a").evaluateAll((nodes) => nodes.map((a) => a.pathname));
    links = await getLinks(page);
    assert(links.length >= 7 && links.every((url) => url.startsWith(mount + "/blogs/")));
    for (const category of ["共同思考", "Mira 来信"]) {
      assert(await page.locator(`.home-writing [data-group="${category}"]`).count());
    }
    assert(await page.locator(".home-writing [data-author='mira']").count());
    assert(await page.locator(".home-writing [data-author='tomz']").count());
    assert.equal(await page.locator(".home-magazine li").count(), 3);
    for (const summary of await page.locator(".colophon summary").all()) {
      await summary.click();
      assert((await page.locator(".colophon details[open]").last().innerText()).includes("整理"));
    }
    await page.locator(".home-magazine h3 a").click();
    assert(
      await page
        .locator("h1")
        .innerText()
        .then((s) => s.includes("见π")),
    );
    console.log(width, "tree, keyboard, chronology, magazine and author notes passed");
    await page.close();
  }
  const paper = await tab(390, { javaScriptEnabled: false });
  await open(paper, "/");
  assert(await paper.locator(".ancient-tree img").evaluate((el) => el.naturalWidth > 1000));
  assert(!(await paper.locator("[data-stars]").isVisible()));
  assert.deepEqual(
    await paper.locator(".home-writing h3 a").evaluateAll((nodes) => nodes.map((a) => a.pathname)),
    links,
  );
  await paper.locator(".home-magazine ol a").first().click();
  assert(await paper.locator("[data-article-body]").isVisible());
  console.log("No JS: real artwork, same published writing, feature → article passed");
});
