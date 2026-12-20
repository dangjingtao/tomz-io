import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "cheerio";
import { browserFixture, assertLayout } from "./browser-fixture.mjs";

const dir = process.argv[2] || "dist";
const mount = process.env.EXPECTED_BASE ? "/" + process.env.EXPECTED_BASE.replace(/^\/|\/$/g, "") : "";
const catalog = load(readFileSync(join(dir, "sitemap.xml"), "utf8"), { xml: true });
const expected = new Map();
for (const loc of catalog("loc").toArray()) {
  const path = new URL(catalog(loc).text()).pathname.slice(mount.length).replace(/\/$/, "");
  const $ = load(readFileSync(join(dir, path, "index.html"), "utf8"));
  if (!$(".reader").length || path === "/submissions" || /^\/submissions\/[^/]+$/.test(path)) continue;
  const json = JSON.parse($('script[type="application/ld+json"]').first().text());
  const links = $(".byline a[data-author]").toArray();
  assert(links.length && links.length === json.author.length);
  for (const [i, link] of links.entries()) {
    const id = $(link).attr("data-author");
    const profile = $(link).attr("href");
    assert.equal(json.author[i].url, "https://tomz.io" + profile);
    assert.equal(json.author[i].name, $(link).text());
    if (!expected.has(id)) expected.set(id, new Set());
    expected.get(id).add(mount + path);
  }
}

await browserFixture(async ({ tab, open }) => {
  const page = await tab(390, { javaScriptEnabled: false });
  await open(page, "/");
  assert.equal(await page.locator("#navigation a[href$='/authors/']").count(), 0);
  await page.locator(".site-footer a[href$='/authors/']").click();
  await assertLayout(page);
  const profiles = await page
    .locator(".authors-directory li > a")
    .evaluateAll((links) => links.map((a) => a.pathname));
  assert.equal(profiles.length, expected.size);
  for (const [id, paths] of expected) {
    const guest = id === "t-zt";
    const target = (guest ? "/submissions/" : "/authors/") + id;
    assert(profiles.includes(mount + target + "/"));
    await open(page, "/authors/");
    await page.locator(`.authors-directory a[href$="${target}/"]`).click();
    await assertLayout(page);
    const selector = guest ? '.markdown a[href*="/submissions/t-zt/"]' : ".entry-title a";
    const entries = await page
      .locator(selector)
      .evaluateAll((links) => links.map((a) => a.pathname.replace(/\/$/, "")));
    assert.equal(entries.length, paths.size);
    assert.deepEqual(new Set(entries), paths);
    if (guest) {
      assert.match(await page.locator(".markdown").innerText(), /免责声明/);
      assert(entries.every((path) => path.startsWith(mount + "/submissions/t-zt/")));
      await page.locator(selector).first().click();
      assert.equal(await page.locator(".byline .authors").innerText(), "t-zt");
      assert.match(await page.locator(".markdown").innerText(), /免责声明/);
    } else {
      const object = JSON.parse(
        await page.locator('script[type="application/ld+json"]').first().textContent(),
      );
      assert.equal(object["@type"], "ProfilePage");
      assert.equal(object.mainEntity.name, await page.locator("h1").innerText());
      assert.equal(object.mainEntity.url, object.url);
    }
    console.log(id, paths.size, "authored or co-authored entries exactly, verified without JS");
  }
  await open(page, "/weekly/014/ai-startup-in-77-hours/");
  await page.locator(".byline a").click();
  assert.equal(await page.locator("h1").innerText(), "知薇");
  await open(page, "/about/");
  assert.match(await page.locator(".about-page-header").innerText(), /独立作者/);
  for (const id of ["tomz", "mira", "zhiwei"])
    assert(await page.locator(`main a[href$="/authors/${id}/"]`).count());
  await assertLayout(page);
  await page.close();
  console.log("Footer → directory, guest disclaimer, Zhiwei byline and About passed");
});
