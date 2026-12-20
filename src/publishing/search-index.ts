import { load } from "cheerio";
import { createIndex, close } from "pagefind";
import aliases from "../content/tag-aliases.json" with { type: "json" };

export type SearchPage = { path: string; body: string };

function searchable(page: SearchPage) {
  // This is the final public view, after all visibility, merge and canonical
  // decisions. Exclude global navigation, related links and repeated listings.
  const $ = load(page.body);
  const source = $("[data-article-body], .book-presentation, .author-head, .about-page-main");
  if (!source.length) return;
  if (source.length !== 1) throw Error("Ambiguous search document " + page.path);
  const title = $("main h1").text().trim();
  const author = $(".byline .authors").text().trim();
  const tags = $(".subjects li")
    .map((_, node) => $(node).text().trim())
    .get();
  const extra = Object.entries(aliases)
    .filter(([, tag]) => tags.includes(tag))
    .map(([name]) => name);
  const date = $('.byline time[data-content-time="published"]').attr("datetime")?.slice(0, 10);
  const lead = $(".article-header .lede, .comic-launch > p:first-of-type").text();
  const article = source.clone();
  article.find("h1, .md-anchor, script, style, button, nav, .quiet-link").remove();
  const out = load('<html lang="zh-CN"><body></body></html>');
  const add = (element: string, text?: string, key?: string, weight = 1) => {
    if (!text) return;
    const el = out("<" + element + ">")
      .text(text)
      .attr("data-pagefind-weight", String(weight));
    if (key) el.attr("data-pagefind-meta", key);
    out("body").append(el);
  };
  add("h1", title, "title", 9);
  add("p", author, "author", 3);
  add("p", date, "date");
  add("p", lead);
  add("p", [...tags, ...extra].join(" "), undefined, 4);
  out("body").append(article.html() ?? "");
  return out.html();
}

export async function buildSearch(pages: Iterable<SearchPage>) {
  const { index, errors } = await createIndex({ forceLanguage: "zh" });
  if (!index || errors.length) throw Error(errors.join("\n") || "Pagefind initialization failed");
  const routes = new Set<string>();
  try {
    for (const page of pages) {
      const content = searchable(page);
      if (!content) continue;
      const url = page.path.replace(/\/?$/, "/");
      if (routes.has(url)) throw Error("Duplicate search URL " + url);
      routes.add(url);
      const result = await index.addHTMLFile({ url, content });
      if (result.errors.length) throw Error(url + " " + result.errors.join("\n"));
    }
    const output = await index.getFiles();
    if (output.errors.length) throw Error(output.errors.join("\n"));
    // Only Pagefind's API, worker, WASM and actual index data are needed.
    const files = new Map(
      output.files
        .filter((f) => !/pagefind-(?:component-ui|ui|modular-ui|highlight)\./.test(f.path))
        .map((file) => [file.path, file.content]),
    );
    const entry = files.get("pagefind-entry.json");
    if (
      !entry ||
      !routes.size ||
      JSON.parse(new TextDecoder().decode(entry)).languages.zh?.page_count !== routes.size
    )
      throw Error("Pagefind document count differs from published pages");
    return { files, count: routes.size };
  } finally {
    await index.deleteIndex();
    await close();
  }
}
