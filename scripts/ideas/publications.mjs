import { renderFolioMarkdown } from "@uichat-mira/folio";
import { normalizeBookArticleSource } from "../../src/features/bookshelf/book-reader-source.ts";
import { ideaSource, digest } from "../../src/publishing/idea-source.ts";
import { normalizeSiteTags } from "../../src/content/tag-taxonomy.ts";
import policy from "../../site-policy.json" with { type: "json" };

// Use the same Folio visibility, merge and evidence rules before Vite emits the site.
// The previous dist/ may belong to another commit or not exist at all.
export function publicationLookup(publications) {
  const pages = new Map(publications.map((p) => [p.index.path, p]));
  const sources = new Map();
  function lookup(path) {
    const page = pages.get(path);
    if (!page || /^\/submissions(?:\/[^/]+)?$/.test(path)) return;
    if (!sources.has(path)) {
      const { title } = page.index;
      const original = page.sources
        .slice()
        .sort((a, b) => a.order - b.order || a.path.localeCompare(b.path))
        .map((d) => d.body)
        .join("\n\n");
      const body = path.startsWith("/books/") ? normalizeBookArticleSource(original, title) : original;
      const html = renderFolioMarkdown(body, { removeH1: true });
      sources.set(path, ideaSource(html, title, path, policy.siteUrl + path));
    }
    return sources.get(path);
  }
  function corpus(times) {
    const docs = new Map();
    for (const { index } of publications) {
      const { path, title, description: summary = "" } = index;
      const tags = normalizeSiteTags(index.tags, index.group);
      if (/^\/weekly\/\d+$/.test(path)) continue;
      const source = lookup(path);
      if (!source) continue;
      const date = times[index.sourcePath]?.publishedAt?.slice(0, 10) ?? "";
      const section = path.startsWith("/books/") ? path.split("/")[2] : path.split("/")[1];
      const hash = digest(JSON.stringify([source.sourceHash, summary, tags, date]));
      docs.set(path, { ...source, path, title, section, date, summary, tags, hash, work: true });
    }
    return docs;
  }
  return { lookup, corpus };
}
