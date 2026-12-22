import { createHash } from "node:crypto";
import { load } from "cheerio";

export const digest = (text: string) => createHash("sha256").update(text).digest("hex");
export const clean = (text: string) => text.replace(/\s+/gu, " ").trim();
const passageSelector = "p, li, figcaption, h2, h3, h4, blockquote, dd";

export function ideaSource(html: string, title: string, path: string, url: string) {
  const $ = load(html);
  const node = $("body");
  const origin = new URL(url).origin;
  node
    .find(".md-anchor, script, style, pre, nav, button, [aria-hidden=true], [data-mermaid], [hidden]")
    .remove();
  const paragraphs = node
    .find(passageSelector)
    .toArray()
    .filter((el) => !$(el).find(passageSelector).length)
    .map((el) => clean($(el).text()))
    .filter(Boolean);
  const body = clean(node.text());
  const links: { to: string; quote: string; context: string }[] = [];
  for (const anchor of node.find("a[href]")) {
    const href = $(anchor).attr("href");
    if (!href || href.startsWith("#")) continue;
    let target;
    try {
      target = new URL(href, url);
    } catch {
      continue;
    }
    if (target.origin !== origin) continue;
    const to = target.pathname.replace(/^\/tomz-io\//, "/").replace(/\/$/, "");
    const quote = clean($(anchor).text());
    const context = clean($(anchor).closest(passageSelector).text());
    if (to && to !== path && quote) links.push({ to, quote, context });
  }

  const sourceHash = digest(JSON.stringify({ title, body, links }));
  return { body, paragraphs, links, sourceHash };
}
