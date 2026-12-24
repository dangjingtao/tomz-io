import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { load } from "cheerio";
import sharp from "sharp";
import { folioAbsoluteAssetUrl } from "@uichat-mira/folio/vite";
import { routeFile } from "./route-file.mjs";
import selectedArt from "../src/content/share-images.json" with { type: "json" };
import remoteImages from "../src/content/remote-images.json" with { type: "json" };
import policy from "../site-policy.json" with { type: "json" };

const fallback = "/brand/tomz-share.png";
const articleFallback = "/brand/tomz-mark.png";
const og = ($, name) => $(`meta[property="og:${name}"]`).attr("content");

// The current publication index decides which routes exist. Editorial share
// art is independent of the reading cover and may be superseded by a new one.
export async function verifyShareImages({ docsByRoute, selected, distRoot, base }) {
  const site = policy.siteUrl + base;
  const assetUrl = image => folioAbsoluteAssetUrl(policy.siteUrl, base + "/", image);
  const checked = new Map();
  async function metadata(image) {
    if (/^https?:\/\//i.test(image)) return remoteImages[image] ?? remoteImages[image.split(/[?#]/)[0]];
    if (!checked.has(image)) {
      const file = resolve(distRoot, "." + image.split(/[?#]/)[0]);
      const source = sharp(file);
      const info = await source.metadata();
      const type = info.format === "svg" ? "image/svg+xml" : info.format === "heif" && file.endsWith(".avif") ? "image/avif" : "image/" + info.format;
      const { info: decoded } = await source.autoOrient().raw().toBuffer({ resolveWithObject: true });
      const width = info.autoOrient?.width || info.width;
      const height = info.autoOrient?.height || info.height;
      assert.deepEqual([decoded.width, decoded.height], [width, height], image + ": actual image decodes");
      checked.set(image, { width, height, type });
    }
    return checked.get(image);
  }
  async function verify(path, image, docCover, isArticle) {
    const $ = load(readFileSync(routeFile(distRoot, path), "utf8"));
    const url = assetUrl(image);
    assert.equal($('link[rel="canonical"]').attr("href"), site + path, path + ": canonical");
    assert.equal(og($, "image"), url, path + ": share image");
    assert.equal(og($, "image:secure_url"), url, path + ": secure share image");
    assert.equal($('meta[name="twitter:image"]').attr("content"), url, path + ": Twitter image");
    assert.equal($('meta[name="twitter:card"]').attr("content"), "summary_large_image");
    const info = await metadata(image);
    if (info) {
      assert.equal(og($, "image:width"), String(info.width), path + ": width");
      assert.equal(og($, "image:height"), String(info.height), path + ": height");
      assert.equal(og($, "image:type"), info.type, path + ": type");
    }
    if (isArticle) {
      if (!docCover) assert.equal($(".reading-cover").length, 0, path + ": share-only art must not create a visible cover");
      const article = JSON.parse($('script[type="application/ld+json"]').first().text());
      assert.equal(article.image, assetUrl(docCover || articleFallback), path + ": Article.image follows the reading cover, not share-only art");
    }
  }
  const brand = await metadata(fallback);
  assert.deepEqual(brand, { width: 1200, height: 630, type: "image/png" }, "brand share card contract");
  await verify("/", fallback, undefined, false);
  for (const [path, doc] of docsByRoute) {
    const image = typeof doc.data.image === "string" ? doc.data.image.trim() : "";
    const cover = doc.cover || image;
    await verify(path, cover || selected[path] || fallback, cover, true);
  }
  return docsByRoute.size + 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { docsByRoute } = await import("./public-sources.mjs");
  const configured = (process.env.EXPECTED_BASE || "").replace(/^\/+|\/+$/g, "");
  const count = await verifyShareImages({
    docsByRoute, selected: selectedArt, distRoot: resolve("dist"), base: configured ? "/" + configured : "",
  });
  console.log(`Share images verified: ${count} current publication routes (local images decoded; known remote metadata checked).`);
}
