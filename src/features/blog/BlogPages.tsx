import { FolioArticleReader, FolioMarkdown } from "@uichat-mira/folio";
import { useLocation } from "react-router-dom";
import { catalog, allDocs, type Doc } from "../../content/publication-data";
import { appBase } from "../../utils/paths";
import { handleMiraAvatarError, handleTomzAvatarError } from "../../utils/avatar";
import ShareButton from "../../components/ShareButton";
import type { SiteArea } from "../../types/site";
import { BlogArchive } from "./BlogArchive";
import { readingParts, ReadingFrame } from "./Reading";

function useCategory() {
  return new URLSearchParams(useLocation().search).get("category");
}

export function BlogListPage({ area }: { area: SiteArea }) {
  return <BlogArchive docs={area.docs} requested={useCategory()} />;
}

export function ArticlePage({ doc, previous, next }: { doc: Doc; previous?: Doc; next?: Doc }) {
  const parts = readingParts({
    doc,
    docs: allDocs,
    index: catalog,
    category: useCategory(),
    base: appBase,
    previous,
    next,
    avatarErrors: { mira: handleMiraAvatarError, tomz: handleTomzAvatarError },
    share: <ShareButton title={doc.title} text={doc.description} />,
  });
  return (
    <ReadingFrame doc={doc}>
      <FolioArticleReader
        key={doc.path}
        doc={parts.doc}
        {...parts.options}
        beforeTitle={parts.beforeTitle}
        metadata={parts.metadata}
        footer={parts.footer}
      >
        {/* With our own router, only subpath builds need an explicit Markdown base. */}
        {parts.directory !== undefined ? (
          <div className="journal-copy" dangerouslySetInnerHTML={{ __html: parts.directory }} />
        ) : appBase !== "/" ? (
          <FolioMarkdown
            as="div"
            className="reading-content"
            source={parts.doc.body}
            options={{ removeH1: true, staticBase: appBase }}
          />
        ) : null}
      </FolioArticleReader>
    </ReadingFrame>
  );
}
