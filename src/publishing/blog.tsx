import { type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { renderFolioStaticArticleReader, renderFolioStaticEntryList } from "@uichat-mira/folio/vite";
import type { Doc } from "../content/publication";
import { BlogArchive } from "../features/blog/BlogArchive";
import { ReadingFrame, readingParts } from "../features/blog/Reading";

function render(base: string, content: ReactNode) {
  return renderToStaticMarkup(
    <StaticRouter basename={base} location={base}>
      {content}
    </StaticRouter>,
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

export function staticReading(doc: Doc, docs: Doc[], base: string, previous?: Doc, next?: Doc) {
  const parts = readingParts({ doc, docs, base, previous, next });
  const html = renderFolioStaticArticleReader(parts.doc, {
    ...parts.options,
    base,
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
