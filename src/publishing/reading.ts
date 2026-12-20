import { normalizeBookArticleSource } from "../features/bookshelf/book-reader-source";
import { renderMarkdown } from "../utils/markdown";
import { dimensions } from "./images";
import { siteUrl } from "../site.config";
import { isWriting, type Doc } from "../content/publication";
import { currentIdeas, type Snapshot } from "../content/idea-evidence";
import saved from "../content/ideas.json";
import { ideaSource } from "./idea-source";
import { buildConstellations } from "./constellations";

// The reader and the evidence check must see the same edition. Cache the
// Markdown rendering only within a single publication, never across builds.
export function readingEdition(byPath: Map<string, Doc>, base: string, href: (path: string) => string) {
  const rendered = new Map<Doc, { source: string; html: string }>();
  function text(doc: Doc) {
    const previous = rendered.get(doc);
    if (previous) return previous;
    const source = doc.root === "books" ? normalizeBookArticleSource(doc.body, doc.title) : doc.body;
    const result = { source, html: renderMarkdown(source, base, dimensions, href) };
    rendered.set(doc, result);
    return result;
  }
  let graph: ReturnType<typeof buildConstellations> | undefined;
  function ideas() {
    if (graph) return graph;
    const evidence = new Map<string, ReturnType<typeof ideaSource>>();
    const { current, stale } = currentIdeas(saved as Snapshot, (path) => {
      const doc = byPath.get(path);
      if (!doc || !isWriting(doc)) return;
      if (!evidence.has(path)) {
        evidence.set(path, ideaSource(text(doc).html, doc.title, path, siteUrl + href(path) + "/"));
      }
      return evidence.get(path);
    });
    const edited = stale.filter((row) => row.reason === "edited");
    if (edited.length)
      console.warn("[ideas] Withholding changed passages:", edited.map((row) => row.id).join(", "));
    // Prefer the author's actual introduction to the link over a generic
    // explanation. A long paragraph falls back to the verified anchor text.
    const readings = current.map((row) => {
      if (row.kind !== "citation") return row;
      const original = evidence.get(row.from)!;
      const context = original.links.find((l) => l.to === row.to && l.quote === row.source)?.context;
      if (
        !context ||
        context.length > 200 ||
        !context.includes(row.source) ||
        !original.body.includes(context)
      )
        return row;
      return { ...row, source: context };
    });
    graph = buildConstellations(readings, byPath);
    return graph;
  }
  return { text, ideas };
}
