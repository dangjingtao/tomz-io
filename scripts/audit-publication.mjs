// A portable, bounded record of the published site. Works against the OLD
// dist too: never import the site's parser when checking a parser migration.
import { routeFile } from "./route-file.mjs";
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

function scan(dist, base) {
  const file = (path) => read(join(dist, path));
  const sitemap = load(file("sitemap.xml"), { xml: true });
  const rows = {};
  const columns = ["canonical", "schema", "title", "authors", "published", "precision", "modified",
    "lastmod", "textSHA256", "descriptionSHA256", "image", "imageType", "dimensions", "robots"];
  function collect(path, lastmod) {
    assert(!Object.hasOwn(rows, path), "Duplicate " + path);
    const html = path === "/404.html" ? file(path) : path.endsWith("/") ?
      file(join(path, "index.html")) : read(routeFile(dist, decodeURI(path)));
    const $ = load(html);
    const canonical = $('link[rel="canonical"]');
    const name = (key) => $('meta[name="' + key + '"]').attr("content");
    const og = (key) => $('meta[property="og:' + key + '"]').attr("content");
    assert.equal(canonical.length, 1, "Missing/duplicate canonical " + path);
    if (path !== "/404.html") assert.equal(canonical.attr("href"), site + base + path);
    const data = jsonLdObjects(html, { strict: true })[0] ?? {};
    const published = data.datePublished;
    const body = $("[data-article-body], .markdown").first().clone();
    // Folio decorates fenced blocks. Keep all pre/code text in the digest.
    body.find(".folio-code-frame > figcaption.folio-code-frame__header").remove();
    body.find(".author-signature, .page-nav, .md-anchor, .folio-anchor, [data-permalink], script, style").remove();
    const text = plain(body.text());
    const fields = [stripBase(canonical.attr("href")), data["@type"], $("title").text(),
      authorNames(data.author), published, published ? (published.includes("T") ? "datetime" : "date") : null,
      data.dateModified, lastmod, text ? digest(text) : null,
      digest(name("description") || ""), stripBase(og("image")), og("image:type"),
      [og("image:width"), og("image:height")].filter(Boolean).join("×"), name("robots")];
    // Normalize only after exact sitemap ↔ canonical agreement above.
    const key = path.replace(/\/$/, "") || "/";
    assert(!Object.hasOwn(rows, key), "Duplicate clean path " + path);
    if (key !== "/" && fields[0]) fields[0] = fields[0].replace(/\/$/, "");
    rows[key] = fields.map((x) => x ?? null);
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

const { values } = parseArgs({ options: {
  root: { type: "string" }, pages: { type: "string" }, sha: { type: "string" },
  output: { type: "string" }, compare: { type: "string" }, external: { type: "string" }, test: { type: "boolean" },
} });
assert(values.root && values.pages && values.output && /^[0-9a-f]{40}$/.test(values.sha),
  "Pass --root DIR --pages DIR --sha COMMIT --output FILE [--compare BASELINE] [--test]");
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
  delete broken["/blogs"];
  broken["/weekly/001"][3].reverse();
  const diff = difference(columns, rows, broken);
  assert.deepEqual(diff.removed, ["/blogs"]);
  assert.equal(diff.changed.authors[0][0], "/weekly/001");
  console.log("Negative controls detected missing /blogs/ and reversed /weekly/001/ authors");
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
  // Older snapshots used directory URLs. Apply the same identity rule as
  // scan(), retaining exact scheme, host, base, path and publication fields.
  const before = {};
  for (const [path, row] of Object.entries(old.rows)) {
    const key = path.replace(/\/$/, "") || "/";
    assert(!Object.hasOwn(before, key), "Duplicate baseline route " + key);
    before[key] = [...row];
    if (key !== "/" && row[0]) before[key][0] = row[0].replace(/\/$/, "");
  }
  const diff = difference(columns, before, rows);
  diff.missingRedirects = old.redirects.filter((rule) => !redirects.includes(rule));
  writeFileSync(values.output + ".diff.json", JSON.stringify(diff, null, 2) + "\n");
  console.log({ added: diff.added.length, removed: diff.removed.length, missingRedirects: diff.missingRedirects.length,
    changed: Object.fromEntries(Object.entries(diff.changed).map(([key, list]) => [key, list.length])) });
  for (const [path, a, b] of diff.changed.lastmod ?? []) {
    assert.equal(Date.parse(a), Date.parse(b), "Changed lastmod instant " + path);
  }
  const immutable = ["canonical", "authors", "published", "precision", "modified", "textSHA256"];
  if (diff.removed.length || diff.missingRedirects.length || immutable.some((key) => diff.changed[key])) process.exitCode = 1;
}
