// Run against a local Pages-like server or the immutable Cloudflare preview:
// node prototypes/verify-navigation.mjs <origin>
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const { origin } = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ serviceWorkers: "allow" });
  page.setDefaultTimeout(15000);
  const proof = async id => {
    await page.locator("body[data-edition=" + id + "] [data-stars]").waitFor();
    assert.ok(await page.locator("[data-star]").count());
    console.log(await page.title(), page.url());
  };
  await page.goto(origin + "/proof/b", { waitUntil: "domcontentloaded" });
  await proof("b");
  await page.locator('a[href="/books"]:visible').first().click();
  await page.waitForURL(origin + "/books", { waitUntil: "domcontentloaded" });
  // A cold HTTP request returns 200 even when the activated worker later serves
  // the SPA's 404. Wait until this document is controlled before going back.
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated",
    null, { timeout: 180000 });
  console.log("Service worker controls /books");
  await page.goBack({ waitUntil: "domcontentloaded" });
  await proof("b");
  await page.reload({ waitUntil: "domcontentloaded" });
  await proof("b");
  for (const path of ["/proof", "/proof?v=b&w=390", "/proof/a", "/proof/b", "/proof/c"]) {
    const response = await page.goto(origin + path, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200);
    assert.equal(response.fromServiceWorker(), false, path + " was intercepted");
    assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    if (path.startsWith("/proof/")) await proof(path.at(-1));
    else await page.locator('a.open[href^="/proof/"]').waitFor();
  }
  console.log("Proof navigation passed");
} finally {
  await browser.close();
}
