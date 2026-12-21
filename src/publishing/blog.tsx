import { type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { renderFolioStaticArticleReader, renderFolioStaticEntryList } from "@uichat-mira/folio/vite";
import type { Doc } from "../content/publication";
import { WeeklyListPage } from "../features/weekly/WeeklyPages";
import { BlogArchive } from "../features/blog/BlogArchive";
import { ReadingFrame, readingParts } from "../features/blog/Reading";

export function render(base: string, content: ReactNode) {
  return renderToStaticMarkup(
    <StaticRouter basename={base} location={base}>
      {content}
    </StaticRouter>,
  );
}

export function staticWeeklyArchive(docs: Doc[], base: string) {
  return render(
    base,
    <WeeklyListPage
      docs={docs}
      base={base}
      staticList={(props) => (
        <div dangerouslySetInnerHTML={{ __html: renderFolioStaticEntryList({ ...props, base }) }} />
      )}
    />,
  );
}

export function staticArchive(docs: Doc[], base: string) {
  return render(
    base,
    <main className="writing-page">
      <BlogArchive
        docs={docs}
        staticList={(props) => (
          <div dangerouslySetInnerHTML={{ __html: renderFolioStaticEntryList({ ...props, base }) }} />
        )}
      />
    </main>,
  );
}

export function staticReading(
  doc: Doc,
  docs: Doc[],
  base: string,
  previous?: Doc,
  next?: Doc,
  index?: import("../content/library").Library,
) {
  const parts = readingParts({ index, doc, docs, base, previous, next });
  const html = renderFolioStaticArticleReader(parts.doc, {
    ...parts.options,
    base,
    markdownHtml:
      parts.directory === undefined ? undefined : `<div class="journal-copy">${parts.directory}</div>`,
    beforeTitleHtml: render(base, parts.beforeTitle),
    metadataHtml: render(base, parts.metadata),
    footerHtml: render(base, parts.footer),
  });
  return render(
    base,
    <main className="writing-page">
      <ReadingFrame doc={doc}>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </ReadingFrame>
    </main>,
  );
}
