import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { browserFixture, assertLayout } from "./browser-fixture.mjs";

const directory = process.argv[2] || "dist";
const entry = JSON.parse(readFileSync(join(directory, "pagefind/pagefind-entry.json"), "utf8"));
const routes = [...readFileSync(join(directory, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  ([, url]) => new URL(url).pathname.replace(/\/$/, ""),
);
const index = entry.languages.zh.page_count;
const measurements = [];
await browserFixture(async ({ tab, open, address, mount }) => {
  const page = await tab(1260);
  const requests = [];
  page.context().on("request", (request) => {
    const filename = new URL(request.url()).pathname.slice(mount.length);
    if (filename.startsWith("/pagefind/")) requests.push(filename);
  });
  await open(page, "/weekly/014/knuths-last-check/");
  await page.locator("[data-theme-toggle]").waitFor();
  await page.keyboard.press("Control+k");
  await page.waitForURL(address("/search/"));
  const field = page.locator("input[name=q]");
  const status = page.locator("[data-search] [role=status]");
  const links = page.locator("#search-results h2 a");
  const more = page.locator("[data-more-results]");
  const focus = async (loc) => assert.equal(await loc.evaluate((el) => document.activeElement === el), true);
  await field.waitFor();
  await focus(field);
  await field.dispatchEvent("compositionstart");
  await field.fill("gaode");
  await field.press("Enter");
  assert(!new URL(page.url()).searchParams.has("q"), "Uncommitted composition");
  assert.deepEqual(requests, [], "No eager search downloads");
  await field.fill("高德纳");
  await field.dispatchEvent("compositionend");
  async function query(q) {
    if (q !== (await field.inputValue())) await field.fill(q);
    const start = performance.now();
    await field.press("Enter");
    await page.waitForFunction(
      () => /找到|暂时/.test(document.querySelector("[data-search] [role=status]").textContent),
      null,
      { polling: 5 },
    );
    const ms = Math.round(performance.now() - start);
    const text = await status.textContent();
    assert(!text.includes("暂时"), q);
    assert.equal(new URL(page.url()).searchParams.get("q"), q);
    const paths = await links.evaluateAll((all) => all.map((a) => a.pathname.replace(/\/$/, "")));
    assert.equal(new Set(paths).size, paths.length);
    assert(
      paths.every((path) => routes.includes(path)),
      paths.join(", "),
    );
    const files = requests.splice(0);
    const bytes = files.reduce((n, p) => n + statSync(join(directory, p)).size, 0);
    measurements.push({ q, ms, files: files.length, bytes, text });
    return paths.map((path) => path.slice(mount.length));
  }
  const knuth = "/weekly/014/knuths-last-check";
  assert.equal((await query("高德纳"))[0], knuth);
  assert(measurements[0].bytes > 0 && measurements[0].bytes < 1000000);
  assert(measurements[0].files < index);
  assert((await page.locator("#search-results mark").count()) > 0);
  const firstSnippet = await page.locator("#search-results p").first().textContent();
  assert(!firstSnippet.includes("2026-12-14"), "Do not repeat the byline in search excerpts");
  await field.press("ArrowDown");
  await focus(links.first());
  await page.keyboard.press("ArrowDown");
  await focus(links.nth(1));
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await focus(field);
  await field.press("Escape");
  assert.equal(await links.count(), 0);
  assert.equal(await field.inputValue(), "");
  assert(!new URL(page.url()).search);
  assert((await query("Tool Calling")).some((path) => path.startsWith("/books/agent/")));
  assert((await query("一人公司")).includes("/blogs/shared-thinking/one-person-company-not-do-everything"));
  // This essay has only the Multi-Agent tag, without the Chinese term in its body.
  assert((await query("多智能体")).includes("/books/agent/when-agents-have-social-problems"));
  assert.deepEqual(await query("zzzxqv098765"), []);
  assert.deepEqual(await query("史前食蚁兽旧船票"), []);
  assert(await page.locator("[data-search-suggestions]").isVisible());
  await field.fill("高德纳");
  await field.press("Enter");
  await field.fill("诗篇");
  await field.press("Enter");
  await more.waitFor();
  assert.equal(await links.count(), 8);
  assert.match(await links.first().getAttribute("href"), /\/books\/psalms\//);
  await more.click();
  await links.nth(15).waitFor();
  await focus(links.nth(8));
  await assertLayout(page);

  const phone = await tab(360, { hasTouch: true, isMobile: true });
  await open(phone, "/");
  await phone.locator('.utilities a[aria-label="搜索"]').tap();
  await phone.locator("input[name=q]").fill("高德纳");
  await phone.locator("[data-search] button").tap();
  await phone.locator("#search-results a").first().waitFor();
  await assertLayout(phone);
  await phone.reload();
  await phone.locator("#search-results a").first().tap();
  await phone.waitForURL(address(knuth + "/"));
  assert.match(await phone.locator("main h1").textContent(), /高德纳/);
  await phone.locator(".subjects a").first().tap();
  await phone.locator(".topic-row[open] summary:target").waitFor();
  await assertLayout(phone);
  const topics = await phone.locator(".topic-row summary span").allTextContents();
  assert(topics.includes("Agent") && !topics.includes("智能体"));
  assert.equal(
    (await phone.locator(".topic-row[open] a").evaluateAll((all) => all.map((el) => el.pathname))).filter(
      (href) => href === mount + knuth + "/",
    ).length,
    1,
  );

  const offline = await tab(390);
  await offline.route("**/pagefind/**", (route) => route.abort());
  await open(offline, "/search/?q=word");
  await offline.getByText("暂时无法读取索引", { exact: false }).waitFor();
  assert(await offline.locator("[data-search-suggestions]").isVisible());

  const plain = await tab(390, { javaScriptEnabled: false });
  await open(plain, "/search/");
  assert(!(await plain.locator("[data-search]").isVisible()));
  await plain.locator('.explore-head a[href$="/archive/"]').click();
  await plain.locator(".archive-month").first().waitFor();
  const archive = await plain
    .locator(".archive-month li>a")
    .evaluateAll((els) => els.map((el) => el.pathname));
  assert.equal(archive.length, new Set(archive).size);
  assert(archive.includes(mount + knuth + "/"));
  assert(archive.every((path) => path.endsWith("/") && routes.includes(path.slice(0, -1))));
  await plain.locator('.calendar a[href^="#month"]').first().click();
  await assertLayout(plain);
  await plain.locator(".archive-month li>a").first().click();
  await plain.locator("[data-article-body]").waitFor();
  await open(plain, "/topics");
  await plain.locator(".topic-row summary").first().click();
  await plain.locator(".topic-row[open] li a").first().click();
  await plain.locator("[data-article-body]").waitFor();
  console.log(
    JSON.stringify(
      { base: mount || "/", index, topics: topics.length, archive: archive.length, measurements },
      null,
      2,
    ),
  );
  console.log(
    "PASS search, keyboard, composition, tap, inactive index, outage, archive and topics without JS",
  );
});
