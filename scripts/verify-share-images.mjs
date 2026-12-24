import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { load } from "cheerio";
import sharp from "sharp";
import { routeFile } from "./route-file.mjs";
import selected from "../src/content/share-images.json" with { type: "json" };

const base = (process.env.EXPECTED_BASE || "").replace(/^\/+|\/+$/g, "");
const prefix = base ? "/" + base : "";
const site = "https://tomz.io" + prefix;
const html = path => load(readFileSync(routeFile("dist", path), "utf8"));
const og = ($, name) => $(`meta[property="og:${name}"]`).attr("content");

async function verify(path, image, width, height, type) {
  const $ = html(path);
  const url = site + image;
  assert.equal($('link[rel="canonical"]').attr("href"), site + path, path + ": canonical");
  assert.equal(og($, "image"), url, path + ": share image");
  assert.equal(og($, "image:secure_url"), url);
  assert.equal($('meta[name="twitter:image"]').attr("content"), url);
  assert.equal($('meta[name="twitter:card"]').attr("content"), "summary_large_image");
  assert.equal(og($, "image:width"), String(width));
  assert.equal(og($, "image:height"), String(height));
  assert.equal(og($, "image:type"), type);
  const source = sharp(resolve("dist", "." + image));
  assert.equal("image/" + (await source.metadata()).format, type, path + ": actual image format");
  const { info } = await source.raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [width, height], path + ": actual image decodes");
  return $;
}

await verify("/", "/brand/tomz-share.png", 1200, 630, "image/png");
const text = await verify("/blogs/shared-thinking/one-person-company-not-do-everything", "/brand/tomz-share.png", 1200, 630, "image/png");
assert.equal(text(".reading-cover").length, 0, "share asset must not create a visible cover");
for (const slug of ["a-cell-is-a-city", "bada-shanren", "fifty-one-percent"]) assert.equal(selected["/weekly/015/" + slug], "/images/jianpi-015-" + slug + "-header.webp");
for (const [path, image] of Object.entries(selected)) {
  const metadata = await sharp(resolve("dist", "." + image)).metadata();
  const $ = await verify(path, image, metadata.width, metadata.height, "image/" + metadata.format);
  assert.equal($(".reading-cover").length, 0, "share-only art must not create a visible cover");
  if (path.startsWith("/weekly/015/")) {
    assert.deepEqual([metadata.width, metadata.height, metadata.format], [1600, 900, "webp"]);
    assert.equal($("[data-article-body] img").length, 1, "no duplicate 015 article image");
  }
  const article = JSON.parse($('script[type="application/ld+json"]').first().text());
  assert.equal(article.image, site + "/brand/tomz-mark.png", "Article.image stays independent of share-only image");
}
const issue = html("/weekly/015");
assert.equal(og(issue, "image"), JSON.parse(issue('script[type="application/ld+json"]').first().text()).image, "issue’s explicit cover remains");
assert.equal(og(issue, "image:width"), "1116");
assert.equal(og(issue, "image:height"), "1488");
console.log("Share images verified.");
