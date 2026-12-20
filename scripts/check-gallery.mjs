import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { browserFixture, assertLayout } from "./browser-fixture.mjs";
import { verifyComicBuild } from "./comic-pipeline/verify-lib.mjs";
import release from "../src/features/works/published-manifest.json" with { type: "json" };

const dir = process.env.COMIC_BUILD;
const url = "https://assets.tomz.io/mira/comics/yuguang-vol-1/current/";
const work = "/works/yuguang-vol-1/";
if (dir) {
  const checked = await verifyComicBuild(dir);
  assert.deepEqual(checked.errors, []);
  assert.deepEqual(checked.manifest, release, "Use the exact published comic release");
}
assert.deepEqual(
  release.pages.map((p) => p.number),
  Array.from({ length: 32 }, (_, i) => i + 1),
);
assert.deepEqual(release.missingPages, []);
const files = [release.cover, ...release.pages].flatMap((p) => p.sources);
assert.equal(new Set(files.map((s) => s.src)).size, files.length);
console.log(
  release.edition,
  files.length,
  "distinct images",
  dir ? "verified against media directory" : "offline fallback test",
);

await browserFixture(async ({ tab, open, mount }) => {
  const page = await tab(1280, { reducedMotion: "reduce" });
  await open(page, "/projects/");
  assert.equal(await page.locator(".project").count(), 4);
  assert.equal(await page.locator(".project .project-sites").count(), 4);
  assert.equal(await page.locator('.project-sites a[href^="https://github.com/"]').count(), 4);
  assert.equal(await page.locator('.project-sites a[href^="https://mira.tomz.io/"]').count(), 2);
  await page.locator('.project h2 a[href$="/projects/com-design/"]').click();
  assert.equal(await page.locator(".byline .authors").innerText(), "Tomz Dang");
  await page.locator(".project-links summary").click();
  await page.locator(".project-links li > a").first().click();
  assert.match(page.url(), /repeated-operations-as-product-capability/);
  assert.equal(await page.locator(".byline .authors").innerText(), "Tomz Dang");
  await page.locator(".return-link").click();
  assert.equal(new URL(page.url()).pathname, mount + "/projects/com-design/");
  await open(page, "/projects/uichat-mira-mobile/");
  await page.locator(".project-links summary").click();
  await page.locator('.project-links li > a[href$="/august-development-retrospective/"]').click();
  assert.equal(await page.locator(".project-sources a").count(), 2);
  await page.locator('.project-sources a[href$="/uichat-mira/"]').click();
  assert.equal(new URL(page.url()).pathname, mount + "/projects/uichat-mira/");
  await page.close();
  console.log("Projects → native note → project and project → shared blog → another project passed");

  const button = (tab, name) => tab.getByRole("button", { name, exact: true });
  for (const touch of [false, true]) {
    const view = await tab(touch ? 390 : 1280, { hasTouch: touch, reducedMotion: "reduce" });
    const requests = [];
    view.on("request", (request) => requests.push(request.url()));
    if (dir)
      await view.route(url + "**", async (route) => {
        const file = route.request().url().slice(url.length);
        assert(files.some((item) => item.src === file));
        await route.fulfill({ body: readFileSync(join(dir, file)), contentType: "image/webp" });
      });
    const pages = () => requests.filter((link) => link.startsWith(url + "pages/"));
    await open(view, "/works/");
    await view.locator(".gallery h2").click();
    await assertLayout(view);
    const launch = view.locator("[data-comic]");
    await launch.waitFor();
    assert.equal(await view.locator(".byline .authors").innerText(), "Tomz Dang × Mira");
    assert.equal(await view.locator(".comic-launch nav a").count(), 32);
    assert.equal(await view.locator(".comic-dialog").count(), 0);
    assert.equal(pages().length, 0, "No comic pages requested at rest");
    assert(!requests.some((r) => r.includes("/optional/open-")), "Load the reader only on request");
    if (!dir) await view.locator(".comic-cover.thumbnail").waitFor();
    if (touch) await launch.tap();
    else {
      await launch.focus();
      await view.keyboard.press("Enter");
    }
    const stage = view.locator(".comic-stage");
    const indicator = view.locator(".comic-page-indicator");
    const verifyPage = async (n) => {
      await view.waitForFunction(
        (n) => document.querySelector(".comic-page-indicator")?.textContent.startsWith("第 " + n + " 页"),
        n,
      );
      if (dir) await stage.locator("img").evaluate((img) => img.decode());
      else await stage.locator(".comic-error").waitFor();
      assert((await indicator.innerText()).includes("/32"));
    };
    await verifyPage(1);
    assert.equal(pages().length, 1);
    assert(await button(view, "上一页").isDisabled());
    if (touch) {
      const client = await view.context().newCDPSession(view);
      async function swipe(from, to) {
        for (const [type, x] of [
          ["touchStart", from],
          ["touchMove", from + (to - from) * 0.28],
          ["touchMove", from + (to - from) * 0.68],
          ["touchMove", to],
          ["touchEnd", null],
        ]) {
          // Model a finger crossing the screen in 240 ms. A synthetic zero-duration
          // fling suppresses the subsequent tap in Chromium even without rotation.
          if (type !== "touchStart") await view.waitForTimeout(60);
          await client.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: x === null ? [] : [{ x, y: 310 }],
          });
        }
      }
      await swipe(315, 90);
      await verifyPage(2);
      await swipe(60, 315);
      await verifyPage(1);
      await view.setViewportSize({ width: 844, height: 390 });
      await view.waitForFunction(() => matchMedia("(orientation: landscape)").matches);
      await button(view, "下一页").tap();
    } else {
      await view.keyboard.press("ArrowRight");
    }
    await verifyPage(2);
    if (touch) await button(view, "放大").tap();
    else await view.keyboard.press("Equal");
    await view.locator(".comic-stage.is-zoomed").waitFor();
    assert(await button(view, "下一页").isDisabled());
    if (dir) {
      const image = stage.locator("img");
      await image.evaluate((img) => img.decode());
      const box = await stage.boundingBox();
      await view.mouse.move(box.width / 2, box.height / 2);
      await view.mouse.down();
      await view.mouse.move(box.width / 2 + 65, box.height / 2 + 30, { steps: 4 });
      await view.mouse.up();
      assert.match(await image.getAttribute("style"), /translate3d\(65px, 30px, 0(px)?\) scale\(2\)/);
    }
    await view.keyboard.press("Escape");
    await view.locator(".comic-stage:not(.is-zoomed)").waitFor();
    await button(view, "目录").click();
    await view.locator(".comic-directory-head button:focus").waitFor();
    await view.keyboard.press("Escape");
    await view.locator(".comic-toolbar-bottom button:focus").waitFor();
    await button(view, "目录").click();
    assert.equal(await view.locator(".comic-directory-grid button").count(), 32);
    await button(view, "第 22 页").click();
    await verifyPage(22);
    await view.keyboard.press("End");
    await verifyPage(32);
    assert(await button(view, "下一页").isDisabled());
    await view.keyboard.press("Home");
    await verifyPage(1);
    await view.keyboard.press("ArrowRight");
    await verifyPage(2);
    if (touch) await button(view, "退出阅读").tap();
    else await view.keyboard.press("Escape");
    await view.locator("[data-comic]:focus").waitFor();
    await launch.click();
    await verifyPage(2);
    await button(view, "退出阅读").click();
    await view.locator("[data-comic]:focus").waitFor();
    await view.close();
    console.log(
      touch ? "Touch and rotation" : "Keyboard",
      "one page at opening, zoom, 22, 32, exit, focus and resumption passed",
    );
  }
  const paper = await tab(390, { javaScriptEnabled: false });
  await open(paper, work);
  assert(!(await paper.locator("[data-comic]").isVisible()));
  await paper.locator(".comic-launch summary").click();
  assert.equal(await paper.locator(".comic-launch nav a:visible").count(), 32);
  assert.equal(
    await paper.locator(".comic-launch nav a").nth(21).getAttribute("href"),
    url + release.pages[21].sources.at(-1).src,
  );
  await paper.close();
  console.log("No JS: all direct image links accessible, including 22");
});
