import { readFileSync, readdirSync } from "node:fs";
import { relative, resolve } from "node:path";
import { parseFolioDoc } from "@uichat-mira/folio";
import { readBookManifests } from "../src/content/book-manifest.ts";
import { isPublicBook, selectPublications } from "../src/content/visibility.ts";

export const pagesRoot = resolve("src/pages");
function markdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = resolve(directory, entry.name);
    return entry.isDirectory()
      ? markdownFiles(file)
      : entry.name.endsWith(".md") && !/^README\.md$/i.test(entry.name)
        ? [file]
        : [];
  });
}

const manifests = readBookManifests();
export const books = manifests.filter(isPublicBook);
const sources = markdownFiles(pagesRoot).map((file) =>
  parseFolioDoc(relative(pagesRoot, file).replaceAll("\\", "/"), readFileSync(file, "utf8")),
);
export const publications = selectPublications(sources, manifests);
export const publicSourcePaths = new Set(publications.flatMap(({ sources }) => sources.map((doc) => doc.sourcePath)));
export const docsByRoute = new Map(publications.map(({ index }) => [index.path, index]));
export const excluded = sources.filter((doc) => !docsByRoute.has(doc.path));

// Legacy prefixes are editorial migration metadata; their destinations must
// be native published chapters, not every Markdown file in the book folder.
export const bookLegacyRedirects = books.flatMap((book) => {
  if (!book.legacyPrefix) return [];
  const prefix = `/books/${book.id}/`;
  return [...docsByRoute.keys()].filter((route) => route.startsWith(prefix)).sort()
    .flatMap((route) => {
      const legacy = book.legacyPrefix + "/" + route.slice(prefix.length);
      return [`${legacy} ${route} 301`, `${legacy}/ ${route} 301`];
    });
});
