import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { routeFile } from "./route-file.mjs";

const dir = process.argv[2] || "dist";
const base = process.env.EXPECTED_BASE ? "/tomz-io" : "";
const port = process.env.PORT || "4563";
const origin = "http://127.0.0.1:" + port;
const sitemap = load(readFileSync(dir + "/sitemap.xml", "utf8"), { xml: true });
const candidates = sitemap("loc").toArray().map((el) => new URL(sitemap(el).text()).pathname)
  .filter((path) => /^\/weekly\/\d+\/[^/]+$/.test(path.slice(base.length)))
  .map((path) => {
    const html = load(readFileSync(routeFile(dir, path.slice(base.length)), "utf8"));
    const images = html("[data-article-body] p > img:only-child").toArray()
      .map((el) => html(el).attr("src")).filter(Boolean);
    return { path, images };
  }).sort((a, b) => b.images.length - a.images.length);
const selected = candidates[0];
assert(selected && selected.images.length > 1, "A multi-image article is required");
const sources = new Set(selected.images.map((src) => new URL(src, origin + selected.path).href));
const first = new URL(selected.images[0], origin + selected.path).href;
const last = new URL(selected.images.at(-1), origin + selected.path).href;
const server = spawn(process.execPath, ["scripts/serve-pages-like.mjs", dir, base || "/", port], {
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block",
  });
  const requests = new Set();
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (sources.has(url) && route.request().resourceType() === "image") {
      requests.add(url);
      // Controlled response, not an assertion about source image dimensions or bytes.
      await new Promise((resolve) => setTimeout(resolve, 300));
      return route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><rect width="1920" height="1080" fill="#aaa"/></svg>',
      });
    }
    return new URL(url).origin === origin ? route.continue() : route.abort();
  });
  await page.goto(origin + selected.path);
  await page.locator(".share-button").waitFor();
  const gallery = page.locator("[data-article-body] p > img:only-child");
  assert.equal(await gallery.count(), selected.images.length);
  assert.equal(await gallery.first().getAttribute("loading"), null);
  assert.equal(await gallery.last().getAttribute("loading"), "lazy");
  await page.waitForTimeout(1200);
  const initial = requests.size;
  assert(requests.has(first), "Lead illustration must load");
  assert(initial < sources.size && !requests.has(last), "Far-away images must not be fetched on first reading");
  // Native TOC targets must remain usable with unloaded earlier images.
  const heading = page.locator("[data-article-body] h2[id]").last();
  if (await heading.count()) {
    await heading.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    const before = await heading.evaluate((el) => el.getBoundingClientRect().top);
    await page.waitForTimeout(900);
    const after = await heading.evaluate((el) => el.getBoundingClientRect().top);
    assert(Math.abs(after - before) < 20, "Lazy media must not displace the selected heading");
  }
  await gallery.last().evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await page.waitForFunction(() => {
    const images = document.querySelectorAll("[data-article-body] p > img:only-child");
    const last = images[images.length - 1];
    return last.complete && last.naturalWidth > 0;
  });
  assert(requests.has(last), "Deferred illustration must load on arrival");
  console.log("Reading image requests", selected.path, { total: sources.size, initial, afterScroll: requests.size });
} finally {
  await browser?.close();
  server.kill();
}
