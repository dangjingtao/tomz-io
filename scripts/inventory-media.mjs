// Offline recovery inventory. Resolve references exactly as a reader does,
// without contacting third parties or adding another asset pipeline.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { load } from "cheerio";
import comic from "../src/features/works/published-manifest.json" with { type: "json" };
import policy from "../site-policy.json" with { type: "json" };

const root = resolve(process.argv[2] || "dist");
const read = (path) => readFileSync(join(root, path), "utf8");
const sitemap = load(read("sitemap.xml"), { xml: true });
const pages = sitemap("url loc")
  .map((_, node) => new URL(sitemap(node).text()))
  .get();
const base = pages[0].pathname;
assert(["/", "/tomz-io/"].includes(base));
const local = new Set();
const remote = new Map();
const missing = new Map();

function media(raw, kind, source) {
  if (!raw || /^(?:data:|blob:|#)/i.test(raw)) return;
  const url = new URL(raw, source);
  if (!/^https?:$/.test(url.protocol)) return;
  url.hash = "";
  const sameSite = url.origin === policy.siteUrl;
  if (sameSite && url.pathname.startsWith(base)) {
    const file = decodeURIComponent(url.pathname.slice(base.length));
    if (existsSync(join(root, file))) {
      local.add(file);
      return;
    }
  }
  const map = sameSite ? missing : remote;
  const entry = map.get(url.href) ?? { url: url.href, kinds: new Set(), pages: new Set() };
  entry.kinds.add(kind);
  entry.pages.add(source.pathname);
  map.set(url.href, entry);
}
function background(css, source) {
  for (const [, url] of css.matchAll(/url\(\s*["']?([^'")\s]+)["']?\s*\)/gi)) media(url, "style", source);
}

for (const page of pages) {
  const $ = load(read(join(decodeURIComponent(page.pathname.slice(base.length)), "index.html")));
  for (const node of $("img, video, audio, source, track, iframe, embed")) {
    media($(node).attr("src"), node.tagName, page);
    media($(node).attr("poster"), "poster", page);
    const srcset = $(node).attr("srcset") || "";
    for (const match of srcset.matchAll(/(?:^|,\s*)([^\s,]+)\s+\d+(?:\.\d+)?[xw]/g))
      media(match[1], "srcset", page);
  }
  for (const node of $('meta[property="og:image"],meta[name="twitter:image"]'))
    media($(node).attr("content"), "share", page);
  for (const node of $("[style]")) background($(node).attr("style"), page);
  for (const node of $("style")) background($(node).text(), page);
  for (const node of $("a[href]")) {
    const target = $(node).attr("href");
    if (/\.(?:gif|jpe?g|png|webp|svg|avif|mov|mp4|webm|mp3|wav|pdf)(?:[?#].*)?$/i.test(target))
      media(target, "link", page);
  }
}
for (const file of readdirSync(join(root, "assets"), { recursive: true }).filter((f) => f.endsWith(".css"))) {
  background(read(join("assets", file)), new URL("assets/" + file, pages[0]));
}

// The fullscreen reader chooses sizes at runtime. Include every alternate
// listed in the public manifest, including those absent from the HTML.
const first = comic.cover.sources[0].src;
const cover = [...remote.keys()].find((url) => url.endsWith("/" + first));
assert(cover, "No public comic cover in the output");
const urlRoot = cover.slice(0, -first.length);
const comicPage = new URL("works/" + comic.id + "/", pages[0]);
for (const view of [comic.cover, ...comic.pages]) {
  for (const source of view.sources) media(urlRoot + source.src, "comic", comicPage);
}
function list(map) {
  return [...map.values()]
    .map((entry) => ({ url: entry.url, kinds: [...entry.kinds].sort(), pages: [...entry.pages].sort() }))
    .sort((a, b) => a.url.localeCompare(b.url, "en"));
}
const hosts = {};
for (const url of remote.keys()) {
  const host = new URL(url).host;
  hosts[host] = (hosts[host] ?? 0) + 1;
}
console.log(
  JSON.stringify(
    {
      base,
      pages: pages.length,
      localFiles: local.size,
      hosts,
      missing: list(missing),
      external: list(remote),
    },
    null,
    2,
  ),
);
if (missing.size) process.exitCode = 1;
