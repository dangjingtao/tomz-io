import { useEffect, useLayoutEffect, useRef, lazy, Suspense } from "react";
import { siteUrl, siteDescription, pageDescriptions } from "./site.config";
import { openSearch, syncNavigation } from "./shell";
import NotFoundPage from "./components/NotFoundPage";
import PwaUpdatePrompt from "./components/PwaUpdatePrompt";
import { allDocs, catalog } from "./content/publication-data";
import { siteAreas, siteTitle } from "./content/site-model";
import { Channels, channelTitles } from "./features/library/Channels";

import { ArticlePage, BlogListPage } from "./features/blog/BlogPages";
import { buildDocumentContext } from "./content/document-context";
import AboutPage from "./features/about/AboutPage";
import BookshelfHub from "./features/bookshelf/BookshelfHub";

import WeeklyPublication from "./features/weekly/WeeklyPublication";
import Homepage from "./Homepage";
import { Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { getPageTitle } from "./utils/page-title";
import { appBase, decodedPathname } from "./utils/paths";
import { handleMiraAvatarError } from "./utils/avatar";
import { isWeChatBrowser } from "./utils/wechat-pwa";

const titles = channelTitles(catalog);
const Ideas = lazy(() => import("./features/library/Ideas"));
const blogs = siteAreas.find((a) => a.key === "blogs")!;
function RoutedApp() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const scrollPositions = useRef(new Map<string, number>());
  const path = decodedPathname(location.pathname);
  const doc = catalog.byPath.get(path);
  const book = doc?.root === "books" ? catalog.books.find((b) => b.id === doc.book) : undefined;

  useEffect(() => {
    syncNavigation(location.pathname);
    // Folio renders code blocks as plain pre elements. Give keyboard users
    // access to the overflowing lines without adding stops for short snippets.
    const blocks = document.querySelectorAll<HTMLElement>("main pre");
    const update = () => {
      for (const block of blocks) {
        if (block.scrollWidth > block.clientWidth) block.tabIndex = 0;
        else block.removeAttribute("tabindex");
      }
    };
    const observer = new ResizeObserver(update);
    for (const block of blocks) observer.observe(block);
    return () => observer.disconnect();
  }, [location.pathname]);

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    // BrowserRouter changes the document height between history entries.
    // Native hash links have no router key; give each entry its own identity.
    let key = location.key;
    if (key === "default") {
      const state = window.history.state ?? {};
      key = state.tomzScrollEntry ?? `anchor-${Math.random().toString(36).slice(2)}`;
      if (!state.tomzScrollEntry) {
        window.history.replaceState({ ...state, tomzScrollEntry: key }, "");
      }
    }
    const saved = navigationType === "POP" ? scrollPositions.current.get(key) : undefined;
    const anchor = location.hash && document.getElementById(decodedPathname(location.hash.slice(1)));
    if (saved !== undefined) window.scrollTo({ top: saved, behavior: "instant" });
    else if (anchor) anchor.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });

    const href = window.location.href;
    const remember = () => {
      // Native hash navigation can scroll before React commits the new route.
      // Such an event belongs to the new entry, not the previous listener.
      const state = window.history.state;
      if (window.location.href === href && (state?.key ?? state?.tomzScrollEntry) === key)
        scrollPositions.current.set(key, window.scrollY);
    };
    remember();
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [location.key, location.pathname, location.hash, location.search, navigationType]);

  useEffect(() => {
    if (!doc || location.search || import.meta.env.DEV ||
        import.meta.env.VITE_DISABLE_PWA === "1" ||
        isWeChatBrowser(navigator.userAgent) || !("serviceWorker" in navigator)) return;
    const worker = navigator.serviceWorker;
    const url = new URL(appBase + doc.path.slice(1), window.location.origin);
    // A directly navigated document intercepted by the worker is already
    // admitted by NetworkFirst. React Router's same-document links are not.
    const initial = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (initial?.workerStart && new URL(initial.name).pathname === url.pathname) return;
    const admit = () => {
      if (!navigator.onLine || !worker.controller) return;
      // Workbox's native CACHE_URLS message uses the existing bounded reading
      // cache and its NetworkFirst policy, not a second offline store.
      worker.controller.postMessage({
        type: "CACHE_URLS",
        payload: { urlsToCache: [[url.href, {
          mode: "same-origin", credentials: "omit", redirect: "error",
          headers: { "X-Tomz-Public-Reading": "1", Accept: "text/html" },
        }]] },
      });
    };
    if (worker.controller) admit();
    else worker.addEventListener("controllerchange", admit, { once: true });
    return () => worker.removeEventListener("controllerchange", admit);
  }, [doc, location.search]);

  useEffect(() => {
    document.title = `${titles[location.pathname] ?? getPageTitle(location.pathname, allDocs, siteAreas, catalog.books)} · ${siteTitle}`;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = siteUrl + appBase.replace(/\/$/, "") + path;
    if (doc || titles[path] || pageDescriptions[path] || path === "/") {
      const description =
        doc?.description ||
        catalog.books.find((b) => b.path === path)?.description ||
        catalog.authors.find((a) => a.href === path)?.profile.bio ||
        pageDescriptions[path] || siteDescription;
      document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    }
  }, [location.pathname, doc, path]);

  return (
    <>
      <Routes>
        <Route path="/" element={<Homepage docs={allDocs} base={appBase} />} />
        <Route
          path="/about"
          element={<AboutPage base={appBase} onMiraAvatarError={handleMiraAvatarError} />}
        />
        <Route path="/weekly/*" element={<WeeklyPublication />} />
        <Route
          path="/blogs"
          element={
            <main className="writing-page">
              <BlogListPage area={blogs} />
            </main>
          }
        />
        <Route
          path="/ideas"
          element={
            <Suspense fallback={<main className="writing-page channel">思想星图…</main>}>
              <Ideas index={catalog} />
            </Suspense>
          }
        />
        {Object.keys(titles)
          .filter((path) => path !== "/ideas")
          .map((path) => (
            <Route key={path} path={path} element={<Channels path={path} base={appBase} index={catalog} />} />
          ))}
        <Route
          path="*"
          element={
            doc ? (
              book ? (
                <BookshelfHub key={doc.path} entry={doc} book={book} base={appBase} library={catalog} />
              ) : (
                <main className="writing-page">
                  <ArticlePage
                    key={doc.path}
                    doc={doc}
                    {...(doc.root === "blogs" || doc.root === "weekly"
                      ? {}
                      : buildDocumentContext(doc, allDocs))}
                  />
                </main>
              )
            ) : (
              <NotFoundPage onSearch={openSearch} />
            )
          }
        />
      </Routes>
      <PwaUpdatePrompt />
    </>
  );
}

export default function App() {
  return <RoutedApp />;
}
