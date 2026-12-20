import { selectFolioCollectionDocs, type FolioDoc } from "@uichat-mira/folio";
import { buildBooks } from "./bookshelf";
import type { BookManifest } from "./book-manifest";
import type { ResolvedContentTime } from "./content-time";
import { compareBlogDocs, compareWeeklyDocs, publicDocuments, type Doc } from "./publication";
import { isWeeklyIssueIndexDoc } from "../features/weekly/weekly-utils";

export function createLibrary(
  input: FolioDoc[],
  manifests: BookManifest[],
  times: Readonly<Record<string, ResolvedContentTime>>,
) {
  const hiddenBooks = new Set(
    manifests.filter((book) => ["draft", "archived"].includes(book.status)).map((book) => book.id),
  );
  const docs = publicDocuments(input, times).filter(
    (doc) => !(doc.root === "books" && doc.book && hiddenBooks.has(doc.book)),
  );
  const byPath = new Map<string, Doc>();
  for (const doc of docs) {
    if (byPath.has(doc.path)) throw Error(`Duplicate article route: ${doc.path}`);
    byPath.set(doc.path, doc);
  }
  const below = (path: string) => selectFolioCollectionDocs(docs, path).map((d) => byPath.get(d.path)!);
  const blogs = below("/blogs").sort(compareBlogDocs);
  const issues = docs.filter(isWeeklyIssueIndexDoc).sort(compareWeeklyDocs);
  const projects = below("/projects").filter((doc) => /^\/projects\/[^/]+$/.test(doc.path));
  const books = buildBooks(manifests, docs);
  return { docs, byPath, blogs, issues, projects, books, below };
}

export type Library = ReturnType<typeof createLibrary>;
