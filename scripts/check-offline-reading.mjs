import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync, renameSync } from "node:fs";
import { load } from "cheerio";
import { routeFile } from "./route-file.mjs";

const dir = process.argv[2] || "dist";
const base = process.env.EXPECTED_BASE ? "/tomz-io" : "";
const port = process.env.PORT || "4539";
const origin = "http://127.0.0.1:" + port;
const sitemap = load(readFileSync(dir + "/sitemap.xml", "utf8"), { xml: true });
const candidates = sitemap("loc").toArray().map((el) => new URL(sitemap(el).text()).pathname)
  .filter((path) => /^\/weekly\/\d+\/[^/]+$/.test(path.slice(base.length)));
const first = candidates.find((path) => {
  const html = load(readFileSync(routeFile(dir, path.slice(base.length)), "utf8"));
  return html(".folio-page-nav a").length > 0;
});
assert(first, "A published magazine story with adjacent reading is needed");
const server = spawn(process.execPath, ["scripts/serve-pages-like.mjs", dir, base || "/", port], {
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  let transient;
  await context.route("**/*", (r) => {
    if (transient && r.request().url() === origin + transient.path)
      return r.fulfill({ status: transient.status, contentType: "text/html", body: "<h1>Temporary origin error</h1>" });
    return new URL(r.request().url()).origin === origin ? r.continue() : r.abort();
  });
  const page = await context.newPage();
  const hasCached = (path) => page.evaluate(async ({ path, base }) => {
    const cache = await caches.open("tomz-public-reading-" + base + "/");
    return Boolean(await cache.match(new URL(path, location.origin)));
  }, { path, base });
  await page.goto(origin + first);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 20000 });
  // A first-ever page can finish reading before the worker claims it.
  await page.locator(".reading-meta").waitFor();
  for (let attempt = 0; attempt < 30 && !(await hasCached(first)); attempt++) await page.waitForTimeout(200);
  assert(await hasCached(first), "First reading must be admitted after worker activation");
  const next = page.locator(".folio-page-nav a").last();
  const second = await next.getAttribute("href");
  assert(second && second !== first);
  const navigations = [];
  page.on("request", (req) => { if (req.isNavigationRequest()) navigations.push(req.url()); });
  await next.evaluate((el) => el.click());
  await page.waitForURL(origin + second);
  await page.locator("[data-article-body]").waitFor();
  assert.equal(navigations.length, 0, "Adjacent article must use same-document navigation");
  const title = await page.locator("main h1").innerText();
  for (let attempt = 0; attempt < 30 && !(await hasCached(second)); attempt++) await page.waitForTimeout(200);
  assert(await hasCached(second), "A story read through SPA navigation must be admitted to the existing reading cache");
  await context.setOffline(true);
  for (const path of [first, second]) {
    const fresh = await context.newPage();
    const response = await fresh.goto(origin + path, { waitUntil: "domcontentloaded" });
    assert.equal(response?.status(), 200);
    await fresh.locator("[data-article-body]").waitFor();
    if (path === second) assert.equal(await fresh.locator("main h1").innerText(), title);
    await fresh.close();
  }
  await context.setOffline(false);
  // A temporary upstream error must not discard an available reading.
  for (const status of [503, 404]) {
    transient = { path: second, status };
    const fresh = await context.newPage();
    assert.equal((await fresh.goto(origin + second, { waitUntil: "domcontentloaded" }))?.status(), status);
    assert(await hasCached(second), "An unrelated origin error must not discard the cached story");
    await fresh.close();
  }
  transient = undefined;
  // Both clean-URL spellings can occur in a reading cache; unrelated cache
  // namespaces on the same origin must not be affected.
  await page.evaluate(async ({ second, base }) => {
    const cache = await caches.open("tomz-public-reading-" + base + "/");
    const cached = await cache.match(new URL(second, location.origin));
    await cache.put(new URL(second + "/", location.origin), cached.clone());
    const unrelated = await caches.open("offline-regression-unrelated");
    await unrelated.put(new URL(second, location.origin), cached.clone());
  }, { second, base });
  assert(await hasCached(second + "/"));
  // Online withdrawal must still return a true 404 rather than an older
  // snapshot. Temporarily remove only the generated test output.
  const withdrawn = routeFile(dir, second.slice(base.length));
  renameSync(withdrawn, withdrawn + ".withdrawn");
  try {
    const fresh = await context.newPage();
    const response = await fresh.goto(origin + second, { waitUntil: "domcontentloaded" });
    assert.equal(response?.status(), 404);
    await fresh.close();
    assert(!(await hasCached(second)), "Confirmed site withdrawal must discard the previous cached story");
    assert(!(await hasCached(second + "/")), "The alternative clean-URL spelling must also be discarded");
    assert(await page.evaluate(async (second) => Boolean(await (await caches.open("offline-regression-unrelated")).match(new URL(second, location.origin))), second), "Unrelated caches must remain untouched");
    await context.setOffline(true);
    try {
      const retained = await context.newPage();
      assert.equal((await retained.goto(origin + first, { waitUntil: "domcontentloaded" }))?.status(), 200);
      await retained.close();
      const absent = await context.newPage();
      await assert.rejects(absent.goto(origin + second, { waitUntil: "domcontentloaded" }), /net::ERR_FAILED|net::ERR_INTERNET_DISCONNECTED/);
      await absent.close();
    } finally {
      await context.setOffline(false);
    }
  } finally {
    renameSync(withdrawn + ".withdrawn", withdrawn);
  }
  // Republish the identical URL and verify normal admission resumes.
  const republished = await context.newPage();
  assert.equal((await republished.goto(origin + second, { waitUntil: "domcontentloaded" }))?.status(), 200);
  for (let attempt = 0; attempt < 30 && !(await hasCached(second)); attempt++) await page.waitForTimeout(200);
  assert(await hasCached(second), "Republished story must return to the reading cache");
  await republished.close();
  await context.setOffline(true);
  const reopened = await context.newPage();
  assert.equal((await reopened.goto(origin + second, { waitUntil: "domcontentloaded" }))?.status(), 200);
  await reopened.close();
  await context.setOffline(false);
  transient = { path: second, status: 410 };
  const gone = await context.newPage();
  assert.equal((await gone.goto(origin + second, { waitUntil: "domcontentloaded" }))?.status(), 410);
  assert(!(await hasCached(second)), "A same-site 410 must also discard the cached story");
  await gone.close();
  transient = undefined;
  const wechat = await browser.newContext({
    userAgent: "Mozilla/5.0 Mobile MicroMessenger/8.0.60",
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  await wechat.route("**/*", (r) => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
  const embedded = await wechat.newPage();
  await embedded.goto(origin + first);
  await embedded.locator(".reading-meta").waitFor();
  await embedded.waitForTimeout(500);
  assert.equal(await embedded.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
  assert.equal(await embedded.evaluate(async () => (await caches.keys()).some((key) => key.startsWith("tomz-public-reading-"))), false);
  await wechat.close();
  console.log("Offline reading, online withdrawal and WeChat isolation verified", first, second);
} finally {
  await browser?.close();
  server.kill();
}
