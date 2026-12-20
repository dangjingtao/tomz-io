import { selectFolioCollectionDocs, type FolioDoc } from "@uichat-mira/folio";
import { authorIndex } from "./author-index";
import { projectIndex, type ProjectLinks } from "./projects";
import { topicIndex } from "./topics";
import { buildBooks } from "./bookshelf";
import type { BookManifest } from "./book-manifest";
import type { ResolvedContentTime } from "./content-time";
import { compareBlogDocs, compareWeeklyDocs, publicDocuments, type Doc } from "./publication";
import { issueContents } from "../features/weekly/contents";
import { isWeeklyIssueIndexDoc } from "../features/weekly/weekly-utils";

export function createLibrary(
  input: FolioDoc[],
  manifests: BookManifest[],
  times: Readonly<Record<string, ResolvedContentTime>>,
  links: ProjectLinks = {},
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
  const topics = topicIndex(docs);
  const blogs = below("/blogs").sort(compareBlogDocs);
  const issues = docs.filter(isWeeklyIssueIndexDoc).sort(compareWeeklyDocs);
  const contents = new Map(issues.map((issue) => [issue.path, issueContents(issue, below(issue.path))]));
  const writing = selectRecentWriting(blogs);
  const authors = authorIndex(docs);
  const projects = projectIndex(docs, links);
  const books = buildBooks(manifests, docs);
  return { docs, byPath, blogs, writing, authors, issues, contents, ...projects, books, below, topics };
}

// Keep an uninterrupted sequence of new posts plus the newest essay from
// each otherwise absent column. Filtering the sorted source retains chronology.
export function selectRecentWriting(blogs: Doc[]) {
  const first = new Set<string>();
  return blogs.filter((doc, index) => {
    const include = index < 7 || !first.has(doc.group);
    first.add(doc.group);
    return include;
  });
}

export type Library = ReturnType<typeof createLibrary>;
