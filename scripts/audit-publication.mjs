// A portable, bounded record of the published site. Works against the OLD
// dist too: never import the site's parser when checking a parser migration.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { load } from "cheerio";
import { authorNames, jsonLdObjects } from "./static-article-source.mjs";

const digest = (text) => createHash("sha256").update(text).digest("hex");
const plain = (text) => text.replace(/\s+/gu, " ").trim();
const read = (file) => readFileSync(file, "utf8");
const site = "https://tomz.io";
const stripBase = (value) => value?.replace(/^https:\/\/tomz\.io\/tomz-io\//, site + "/");

function comparableBody($) {
  const body = $("[data-article-body], .markdown").first().clone();
  // Retain all actual code, excluding Folio's generated language label only.
  body.find(".author-signature, .page-nav, .md-anchor, .folio-code-frame > figcaption.folio-code-frame__header, script, style").remove();
  return body;
}

function verifyRestorations(changes, file) {
  // Explicit migration evidence only. Require BOTH exact fingerprints, the
  // source headings, and recovery of the old digest by removing just those H2s.
  const records = JSON.parse(read(file));
  assert.deepEqual(changes, records.map(({ path, before, after }) => [path, before, after]));
  for (const { path, source, headings, before } of records) {
    const lines = read(source).split(/\r?\n/);
    for (const text of headings) assert(lines.includes("# " + text), text);
    for (const dist of [values.root, values.pages]) {
      const $ = load(read(join(dist, path, "index.html")));
      const body = comparableBody($);
      const restored = body.find("h2").filter((_, el) => headings.includes(plain($(el).text())));
      assert.deepEqual(restored.map((_, el) => plain($(el).text())).get(), headings);
      restored.remove();
      assert.equal(digest(plain(body.text())), before, path);
    }
    console.log("Verified original headings restored with identical surrounding text", path, headings.length);
  }
}

function scan(dist, base) {
  const file = (path) => read(join(dist, path));
  const sitemap = load(file("sitemap.xml"), { xml: true });
  const rows = {};
  const columns = ["canonical", "schema", "title", "authors", "published", "precision", "modified",
    "lastmod", "textSHA256", "descriptionSHA256", "image", "imageType", "dimensions", "robots"];
  function collect(path, lastmod) {
    assert(!Object.hasOwn(rows, path), "Duplicate " + path);
    const html = file(path === "/404.html" ? path : join(path, "index.html"));
    const $ = load(html);
    const canonical = $('link[rel="canonical"]');
    const name = (key) => $('meta[name="' + key + '"]').attr("content");
    const og = (key) => $('meta[property="og:' + key + '"]').attr("content");
    assert.equal(canonical.length, 1, "Missing/duplicate canonical " + path);
    if (path !== "/404.html") assert.equal(canonical.attr("href"), site + base + path);
    const data = jsonLdObjects(html, { strict: true })[0] ?? {};
    const published = data.datePublished;
    const text = plain(comparableBody($).text());
    const fields = [stripBase(canonical.attr("href")), data["@type"], $("title").text(),
      authorNames(data.author), published, published ? (published.includes("T") ? "datetime" : "date") : null,
      data.dateModified, lastmod, text ? digest(text) : null,
      digest(name("description") || ""), stripBase(og("image")), og("image:type"),
      [og("image:width"), og("image:height")].filter(Boolean).join("×"), name("robots")];
    rows[path] = fields.map((x) => x ?? null);
  }
  sitemap("url").each((_, el) => {
    const loc = sitemap(el).find("loc").text();
    assert(loc.startsWith(site + base + "/"), loc);
    collect(loc.slice((site + base).length), sitemap(el).find("lastmod").text() || null);
  });
  collect("/404.html", null);
  const rss = load(file("rss.xml"), { xml: true });
  const feed = JSON.parse(file("feed.json"));
  const discovery = JSON.parse(file("feeds.json"));
  const books = JSON.parse(file("books/catalog.json")).books;
  const resources = {
    rss: rss("item").length, json: feed.items.length,
    discovery: discovery.resources.map(({ id, href }) => [id, href]),
    books: Object.fromEntries(books.map(({ id, entryCount }) => [id, entryCount])),
    hashes: Object.fromEntries(["rss.xml", "feed.json", "books/catalog.json", "feeds.json", "robots.txt"]
      .map((path) => [path, digest(file(path))])),
  };
  const redirects = file("_redirects").split(/\r?\n/).filter((s) => s && !s.startsWith("#"));
  return { columns, rows, redirects, resources };
}

function difference(columns, before, after) {
  const added = Object.keys(after).filter((key) => !Object.hasOwn(before, key));
  const removed = Object.keys(before).filter((key) => !Object.hasOwn(after, key));
  const changed = {};
  for (const [key, row] of Object.entries(before)) {
    if (!after[key]) continue;
    columns.forEach((column, i) => {
      if (JSON.stringify(row[i]) !== JSON.stringify(after[key][i])) {
        (changed[column] ??= []).push([key, row[i], after[key][i]]);
      }
    });
  }
  return { added, removed, changed };
}

// Original document times stay immutable. A previously undated aggregate
// may gain a lastmod only from the newest verifiable original in that
// collection. Check this separately from UTC spelling changes in sitemap.
function verifyCollectionDates(changes, before, after) {
  for (const [path, old, next] of changes) {
    assert.equal(old, null, "Changed a recorded modification date " + path);
    assert.equal(before[path][8], null, "Changed an article modification date " + path);
    assert.equal(before[path][7], null, "Replaced existing aggregate lastmod " + path);
    assert.equal(after[path][1], path === "/" ? "WebSite" : "CollectionPage", path);
    const times = Object.entries(after).filter(([url, row]) => row[8] && url.startsWith(path))
      .map(([, row]) => Date.parse(row[6]));
    assert(times.length > 0, "No dated source for " + path);
    assert.equal(Date.parse(next), Math.max(...times), "Incorrect aggregate date " + path);
    assert.equal(Date.parse(after[path][7]), Date.parse(next), "Sitemap time mismatch " + path);
  }
}

const { values } = parseArgs({ options: {
  root: { type: "string" }, pages: { type: "string" }, sha: { type: "string" },
  restorations: { type: "string" }, output: { type: "string" }, compare: { type: "string" }, external: { type: "string" }, test: { type: "boolean" },
} });
assert(values.root && values.pages && values.output && /^[0-9a-f]{40}$/.test(values.sha),
  "Pass --root DIR --pages DIR --sha COMMIT --output FILE [--compare BASELINE] [--test] [--restorations PATH]");
const { columns, rows, resources, redirects } = scan(values.root, "");
const pages = scan(values.pages, "/tomz-io");
assert.deepEqual(redirects, pages.redirects);
assert.deepEqual(pages.rows, rows, "Base-specific metadata or article body mismatch");
assert.deepEqual(pages.resources.books, resources.books);
for (const key of ["rss", "json"]) assert.equal(pages.resources[key], resources[key]);
const entries = Object.entries(rows).sort(([a], [b]) => a.localeCompare(b, "en"));
const metadata = { sha: values.sha, columns, redirects, resources, pages: pages.resources };
const data = JSON.stringify(metadata, null, 2).slice(0, -2) + ',\n  "rows": {\n' +
  entries.map(([path, row]) => "    " + JSON.stringify(path) + ": " + JSON.stringify(row)).join(",\n") + "\n  }\n}\n";
writeFileSync(values.output, data);
console.log("Both bases agree", { sitemap: entries.length - 1, bodies: entries.filter(([, row]) => row[8]).length,
  redirects: redirects.length, rss: resources.rss, json: resources.json, books: resources.books });
if (values.test) {
  const broken = structuredClone(rows);
  delete broken["/blogs/"];
  broken["/weekly/001/"][3].reverse();
  broken["/weekly/001/"][6] = "2010-01-01";
  assert.throws(() => verifyCollectionDates([["/weekly/001/",rows["/weekly/001/"][6],"2010-01-01"]],rows,broken));
  assert.throws(() => verifyCollectionDates([["/blogs/",null,"2010-01-01"]],rows,broken));
  const diff = difference(columns, rows, broken);
  assert.deepEqual(diff.removed, ["/blogs/"]);
  assert.equal(diff.changed.authors[0][0], "/weekly/001/");
  console.log("Negative controls detected missing /blogs/ and reversed /weekly/001/ authors, rejected unverified dates");
}
if (values.compare) {
  const old = JSON.parse(read(values.compare));
  if (values.external) {
    const extra = JSON.parse(read(values.external));
    assert.equal(old.sha, extra.sha);
    assert.deepEqual(extra.books, JSON.parse(read("external-books.production.json")).books);
    Object.assign(old.rows, extra.rows);
  }
  assert.deepEqual(old.columns, columns);
  const diff = difference(columns, old.rows, rows);
  diff.missingRedirects = old.redirects.filter((rule) => !redirects.includes(rule));
  writeFileSync(values.output + ".diff.json", JSON.stringify(diff, null, 2) + "\n");
  console.log({ added: diff.added.length, removed: diff.removed.length, missingRedirects: diff.missingRedirects.length,
    changed: Object.fromEntries(Object.entries(diff.changed).map(([key, list]) => [key, list.length])) });
  const immutable = ["canonical", "authors", "published", "precision"];
  verifyCollectionDates(diff.changed.modified ?? [], old.rows, rows);
  if (values.restorations) verifyRestorations(diff.changed.textSHA256, values.restorations);
  else immutable.push("textSHA256");
  const shifted = (diff.changed.lastmod ?? []).filter(([, a, b]) => a && Date.parse(a) !== Date.parse(b));
  if (shifted.length) console.error("Changed lastmod instants", shifted);
  if (shifted.length || diff.removed.length || diff.missingRedirects.length || immutable.some((key) => diff.changed[key])) process.exitCode = 1;
}
