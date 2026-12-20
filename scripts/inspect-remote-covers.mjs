// Maintenance only. Normal builds are offline. Inspect the actual public
// share images in one or more root builds (including the pinned external book).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { load } from "cheerio";
import sharp from "sharp";

const base = "https://tomz.io";
const destination = "src/content/remote-covers.json";
const refresh = process.argv.includes("--refresh");
const roots = process.argv.slice(2).filter((value) => value !== "--refresh");
if (!roots.length) throw Error("Pass at least one published root build");
const allowed = new Set(["https://assets.tomz.io", "https://assets.science.nasa.gov"]);
const urls = new Set();
for (const root of roots) {
  const $ = load(readFileSync(join(root, "sitemap.xml"), "utf8"), { xml: true });
  for (const loc of $("loc").toArray()) {
    const route = new URL($(loc).text());
    if (route.origin !== base) throw Error("Expected tomz.io root output");
    const html = readFileSync(join(root, route.pathname, "index.html"), "utf8");
    const image = load(html)('meta[property="og:image"]').attr("content");
    if (!image) continue;
    const url = new URL(image);
    if (url.origin === base) continue;
    if (!allowed.has(url.origin) || url.password || url.username || url.protocol !== "https:") {
      throw Error("Unapproved remote image origin: " + url.origin);
    }
    urls.add(image);
  }
}

const output = refresh ? {} : JSON.parse(readFileSync(destination, "utf8"));
let measured = 0;
for (const src of [...urls].sort()) {
  if (output[src]) continue;
  measured++;
  const bytes = execFileSync(
    "curl",
    ["--max-time", "40", "--retry", "2", "--max-filesize", "16777216", "-fsS", src],
    { maxBuffer: 16777216 },
  );
  const { format, width, height, autoOrient } = await sharp(bytes).metadata();
  if (!width || !height || !format) throw Error("Incomplete image metadata " + src);
  output[src] = {
    type: "image/" + (format === "svg" ? "svg+xml" : format),
    width: autoOrient?.width || width,
    height: autoOrient?.height || height,
  };
  console.log(output[src], bytes.length, src.slice(0, 78));
}
writeFileSync(
  destination,
  JSON.stringify(output, Object.keys(output).sort().concat(["type", "width", "height"]), 2) + "\n",
);
console.log("Measured", measured, "of", urls.size, "public cover images");
