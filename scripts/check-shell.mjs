import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { load } from "cheerio";

const dir = process.argv[2] ?? "dist";
const base = process.env.EXPECTED_BASE ? "/tomz-io" : "";
const port = process.env.PORT || "4546";
const origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/serve-pages-like.mjs", dir, base || "/", port], {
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
  const url = origin + base;
  // Compare the server-rendered first frame with the native Folio store.
  // Block just the app entry until the static CSS and inline bootstrap run.
  for (const [system, saved, legacy, brand, denied] of [
    ["dark", null, null],
    ["dark", "light", null, "apple"],
    ["light", "dark", null, "supabase"],
    ["light", null, "dark"],
    ["dark", "stale-choice", null],
    ["dark", null, null, null, true],
  ]) {
    const firstPaint = await browser.newPage({
      viewport: { width: 390, height: 844 }, colorScheme: system, serviceWorkers: "block",
    });
    await firstPaint.addInitScript(({ saved, legacy, brand, denied }) => {
      if (saved) localStorage.setItem("folio-theme-choice", saved);
      if (legacy) localStorage.setItem("mira-theme", legacy);
      if (brand) localStorage.setItem("mira-color-theme", brand);
      if (denied) Storage.prototype.getItem = () => { throw new Error("Storage denied"); };
    }, { saved, legacy, brand, denied });
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    await firstPaint.route("**/*", async (req) => {
      const target = new URL(req.request().url());
      if (target.origin !== origin) return req.abort();
      if (/\/assets\/index-[^/]+\.js$/.test(target.pathname)) await gate;
      return req.continue();
    });
    try {
      await firstPaint.goto(url + "/", { waitUntil: "commit" });
      await firstPaint.waitForFunction(() => document.querySelector("main") &&
        getComputedStyle(document.body).getPropertyValue("--canvas").trim());
      const snapshot = () => firstPaint.evaluate(() => {
        const root = document.documentElement;
        const css = getComputedStyle(document.body);
        return {
          scheme: root.dataset.folioTheme,
          preset: root.dataset.folioPreset,
          brand: root.dataset.theme,
          dark: root.classList.contains("dark"),
          canvas: css.backgroundColor,
          ink: css.color,
          code: css.getPropertyValue("--folio-code-bg").trim(),
          colorScheme: css.colorScheme,
        };
      });
      const initial = await snapshot();
      await firstPaint.evaluate(() => { window.__firstMain = document.querySelector("main"); });
      release();
      await firstPaint.waitForFunction(() => window.__firstMain !== document.querySelector("main"));
      await firstPaint.waitForTimeout(250);
      const mounted = await snapshot();
      assert.deepEqual(initial, mounted, "First paint and mounted appearance differ: " + JSON.stringify({ system, saved, legacy }));
      assert.equal(mounted.scheme, ["light", "dark"].includes(saved) ? saved : legacy || system);
      assert.equal(mounted.brand, brand || "claude");
      const opposite = system === "dark" ? "light" : "dark";
      await firstPaint.emulateMedia({ colorScheme: opposite });
      const expectedAfter = ["light", "dark"].includes(saved) ? saved : legacy || opposite;
      await firstPaint.waitForFunction((expected) => document.documentElement.dataset.folioTheme === expected, expectedAfter);
      console.log("First-paint appearance", system, saved, legacy, brand, denied, initial.scheme, initial.canvas);
    } finally {
      release();
      await firstPaint.close();
    }
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  page.setDefaultTimeout(7000);
  const errors = [],
    requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (r) => {
    if (r.url().includes("/pagefind/")) requests.push(r.url());
  });
  await page.route("**/*", (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
  await page.goto(url + "/");
  await page.locator(".library-home").waitFor();
  const header = page.locator("[data-folio-header]");
  assert.equal(await header.count(), 1);
  assert.equal(await page.locator(".folio-footer").count(), 1);
  const theme = header.locator('[data-folio-action="theme"]:visible');
  await theme.waitFor();
  assert(await theme.evaluate((button) => {
    const icon = getComputedStyle(button, "::before");
    return icon.display !== "inline" && icon.maskImage !== "none" && parseFloat(icon.width) > 0;
  }));
  await theme.click();
  await page.reload();
  await page.locator("html.dark .library-home").waitFor();
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox");
  const searchPanel = page.locator(".folio-search-dialog");
  const checkSearchLayout = async () => {
    const layout = await searchPanel.evaluate((panel) => {
      const footer = panel.querySelector(".folio-search-footer");
      return {
        padding: getComputedStyle(panel).paddingBlock,
        footerBackground: getComputedStyle(footer).backgroundColor,
        height: panel.clientHeight,
      };
    });
    assert.equal(layout.padding, "0px");
    assert.equal(layout.footerBackground, "rgba(0, 0, 0, 0)");
    assert(layout.height <= 110, JSON.stringify(layout));
  };
  await checkSearchLayout();
  await input.dispatchEvent("compositionstart");
  await input.fill("物质为什么会醒来");
  assert.equal(requests.length, 0);
  await input.dispatchEvent("compositionend");
  await page.getByRole("option").first().waitFor();
  assert(requests.length > 0);
  await input.press("Enter");
  await page.waitForURL(url + "/blogs/shared-thinking/matter-awakens");
  await page.locator(".reading-meta").first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      value: async (data) => {
        window.shared = data;
      },
    }),
  );
  await page.locator(".share-button").first().click();
  assert.equal(await page.evaluate(() => window.shared?.url), page.url());
  console.log("Search and theme", page.url());
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of [
      "/",
      "/blogs",
      "/archive",
      "/ideas",
      "/weekly",
      "/weekly/014",
      "/projects",
      "/works",
      "/books",
      "/weekly/015",
      "/authors",
      "/authors/musi",
      "/submissions/t-zt",
      "/about",
    ]) {
      const res = await page.goto(url + path);
      assert.equal(res.status(), 200);
      await page.locator("#tomz-page > *").first().waitFor({ state: "attached" });
      await page.locator("[data-folio-action=theme]").first().waitFor({ state: "attached" });
      // The static publication and client shell must agree on the active
      // top-level section, including routes outside the section's own prefix.
      const $ = load(await res.text());
      for (const nav of [".folio-desktop-nav", ".folio-mobile-panel"]) {
        const current = `${nav} [aria-current=page]`;
        const expected = $(current).map((_, elem) => $(elem).text().trim()).get();
        assert.deepEqual(await page.locator(current).allTextContents().then(
          (labels) => labels.map((label) => label.trim()),
        ), expected, `Current section differs: ${path} ${nav}`);
      }
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + " overflow " + width,
      );
    }
    if (width === 1440) {
      await page.goto(url + "/works");
      for (const desktopWidth of [1440, 1124, 948, 781]) {
        await page.setViewportSize({ width: desktopWidth, height: 844 });
        const triggers = header.locator(".folio-nav-menu > summary");
        assert.equal(await triggers.count(), 2);
        for (const trigger of await triggers.all()) {
          await trigger.click();
          const panel = trigger.locator("..").locator(".folio-nav-menu__panel");
          // Capture geometry only once Folio's opening transition settles.
          // Sequential bounds during the animation can describe different frames.
          await panel.evaluate(async (element) => {
            await Promise.all(element.getAnimations({ subtree: true }).map(
              (animation) => animation.finished.catch(() => {}),
            ));
          });
          const box = await panel.boundingBox();
          const button = await trigger.boundingBox();
          const center = button.x + button.width / 2;
          assert(box && box.x >= 0 && box.x + box.width <= desktopWidth, JSON.stringify(box));
          assert(
            box.x <= center && center <= box.x + box.width && box.y >= button.y + button.height,
            JSON.stringify({ desktopWidth, button, box }),
          );
          if (await panel.locator('a[href$="/authors"]').count()) {
            assert.equal(await panel.locator(".folio-nav-menu__entry").count(), 1);
            await panel.getByRole("link", { name: /作者与投稿/ }).waitFor({ state: "visible" });
          } else {
            const groups = panel.locator(".folio-nav-menu__group");
            assert.equal(await groups.count(), 2);
            const [left, right] = await groups.evaluateAll((elements) =>
              elements.map((element) => element.getBoundingClientRect().toJSON()),
            );
            assert(left && right && left.y === right.y && left.x + left.width <= right.x);
          }
          await page.keyboard.press("Escape");
          assert.equal(await header.locator("details[open]").count(), 0);
          assert(await panel.isHidden());
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
      }
    } else {
      await header.locator(".folio-mobile-menu-button").click();
      const mobileGroups = header.locator(".folio-mobile-group");
      assert.equal(await mobileGroups.count(), 2);
      for (const group of await mobileGroups.all()) {
        const summary = group.locator("summary");
        await summary.click();
        if (await group.locator('a[href$="/authors"]').count()) {
          await group.getByRole("link", { name: /作者与投稿/ }).waitFor({ state: "visible" });
          assert.equal(await group.locator('a[href*="/submissions"]').count(), 0);
        } else {
          assert.equal(await group.locator(".folio-mobile-group__label:visible").count(), 2);
        }
        await summary.click();
      }
      await header.locator("[data-folio-action=search]:visible").click();
      await checkSearchLayout();
      await input.fill("Mira");
      await page.getByRole("option").first().waitFor();
      await input.press("Escape");
      assert.equal(await page.locator("dialog[open]").count(), 0);
    }
    console.log("Navigation", width);
  }
  // An open group must not collapse between touchstart and click on a lower target.
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block",
  });
  await mobile.route("**/*", (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
  mobile.setDefaultTimeout(5000);
  await mobile.goto(url + "/works");
  await mobile.locator(".folio-mobile-menu-button").tap();
  const groups = mobile.locator(".folio-mobile-group");
  await groups.first().locator("summary").tap();
  await mobile.locator("[data-folio-action=search]:visible").tap();
  await mobile.getByRole("combobox").fill("女王气场");
  assert.match(await mobile.getByRole("option").first().innerText(), /进化/);
  await mobile.keyboard.press("Escape");
  await mobile.locator(".folio-mobile-menu-button").tap();
  await groups.first().locator("summary").tap();
  await groups.last().locator("summary").tap();
  assert.equal(await mobile.locator(".folio-mobile-group[open]").count(), 1);
  assert(await groups.last().evaluate((el) => el.open));
  await mobile.keyboard.press("Escape");
  assert.equal(await mobile.locator(".folio-mobile-group[open]").count(), 0);
  await mobile.goto(url + "/authors");
  await mobile.locator(".writing-head a").tap();
  await mobile.waitForURL(/\/authors#submit$/);
  await mobile.locator("#submit summary").tap();
  await mobile.locator("#submit details[open] a").first().waitFor();
  await mobile.locator('.writer h2 a[href$="/authors/musi"]').tap();
  await mobile.waitForURL(/\/authors\/musi$/);
  await mobile.getByRole("heading", { level: 1, name: "慕思", exact: true }).waitFor();
  await mobile.locator('main a[href$="/weekly/015"]').first().waitFor();
  const activeSections = async () => mobile.locator(
    ".folio-mobile-panel [aria-current=page]",
  ).allTextContents();
  assert.deepEqual(await activeSections(), ["关于"]);
  await mobile.locator('main a[href$="/weekly/015"]').first().tap();
  await mobile.waitForURL(url + "/weekly/015");
  await mobile.waitForFunction(() =>
    document.querySelector(".folio-mobile-panel [aria-current=page]")?.textContent === "见π",
  );
  await mobile.goBack();
  await mobile.waitForURL(url + "/authors/musi");
  await mobile.waitForFunction(() =>
    document.querySelector(".folio-mobile-panel [aria-current=page]")?.textContent === "关于",
  );
  // Browser history must restore the same entry's reading position, not
  // just the URL. Use whichever real archive entries are present at build time.
  await mobile.goto(url + "/archive");
  await mobile.waitForFunction(() => history.state?.idx === 0);
  const archiveEntries = mobile.locator(".month-list .channel-entries > li > div > a");
  const archiveEntry = archiveEntries.nth(Math.min(13, (await archiveEntries.count()) - 1));
  const archiveHref = await archiveEntry.getAttribute("href");
  const frame = () => mobile.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const scrollY = () => mobile.evaluate(() => window.scrollY);
  const atScroll = (y) => mobile.waitForFunction(offset => Math.abs(window.scrollY - offset) <= 5, y);
  let historyDocuments = 0;
  const countHistoryDocument = request => { if (request.isNavigationRequest()) historyDocuments++; };
  mobile.on("request", countHistoryDocument);
  await archiveEntry.scrollIntoViewIfNeeded();
  await frame();
  const archiveScroll = await scrollY();
  assert(archiveScroll > 500);
  await archiveEntry.tap();
  await mobile.waitForURL(origin + archiveHref);
  await atScroll(0);
  await mobile.evaluate(() => window.scrollTo({ top: 550, behavior: "instant" }));
  await frame();
  const articleScroll = await scrollY();
  assert(articleScroll > 0);
  await mobile.goBack();
  await mobile.waitForURL(url + "/archive");
  await atScroll(archiveScroll);
  await mobile.goForward();
  await mobile.waitForURL(origin + archiveHref);
  await atScroll(articleScroll);
  await mobile.goBack();
  await mobile.waitForURL(url + "/archive");
  await atScroll(archiveScroll);
  assert.equal(historyDocuments, 0, "history exercise must use same-document navigation");

  const months = mobile.locator(".month-nav a[href^='#m-']");
  const firstMonth = months.first();
  const secondMonth = months.nth(1);
  const hash = await firstMonth.getAttribute("href");
  const secondHash = await secondMonth.getAttribute("href");
  await firstMonth.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "center" }));
  await frame();
  const beforeHash = await scrollY();
  const atHeading = (fragment) => mobile.waitForFunction(value => {
    const top = document.getElementById(value.slice(1))?.getBoundingClientRect().top;
    return top >= 0 && top < 180;
  }, fragment);
  // Use the native fragment action without Playwright's auto-scrolling the
  // link into view on repeated visits; that would change the saved test offset.
  await firstMonth.evaluate(el => el.click());
  await mobile.waitForURL(url + "/archive" + hash);
  await atHeading(hash);
  await mobile.waitForTimeout(420);
  await mobile.evaluate(() => window.scrollTo({ top: window.scrollY + 400, behavior: "instant" }));
  await frame();
  const hashScroll = await scrollY();
  await mobile.goBack();
  await mobile.waitForURL(url + "/archive");
  console.log("native hash back", await scrollY(), "expected", beforeHash);
  await atScroll(beforeHash);
  await mobile.goForward();
  await mobile.waitForURL(url + "/archive" + hash);
  await atScroll(hashScroll);
  await secondMonth.evaluate(el => el.click());
  await mobile.waitForURL(url + "/archive" + secondHash);
  await atHeading(secondHash);
  await firstMonth.evaluate(el => el.click());
  await mobile.waitForURL(url + "/archive" + hash);
  await atHeading(hash);
  await mobile.goBack();
  await mobile.waitForURL(url + "/archive" + secondHash);
  await mobile.goBack();
  await mobile.waitForURL(url + "/archive" + hash);
  await atScroll(hashScroll);
  mobile.off("request", countHistoryDocument);
  console.log("Mobile reading history: back/forward, new article and repeated native hash OK");

  await mobile.goto(url + "/");
  const filters = mobile.locator(".library-home .filters");
  await filters.locator("button").first().waitFor();
  await mobile.locator(".writing-entries").evaluate((list) =>
    scrollTo({ top: list.getBoundingClientRect().top + scrollY + 150, behavior: "instant" }),
  );
  const headerHeight = (await mobile.locator("[data-folio-header]").boundingBox()).height;
  assert(Math.abs((await filters.boundingBox()).y - headerHeight) <= 1);
  await filters.locator("button").nth(1).tap();
  await mobile.waitForFunction(() => {
    const list = document.querySelector(".writing-entries");
    const menu = document.querySelector(".filters");
    return Math.abs(list.getBoundingClientRect().top - menu.getBoundingClientRect().bottom) <= 1;
  });
  await mobile.locator(".issue-shelf").scrollIntoViewIfNeeded();
  assert((await filters.boundingBox()).y < 0);
  assert(await mobile.locator(".issue-shelf").evaluate((row) => row.scrollWidth > row.clientWidth));
  await mobile.goto(url + "/blogs/shared-thinking/opc-atmosphere-not-only-women");
  const contents = mobile.locator(".folio-article-mobile-toc summary");
  const share = mobile.locator(".reading-tools .share-button");
  await share.waitFor();
  await mobile.evaluate(() => scrollTo({ top: 420, behavior: "instant" }));
  const boxes = await Promise.all([mobile.locator(".reading-tools a"), contents, share].map((e) => e.boundingBox()));
  for (const box of boxes) {
    assert(box && box.height >= 44 && Math.abs(box.y - headerHeight) <= 1);
  }
  assert(boxes[0].x + boxes[0].width <= boxes[1].x && boxes[1].x + boxes[1].width <= boxes[2].x);
  await contents.tap();
  await mobile.locator(".folio-article-mobile-toc a").first().tap();
  await mobile.waitForURL(/#.+/);
  console.log("Sticky filters, shelf and reading controls OK");
  await mobile.goto(url + "/weekly");
  await mobile.locator(".journal-front").tap();
  const issuePath = await mobile.locator(".journal-issue .journal-open a").getAttribute("href");
  assert(issuePath?.startsWith(base + "/weekly/"));
  await mobile.locator(".folio-article-mobile-toc summary").tap();
  const outline = mobile.locator(".folio-article-mobile-toc[open] .folio-toc");
  assert((await outline.boundingBox()).height <= 844 - headerHeight - 44);
  await outline.locator("a").first().tap();
  await mobile.waitForURL(/#.+/);
  assert.equal(await mobile.locator(".folio-article-mobile-toc[open]").count(), 0);
  await mobile.locator(".journal-open a").tap();
  await mobile.waitForURL(origin + issuePath);
  await mobile.locator(".journal-story .reading-tools a").tap();
  await mobile.locator(".journal-issue").waitFor();
  assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.close();
  console.log("Mobile touch with expanded group OK");
  assert.deepEqual(errors, []);
  const plain = await browser.newPage({ javaScriptEnabled: false, serviceWorkers: "block" });
  await plain.route("**/*", (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
  await plain.goto(url + "/blogs");
  const article = plain.locator('#tomz-page a[href$="/matter-awakens"]').first();
  await article.click({ timeout: 5000 });
  assert((await plain.locator(".folio-markdown[data-article-body]").first().innerText()).length > 150);
  await plain.goto(url + "/weekly");
  await plain.locator(".journal-front").click({ timeout: 5000 });
  await plain.locator(".journal-open a").click({ timeout: 5000 });
  assert((await plain.locator(".journal-story [data-article-body]").innerText()).length > 0);
  console.log("Script-free archive and magazine OK");
} finally {
  await browser?.close();
  server.kill();
}
