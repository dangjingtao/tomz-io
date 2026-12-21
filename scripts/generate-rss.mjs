import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { filesUnder } from "./static-article-source.mjs";
import { collectFeedEntries } from "./feed-entries.mjs";
import { resolve } from "node:path";

const distRoot = resolve(process.cwd(), "dist");
const rssPath = resolve(distRoot, "rss.xml");

if (!existsSync(distRoot)) {
  throw new Error(`Missing build output: ${distRoot}`);
}

function xml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function rssDate(value) {
  if (!value) return undefined;
  const timestamp = Date.parse(String(value));
  return Number.isNaN(timestamp) ? undefined : new Date(timestamp).toUTCString();
}

const htmlFiles = filesUnder(distRoot).filter((file) => file.endsWith(".html"));
const { homepage: siteUrl, records: entries } = collectFeedEntries({
  distRoot,
  pagesRoot: resolve("src/pages"),
});

entries.sort((a, b) => {
  const time = (entry) => Date.parse(entry.published || entry.modified || "") || 0;
  return time(b) - time(a) || a.item.url.localeCompare(b.item.url);
});

function description({ item, book }) {
  // RSS readers interpret description as HTML after unescaping the XML.
  // Never interpolate raw author text into generated links or tags.
  const text = xml(item.summary || item.title);
  const contents = item._tomzio.contents;
  if (contents?.length) {
    const links = contents.map(({ title, url }) => `<li><a href="${xml(url)}">${xml(title)}</a></li>`);
    return `<p>${text}</p><p>本期目录</p><ol>${links.join("")}</ol>`;
  }
  if (book) {
    return `<p>${text}</p><p><a href="${xml(book.url)}">《${xml(book.title)}》</a>｜${xml(book.description)}</p>`;
  }
  return text;
}

const feedUrl = new URL("rss.xml", siteUrl).toString();
const feedPath = new URL(feedUrl).pathname;
const alternateLink = `<link rel="alternate" type="application/rss+xml" title="Tomz.io RSS" href="${feedPath}">`;

for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  if (html.includes('type="application/rss+xml"') || !html.includes("</head>")) continue;
  writeFileSync(file, html.replace("</head>", `  ${alternateLink}\n</head>`));
}

const latestTime = entries
  .map((entry) => Date.parse(entry.modified || entry.published || "") || 0)
  .reduce((max, value) => Math.max(max, value), 0);

const items = entries
  .map((entry) => {
    const { item } = entry;
    const pubDate = rssDate(item.date_published);
    const creators = (item.authors || [])
      .map(({ name }) => `      <dc:creator>${xml(name)}</dc:creator>`)
      .join("\n");
    return [
      "    <item>",
      `      <title>${xml(item.title)}</title>`,
      `      <link>${xml(item.url)}</link>`,
      `      <guid isPermaLink="true">${xml(item.url)}</guid>`,
      `      <description>${xml(description(entry))}</description>`,
      item.image ? `      <media:thumbnail url="${xml(item.image)}"/>` : "",
      entry.published ? `      <dc:date>${xml(entry.published)}</dc:date>` : "",
      pubDate ? `      <pubDate>${pubDate}</pubDate>` : "",
      creators,
      "    </item>",
    ]
      .filter(Boolean)
      .join("\n");
  })
  .join("\n");

const rss = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
  "  <channel>",
  "    <title>Tomz.io</title>",
  `    <link>${xml(siteUrl)}</link>`,
  "    <description>Tomz 的个人出版空间：独立开发、产品、AI、写作与持续思考。</description>",
  "    <language>zh-CN</language>",
  `    <atom:link href="${xml(feedUrl)}" rel="self" type="application/rss+xml" />`,
  latestTime ? `    <lastBuildDate>${new Date(latestTime).toUTCString()}</lastBuildDate>` : "",
  items,
  "  </channel>",
  "</rss>",
  "",
]
  .filter(Boolean)
  .join("\n");

writeFileSync(rssPath, rss);
console.log(`RSS generated: ${entries.length} items -> ${rssPath}`);
