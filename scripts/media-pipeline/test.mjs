import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { prepareProductionMedia } from "./prepare.mjs";
import { applyProductionMedia } from "./apply.mjs";

const root = await mkdtemp(path.join(os.tmpdir(), "tomz-media-pipeline-"));
try {
  const pageDir = path.join(root, "src/pages/weekly");
  await mkdir(pageDir, { recursive: true });

  const webpBytes = await sharp({
    create: { width: 12, height: 8, channels: 3, background: { r: 120, g: 90, b: 70 } },
  }).webp({ quality: 80 }).toBuffer();
  const pngPath = path.join(pageDir, "diagram.png");
  await sharp({
    create: { width: 48, height: 32, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 0.6 } },
  }).png().toFile(pngPath);

  const dataWebp = `data:image/webp;base64,${webpBytes.toString("base64")}`;
  const markdown = `---\ntitle: Test\nissue: 1\ncover: ${dataWebp}\n---\n\n![same bytes](${dataWebp})\n\n![diagram](./diagram.png)\n\n<img src="https://example.com/remote.png" alt="remote">\n<img src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" alt="svg">\n`;
  const page = path.join(pageDir, "001-test.md");
  await writeFile(page, markdown);

  const { manifest, cacheRoot } = await prepareProductionMedia({ repoRoot: root });
  assert.equal(manifest.schemaVersion, 2);
  assert.equal(manifest.addressing, "sha256");
  assert.equal(manifest.rewrites.length, 3);
  assert.equal(manifest.objects.length, 2, "identical optimized bytes must be stored once");

  const coverRewrite = manifest.rewrites.find((item) => item.kind === "frontmatter:cover");
  const repeatedRewrite = manifest.rewrites.find((item) => item.kind === "markdown" && item.from === dataWebp);
  assert.ok(coverRewrite);
  assert.ok(repeatedRewrite);
  assert.equal(coverRewrite.key, repeatedRewrite.key, "same bytes must reuse the same content-addressed key");

  const cover = manifest.objects.find((item) => item.key === coverRewrite.key);
  assert.ok(cover);
  assert.match(cover.key, /^tomz-io\/media\/[0-9a-f]{2}\/[0-9a-f]{64}\.webp$/);
  assert.equal(cover.key, `tomz-io/media/${cover.sha256.slice(0, 2)}/${cover.sha256}.webp`);
  assert.equal(cover.strategy, "webp-base64-passthrough");
  const stagedCover = await readFile(path.join(cacheRoot, cover.file));
  assert.deepEqual(stagedCover, webpBytes, "base64 WebP must remain byte-identical");

  assert.ok(manifest.rewrites.some((item) => item.to === `https://assets.tomz.io/${cover.key}`));
  assert.ok(manifest.rewrites.some((item) => item.to.includes("/tomz-io/media/")));
  assert.ok(!manifest.rewrites.some((item) => item.from.includes("example.com")));
  assert.ok(!manifest.rewrites.some((item) => item.from.startsWith("data:image/svg+xml")));

  await applyProductionMedia({ repoRoot: root });
  const applied = await readFile(page, "utf8");
  assert.ok(applied.includes(`https://assets.tomz.io/${cover.key}`));
  assert.ok(applied.includes("https://example.com/remote.png"));
  assert.ok(applied.includes("data:image/svg+xml"));
  assert.ok(!applied.includes(dataWebp));

  // Editorial selection is a public share-image mapping, not the reading
  // cover. Reuse the content-addressed pipeline for a share-only local image.
  const publicDir = path.join(root, "public/images");
  await mkdir(publicDir, { recursive: true });
  const sharePath = "/images/selected.webp";
  await writeFile(path.join(publicDir, "selected.webp"), webpBytes);
  const sharedSource = path.join(root, "src/content/share-images.json");
  await mkdir(path.dirname(sharedSource), { recursive: true });
  const editorial = {
    "/blogs/new-topic": sharePath,
    "/weekly/new-issue/new-story": sharePath,
    "/books/new-book/entry": "https://example.com/remote.png",
    "/images/selected.webp": "https://example.com/other.png",
    "/blogs/missing-art": "/images/missing.webp",
    "/blogs/outside-public": "/../src/pages/weekly/diagram.png",
  };
  const editorialSource = JSON.stringify(editorial, null, 2) + "\n";
  await writeFile(sharedSource, editorialSource);
  const second = await prepareProductionMedia({ repoRoot: root });
  const selected = second.manifest.rewrites.filter(item => item.kind === "editorial:share");
  assert.equal(selected.length, 1, "one local share asset can be selected for multiple articles");
  assert.equal(selected[0].key, cover.key, "share-only WebP preserves content hash");
  assert.ok(second.manifest.warnings.some(warning => warning.includes("/images/missing.webp")));
  assert.ok(second.manifest.warnings.some(warning => warning.includes("/../src/pages/weekly/diagram.png")));
  assert.equal(await readFile(sharedSource, "utf8"), editorialSource, "scan must not change editorial map");
  const beforeApply = await readFile(page, "utf8");
  await applyProductionMedia({ repoRoot: root });
  const actual = JSON.parse(await readFile(sharedSource, "utf8"));
  assert.deepEqual(actual, {
    ...editorial,
    "/blogs/new-topic": selected[0].to,
    "/weekly/new-issue/new-story": selected[0].to,
  });
  assert.equal(await readFile(page, "utf8"), beforeApply, "share-only art does not turn into a reading cover");
  const third = await prepareProductionMedia({ repoRoot: root });
  assert.equal(third.manifest.rewrites.filter(item => item.kind === "editorial:share").length, 0);

  // A truncated WebP must never become an immutable "valid" R2 object.
  const damaged = "/images/truncated.webp";
  await writeFile(path.join(publicDir, "truncated.webp"), webpBytes.subarray(0, Math.floor(webpBytes.length / 2)));
  const damagedPage = path.join(pageDir, "damaged.md");
  await writeFile(damagedPage, `![historical image](${damaged})\n`);
  const fourth = await prepareProductionMedia({ repoRoot: root });
  assert.ok(!fourth.manifest.rewrites.some(item => item.from === damaged));
  assert.ok(fourth.manifest.warnings.some(warning => warning.includes(damaged) && warning.includes("decode")));
  await applyProductionMedia({ repoRoot: root });
  assert.equal(await readFile(damagedPage, "utf8"), `![historical image](${damaged})\n`);

  console.log("media pipeline tests passed");
} finally {
  await rm(root, { recursive: true, force: true });
}
