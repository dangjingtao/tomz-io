// Resolve the saved evidence against this checkout. Build the two layouts
// offline so neither the force simulation nor the corpus ships to the reader.
import { writeFileSync } from "node:fs";
import { renderFolioMarkdown } from "@uichat-mira/folio";
import { books, publications } from "./public-sources.mjs";
import { normalizeBookArticleSource } from "../src/features/bookshelf/book-reader-source.ts";
import { ideaSource } from "../src/publishing/idea-source.ts";
import { currentIdeas } from "../src/content/idea-evidence.ts";
import saved from "../src/content/ideas.json" with { type: "json" };
import { buildConstellations } from "../src/publishing/constellations.ts";
import { sky } from "../src/publishing/sky.ts";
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
const graph = buildConstellations(current, new Map(publications.map(({ index }) => [index.path, index])));
const { desktop, mobile, rows } = sky(graph);
const stars = Object.fromEntries(
  [...graph.stars].map(([path, star]) => [
    path,
    {
      key: star.key,
      links: star.lines.map(({ from, to, kind, id }) => ({ to: path === from ? to : from, kind, id })),
    },
  ]),
);
const write = (name, data) =>
  writeFileSync("src/content/" + name + ".generated.json", JSON.stringify(data) + "\n");
write("library", { books, stars });
write("sky", {
  desktop: Object.fromEntries(desktop),
  mobile: Object.fromEntries(mobile),
  visible: rows.map((r) => r.id),
  current,
});
console.log("Verified", current.length, "connections,", graph.stars.size, "works. Withheld:", stale);
