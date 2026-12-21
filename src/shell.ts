import { createFolioAppearanceStore, enhanceFolioHeader } from "@uichat-mira/folio/shell";
import { createFolioSearch, createPagefindSource, createFolioDocsSource } from "@uichat-mira/folio/search";
import { allDocs } from "./content/publication-data";
import { appBase } from "./utils/paths";

export const appearance = createFolioAppearanceStore({
  config: { appearance: { preset: "editorial", scheme: "system" } },
});
const header = document.querySelector<HTMLElement>("[data-folio-header]")!;
const source = import.meta.env.DEV
  ? createFolioDocsSource(allDocs)
  : createPagefindSource({ baseUrl: appBase });
const dialog = createFolioSearch({ source, limit: 8 });
export const openSearch = dialog.open;

const unmount = appearance.mount();
function applyScheme() {
  document.documentElement.classList.toggle("dark", appearance.getSnapshot().effectiveScheme === "dark");
}
applyScheme();
const unsubscribe = appearance.subscribe(applyScheme);
const detach = enhanceFolioHeader(header, { appearance, onSearch: openSearch });

export function syncNavigation(path: string) {
  header.classList.toggle("folio-header--interior", path !== "/");
  const section = path.split("/")[1];
  for (const link of header.querySelectorAll<HTMLElement>(
    "li > a, summary.folio-nav-menu__trigger, summary.folio-mobile-group__trigger, nav > a",
  )) {
    const anchor = link instanceof HTMLAnchorElement ? link : link.parentElement?.querySelector("a");
    if (!anchor) continue;
    const target = anchor.pathname.slice(appBase.length).split("/")[0];
    const active = target === (section === "submissions" ? "about" : section);
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    detach();
    dialog.destroy();
    unsubscribe();
    unmount();
  });
