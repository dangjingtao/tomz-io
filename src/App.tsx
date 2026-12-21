import { useEffect, lazy, Suspense } from "react";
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
import { Route, Routes, useLocation } from "react-router-dom";
import { getPageTitle } from "./utils/page-title";
import { appBase, decodedPathname } from "./utils/paths";
import { handleMiraAvatarError } from "./utils/avatar";

const titles = channelTitles(catalog);
const Ideas = lazy(() => import("./features/library/Ideas"));
const blogs = siteAreas.find((a) => a.key === "blogs")!;
function RoutedApp() {
  const location = useLocation();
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

  useEffect(() => {
    const anchor = location.hash && document.getElementById(decodedPathname(location.hash.slice(1)));
    if (anchor) anchor.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.pathname, location.hash, location.search]);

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
