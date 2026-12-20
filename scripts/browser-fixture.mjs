import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

// Exercise the public URLs and built assets, including subpath and 404s.
// By default an offline smoke run never asks external hosts for any content.
export async function browserFixture(
  run,
  {
    port = process.env.PORT || 4547,
    dir = process.argv[2] || "dist",
    mount = process.env.EXPECTED_BASE ? "/" + process.env.EXPECTED_BASE.replace(/^\/|\/$/g, "") : "",
  } = {},
) {
  const origin = "http://127.0.0.1:" + port;
  const server = spawn(process.execPath, ["scripts/serve-pages-like.mjs", dir, mount || "/", String(port)], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  let browser;
  try {
    await Promise.race([
      once(server.stdout, "data"),
      once(server, "exit").then(() => {
        throw Error("Server failed");
      }),
    ]);
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
    const errors = [];
    const address = (path) => origin + mount + path;
    async function tab(width, options = {}) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
        ...options,
      });
      page.setDefaultTimeout(6500);
      page.on("pageerror", (error) => errors.push(String(error)));
      await page.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
      );
      return page;
    }
    async function open(page, path, status = 200) {
      const response = await page.goto(address(path), { waitUntil: "load" });
      assert.equal(response?.status(), status, path);
      await page.evaluate(() => document.fonts.ready);
    }
    await run({ browser, tab, open, address, origin, mount });
    assert.deepEqual(errors, [], "Uncaught browser errors");
  } finally {
    await browser?.close();
    server.kill();
  }
}

export async function assertLayout(page) {
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
  const { width, overflow, columns } = await page.evaluate(() => {
    const root = document.documentElement;
    const columns = [
      ...document.querySelectorAll("h1, main, [data-article-body], .site-header, .site-footer"),
    ]
      .filter(
        (el) =>
          el.getBoundingClientRect().right > root.clientWidth + 1 || el.getBoundingClientRect().left < -1,
      )
      .map((el) => el.className || el.tagName);
    return { width: root.clientWidth, overflow: root.scrollWidth - root.clientWidth, columns };
  });
  assert(
    overflow <= 1 && !columns.length,
    `${page.url()} at ${width}px overflows by ${overflow}: ${columns}`,
  );
}

// Resolve the async predicate before testing its value. A Promise is truthy
// even during worker installation. Cleanup may also reload the same page.
export async function waitForBrowserState(page, predicate, value, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  do {
    try {
      if (await page.evaluate(predicate, value)) return;
    } catch (error) {
      if (!String(error).includes("Execution context was destroyed")) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  } while (Date.now() < deadline);
  assert.fail("Browser state timed out at " + page.url() + " waiting for " + predicate);
}
