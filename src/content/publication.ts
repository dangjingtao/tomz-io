import { extractHeadings, type FolioDoc } from "@uichat-mira/folio";
import { normalizeAuthorKey, type AuthorKey } from "./author-profiles";
import { contentTimeSortValue, latestModifiedAt, type ResolvedContentTime } from "./content-time";
import type { BookManifest } from "./book-manifest";
import { selectPublications } from "./visibility";
import { normalizeSiteTags } from "./tag-taxonomy";

export type { AuthorKey } from "./author-profiles";
export type Doc = FolioDoc &
  ResolvedContentTime & {
    root: string;
    directory: string;
    author: AuthorKey[];
    writtenBy: AuthorKey[];
    writingMode: "authored" | "co-authored";
    reviewedBy?: AuthorKey;
    commitUrl?: string;
    issue?: number;
    readTime?: string;
    lead?: string;
    nav?: string;
    book?: string;
  };

function string(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function authors(doc: FolioDoc, field: "author" | "writtenBy"): AuthorKey[] {
  const value = doc.data[field];
  const list = Array.isArray(value) ? value : String(value ?? "").split(/[|,，]/);
  return list.map((key) => {
    const id = normalizeAuthorKey(string(key));
    if (!id) throw Error(`${doc.sourcePath}: unknown ${field} '${key}'`);
    return id;
  });
}

function adapt(core: FolioDoc, time: ResolvedContentTime): Doc {
  const { data, sourcePath } = core;
  const [root, ...parts] = sourcePath.split("/");
  const author = authors(core, "author");
  const writtenBy = authors(core, "writtenBy");
  if (!author.length || new Set(author).size !== author.length || author.join() !== writtenBy.join()) {
    throw Error(`${sourcePath}: author and writtenBy must declare the same ordered authors`);
  }
  return {
    ...core,
    root,
    directory: parts.slice(0, -1).join("/"),
    author,
    writtenBy,
    // The public byline is authoritative, including older single-author
    // essays whose workflow metadata records collaboration.
    writingMode: writtenBy.length > 1 ? "co-authored" : "authored",
    reviewedBy: normalizeAuthorKey(string(data.reviewedBy)),
    commitUrl: string(data.commitUrl),
    issue: Number(data.issue) || undefined,
    readTime: string(data.readTime ?? data.readtime ?? data.read_time),
    lead: string(data.lead),
    nav: string(data.nav) ?? (root === "books" ? "书架" : undefined),
    book: string(data.book) ?? (root === "books" ? parts[0] : undefined),
    cover: core.cover || string(data.image),
    tags: normalizeSiteTags(core.tags, core.group),
    // Keep declared date precision and the external repository's Git history.
    publishedAt: time.publishedAt,
    publishedPrecision: time.publishedPrecision,
    modifiedAt: time.modifiedAt,
  };
}

export function readerHeadings(doc: Pick<Doc, "body" | "headings" | "root">, source: string) {
  return (source === doc.body ? doc.headings : extractHeadings(source)).filter(
    (heading) => heading.depth === 2 || (doc.root === "weekly" && heading.depth === 3),
  );
}

export function compareDocs(a: Doc, b: Doc): number {
  return a.order - b.order || a.directory.localeCompare(b.directory) || a.path.localeCompare(b.path);
}

export function compareBlogDocs(a: Doc, b: Doc): number {
  return (
    contentTimeSortValue(b.publishedAt || b.date) - contentTimeSortValue(a.publishedAt || a.date) ||
    b.order - a.order ||
    a.path.localeCompare(b.path)
  );
}

export function compareWeeklyDocs(a: Doc, b: Doc): number {
  return Number(b.path.split("/")[2]) - Number(a.path.split("/")[2]) || compareBlogDocs(a, b);
}

export function publicDocuments(
  input: readonly FolioDoc[],
  times: Readonly<Record<string, ResolvedContentTime>>,
  books: readonly BookManifest[] = [],
): Doc[] {
  const visible = selectPublications(input, books).map(({ index, sources }) => {
    const primary = adapt(index, times[index.sourcePath] ?? {});
    if (sources.length === 1) return primary;
    const group = sources.map((doc) => (doc === index ? primary : adapt(doc, times[doc.sourcePath] ?? {})));
    const body = group
      .sort(compareDocs)
      .map((d) => d.body)
      .join("\n\n");
    return {
      ...primary,
      body,
      headings: extractHeadings(body),
      modifiedAt: latestModifiedAt(group.map((d) => d.modifiedAt)),
    };
  });
  return visible.sort(compareDocs);
}

// Submission guidelines, the contributor directory and contributor profiles
// stay public and searchable without counting as authored work.
export function isWriting(doc: Doc): boolean {
  return doc.root !== "submissions" || doc.path.split("/").length > 3;
}
