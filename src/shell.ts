import { createFolioAppearanceStore, enhanceFolioHeader } from "@uichat-mira/folio/shell";
import { createFolioSearch, createPagefindSource, createFolioDocsSource } from "@uichat-mira/folio/search";
import { allDocs } from "./content/publication-data";
import { isFolioNavItemActive, resolveFolioNavigation } from "@uichat-mira/folio";
import { publicationNavigation } from "./publishing/navigation";
import { appBase } from "./utils/paths";
import { siteAppearance } from "./site.config";

export const appearance = createFolioAppearanceStore({
  config: { appearance: siteAppearance },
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

// Folio 0.6 closes sibling details on document pointerdown/focusin. On mobile
// that moves the target before click. Let Folio's click handler close them instead.
const mobilePanel = header.querySelector<HTMLElement>(".folio-mobile-panel")!;
function keepMobileTarget(event: Event) {
  const group = mobilePanel.querySelector(".folio-mobile-group[open]");
  if (group && !group.contains(event.target as Node)) event.stopPropagation();
}
mobilePanel.addEventListener("pointerdown", keepMobileTarget);
mobilePanel.addEventListener("focusin", keepMobileTarget);

const navigationItems = resolveFolioNavigation(publicationNavigation(allDocs), allDocs);

export function syncNavigation(path: string) {
  header.classList.toggle("folio-header--interior", path !== "/");
  // Folio emits the same top-level controls for both viewports. Do not
  // highlight individual dropdown links just because their section matches.
  for (const control of header.querySelectorAll<HTMLElement>(
    ".folio-desktop-nav__list > li > a, .folio-desktop-nav__list > li > details > summary, " +
    ".folio-mobile-panel > nav > a, .folio-mobile-panel > nav > details > summary",
  )) {
    const item = navigationItems.find((entry) => entry.label === control.textContent?.trim());
    const active = !!item && isFolioNavItemActive(item, path);
    control.classList.toggle("active", active);
    if (active) control.setAttribute("aria-current", "page");
    else control.removeAttribute("aria-current");
  }
}

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    mobilePanel.removeEventListener("pointerdown", keepMobileTarget);
    mobilePanel.removeEventListener("focusin", keepMobileTarget);
    detach();
    dialog.destroy();
    unsubscribe();
    unmount();
  });
