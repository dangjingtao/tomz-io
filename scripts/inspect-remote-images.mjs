// Maintenance only. Normal builds never inspect remote hosts. Cover fetches
// use the existing allowlist. Body image sizes only use reviewed local bytes.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { load } from "cheerio";
import sharp from "sharp";
import policy from "../site-policy.json" with { type: "json" };

const destination = "src/content/remote-images.json";
const args = process.argv.slice(2);
const files = args.find((arg) => arg.startsWith("--files="))?.slice("--files=".length);
const refresh = args.includes("--refresh");
const roots = args.filter((value) => !value.startsWith("--"));
if (!roots.length) throw Error("Pass at least one published root build");
const allowed = new Set(["https://assets.tomz.io", "https://assets.science.nasa.gov"]);
const covers = new Set();
const urls = new Set();
for (const root of roots) {
  const $ = load(readFileSync(join(root, "sitemap.xml"), "utf8"), { xml: true });
  for (const loc of $("loc").toArray()) {
    const route = new URL($(loc).text());
    if (route.origin !== policy.siteUrl) throw Error("Expected tomz.io root output");
    const page = load(readFileSync(join(root, route.pathname, "index.html"), "utf8"));
    const cover = page('meta[property="og:image"]').attr("content");
    if (cover && new URL(cover).origin !== policy.siteUrl) {
      covers.add(cover);
      urls.add(cover);
    }
    for (const el of page("img[src]")) {
      const image = page(el).attr("src");
      if (image.startsWith("https://") && new URL(image).origin !== policy.siteUrl) urls.add(image);
    }
  }
}

const previous = JSON.parse(readFileSync(destination, "utf8"));
const output = refresh ? {} : previous;
let measured = 0;
let unknown = 0;
for (const src of [...urls].sort()) {
  if (output[src]) continue;
  const file = files && join(files, createHash("sha256").update(src).digest("hex"));
  let bytes;
  if (file && existsSync(file)) {
    bytes = readFileSync(file);
  } else if (covers.has(src)) {
    const url = new URL(src);
    if (!allowed.has(url.origin) || url.password || url.username || url.protocol !== "https:") {
      throw Error("Unapproved remote image origin: " + url.origin);
    }
    bytes = execFileSync(
      "curl",
      ["--max-time", "40", "--retry", "2", "--max-filesize", "16777216", "-fsS", src],
      { maxBuffer: 16777216 },
    );
  } else if (previous[src]) {
    output[src] = previous[src];
    continue;
  } else {
    unknown++;
    continue;
  }
  const { format, width, height, autoOrient } = await sharp(bytes)
    .metadata()
    .catch((cause) => {
      throw new Error("Invalid image bytes for " + src, { cause });
    });
  if (!width || !height || !format) throw Error("Incomplete image metadata " + src);
  output[src] = {
    type: "image/" + (format === "svg" ? "svg+xml" : format),
    width: autoOrient?.width || width,
    height: autoOrient?.height || height,
  };
  measured++;
}
writeFileSync(
  destination,
  JSON.stringify(output, Object.keys(output).sort().concat(["type", "width", "height"]), 2) + "\n",
);
console.log(
  "Measured",
  measured,
  "of",
  urls.size,
  "remote images, including",
  covers.size,
  "public covers.",
  unknown,
  "unmeasured inline images.",
);
