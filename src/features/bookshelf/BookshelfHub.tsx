import { shareFolioPage } from "@uichat-mira/folio/shell";
import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, Check, List, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import RenderedMarkdown from "../../components/RenderedMarkdown";
import { Byline } from "../blog/Reading";
import { Trails } from "../library/Trails";
import type { Library } from "../../content/library";
import type { Book } from "../../content/collections";
import { formatContentTime } from "../../content/content-time";
import { type Doc } from "../../content/publication";

import { useActiveHeading } from "../../hooks/useActiveHeading";
import { renderMarkdown } from "../../utils/markdown";
import { PageToc } from "../docs/PageToc";
import { bookReaderHeadings, normalizeBookArticleSource } from "./book-reader-source";
import MobileBookToc from "./MobileBookToc";
function BookShareButton({ title, text }: { title: string; text?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const handleShare = async () => {
    const result = await shareFolioPage({ title, text });
    if (result === "shared" || result === "cancelled") return;
    setStatus(result);
    window.setTimeout(() => setStatus("idle"), 1800);
  };

  const label = status === "copied" ? "链接已复制" : status === "failed" ? "分享失败" : `分享《${title}》`;

  return (
    <button
      className="book-reader-share"
      type="button"
      onClick={handleShare}
      aria-label={label}
      title={label}
    >
      {status === "copied" ? <Check size={17} aria-hidden="true" /> : <Share2 size={17} aria-hidden="true" />}
      <span className="sr-only" aria-live="polite">
        {label}
      </span>
    </button>
  );
}

function BookshelfMobileBackbar({
  to,
  label,
  share,
  toc,
}: {
  to: string;
  label: string;
  share?: { title: string; text?: string };
  toc?: { open: boolean; onOpen: () => void };
}) {
  return (
    <div className="bookshelf-mobile-backbar">
      <div className="bookshelf-mobile-backbar-inner">
        <Link className="bookshelf-back" to={to} title={label}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span className="bookshelf-back-label">{label}</span>
        </Link>
        <div className="bookshelf-mobile-actions">
          {toc ? (
            <button
              className="book-reader-toc-trigger"
              type="button"
              onClick={toc.onOpen}
              aria-expanded={toc.open}
              aria-controls="book-reader-mobile-toc-sheet"
              aria-label="文章目录"
              title="文章目录"
            >
              <List size={18} aria-hidden="true" />
            </button>
          ) : null}
          {share ? <BookShareButton title={share.title} text={share.text} /> : null}
        </div>
      </div>
    </div>
  );
}

export default function BookEntry({
  book,
  entry,
  base,
  library,
}: {
  book: Book;
  entry: Doc;
  base: string;
  library: Library;
}) {
  const entries = book.chapters;
  const articleSource = useMemo(() => normalizeBookArticleSource(entry.body, entry.title), [entry]);
  const headings = useMemo(() => bookReaderHeadings(entry.body, entry.title), [entry]);
  const hasToc = headings.length >= 4;
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const openMobileToc = useCallback(() => setMobileTocOpen(true), []);
  const closeMobileToc = useCallback(() => setMobileTocOpen(false), []);
  const activeHeading = useActiveHeading(headings, {
    enabled: hasToc,
    rootMargin: "-120px 0px -60% 0px",
  });
  const html = useMemo(
    () => (articleSource ? renderMarkdown(articleSource, base) : ""),
    [articleSource, base],
  );

  const index = entries.findIndex((item) => item.path === entry.path);
  const previous = index > 0 ? entries[index - 1] : undefined;
  const next = index >= 0 ? entries[index + 1] : undefined;

  return (
    <>
      <BookshelfMobileBackbar
        to={`/books/${book.id}`}
        label={`返回《${book.title}》`}
        share={{ title: entry.title, text: entry.description || book.description }}
        toc={
          hasToc
            ? {
                open: mobileTocOpen,
                onOpen: openMobileToc,
              }
            : undefined
        }
      />
      {hasToc ? (
        <MobileBookToc
          open={mobileTocOpen}
          headings={headings}
          activeHeading={activeHeading}
          onClose={closeMobileToc}
        />
      ) : null}
      <main className={`book-reader${hasToc ? " has-toc" : ""}`}>
        <div className="book-reader-desktop-backbar">
          <div className="book-reader-desktop-backbar-inner">
            <Link className="bookshelf-back book-reader-desktop-back" to={`/books/${book.id}`}>
              <ArrowLeft size={15} aria-hidden="true" />
              返回《{book.title}》
            </Link>
          </div>
        </div>
        <article className="book-reader-header">
          <span className="book-reader-category">{book.category || "BOOK"}</span>
          <h1>{entry.title}</h1>
          {entry.description ? <p>{entry.description}</p> : null}
          <div className="book-reader-meta">
            <Byline doc={entry} />
            {entry.publishedAt && (
              <time data-content-time="published" dateTime={entry.publishedAt}>
                发布于 {formatContentTime(entry.publishedAt)}
              </time>
            )}
            {entry.modifiedAt && (
              <time data-content-time="modified" dateTime={entry.modifiedAt}>
                更新于 {formatContentTime(entry.modifiedAt)}
              </time>
            )}
            {entry.readTime ? <span>{entry.readTime}</span> : null}
          </div>
        </article>

        <div className={`book-reader-reading-layout${hasToc ? " has-toc" : ""}`}>
          <RenderedMarkdown
            html={html}
            tags={entry.tags}
            className="book-reader-body markdown blog-markdown"
          />
          {hasToc ? (
            <PageToc
              headings={headings}
              activeHeading={activeHeading}
              className="book-reader-toc"
              label="文章目录"
              numbered
              headingAs="span"
            />
          ) : null}
        </div>

        <Trails index={library} doc={entry} />
        <nav className="book-reader-pagination" aria-label="书内翻页">
          {previous ? (
            <Link to={previous.path}>
              <span>← 上一篇</span>
              <strong>{previous.title}</strong>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link className="next" to={next.path}>
              <span>下一篇 →</span>
              <strong>{next.title}</strong>
            </Link>
          ) : null}
        </nav>
      </main>
    </>
  );
}
