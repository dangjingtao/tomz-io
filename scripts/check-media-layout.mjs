import { createHash } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";
import { browserFixture } from "./browser-fixture.mjs";
import images from "../src/content/remote-images.json" with { type: "json" };

// Replay reviewed media bytes from the same URL-keyed folder used by
// inspect-remote-images. Keep the responses pending until layout settles.
const files = process.argv[3];
assert(files, "Usage: node scripts/check-media-layout.mjs DIST MEDIA_FILES");
await browserFixture(async ({ browser, address, origin }) => {
  for (const path of ["/weekly/014/", "/weekly/011/ai-designs-chips/", "/weekly/004/"]) {
    const page = await browser.newPage({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
    const gate = Promise.withResolvers();
    await page.route("**/*", async (route) => {
      const url = route.request().url();
      if (new URL(url).origin === origin) return route.continue();
      if (!images[url]) return route.abort();
      await gate.promise;
      return route.fulfill({
        contentType: images[url].type,
        path: join(files, createHash("sha256").update(url).digest("hex")),
      });
    });
    await page.goto(address(path), { waitUntil: "domcontentloaded" });
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const img of document.querySelectorAll(".markdown img")) img.loading = "eager";
    });
    const geometry = () =>
      page.evaluate(() => ({
        footer: document.querySelector(".site-footer").getBoundingClientRect().top,
        heights: [...document.querySelectorAll(".markdown img")].map((img) => img.offsetHeight),
      }));
    const before = await geometry();
    gate.resolve();
    await page.evaluate(() =>
      Promise.all([...document.querySelectorAll(".markdown img")].map((img) => img.decode())),
    );
    await page.waitForLoadState("load");
    const after = await geometry();
    const shift = after.footer - before.footer;
    console.log(path, after.heights.length, "decoded images, footer change", shift, "CSS px");
    assert(before.heights.length && before.heights.every((h) => h > 0), path);
    assert.deepEqual(after.heights, before.heights, path);
    assert(Math.abs(shift) < 1, path);
    await page.close();
  }
});
