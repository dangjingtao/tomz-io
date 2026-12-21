// Build the display face from Fontsource's pinned variable-font shards.
// Only the matching unicode ranges are downloaded by the reader.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { parseFolioDoc } from "@uichat-mira/folio";
import { momentFromArticle } from "../src/features/home/moment.ts";
import subsetFont from "subset-font";
import ranges from "@fontsource-variable/noto-serif-sc/unicode.json" with { type: "json" };

const dir = "src/song.generated";
mkdirSync(dir, { recursive: true });
const chars = new Set();
const magazine = new Set();
function collect(text, target = chars) {
  for (const char of text) if (char.codePointAt(0) >= 32) target.add(char.codePointAt(0));
}
for (let n = 32; n < 127; n++) chars.add(n);

// Editorial labels, signature names, issue titles, blog headings and pull quotes.
// Ordinary prose uses the system sans and shouldn't expand the display face.
for (const file of readdirSync("src", { recursive: true })) {
  const path = file.split(sep).join("/");
  if (
    (/\.tsx$/.test(path) && !path.includes(".test.")) ||
    path.endsWith("/_book.yml") ||
    path === "content/author-profiles.ts" ||
    path === "content/home-focus.generated.ts"
  ) {
    collect(readFileSync(join("src", path), "utf8").replace(/[^\p{Script=Han}\p{Punctuation}π×]/gu, ""));
  } else if (/^pages\/(blogs|submissions|weekly|books|works|projects)\/.+\.md$/.test(path)) {
    const md = readFileSync(join("src", path), "utf8");
    if (path.startsWith("pages/blogs/") && (/^cover:/m.test(md) || md.includes("!["))) {
      const doc = parseFolioDoc(path.slice("pages/".length), md);
      if (!doc.data.draft) collect(momentFromArticle(doc)?.quote ?? "");
    }
    for (const line of md.split("\n")) {
      if (/^title:/.test(line)) collect(line);
      else if (/^\s*(?:#{1,4}\s|>)/.test(line))
        collect(line, path.startsWith("pages/weekly/") ? magazine : chars);
    }
  }
}
// The SC distribution on npm excludes Greek. Preserve 见π's original Noto Serif SC glyph.
const css = [
  `@font-face {
    font-family: "Tomz Song";
    font-display: swap;
    font-weight: 200 900;
    src: url("../styles/song-pi.woff2") format("woff2");
    unicode-range: U+3c0;
  }`,
];
const used = new Set([0x3c0]);
let bytes = readFileSync("src/styles/song-pi.woff2").length;
// Keep the magazine's extra headings out of the fonts downloaded by the blog.
for (const [prefix, pointsNeeded] of [
  ["", chars],
  ["weekly-", magazine],
]) {
  for (const [part, range] of Object.entries(ranges)) {
    const points = [];
    for (const item of range.split(",")) {
      const [min, max = min] = item
        .trim()
        .slice(2)
        .split("-")
        .map((v) => parseInt(v, 16));
      for (let n = min; n <= max; n++) {
        if (pointsNeeded.has(n) && !used.has(n)) {
          points.push(n);
          used.add(n);
        }
      }
    }
    if (!points.length) continue;
    const key = part.replace(/[\[\]]/g, "");
    const path = "@fontsource-variable/noto-serif-sc/files/noto-serif-sc-" + key + "-wght-normal.woff2";
    const buffer = readFileSync(new URL(import.meta.resolve(path)));
    const font = await subsetFont(buffer, String.fromCodePoint(...points), { targetFormat: "woff2" });
    bytes += font.length;
    writeFileSync(join(dir, prefix + key + ".woff2"), font);
    css.push(`@font-face {
    font-family: "Tomz Song";
    font-display: swap;
    font-weight: 200 900;
    src: url("./${prefix}${key}.woff2") format("woff2");
    unicode-range: ${points.map((n) => "U+" + n.toString(16)).join(",")};
  }`);
  }
}
writeFileSync(join(dir, "song.css"), css.join("\n"));
const missing = [...new Set([...chars, ...magazine])]
  .filter((n) => !used.has(n))
  .map((n) => String.fromCodePoint(n))
  .join("");
if (missing.trim()) console.warn("Tomz Song uses system fallback for:", missing.trim());
console.log("Tomz Song:", used.size, "code points,", css.length, "ranges,", bytes, "WOFF2 bytes");
