// Vite loads the same publication model on the development server. The
// virtual Markdown manifest never crosses the production browser boundary.
import docs, { roots } from "virtual:folio/content";
import { renderFolioStaticHtml } from "@uichat-mira/folio/vite";
import type { FolioConfig } from "@uichat-mira/folio";
import { addShareDimensions } from "./share";
import { developmentRoute, staticOptions } from "./routes";

export function render(html: string, path: string, config: FolioConfig) {
  const context = { docs, roots, config, base: "/", outDir: "dist" };
  return addShareDimensions(
    renderFolioStaticHtml(html, developmentRoute(context, path), context, staticOptions),
    context.base,
  );
}

export async function developmentSearch(config: FolioConfig) {
  const { buildSearch } = await import("./search-index");
  const context = { docs, roots, config, base: "/", outDir: "dist" };
  return (await buildSearch(staticOptions.routes!(context).map(({ path, body }) => ({ path, body })))).files;
}
