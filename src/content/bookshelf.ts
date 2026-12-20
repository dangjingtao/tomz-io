import type { BookManifest } from "./book-manifest";
import { compareDocs, type Doc } from "./publication";

export type Book = BookManifest & { path: string; chapters: Doc[] };

export function buildBooks(manifests: BookManifest[], docs: Doc[]): Book[] {
  const routes = new Map(docs.map((doc) => [doc.path, doc]));
  const manifestsById = new Set(manifests.map((m) => m.id));
  if (manifestsById.size !== manifests.length) throw Error("Duplicate book id in _book.yml");
  for (const doc of docs) {
    if (doc.root === "books" && (!doc.book || !manifestsById.has(doc.book))) {
      throw Error(`${doc.sourcePath}: missing _book.yml`);
    }
    if (doc.root === "books" && !doc.path.startsWith(`/books/${doc.book}/`)) {
      throw Error(`${doc.sourcePath}: book must match _book.yml in its own directory`);
    }
  }
  return manifests
    .filter((book) => book.status !== "draft" && book.status !== "archived")
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
    .map((book) => {
      const path = "/books/" + book.id;
      const native = docs.filter((d) => d.path.startsWith(path + "/")).sort(compareDocs);
      const seen = new Set<string>();
      const chapters =
        book.entries?.map((url, i) => {
          const key = url.replace(/\/$/, "");
          const doc = routes.get(key);
          const location = `books/${book.id}/_book.yml entries[${i}]`;
          if (!doc || (doc.root !== "blogs" && !native.includes(doc))) {
            throw Error(`${location}: missing or out-of-scope article ${url}`);
          }
          if (seen.has(key)) throw Error(`${location}: duplicate entry ${url}`);
          seen.add(key);
          return doc;
        }) ?? native;
      for (const entry of native) {
        if (!chapters.includes(entry)) throw Error(`${path}/_book.yml: missing native chapter ${entry.path}`);
      }
      return { ...book, path, chapters };
    });
}
