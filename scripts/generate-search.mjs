import { routeFile } from "./route-file.mjs";
import { readFileSync, readdirSync, unlinkSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { load } from "cheerio";
import { buildSearch } from "../src/publishing/search-index.ts";
import policy from "../site-policy.json" with { type: "json" };

const dist = resolve(process.argv[2] || "dist");
const sitemap = load(readFileSync(join(dist, "sitemap.xml"), "utf8"), { xml: true });
const urls = sitemap("loc")
  .map((_, element) => sitemap(element).text())
  .get();
const base = new URL(urls[0]).pathname;
if (base !== "/" && base !== "/tomz-io/") throw Error("Unexpected sitemap base " + base);
function* pages() {
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.origin !== policy.siteUrl || !parsed.pathname.startsWith(base))
      throw Error("Unexpected sitemap URL: " + url);
    const path = "/" + parsed.pathname.slice(base.length);
    const body = readFileSync(routeFile(dist, decodeURI(path)), "utf8");
    if (!body.includes(`rel="canonical" href="${url}"`)) throw Error("Search canonical mismatch " + url);
    yield { path, body };
  }
}
const { files, count } = await buildSearch(pages());
let bytes = 0;
for (const [file, content] of files) {
  const dest = join(dist, "pagefind", file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
  bytes += content.length;
}
// Incremental use of this command must retire stale fragments as well.
// Limit cleanup to Pagefind's own hashed data files.
for (const name of readdirSync(join(dist, "pagefind"), { recursive: true })) {
  const path = name.replaceAll("\\", "/");
  if (
    /^(?:pagefind\.\w+\.pf_meta|fragment\/\w+\.pf_fragment|index\/\w+\.pf_index)$/.test(path) &&
    !files.has(path)
  )
    unlinkSync(join(dist, "pagefind", name));
}
console.log(`Pagefind published ${count} unique search documents in ${files.size} files, ${bytes} bytes`);
