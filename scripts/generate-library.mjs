// Only verified relations are published. The article index stays separate from the lazy reading data.
import { writeFileSync } from "node:fs";
import { renderFolioMarkdown } from "@uichat-mira/folio";
import { books, publications } from "./public-sources.mjs";
import { normalizeBookArticleSource } from "../src/features/bookshelf/book-reader-source.ts";
import { ideaSource } from "../src/publishing/idea-source.ts";
import { currentIdeas } from "../src/content/idea-evidence.ts";
import saved from "../src/content/ideas.json" with { type: "json" };
import { buildConstellations } from "../src/publishing/constellations.ts";
import policy from "../site-policy.json" with { type: "json" };

const byPath = new Map(publications.map((p) => [p.index.path, p]));
const evidence = new Map();
const { current, stale } = currentIdeas(saved, (path) => {
  const page = byPath.get(path);
  if (!page || /^\/submissions(?:\/[^/]+)?$/.test(path)) return;
  if (!evidence.has(path)) {
    const { title } = page.index;
    const original = page.sources
      .slice()
      .sort((a, b) => a.order - b.order || a.path.localeCompare(b.path))
      .map((d) => d.body)
      .join("\n\n");
    const body = path.startsWith("/books/") ? normalizeBookArticleSource(original, title) : original;
    const html = renderFolioMarkdown(body, { removeH1: true });
    evidence.set(path, ideaSource(html, title, path, policy.siteUrl + path));
  }
  return evidence.get(path);
});
const stars = buildConstellations(current);
const write = (name, data) =>
  writeFileSync("src/content/" + name + ".generated.json", JSON.stringify(data) + "\n");
write("library", { books, stars });
write("sky", { current });
console.log("Verified", current.length, "connections,", Object.keys(stars).length, "works. Withheld:", stale);
