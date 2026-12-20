import assert from "node:assert/strict";
import { browserFixture, waitForBrowserState } from "./browser-fixture.mjs";

// Test a real generated worker and Cache Storage on an isolated local origin.
// Only the network-failure check goes offline. The fixture always stays up.
await browserFixture(async ({ browser, open, address, origin, mount }) => {
  const context = await browser.newContext({ serviceWorkers: "allow" });
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const article = "/blogs/shared-thinking/matter-awakens/";
  const cache = "tomz-public-reading-" + mount + "/";
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));

  await open(page, "/blogs/");
  await waitForBrowserState(
    page,
    async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated",
  );
  await open(page, article);
  await waitForBrowserState(
    page,
    async (name) => {
      return !!navigator.serviceWorker.controller && !!(await (await caches.open(name)).match(location.href));
    },
    cache,
  );
  const read = () => page.locator("[data-article-body]").innerText();
  const text = await read();
  assert(text.length > 300);
  await open(page, article + "?q=private");
  await open(page, "/blogs/unknown-publication/", 404);
  await open(page, "/search/");
  await open(page, "/ideas/");
  const keys = await page.evaluate(
    async (name) => (await (await caches.open(name)).keys()).map((r) => r.url),
    cache,
  );
  assert.deepEqual(
    keys,
    [address(article)],
    "Only successful public reading routes without a query are cached",
  );
  await context.setOffline(true);
  const response = await page.goto(address(article), { waitUntil: "load" });
  assert(response?.fromServiceWorker() && response.ok(), "The worker served the offline page");
  assert.equal(await read(), text);
  await context.setOffline(false);

  // A cached old revision and a cached withdrawn page must not mask
  // the current text or a 404 when connectivity returns.
  await page.evaluate(
    async ([name, ...urls]) => {
      const stored = await caches.open(name);
      for (const url of urls)
        await stored.put(url, new Response("stale", { headers: { "Content-Type": "text/html" } }));
    },
    [cache, address(article), address("/blogs/withdrawn/")],
  );
  await open(page, "/blogs/withdrawn/", 404);
  await open(page, article);
  assert.equal(await read(), text);

  // Simulate only the UA branch using Chromium. This is not a device test.
  const client = await context.newCDPSession(page);
  await client.send("Network.setUserAgentOverride", { userAgent: "Mozilla/5.0 MicroMessenger/8.0" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForBrowserState(
    page,
    async (name) =>
      !navigator.serviceWorker.controller &&
      !(await navigator.serviceWorker.getRegistration()) &&
      !(await caches.keys()).includes(name),
    cache,
  );
  assert.equal(await read(), text);
  assert.deepEqual(errors, []);
  console.log(
    "Verified offline reopening, cache exclusions, online refresh/404 and WeChat UA cleanup",
    mount || "/",
    text.length,
    "characters",
  );
});
