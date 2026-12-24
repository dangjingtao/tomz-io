import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseFolioDoc } from "@uichat-mira/folio";
import { expect, it } from "vitest";
import sharp from "sharp";
import { selectPublications } from "../src/content/visibility.ts";
import { routeFile } from "./route-file.mjs";
import * as verifier from "./verify-share-images.mjs";

async function fixture(base, run) {
  const distRoot = mkdtempSync(join(tmpdir(), "share-images-"));
  const site = "https://tomz.io" + base;
  const cover = "/images/cover.png", art = "/images/selected.png", fallback = "/brand/tomz-share.png";
  const selected = { "/weekly/999/cover": art, "/weekly/999/art": art, "/weekly/999/withdrawn": art };
  const doc = (name, extra = "") => parseFolioDoc("weekly/999/" + name + ".md", `---\ntitle: Fixture\n${extra}\n---\n# Fixture\n\nBody\n`);
  const docsByRoute = new Map(selectPublications([
    doc("index", "cover: " + cover), doc("cover", "cover: " + cover),
    doc("art"), doc("withdrawn", "status: draft"), doc("new-story"),
  ]).map(({ index }) => [index.path, index]));
  async function png(path, width, height) {
    const file = join(distRoot, path);
    mkdirSync(dirname(file), { recursive: true });
    await sharp({ create: { width, height, channels: 3, background: "#aabbcc" } }).png().toFile(file);
  }
  function html(path, image, w, h, articleImage, bodyImages = 0, visibleCover = false) {
    const url = site + image;
    const file = routeFile(distRoot, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `<link rel="canonical" href="${site + path}"><meta property="og:image" content="${url}"><meta property="og:image:secure_url" content="${url}"><meta name="twitter:image" content="${url}"><meta name="twitter:card" content="summary_large_image"><meta property="og:image:width" content="${w}"><meta property="og:image:height" content="${h}"><meta property="og:image:type" content="image/png"><script type="application/ld+json">${JSON.stringify({image: site + articleImage})}</script>${visibleCover ? '<figure class="reading-cover"></figure>' : ''}<div data-article-body>${'<img src="/any.png">'.repeat(bodyImages)}</div>`);
  }
  try {
    await png(fallback, 1200, 630);
    await png(art, 32, 24);
    await png(cover, 40, 30);
    html("/", fallback, 1200, 630, "/brand/tomz-mark.png");
    html("/weekly/999", cover, 40, 30, cover);
    html("/weekly/999/cover", cover, 40, 30, cover, 1, true);
    html("/weekly/999/art", art, 32, 24, "/brand/tomz-mark.png", 2);
    html("/weekly/999/new-story", fallback, 1200, 630, "/brand/tomz-mark.png");
    return await run({ distRoot, base, docsByRoute, selected }, html, { art, fallback, cover });
  } finally {
    rmSync(distRoot, { recursive: true, force: true });
  }
}

it.each(["", "/tomz-io"])("checks current publications rather than fixed issues and image counts: %s", async (base) => {
  await fixture(base, options => expect(verifier.verifyShareImages(options)).resolves.toBe(5));
});

it("still rejects incorrect sharing metadata and visible share-only covers", async () => {
  await fixture("", async (options, html, { art, fallback }) => {
    html("/weekly/999/art", fallback, 1200, 630, "/brand/tomz-mark.png", 2);
    await expect(verifier.verifyShareImages(options)).rejects.toThrow(/share image/);
    html("/weekly/999/art", art, 32, 24, "/brand/tomz-mark.png", 2, true);
    await expect(verifier.verifyShareImages(options)).rejects.toThrow(/visible cover/);
    html("/weekly/999/art", art, 99, 24, "/brand/tomz-mark.png", 2);
    await expect(verifier.verifyShareImages(options)).rejects.toThrow(/width/);
    html("/weekly/999/art", art, 32, 24, art, 2);
    await expect(verifier.verifyShareImages(options)).rejects.toThrow(/Article.image/);
    rmSync(routeFile(options.distRoot, "/weekly/999/new-story"));
    html("/weekly/999/art", art, 32, 24, "/brand/tomz-mark.png", 2);
    await expect(verifier.verifyShareImages(options)).rejects.toThrow(/ENOENT/);
  });
});
