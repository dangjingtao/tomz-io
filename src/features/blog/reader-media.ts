import { lexer } from "marked";
import { folioStaticHref, renderFolioMarkdown } from "@uichat-mira/folio";

// Folio still owns Markdown rendering. Apply a reading-specific loading hint
// only to standalone Markdown illustrations after the first, keeping the
// leading image eligible for immediate load and authored HTML loading unchanged.
export function prepareReadingMedia(source: string, base: string, lazyBodyImages: boolean) {
  const rebaseHtml = base !== "/" && /\s(?:src|poster)=["']\//i.test(source);
  if (!rebaseHtml && (!lazyBodyImages || !source.includes("!["))) return source;
  let seenImage = false;
  let cursor = 0;
  let result = "";
  const blocks = lexer(source);
  const prepare = (block: (typeof blocks)[number]) => {
    if (block.type === "html" && rebaseHtml) {
      return block.raw.replace(
        /(\s(?:src|poster)=["'])(\/(?!\/)[^"']+)/gi,
        (_, attr, path) => attr + folioStaticHref(base, path, "asset"),
      );
    }
    if (lazyBodyImages && block.type === "paragraph" && block.tokens?.length === 1 &&
        block.tokens[0].type === "image") {
      const defer = seenImage;
      seenImage = true;
      if (defer) {
        // Render just the image paragraph with Folio, including its own
        // escaping and deployment base. Leave reference images untouched if
        // their definition is outside this block.
        const html = renderFolioMarkdown(block.raw, { staticBase: base });
        if (html.startsWith("<p><img ") && html.trimEnd().endsWith("</p>")) {
          return html.replace("<p><img ", '<p><img loading="lazy" decoding="async" ') + "\n";
        }
      }
    }
    return block.raw;
  };
  // Marked stores link definitions separately from the token list. Retain
  // the original gaps instead of rebuilding the document from token.raw.
  for (const block of blocks) {
    const start = source.indexOf(block.raw, cursor);
    if (start < 0) return source;
    result += source.slice(cursor, start) + prepare(block);
    cursor = start + block.raw.length;
  }
  return result + source.slice(cursor);
}
