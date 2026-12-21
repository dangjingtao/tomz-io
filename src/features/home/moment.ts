import { lexer } from "marked";
import type { FolioDoc } from "@uichat-mira/folio";

// Shared by the homepage and the display-font build. Keep complete sentences verbatim.
export function momentFromArticle(post: Pick<FolioDoc, "body" | "cover">) {
  if (!post.cover && !post.body.includes("![")) return;
  const blocks = lexer(post.body);
  const image = blocks
    .flatMap((b) => (b.type === "paragraph" ? b.tokens : []))
    .find((t) => t.type === "image" && (!post.cover || t.href === post.cover));
  const src = post.cover || (image?.type === "image" ? image.href : "");
  if (!/^(?:https:\/\/|\/(?!\/))/i.test(src)) return;
  const alt = image?.type === "image" ? image.text : "";
  // Use complete, consecutive sentences from one paragraph, without rephrasing.
  // Prefer a first-person passage. Some authors set every sentence on a new line.
  let candidate = "";
  let last = "";
  for (const block of blocks) {
    if (block.type === "space") continue;
    if (block.type !== "paragraph" || !block.tokens.every((t) => t.type === "text")) {
      last = "";
      continue;
    }
    const line = block.text.trim();
    const sentences = line.match(/[^。！？]+[。！？][”’」』]?/gu) ?? [];
    const paired = sentences.length === 1 && last;
    const three = sentences.slice(-3).join("");
    const quote = paired
      ? last + "\n" + sentences[0]
      : three.length <= 80
        ? three
        : sentences.slice(-2).join("");
    last = sentences.length === 1 && sentences[0] === line ? line : "";
    if ((!paired && sentences.length < 2) || quote.length < 16 || quote.length > 80) continue;
    if (quote.includes("我")) return { src, alt, quote };
    candidate ||= quote;
  }
  if (candidate) return { src, alt, quote: candidate };
}
