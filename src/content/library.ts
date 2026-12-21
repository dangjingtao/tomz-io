import { buildFolioArticleArchiveIndex } from "@uichat-mira/folio";
import { authorProfiles, type AuthorKey } from "./author-profiles";
import { compareBlogDocs, type Doc } from "./publication";
import type { BookManifest } from "./book-manifest";
import { buildBooks } from "./collections";
import { projectIndex } from "./projects";
import links from "./project-links.json";
import edition from "./library.generated.json";
import { authorLink, publishedDay } from "../features/blog/writing";

type Star = { key: string; links: { to: string; kind: string; id: string }[] };
export const stars: Record<string, Star> = edition.stars;
export const manifests = edition.books as BookManifest[];
export function library(docs: Doc[]) {
  const byPath = new Map(docs.map((d) => [d.path, d]));
  const books = buildBooks(manifests, docs);
  const works = docs
    .filter((d) => d.root !== "submissions" || d.path.split("/").length > 3)
    .sort(compareBlogDocs);
  const authors = (Object.keys(authorProfiles) as AuthorKey[])
    .map((id) => ({
      id,
      ...authorLink(id),
      profile: authorProfiles[id],
      entries: works.filter((d) => d.author.includes(id)),
    }))
    .filter((a) => a.entries.length);
  return { docs, byPath, books, works, authors, ...projectIndex(docs, links) };
}
export type Library = ReturnType<typeof library>;
export function archives({ works, byPath }: Library) {
  const months = new Map<string, Doc[]>();
  for (const item of works) {
    const date = publishedDay(item).slice(0, 7);
    if (!date) continue;
    const list = months.get(date) ?? [];
    list.push(item);
    months.set(date, list);
  }
  const { tags } = buildFolioArticleArchiveIndex(works.map((d) => ({ ...d, type: "article" })));
  const topics = tags.map((t) => ({
    id: t.id,
    title: t.title,
    entries: t.docs.map((d) => byPath.get(d.path)!).sort(compareBlogDocs),
  }));
  return { months, topics };
}
