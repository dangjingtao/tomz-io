import { renderFolioMarkdown } from "@uichat-mira/folio";
import { load } from "cheerio";
import commonsThumbnails from "../content/commons-thumbnails.json";

// Verified display sizes of the same files on Wikimedia Commons. Restrict
// replacement to the image itself so the original citations stay intact.
const thumbnails = new Map(Object.entries(commonsThumbnails));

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
        const local = /^\/(?!\/)/.test(url);
        if (attr === "href" && href && (local || /^https?:\/\//.test(url))) $(node).attr(attr, href(url));
        else if (local) $(node).attr(attr, base + url.slice(1));
      });
    }
  }
  // Folio can include serialized inline links or emphasis in the accessible
  // name. Derive it from the visible title without changing its fragment.
  $("a.md-anchor").each((_, node) => {
    const anchor = $(node);
    const title = anchor.parent().clone();
    title.find(".md-anchor").remove();
    const label = title.text().replace(/\s+/g, " ").trim();
    if (label) anchor.attr("aria-label", "链接到 " + label);
  });
  $("img").each((i, node) => {
    const image = $(node);
    const source = image.attr("src") || "";
    const thumbnail = thumbnails.get(source);
    if (thumbnail) image.attr("src", thumbnail);
    const size = dimensions?.(thumbnail ?? source, base);
    if (size && !image.attr("width") && !image.attr("height")) {
      image.attr("width", String(size.width)).attr("height", String(size.height));
    }
    if (i > 0 && !image.attr("loading")) image.attr("loading", "lazy");
    if (!image.attr("decoding")) image.attr("decoding", "async");
  });
  return $.html();
}
