import { clean, digest, ideaSource } from "../../src/publishing/idea-source.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "cheerio";
import policy from "../../site-policy.json" with { type: "json" };

const original = "[data-article-body], .book-presentation, .author-head, .about-page-main";
export { pairKey } from "../../src/content/idea-evidence.ts";

// Read only the final, canonical, indexable public site. This script never
// walks source folders, build caches, files from the author or private APIs.
export function readCorpus(directory) {
  const xml = load(readFileSync(join(directory, "sitemap.xml"), "utf8"), {
    xml: true,
  });
  const urls = xml("loc")
    .map((_, node) => xml(node).text())
    .get();
  const base = urls[0];
  if (![policy.siteUrl + "/", policy.siteUrl + "/tomz-io/"].includes(base))
    throw Error("Unexpected site origin");
  if (new Set(urls).size !== urls.length) throw Error("Duplicate canonical in public sitemap");
  const docs = new Map();
  const listings = [];
  for (const url of urls) {
    if (!url.startsWith(base) || new URL(url).href !== url || !url.endsWith("/"))
      throw Error("Unexpected canonical " + url);
    const path = "/" + url.slice(base.length).replace(/\/$/, "");
    const $ = load(readFileSync(join(directory, path, "index.html"), "utf8"));
    if (
      $("link[rel=canonical]").attr("href") !== url ||
      /noindex/i.test($("meta[name=robots]").attr("content") || "")
    )
      throw Error("Unpublished source " + path);
    const node = $(original);
    if (!node.length) {
      listings.push(path);
      continue;
    }
    if (node.length !== 1 || docs.has(path)) throw Error("Ambiguous content " + path);
    const json = JSON.parse($('script[type="application/ld+json"]').first().text());
    const article = node.is("[data-article-body]");
    const title = clean($("main h1").text());
    const section = path.startsWith("/books/") ? path.split("/")[2] : path.split("/")[1];
    const tags = $(".subjects li")
      .toArray()
      .map((el) => clean($(el).text()));
    const summary = clean(json.description || "");
    const work = article && (!path.startsWith("/submissions") || path.split("/").length > 3);
    const { paragraphs, links, body, sourceHash } = ideaSource(node.html() || "", title, path, url);
    const date = json.datePublished?.slice(0, 10) || "";
    const hash = digest(JSON.stringify({ title, summary, tags, body, date, links }));
    docs.set(path, {
      path,
      title,
      section,
      date,
      tags,
      summary,
      work,
      hash,
      sourceHash,
      paragraphs,
      body,
      links,
    });
  }
  const citations = [];
  for (const doc of docs.values()) {
    // Index-to-story references are editorial structure, not citations.
    if (!doc.work || /^\/weekly\/\d+$/.test(doc.path)) continue;
    const used = new Set();
    for (const link of doc.links) {
      if (!docs.get(link.to)?.work || used.has(link.to) || !link.context.includes(link.quote)) continue;
      if (/^(?:上[一篇节]|下[一篇节]|阅读|进入|返回|目录|继续阅读|点击|上一篇|下一篇)/.test(link.quote))
        continue;
      if (link.context.length === link.quote.length && link.context.length < 12) continue;
      used.add(link.to);
      citations.push({ from: doc.path, ...link });
    }
  }
  return { docs, listings, citations };
}
