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
  await context.route("**/*", (r) => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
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
  // Online withdrawal must still return a true 404 rather than an older
  // snapshot. Temporarily remove only the generated test output.
  const withdrawn = routeFile(dir, second.slice(base.length));
  renameSync(withdrawn, withdrawn + ".withdrawn");
  try {
    const fresh = await context.newPage();
    const response = await fresh.goto(origin + second, { waitUntil: "domcontentloaded" });
    assert.equal(response?.status(), 404);
    await fresh.close();
  } finally {
    renameSync(withdrawn + ".withdrawn", withdrawn);
  }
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
