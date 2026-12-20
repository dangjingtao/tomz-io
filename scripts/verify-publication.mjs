import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { load } from "cheerio";
import sharp from "sharp";
import remote from "../src/content/remote-images.json" with { type: "json" };
import { checkIdeas } from "./ideas/verify.mjs";
import policy from "../site-policy.json" with { type: "json" };

// Audit the final bytes independently of the React components and the
// syndication builders. Keep the test offline, including the R2 dry build.
const root = resolve(process.argv[2] || "dist");
const read = (name) => readFileSync(join(root, name), "utf8");
const site = policy.siteUrl;
const xml = load(read("sitemap.xml"), { xml: true });
const pages = xml("url")
  .map((_, node) => ({ url: xml(node).find("loc").text(), lastmod: xml(node).find("lastmod").text() }))
  .get();
const base = new URL(pages[0].url).pathname;
assert(["/", "/tomz-io/"].includes(base));
const ideas=checkIdeas(base);
const at = (path) => site + base + path.replace(/^\//, "");
const strip = (path) => "/" + path.slice(base.length).replace(/\/$/, "");
const urls = new Set(pages.map((page) => page.url));
assert.equal(urls.size, pages.length);
const service = JSON.parse(read("feed.json"));
const feed = new Map(service.items.map((entry) => [entry.url, entry]));
const books = JSON.parse(read("books/catalog.json")).books;
const rss = load(read("rss.xml"), { xml: true });
const items = new Map(
  rss("item")
    .toArray()
    .map((el) => [rss(el).find("guid").text(), rss(el)]),
);
assert.equal(items.size, rss("item").length);
assert.equal(rss("content\\:encoded").length, 0, "RSS must be metadata only");
const links = [];
const anchors = new Map();
// Check the deployable file, including generated book routes. Pages has
// separate limits only if all exact redirects precede the first pattern.
const redirects = new Set();
let patterns = 0;
for (const raw of read("_redirects").split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith("#")) continue;
  const [source, destination, status] = line.split(/\s+/);
  assert(source.startsWith("/") && line.length <= 1000, "Invalid Pages redirect: " + line);
  assert.equal(status, "301", line);
  assert(!redirects.has(source), "Duplicate redirect: " + source);
  redirects.add(source);
  if (/[*:]/.test(source)) patterns++;
  else {
    assert.equal(patterns, 0, "Static redirect after a Pages pattern: " + source);
    if (destination.startsWith("/"))
      assert(urls.has(at(destination.replace(/\/?$/, "/"))), "Redirect destination absent: " + line);
  }
}
assert(patterns <= 100 && redirects.size - patterns <= 2000, "Pages redirect budget exceeded");
for (const source of redirects) {
  if (!/[*:]/.test(source) && !source.endsWith("/"))
    assert(redirects.has(source + "/") || redirects.has(source + "/*"), "Missing slash form: " + source);
}
console.log(`PASS Pages redirects · ${redirects.size - patterns} exact · ${patterns} patterns`);
const indexed = new Set();
const measured = new Map(Object.entries(remote));
const staged = resolve(".mira-cache/media-r2");
if (existsSync(join(staged, "manifest.json"))) {
  const data = JSON.parse(readFileSync(join(staged, "manifest.json"), "utf8"));
  for (const obj of data.objects) {
    const file = join(staged, obj.file);
    if (existsSync(file)) measured.set(data.publicBase + "/" + obj.key, file);
  }
}
async function verifyImage($, url) {
  const meta = (key) => $('meta[property="og:image' + key + '"]');
  const image = meta("").attr("content");
  assert(image?.startsWith("https://"), "Missing share image on " + url);
  assert.equal(meta(":secure_url").attr("content"), image);
  assert.equal($('meta[name="twitter:image"]').attr("content"), image);
  let evidence = measured.get(image);
  if (!evidence && image.startsWith(site + base))
    evidence = join(root, decodeURIComponent(new URL(image).pathname.slice(base.length)));
  if (typeof evidence === "string") {
    const { width, height, format, autoOrient } = await sharp(evidence).metadata();
    evidence = {
      width: autoOrient?.width || width,
      height: autoOrient?.height || height,
      type: "image/" + (format === "svg" ? "svg+xml" : format),
    };
    measured.set(image, evidence);
  }
  assert(evidence, "No image measurement for " + image + " on " + url);
  for (const key of ["type", "width", "height"]) {
    const tags = meta(":" + key);
    assert.equal(tags.length, 1, url + " missing or duplicate og:image:" + key);
    assert.equal(tags.attr("content"), String(evidence[key]), url + " og:image:" + key);
  }
}
let articles = 0,
  issues = 0,
  stories = 0,
  chapters = 0;
const collections = new Set([
  "/blogs",
  "/weekly",
  "/projects",
  "/works",
  "/authors",
  "/books",
  "/topics",
  "/archive",
  "/ideas",
]);
const titles = new Set(),
  descriptions = new Set();
const all = [...pages, { url: at("/404/"), notFound: true }];
for (const { url, lastmod, notFound } of all) {
  assert(url.startsWith(site + base), url);
  const path = strip(new URL(url).pathname);
  const $ = load(read(notFound ? "404.html" : join(path, "index.html")));
  const json = JSON.parse($('script[type="application/ld+json"]').first().text());
  assert.equal($('link[rel="canonical"]').length, 1, url);
  assert.equal($('link[rel="canonical"]').attr("href"), url);
  assert.equal($('meta[property="og:url"]').attr("content"), url);
  assert.equal(json.url, url);
  for (const key of ["title", "description"]) {
    const element = key === "title" ? $("title") : $("meta[name=description]");
    assert.equal(element.length, 1, url);
    const text = key === "title" ? element.text() : element.attr("content");
    assert(text?.trim(), url + " missing " + key);
    assert.equal($('meta[property="og:' + key + '"]').attr("content"), text, url);
    assert.equal($('meta[name="twitter:' + key + '"]').attr("content"), text, url);
    if (key === "description") assert.equal(json.description, text, url);
    if (collections.has(path)) {
      const seen = key === "title" ? titles : descriptions;
      assert(!seen.has(text), "Shared collection " + key + " " + text);
      seen.add(text);
    }
  }
  await verifyImage($, url);
  if (notFound) {
    assert.equal($("meta[name=robots]").attr("content"), "noindex,nofollow");
    assert(!urls.has(url));
    continue;
  }
  if (collections.has(path) || /^\/books\/[^/]+$/.test(path)) {
    assert.equal(json["@type"], "CollectionPage", url);
    assert(lastmod, url + " missing content lastmod");
  }
  if (json.dateModified) assert.equal(Date.parse(lastmod), Date.parse(json.dateModified), url);
  if (json.mainEntity?.["@type"] === "ItemList") {
    json.mainEntity.itemListElement.forEach((entry, i) => {
      assert.equal(entry.position, i + 1, url);
      assert(urls.has(entry.url), url + " → " + entry.url);
    });
  }
  anchors.set(
    path,
    new Set(
      $("[id]")
        .toArray()
        .map((node) => $(node).attr("id")),
    ),
  );
  for (const node of $(".markdown img[src]")) {
    const src = $(node).attr("src");
    const size = remote[src];
    if (!size) continue;
    for (const axis of ["width", "height"]) {
      assert.equal(Number($(node).attr(axis)), size[axis], url + " incorrect " + axis + " for " + src);
    }
  }
  for (const node of $("a.md-anchor")) {
    const label = $(node).attr("aria-label");
    assert(label && !/<\/?(?:a|em|strong|span|code)\b[^>]*>/i.test(label), url + " invalid heading label " + label);
  }
  for (const node of $("a[href]")) {
    const href = $(node).attr("href");
    if (href?.startsWith(site + "/")) {
      const local = at(new URL(href).pathname.replace(/\/?$/, "/"));
      assert(!urls.has(local), url + " bypasses the current edition: " + href);
    }
    if (!href || /^(https?:|mailto:|tel:|\/\/)/i.test(href)) continue;
    const target = new URL(href, url);
    assert(target.origin === site && target.pathname.startsWith(base), url + " → " + href);
    if (!target.pathname.endsWith("/") && urls.has(site + target.pathname + "/"))
      assert.fail(url + " links to a redirect instead of its canonical directory: " + href);
    links.push({ source: url, path: strip(target.pathname), hash: decodeURIComponent(target.hash.slice(1)) });
  }
  if ($("[data-article-body], .book-presentation, .author-head, .about-page-main").length) indexed.add(url);
  ideas.inspect($,path,url);
  if (path === "/weekly/003") {
    const refs = $("[data-article-body] a")
      .toArray()
      .map((node) => $(node).attr("href"));
    const imported = books.some((book) => book.id === "qishu");
    for (const remote of policy.externalBookReferences) {
      assert(
        refs.includes(imported ? base + remote.slice(1) + "/" : site + remote + "/"),
        "Missing external book entry " + remote,
      );
    }
  }
  if (json["@type"] !== "Article") continue;
  articles++;
  const item = items.get(url);
  assert(item, "Missing RSS " + url);
  const content = load(item.find("description").text(), null, false);
  const jsonItem = feed.get(url);
  assert.equal(item.find("link").text(), url);
  assert.deepEqual(
    item
      .find("dc\\:creator")
      .toArray()
      .map((n) => rss(n).text()),
    json.author.map((a) => a.name),
    url,
  );
  assert.equal(item.find("dc\\:date").text(), json.datePublished, url);
  assert(!content("script,style,img,iframe").length, url);
  assert(!jsonItem || !("content_html" in jsonItem), url);
  const description = json.description || json.headline;
  if (json.hasPart) {
    issues++;
    const toc = $(".issue-directory li > a")
      .map((_, el) => site + $(el).attr("href").replace(/\/?$/, "/"))
      .get();
    const expected = json.hasPart.map((part) => part.url);
    assert.deepEqual(toc, expected, url);
    assert.equal(content("p").first().text(), description);
    assert.deepEqual(
      content("li a")
        .toArray()
        .map((el) => content(el).attr("href")),
      expected,
    );
    assert.equal(item.find("media\\:thumbnail").attr("url"), json.image);
    if (jsonItem) {
      assert.equal(jsonItem.image, json.image, url);
      assert.deepEqual(
        jsonItem._tomzio.contents.map(({ url }) => url),
        expected,
      );
      const lines = json.hasPart.map(({ headline, url }, i) => `${i + 1}. ${headline}\n${url}`);
      assert.equal(
        jsonItem.content_text,
        description + (lines.length ? "\n\n本期目录\n" + lines.join("\n") : ""),
      );
    }
    json.hasPart.forEach((part, i) => {
      assert.equal(part.position, i + 1);
      assert(urls.has(part.url));
      assert.equal(items.get(part.url)?.find("title").text(), part.headline);
      stories++;
    });
  } else if (path.startsWith("/books/")) {
    chapters++;
    const book = books.find((b) => b.id === path.split("/")[2]);
    assert(book);
    const target = at(`books/${book.id}/`);
    assert.equal(content("p").first().text(), description);
    assert.equal(content("a").attr("href"), target);
    assert.equal(content("p").last().text(), `《${book.title}》｜${book.description}`);
    if (jsonItem)
      assert.equal(
        jsonItem.content_text,
        `${description}\n\n《${book.title}》｜${book.description}\n\n${target}`,
      );
  } else {
    assert.equal(content.text(), description, url);
    if (jsonItem) assert.equal(jsonItem.content_text, description, url);
  }
}
ideas.verify();
assert.equal(articles, items.size);
assert.equal(titles.size, collections.size);
assert.equal(JSON.parse(read("pagefind/pagefind-entry.json")).languages.zh.page_count, indexed.size);
for (const { source, path, hash } of links) {
  const known = anchors.get(path);
  if (!known)
    assert(redirects.has(path) || existsSync(join(root, decodeURIComponent(path))), source + " → " + path);
  else if (hash) assert(known.has(hash), source + " → " + path + "#" + hash);
}
console.log(
  `PASS ${base} ${pages.length} URLs + 404 · ${links.length} links · ${articles} RSS · ${feed.size} JSON · ${issues} issues / ${stories} stories · ${chapters} book chapters · ${indexed.size} searchable pages`,
);
