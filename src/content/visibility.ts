import type { FolioDoc } from "@uichat-mira/folio";
import type { BookManifest } from "./book-manifest";

export function isPublicBook(book: BookManifest) {
  return book.status !== "draft" && book.status !== "archived";
}

// Filter before concatenating fragments. A hidden book or unreleased issue
// must not leak through a public merge index, even if a chapter is misfiled.
export function selectPublications(input: readonly FolioDoc[], books?: readonly BookManifest[]) {
  const publishedBooks = books && new Set(books.filter(isPublicBook).map((book) => book.id));
  const issues = new Set(input.filter((d) => /^\/weekly\/\d+$/.test(d.path)).map((d) => d.path));
  const hidden = new Set(
    input
      .filter(
        (doc) =>
          ["draft", "deleted"].includes(doc.status ?? "") ||
          String(doc.data.draft) === "true" ||
          (publishedBooks && doc.path.startsWith("/books/") && !publishedBooks.has(doc.path.split("/")[2])),
      )
      .map((doc) => doc.path),
  );
  const groups = new Map<string, FolioDoc[]>();
  const visible: { index: FolioDoc; sources: FolioDoc[] }[] = [];
  for (const doc of input) {
    if (hidden.has(doc.path)) continue;
    const issue = doc.path.match(/^(\/weekly\/\d+)\//)?.[1];
    if (issue && hidden.has(issue)) continue;
    if (issue && !issues.has(issue)) throw Error(`${doc.sourcePath}: missing issue index ${issue}`);
    const key = typeof doc.data.merge === "string" && doc.data.merge.trim();
    if (!key) visible.push({ index: doc, sources: [doc] });
    else {
      const group = groups.get(key) ?? [];
      group.push(doc);
      groups.set(key, group);
    }
  }
  for (const [key, sources] of groups) {
    const indexes = sources.filter((doc) => String(doc.data.mergeIndex) === "true");
    if (indexes.length !== 1) throw Error(`merge ${key}: expected exactly one mergeIndex`);
    visible.push({ index: indexes[0], sources });
  }
  return visible;
}
