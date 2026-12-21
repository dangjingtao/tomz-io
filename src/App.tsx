import { useEffect } from "react";
import { openSearch, syncNavigation } from "./shell";
import NotFoundPage from "./components/NotFoundPage";
import PwaUpdatePrompt from "./components/PwaUpdatePrompt";
import { allDocs } from "./content/publication-data";
import {
  siteAreas,
  siteTitle,
} from "./content/site-model";
import { bookEntries, books } from "./content/bookshelf";
import AboutPage from "./features/about/AboutPage";
import BookshelfHub from "./features/bookshelf/BookshelfHub";
import { AreaPage, DocPage } from "./features/content/ContentPages";
import DocsLayout from "./features/docs/DocsLayout";
import WeeklyPublication from "./features/weekly/WeeklyPublication";
import Homepage from "./Homepage";
import { Route, Routes, useLocation } from "react-router-dom";
import { getPageTitle } from "./utils/page-title";
import { appBase, decodedPathname } from "./utils/paths";
import { handleMiraAvatarError } from "./utils/avatar";

function RoutedApp() {
  const location = useLocation();

  useEffect(() => {
    syncNavigation(location.pathname);
    const anchor = location.hash && document.getElementById(decodedPathname(location.hash.slice(1)));
    if (anchor) anchor.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.pathname, location.hash, location.search]);

  useEffect(() => {
    document.title = `${getPageTitle(location.pathname, allDocs, siteAreas, books)} · ${siteTitle}`;
  }, [location.pathname]);

  return (
    <>
      <Routes>
        <Route path="/" element={<Homepage docs={allDocs} base={appBase} />} />
        <Route path="/about" element={<AboutPage base={appBase} onMiraAvatarError={handleMiraAvatarError} />} />
        <Route path="/weekly/*" element={<WeeklyPublication />} />
        <Route path="/books" element={<BookshelfHub />} />
        {books.map((book) => (
          <Route
            key={`book-${book.id}`}
            path={`/books/${book.id}`}
            element={<BookshelfHub bookId={book.id} />}
          />
        ))}
        {books.flatMap((book) =>
          bookEntries(book.id).map((entry) => {
            const entrySlug = entry.path.split("/").filter(Boolean)[2];
            return (
              <Route
                key={entry.path}
                path={entry.path}
                element={<BookshelfHub bookId={book.id} entrySlug={entrySlug} />}
              />
            );
          }),
        )}
        <Route element={<DocsLayout siteAreas={siteAreas} />}>
          {siteAreas
            .filter((area) => area.key !== "books" && area.key !== "weekly")
            .map((area) => (
              <Route
                key={area.key}
                path={`/${area.key}`}
                element={<AreaPage area={area} />}
              />
            ))}
          {allDocs
            .filter((doc) => doc.root !== "books" && doc.root !== "weekly")
            .map((doc) => (
              <Route
                key={doc.path}
                path={doc.path}
                element={<DocPage path={doc.path} />}
              />
            ))}
        </Route>
        <Route path="*" element={<NotFoundPage onSearch={openSearch} />} />
      </Routes>
      <PwaUpdatePrompt />
    </>
  );
}

export default function App() {
  return <RoutedApp />;
}
