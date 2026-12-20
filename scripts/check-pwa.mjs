import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmdirSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { readingCacheName } from "../src/utils/wechat-pwa.ts";
import { browserFixture, waitForBrowserState } from "./browser-fixture.mjs";

// Two actual, independently built publications. No changes to either output.
const [previous, next] = process.argv.slice(2).map((path) => resolve(path));
assert(previous && next, "Usage: node scripts/check-pwa.mjs BEFORE_DIR AFTER_DIR");
assert.notEqual(
  readFileSync(join(previous, "sw.js"), "utf8"),
  readFileSync(join(next, "sw.js"), "utf8"),
  "Use two distinct builds or change one published page between builds",
);
const retiring = process.argv[4] === "--retire";
const version = retiring ? null : JSON.parse(readFileSync(join(next, "folio-version.json"), "utf8")).version;
const folder = mkdtempSync(join(tmpdir(), "tomz-upgrade-"));
const dir = join(folder, "current");
const swap = join(folder, "new");
symlinkSync(previous, dir, "dir");
try {
  await browserFixture(
    async ({ browser, open, address, origin, mount }) => {
      const context = await browser.newContext({
        serviceWorkers: "allow",
        viewport: { width: 850, height: 750 },
      });
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
      );
      let page = await context.newPage();
      const legacy = !existsSync(join(previous, "folio-version.json"));
      page.setDefaultTimeout(15000);
      page.on("pageerror", (e) => console.warn("Browser", String(e)));
      if (process.env.PWA_DEBUG) {
        page.on("console", (m) => console.log(m.type(), m.text().slice(0, 140)));
        page.on("response", (r) => {
          if (!r.ok() || /\/sw\.js|\/workbox-|\/folio-version/.test(r.url()))
            console.log(r.status(), r.url());
        });
      }

      // First visit installs the worker. Follow a different URL under its scope.
      const article = "/blogs/shared-thinking/matter-awakens/";
      await page.goto(address("/blogs/"), { waitUntil: "load" });
      await waitForBrowserState(
        page,
        async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated",
        undefined,
        // The previous SPA installs hundreds of entries before it activates.
        legacy ? 60000 : 15000,
      );
      await page.waitForLoadState("networkidle");
      await page.goto(address(article), { waitUntil: "load" });
      if (process.env.PWA_DEBUG) {
        console.log(
          "scope",
          await page.evaluate(async () => [
            location.href,
            navigator.serviceWorker.controller?.scriptURL,
            (await navigator.serviceWorker.getRegistration())?.scope,
          ]),
        );
      }
      // A navigation can still be in flight at activation. In prompt mode
      // Workbox does not claim an uncontrolled page until the next navigation.
      if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
        await page.reload({ waitUntil: "load" });
      }
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => {
        document.documentElement.dataset.reading = "1";
      });
      if (retiring) {
        await waitForBrowserState(
          page,
          async (name) => {
            const cache = await caches.open(name);
            return Boolean(await cache.match(location.href));
          },
          readingCacheName(mount + "/"),
        );
        await page.evaluate(async () => {
          await caches.open("another-site");
        });
      }
      symlinkSync(next, swap, "dir");
      renameSync(swap, dir);
      await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
      if (retiring) {
        await waitForBrowserState(
          page,
          async () =>
            !navigator.serviceWorker.controller &&
            !(await navigator.serviceWorker.getRegistration()) &&
            !document.documentElement.dataset.reading,
        );
        assert.deepEqual(await page.evaluate(() => caches.keys()), ["another-site"]);
        assert.equal(await page.locator('link[rel="manifest"]').count(), 0);
        assert.equal(page.url(), address(article));
        assert.equal(await page.locator("h1").innerText(), "物质为什么会醒来");
        console.log(
          "Unregistered preview, removed only scoped caches, returned to current article",
          mount || "/",
        );
        return;
      }
      await waitForBrowserState(
        page,
        async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state === "installed",
      );
      assert.equal(await page.locator("html").getAttribute("data-reading"), "1");
      assert.equal(page.url().replace(/\/$/, ""), address(article).replace(/\/$/, ""));
      if (legacy) {
        // The released SPA registered autoUpdate and cannot display a waiting
        // prompt. Its open clients must finish reading and close before takeover.
        assert(readFileSync(join(previous, "sw.js"), "utf8").includes("self.skipWaiting()"));
        await page.close();
        page = await context.newPage();
        await page.goto(address(article));
        console.log("Legacy autoUpdate client closed, reopened same article under the new worker");
      } else {
        const prompt = page.locator("[data-folio-pwa-update-confirm]");
        await prompt.waitFor();
        console.log("Waiting SW preserved the article and prompted for permission", await prompt.innerText());
        await Promise.all([page.waitForEvent("load"), prompt.click()]);
      }
      await page.waitForSelector("[data-article-body]");
      assert.equal(await page.locator("html").getAttribute("data-reading"), null);
      assert.equal(await page.locator("h1").innerText(), "物质为什么会醒来");
      const status = await page.evaluate(async () => {
        const registration = await navigator.serviceWorker.ready;
        const urls = (
          await Promise.all(
            (await caches.keys()).map(async (name) =>
              (await (await caches.open(name)).keys()).map((request) => request.url),
            ),
          )
        ).flat();
        return { urls, scope: registration.scope, waiting: !!registration.waiting };
      });
      assert.equal(status.scope, address("/"));
      assert(!status.waiting);
      assert(
        status.urls.some((url) => url.includes("folio-version.json") && url.includes(version)),
        "Current version is active",
      );
      assert(
        !status.urls.some((url) => url.includes(".html") || url.includes("/optional/")),
        "Old HTML and optional bundles evicted",
      );
      // The Pages-like server does not implement 301s. Its 404 proves that
      // a navigation reached the origin rather than a cached SPA shell.
      await open(page, "/about/origin/", 404);
      console.log(
        "Confirmed update, cache cleanup, origin navigation",
        mount || "/",
        version,
        status.urls.length,
      );
    },
    { dir, port: process.env.PORT || 4549 },
  );
} finally {
  for (const path of [dir, swap]) if (existsSync(path)) unlinkSync(path);
  rmdirSync(folder);
}
