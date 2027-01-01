// Verify the links readers get before hydration, including the subpath build.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "cheerio";
import { routeFile } from "./route-file.mjs";
import { publications } from "./public-sources.mjs";
import policy from "../site-policy.json" with { type: "json" };
import catalog from "../dist/books/catalog.json" with { type: "json" };
import edition from "../src/content/sky.generated.json" with { type: "json" };
import upper from "../src/features/works/published-manifest.json" with { type: "json" };
import lower from "../src/features/works/yuguang-vol-2.json" with { type: "json" };

const prefix = (process.env.EXPECTED_BASE || "").replace(/^\/+|\/+$/g, "");
const base = prefix ? "/" + prefix : "";
const page = (path) => load(readFileSync(routeFile("dist", path), "utf8"));
const links = ($, selector) =>
  $(selector)
    .map((_, el) => $(el).attr("href"))
    .get();
const entries = ".channel-entries li>div>a";
const originals = new Map();
const contributors = new Set(
  publications.flatMap(({ index }) => index.path.match(/^\/submissions\/([^/]+)\//)?.[1] ?? []),
);

for (const { index } of publications) {
  const $ = page(index.path);
  const path = base + index.path;
  assert.equal($('link[rel="canonical"]').attr("href"), policy.siteUrl + path, path);
  const value = index.data.author;
  const names = (Array.isArray(value) ? value : String(value).split(/[|,，]/)).map((id) =>
    id.trim().toLowerCase(),
  );
  const byline = names.map((id) => base + (contributors.has(id) ? "/submissions/" : "/authors/") + id);
  assert.deepEqual(links($, "main .reading-authors:first a"), byline, path);
  const credits = $("main .reading-authors:first a").map((_, el) => $(el).text().trim()).get();
  const schema = $('script[type="application/ld+json"]')
    .map((_, el) => JSON.parse($(el).text()).author)
    .get();
  assert.deepEqual(schema.map((author) => author.name), credits, path);
  const authorMeta = $('meta[name="author"]').attr("content");
  if (authorMeta) assert.equal(authorMeta, credits.join(" × "), path);
  originals.set(path, byline);
}
const authors = page("/authors");
assert.deepEqual(links(authors, 'main a[href$="#submit"]'), [base + "/authors#submit"]);
const profiles = links(authors, ".writer h2 a");
assert(profiles.includes(base + "/authors/musi"));
assert(profiles.includes(base + "/submissions/t-zt"));
const unlisted = new Set(["simon-willison", "kong-yiji-text"].map(id => base + "/authors/" + id));
for (const href of unlisted) assert(!profiles.includes(href), href);
assert.equal(authors("#submit details").length, 1);
assert(links(authors, "#submit > a").includes("https://github.com/dangjingtao/tomz-io/tree/main/src/pages/submissions"));
// An unlisted byline still needs a working, correctly attributed profile.
const bylines = new Set([...originals.values()].flat());
for (const href of bylines) {
  if (!unlisted.has(href)) assert(profiles.includes(href), href);
  const profile = page(href.slice(base.length));
  const data = JSON.parse(profile('script[type="application/ld+json"]').first().text());
  assert.equal(data["@type"], "ProfilePage", href);
  assert.equal(data.mainEntity.name, profile("main h1").text().trim(), href);
  if (href.startsWith(base + "/submissions/")) {
    assert(profile("main").text().includes("免责声明"), href);
    assert(links(profile, "main a").includes("https://github.com/" + href.split("/").pop()), href);
  }
  const expected = [...originals]
    .filter(
      ([path, ids]) => ids.includes(href) && !/^\/submissions(?:\/[^/]+)?$/.test(path.slice(base.length)),
    )
    .map(([path]) => path);
  assert.deepEqual(links(profile, entries).sort(), expected.sort(), href);
}
for (const book of catalog.books) {
  const url = base + "/books/" + book.id;
  const paths = book.entries.map((e) => base + new URL(e.url).pathname.replace(/^\/tomz-io\//, "/"));
  assert.deepEqual(links(page("/books/" + book.id), entries), paths, book.id);
  for (const [i, path] of paths.entries()) {
    const $ = page(path.slice(base.length));
    const nav = path.startsWith(base + "/blogs/")
      ? '.book-trail:has(> a[href="' + url + '"]) a[href!="' + url + '"]'
      : ".book-reader-pagination a";
    assert.deepEqual(links($, nav), [paths[i - 1], paths[i + 1]].filter(Boolean), path);
  }
}
const projects = page("/projects");
for (const card of projects(".project-spread")) {
  const url = projects(card).find("h2 a").attr("href");
  for (const el of projects(card).find("aside a")) {
    const note = projects(el).attr("href");
    assert(links(page(note.slice(base.length)), ".trail-row").includes(url), note);
  }
}
for (const path of ["/archive", "/ideas"]) {
  const $ = page(path);
  const ids = new Set(
    $("main [id]")
      .map((_, el) => $(el).attr("id"))
      .get(),
  );
  for (const url of links($, "main a")) {
    if (url.startsWith("#")) assert(ids.has(decodeURI(url.slice(1))), url);
    else
      assert(
        originals.has(url) ||
          bylines.has(url) ||
          url === base + "/ideas" ||
          url === base + "/archive",
        url,
      );
  }
  if (path === "/ideas") {
    assert.equal($(".parallel").length, edition.current.length);
    for (const row of edition.current) {
      const id = "#read-" + row.id;
      const originals = links($, id + " .parallel figcaption a");
      const quotes = $(id + " blockquote")
        .map((_, el) => $(el).text())
        .get();
      assert.deepEqual(
        new Map(originals.map((path, i) => [path, quotes[i]])),
        new Map([
          [base + row.from, row.source],
          [base + row.to, row.target],
        ]),
        id,
      );
      if (row.kind === "citation") assert.equal(originals[0], base + row.from);
    }
  }
}
const gallery = page("/works");
const art = new Set();
for (const comic of [upper, lower]) {
  const route = "/works/" + comic.id;
  const $ = page(route);
  const cover = gallery(`a[href="${base + route}"] [data-comic-cover]`);
  assert.equal(cover.length, 1, route);
  assert.equal(cover.attr("srcset"), $(".comic-launch img").attr("srcset"), route);
  const prefix = comic === upper
    ? `https://assets.tomz.io/mira/comics/${comic.id}/current/`
    : `${base}/works-data/${comic.id}/`;
  assert(cover.attr("srcset").includes(prefix + comic.cover.sources[0].src));
  const urls = links($, ".comic-launch nav a");
  assert.equal(urls.length, comic.expectedPages);
  assert.deepEqual(urls, comic.pages.map((item) => prefix + item.sources.at(-1).src));
  for (const url of urls) {
    assert(!art.has(url), url);
    art.add(url);
  }
}
console.log(
  "Library links verified",
  originals.size,
  "bylines,",
  catalog.books.length,
  "books,",
  edition.current.length,
  "connections,",
  art.size,
  "comic pages.",
);
