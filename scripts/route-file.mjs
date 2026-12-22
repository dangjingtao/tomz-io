import { join } from "node:path";

// Mirrors Folio's clean URL output. Input is a site-relative route without its deployment base.
export function routeFile(root, route) {
  return join(root, route === "/" ? "index.html" : route.slice(1) + ".html");
}
