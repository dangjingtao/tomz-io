import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";

const port = process.env.PORT || "4548";
const origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/serve-pages-like.mjs", process.argv[2] || "dist", "/", port], { stdio: ["ignore", "pipe", "inherit"] });
let browser;
try {
  await Promise.race([once(server.stdout, "data"), once(server, "exit").then(() => { throw Error("Server failed"); })]);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
  for (const [name, options] of [
    ["mobile", { viewport: { width: 412, height: 860 }, isMobile: true, hasTouch: true }],
    ["desktop-keyboard", { viewport: { width: 1440, height: 900 } }],
    ["desktop-hover", { viewport: { width: 1440, height: 900 } }],
    ["reduced", { viewport: { width: 412, height: 860 }, reducedMotion: "reduce" }],
  ]) {
    const page = await browser.newPage({ ...options, serviceWorkers: "block" });
    let requests = 0;
    page.on("request", req => { if (/\/starlight-.*\.js$/.test(req.url())) requests++; });
    await page.route("**/*", route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    assert.equal((await page.goto(origin, { waitUntil: "networkidle" })).status(), 200);
    const field = page.locator(".nebula");
    const button = field.locator("button");
    await button.waitFor();
    assert.ok(await field.locator("[data-star]").count() > 0, "static artwork remains");
    assert.equal(requests, 0, name + ": idle visit downloads no optional lighting");
    if (name === "mobile" || name === "desktop-hover") {
      await field.scrollIntoViewIfNeeded();
      const star = await field.locator("[data-star]").first().boundingBox();
      if (name === "mobile") await page.touchscreen.tap(star.x + star.width / 2, star.y + star.height / 2);
      else await page.mouse.move(star.x + star.width / 2, star.y + star.height / 2);
    } else {
      await button.focus();
      await button.press("ArrowLeft");
    }
    await field.locator("figcaption a").waitFor();
    const href = await field.locator("figcaption a").getAttribute("href");
    assert.ok(href?.startsWith("/blogs/"), name + ": selection still exposes an article");
    if (name === "reduced") {
      await page.waitForTimeout(400);
      assert.equal(requests, 0, "reduced motion never downloads optional lighting");
    } else {
      await page.waitForFunction(() => performance.getEntriesByType("resource").some(e => /\/starlight-.*\.js$/.test(e.name)));
      assert.equal(requests, 1, name + ": optional lighting loads once on exploration");
    }
    await page.close();
    console.log(name + ": idle / exploration / article link passed");
  }
} finally {
  await browser?.close();
  server.kill();
}
