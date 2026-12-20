import { renderFolioMarkdown } from "@uichat-mira/folio";
import { load } from "cheerio";

// Only repository-reviewed content is accepted. Folio renders headings,
// fenced code and raw embeds. Rebase real attributes in the resulting DOM,
// never strings in code examples, captions or Mermaid source.
export function renderMarkdown(
  source: string,
  base = "/",
  dimensions?: (src: string, base: string) => { width: number; height: number } | undefined,
  href?: (path: string) => string,
): string {
  const html = renderFolioMarkdown(source, { removeH1: true });
  if (!/<(?:a|img|video|audio|source|iframe)\b/i.test(html)) return html;
  const $ = load(html, null, false);
  if (base !== "/" || href) {
    for (const attr of ["href", "src", "poster"]) {
      $("[" + attr + "]").each((_, node) => {
        const url = $(node).attr(attr)!;
        if (/^\/(?!\/)/.test(url))
          $(node).attr(attr, attr === "href" && href ? href(url) : base + url.slice(1));
      });
    }
  }
  $("img").each((i, node) => {
    const image = $(node);
    const size = dimensions?.(image.attr("src") || "", base);
    if (size && !image.attr("width") && !image.attr("height")) {
      image.attr("width", String(size.width)).attr("height", String(size.height));
    }
    if (i > 0 && !image.attr("loading")) image.attr("loading", "lazy");
    if (!image.attr("decoding")) image.attr("decoding", "async");
  });
  return $.html();
}
