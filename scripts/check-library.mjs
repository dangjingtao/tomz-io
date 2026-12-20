import assert from "node:assert/strict";
import { browserFixture, assertLayout } from "./browser-fixture.mjs";

const text = async (locator) => (await locator.innerText()).trim();
const paths = (links) => links.evaluateAll((anchors) => anchors.map((a) => a.pathname.replace(/\/$/, "")));
const data = (page) =>
  page
    .locator('script[type="application/ld+json"]')
    .first()
    .evaluate((el) => JSON.parse(el.textContent));
const byline = (page) => text(page.locator(".byline .authors"));
const current = (page) => new URL(page.url()).pathname.replace(/\/$/, "");

async function follow(link) {
  const url = await link.evaluate((a) => a.href);
  await Promise.all([link.page().waitForURL(url), link.tap()]);
}

await browserFixture(async ({ tab, open, mount, address }) => {
  const page = await tab(390, { hasTouch: true, permissions: ["clipboard-read", "clipboard-write"] });
  await open(page, "/blogs/");
  assert((await paths(page.locator(".entry-title a"))).every((path) => path.startsWith(mount + "/blogs/")));
  await follow(page.locator('[data-category="共同思考"]'));
  await page.waitForSelector('[data-category="共同思考"][aria-current]');
  await assertLayout(page);
  assert.equal(await page.locator('[data-group]:visible:not([data-group="共同思考"])').count(), 0);
  await follow(page.locator('.entry-title a[href$="/matter-awakens/"]'));
  assert.equal(await byline(page), "Tomz Dang × Mira");
  assert.equal(await text(page.locator(".author-signature .authors")), await byline(page));
  assert.equal(await page.locator(".author-signature .subscribe").getAttribute("href"), mount + "/rss.xml");
  const related = page.locator(".related-writing li");
  assert((await related.count()) <= 2);
  const tags = await page.locator(".subjects li").allTextContents();
  for (const row of await related.all()) {
    const reason = await text(row.locator("span"));
    assert(
      tags.some((tag) => reason.includes(tag)),
      "Related writing quotes a shared topic",
    );
  }
  await page.locator("[data-share]").tap();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), page.url());
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      value: (detail) => {
        window.lastShare = detail;
      },
    });
  });
  await page.locator("[data-share]").tap();
  assert.deepEqual(await page.evaluate(() => window.lastShare), {
    title: await page.title(),
    url: page.url(),
  });
  console.log("Blog chronology, filters, signatures, subscriptions, share and topic evidence passed");

  await open(page, "/blogs/shared-thinking/when-agent-loses-continuity/");
  assert.match(await text(page.locator(".related-writing li span")), /同一作者与栏目 · 共同思考/);
  await open(page, "/weekly/");
  const numbers = await page
    .locator("[data-issue]")
    .evaluateAll((nodes) => nodes.map((n) => Number(n.dataset.issue)));
  assert(numbers.includes(14) && numbers.includes(1));
  assert(numbers.every((number, i) => !i || number < numbers[i - 1]));
  const latest = page.locator(".magazine");
  assert(await latest.locator("h3 a").isVisible());
  assert(await latest.locator("li").count());
  const coverURL = await latest.locator("img").getAttribute("src");
  await follow(latest.locator(".cover"));
  assert.equal(Number(current(page).split("/").at(-1)), numbers[0]);
  assert.equal(new URL((await data(page)).image).pathname, new URL(coverURL, address("/")).pathname);
  if (numbers[0] !== 14) await open(page, "/weekly/014/");
  assert.equal(await byline(page), "Mira × Tomz Dang");
  assert.match((await data(page)).image, /\.webp$/);
  assert.equal(
    (await data(page)).image,
    await page.locator('meta[property="og:image"]').getAttribute("content"),
  );
  await page.locator("#issue-contents").tap();
  const toc = page.locator(".issue-directory");
  const links = toc.locator("li > a");
  const articles = await paths(links);
  assert.equal(articles.length, 27);
  assert.equal(new Set(articles).size, 27);
  assert.match(await text(toc.locator("h2").nth(1)), /当智能变得便宜/);
  await links.last().scrollIntoViewIfNeeded();
  await assertLayout(page);
  const guest = toc.locator('li:has(a[href$="/ai-startup-in-77-hours/"])');
  assert.equal(await text(guest.locator(".authors")), "知薇");
  await follow(guest.locator(":scope > a"));
  assert.equal(await byline(page), "知薇");
  assert.equal((await data(page)).author[0].name, "知薇");
  assert.deepEqual(await paths(page.locator(".folio-page-nav a")), [articles[0], articles[2]]);
  await follow(page.locator(".return-link"));
  await page.waitForSelector(".issue-directory[open]");
  assert.equal(current(page), mount + "/weekly/014");
  assert.equal(new URL(page.url()).hash, "#issue-contents");
  await open(page, "/weekly/");
  await follow(page.locator('[data-issue="1"] .cover'));
  assert.equal(current(page), mount + "/weekly/001");
  await page.locator("#issue-contents").focus();
  await page.keyboard.press("Enter");
  await links.first().click();
  assert.match(current(page), /\/weekly\/001\//);
  await page.locator(".article-header .kicker a").first().click();
  assert.equal(current(page), mount + "/weekly/001");
  console.log(
    numbers.length,
    "issues sorted. Latest cover, 001 and 014, 27 links, byline, neighbors and return passed",
  );

  const catalog = await (await page.request.get(address("/books/catalog.json"))).json();
  for (const id of ["agent", "opc", "qishu"]) {
    const book = catalog.books.find((b) => b.id === id);
    if (id === "qishu" && !book) continue;
    await open(page, "/books/");
    await follow(page.locator(`.book h2 a[href$="/books/${id}/"]`));
    await assertLayout(page);
    const targets = book.entries.map((entry) => mount + new URL(entry.url).pathname.replace(/\/$/, ""));
    assert(targets.length >= 3);
    assert.deepEqual(await paths(page.locator(".chapters h3 a")), targets);
    const second = page.locator(".chapters li").nth(1);
    const name = await text(second.locator(".authors"));
    const date = await second.locator("time").getAttribute("datetime");
    await follow(second.locator("h3 a"));
    assert.equal(current(page), targets[1]);
    if (id === "opc") {
      assert.match(current(page), /\/blogs\/shared-thinking\//);
      assert.equal(name, "Tomz Dang × Mira");
    }
    assert.equal(await byline(page), name);
    assert.equal((await data(page)).datePublished, date);
    assert.equal(
      (await data(page)).dateModified,
      await page.locator('.byline [data-content-time="modified"]').getAttribute("datetime"),
    );
    assert.equal(
      new URL(await page.locator('link[rel="canonical"]').getAttribute("href")).pathname,
      targets[1] + "/",
    );
    await page.locator(".volume summary").tap();
    assert.deepEqual(await paths(page.locator(".volume li a")), targets);
    assert.deepEqual(await paths(page.locator(".volume [aria-current]")), [targets[1]]);
    await assertLayout(page);
    await follow(page.locator(".folio-page-nav__previous"));
    assert.equal(current(page), targets[0]);
    await follow(page.locator(".folio-page-nav__next"));
    assert.equal(current(page), targets[1]);
    await follow(page.locator(".folio-page-nav__next"));
    assert.equal(current(page), targets[2]);
    await follow(page.locator(".return-link"));
    assert.equal(current(page), mount + "/books/" + id);
    console.log(
      id,
      targets.length,
      "chapters, canonical, time, authors, contents, previous/next/return passed",
    );
  }
  await page.close();
  const paper = await tab(768, { javaScriptEnabled: false });
  const original = "/blogs/developer-life/week-fourteen-power-outage";
  await open(paper, original + "/");
  for (const target of [original + "-en/", original + "/"]) {
    await paper.locator(`[data-article-body] a[href="${mount}${target}"]`).click();
    assert.equal(paper.url(), address(target));
  }
  await open(paper, "/weekly/014/");
  await paper.locator("#issue-contents").click();
  await paper.locator(".issue-directory li > a").last().click();
  assert(await paper.locator("[data-article-body]").isVisible());
  await open(paper, "/books/opc/");
  await paper.locator(".book .quiet-link").click();
  await paper.locator(".volume summary").click();
  await paper.locator(".volume li a").last().click();
  assert.match(current(paper), /\/blogs\/shared-thinking\/opc-ai-engineering-control-plane/);
  await paper.close();
  console.log("No JS: bilingual links, 014 last page and collected blog navigation passed");
});
