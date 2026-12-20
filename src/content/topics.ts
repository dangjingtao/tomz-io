import { buildFolioArticleArchiveIndex, normalizeFolioArticleArchiveId } from "@uichat-mira/folio";
import { compareBlogDocs, type Doc } from "./publication";

// Folio's archive API accepts articles. Project the public documents for this
// index only; the site still publishes the original type and canonical URL.
export function topicIndex(docs: Doc[]) {
  const routes = new Map(docs.map((d) => [d.path, d]));
  const { tags } = buildFolioArticleArchiveIndex(docs.map((d) => ({ ...d, type: "article" })));
  const topics = tags.map((tag) => ({
    ...tag,
    docs: tag.docs.map((entry) => routes.get(entry.path)!).sort(compareBlogDocs),
  }));
  return new Map(topics.map((topic) => [topic.id, topic]));
}

export function relatedWriting(
  doc: Doc,
  topics: ReturnType<typeof topicIndex>,
  exclude: (Doc | undefined)[] = [],
  blogs: Doc[] = [],
) {
  const candidates = new Map<Doc, { entry: Doc; score: number; labels: string[] }>();
  const seen = new Set(doc.tags.map(normalizeFolioArticleArchiveId));
  for (const id of seen) {
    const tag = topics.get(id);
    if (!tag) continue;
    for (const entry of tag.docs) {
      if (entry === doc || entry.root !== "blogs" || exclude.includes(entry)) continue;
      const record = candidates.get(entry) ?? { entry, score: 0, labels: [] };
      record.score += 1 / Math.log2(tag.docs.length + 1);
      record.labels.push(tag.title);
      candidates.set(entry, record);
    }
  }
  if (!candidates.size && doc.group) {
    // A column is verifiable even when there are no shared subject tags.
    // Never introduce it as a topical or semantic connection.
    return blogs
      .filter(
        (entry) =>
          entry !== doc &&
          !exclude.includes(entry) &&
          entry.group === doc.group &&
          entry.author.join() === doc.author.join(),
      )
      .slice(0, 1)
      .map((entry) => ({ entry, score: 0, labels: [] as string[] }));
  }
  return [...candidates.values()]
    .sort((a, b) => b.score - a.score || compareBlogDocs(a.entry, b.entry))
    .slice(0, 2);
}
