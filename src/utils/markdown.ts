import { renderFolioMarkdown } from "@uichat-mira/folio";

// Only repository-reviewed content is accepted. Folio intentionally retains
// raw HTML, embeds and fenced Mermaid source in the static document.
export function renderMarkdown(source: string, base = "/"): string {
  const html = renderFolioMarkdown(source, { removeH1: true });
  if (base === "/") return html;
  return html.replace(/(\s(?:href|src|poster)=["'])\/(?!\/)/gi, (_, prefix) => prefix + base);
}
