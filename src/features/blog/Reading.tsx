import { Fragment, type ReactNode, type ReactEventHandler } from "react";
import { lexer } from "marked";
import { Link } from "react-router-dom";
import { FolioPageNav, folioStaticHref, type FolioReaderOptions } from "@uichat-mira/folio";
import {
  issueNumber,
  renderIssueDirectory,
  isWeeklyIssueIndexDoc,
  weeklyContext,
  weeklyDisplayTitle,
} from "../weekly/weekly-utils";
import { IssueNavigation, Jacket } from "../weekly/WeeklyPages";
import { ArrowRight, ArrowLeft, ArrowUpRight, Rss } from "lucide-react";
import type { Doc } from "../../content/publication";
import { formatContentTime } from "../../content/content-time";
import { authorProfiles, type AuthorKey } from "../../content/author-profiles";
import { getDocAuthorAvatars, getDocSignature } from "../../utils/authors";
import { resolveCoverSource } from "../article/article-cover";
import AuthorSignature from "../../components/AuthorSignature";
import { authorLink, readingLinks } from "./writing";

import { Trails, visibleStarLinks } from "../library/Trails";
import type { Library } from "../../content/library";
import { ComicLaunch } from "../works/ComicLaunch";
import { workRoute } from "../works/work";
type ReadingProps = {
  index?: Library;
  doc: Doc;
  docs: Doc[];
  base: string;
  category?: string | null;
  previous?: Doc;
  next?: Doc;
  share?: ReactNode;
  avatarErrors?: Partial<Record<AuthorKey, ReactEventHandler<HTMLImageElement>>>;
};

function parentOf(doc: Doc, search: string) {
  if (doc.root === "works") return { path: "/works", label: "画廊" };
  if (doc.root === "projects") return { path: "/projects", label: "项目" };
  if (doc.root === "weekly") return { path: "/weekly", label: "见π" };
  if (doc.root === "blogs") return { path: "/blogs" + search, label: "博客" };
  const parts = doc.path.split("/").filter(Boolean);
  if (parts.length === 1) return { path: "/", label: "首页" };
  if (parts.length === 2) return { path: "/authors", label: "作者名录" };
  return { path: "/submissions/" + parts[1], label: parts[1] };
}

// Folio rebases Markdown links and images. Authored HTML embeds keep their
// original URLs, so scope their local media to the same deployment too.
function readerDocument(doc: Doc, base: string) {
  if (base === "/" || !/\s(?:src|poster)=["']\//i.test(doc.body)) return doc;
  // Only touch HTML blocks. Code samples can contain exactly the same tags.
  const body = lexer(doc.body)
    .map(({ type, raw }) =>
      type !== "html"
        ? raw
        : raw.replace(
            /(\s(?:src|poster)=["'])(\/(?!\/)[^"']+)/gi,
            (_, attr, path) => attr + folioStaticHref(base, path, "asset"),
          ),
    )
    .join("");
  return { ...doc, body };
}

export function Byline({ doc }: { doc: Doc }) {
  return (
    <span className="reading-authors">
      {doc.author.map((id, i) => {
        const { label, href } = authorLink(id);
        return (
          <Fragment key={id}>
            {i > 0 && <span aria-hidden="true"> × </span>}
            <Link to={href} rel="author">
              {label}
            </Link>
          </Fragment>
        );
      })}
    </span>
  );
}

function Closing({
  index,
  returnTo,
  doc,
  base,
  avatarErrors,
  related,
  previous,
  next,
}: Pick<ReadingProps, "index" | "doc" | "base" | "avatarErrors"> & {
  returnTo?: string;
  related: Doc[];
  previous?: Pick<Doc, "title" | "path">;
  next?: Pick<Doc, "title" | "path">;
}) {
  const signature = getDocSignature(doc, base);
  const avatars = getDocAuthorAvatars(doc, base);
  return (
    <footer className="reading-close">
      <div className="reading-end" aria-hidden="true">
        ✦
      </div>
      <AuthorSignature
        authors={avatars.map((author, i) => ({
          ...author,
          onAvatarError: avatarErrors?.[doc.author[i]],
        }))}
        title={signature.title}
        body={signature.body}
        kicker={signature.showKicker ? authorProfiles[doc.author[0]].roleLabel : undefined}
        links={signature.links}
        accentClassName={signature.accentClassName}
      />
      {doc.modifiedAt && (
        <time data-content-time="modified" dateTime={doc.modifiedAt}>
          更新于 {formatContentTime(doc.modifiedAt)}
        </time>
      )}
      {index && <Trails index={index} doc={doc} />}
      {related.length > 0 && (
        <section className="reading-related">
          <h2>延伸阅读</h2>
          {related.map((d) => (
            <Link key={d.path} to={d.path}>
              <span>{d.title}</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          ))}
        </section>
      )}
      <FolioPageNav previous={previous} next={next} ariaLabel="相邻文章" />
      {returnTo && (
        <nav aria-label="返回刊物" className="journal-return">
          <Link to={returnTo}>返回第 {issueNumber(doc)} 期</Link>
          <Link to="/weekly">查看历期</Link>
        </nav>
      )}
      {doc.root === "blogs" && (
        <nav className="reading-subscribe" aria-label="订阅">
          <Rss size={15} aria-hidden="true" />
          订阅
          <a href={folioStaticHref(base, "/rss.xml", "asset")}>RSS</a>
          <a href={folioStaticHref(base, "/feed.json", "asset")}>JSON Feed</a>
        </nav>
      )}
    </footer>
  );
}

export function readingParts({
  index,
  doc,
  docs,
  base,
  category = null,
  previous,
  next,
  share,
  avatarErrors,
}: ReadingProps) {
  const weekly = doc.root === "weekly" ? weeklyContext(doc, docs) : undefined;
  const issue = weekly?.isIssue ? weekly.issue : undefined;
  const comic = doc.path === workRoute;
  const readingDoc = comic
    ? { ...doc, description: "" }
    : weekly?.isIssue
      ? {
          ...doc,
          title: weeklyDisplayTitle(doc),
          description: doc.lead || doc.description,
          body: weekly.body,
        }
      : doc;
  const links = weekly
    ? { previous: weekly.previous, next: weekly.next, search: "", related: [] }
    : doc.root === "blogs"
      ? readingLinks(doc, docs, category, index ? visibleStarLinks(doc.path).map(({ to }) => to) : [])
      : { previous, next, search: "", related: [] };
  const parent =
    weekly && !issue
      ? { path: weekly.returnTo, label: "第 " + issueNumber(weekly.issue) + " 期" }
      : parentOf(doc, links.search);
  const cover = resolveCoverSource(doc, base);
  // Where an author placed the jacket in the article, preserve its position and alt text.
  const showCover = !issue && cover && doc.cover && !doc.body.includes(doc.cover);
  const options = {
    as: "article",
    bodyAs: "div",
    bodyAttributes: { ...(issue ? { id: "issue-contents" } : {}), "data-article-body": "", "data-tags": doc.tags.join("|") },
    mobileTocSummary: issue ? "本期目录" : "本文目录",
    mobileTocTitle: issue ? "本期目录" : "目录",
    desktopTocTitle: issue ? "本期目录" : "本文目录",
  } satisfies FolioReaderOptions;
  const beforeTitle = (
    <header className="reading-top">
      <div className="reading-tools">
        <Link to={parent.path}>
          <ArrowLeft size={16} aria-hidden="true" />
          {parent.label}
        </Link>
        {share}
      </div>
      {weekly ? (
        <div className="journal-imprint">
          <Link to="/weekly">见π</Link>
          <span>NO. {issueNumber(weekly.issue)}</span>
          {!issue && <Link to={weekly.issue.path}>{weeklyDisplayTitle(weekly.issue)}</Link>}
        </div>
      ) : (
        <div className="reading-column">{doc.group}</div>
      )}
    </header>
  );
  const metadata = (
    <>
      <div className="reading-meta">
        <Byline doc={doc} />
        {doc.publishedAt && (
          <time data-content-time="published" dateTime={doc.publishedAt}>
            发布于 {formatContentTime(doc.publishedAt)}
          </time>
        )}
        {doc.readTime && <span>{doc.readTime}</span>}
      </div>
      {issue && (
        <figure className="journal-plate">
          <Jacket issue={issue} base={base} alt={weekly?.jacketAlt} />
        </figure>
      )}
      {issue ? (
        weekly?.stories[0] && (
          <div className="journal-open">
            <Link to={weekly.stories[0].path}>
              从首篇读起 <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <span>{weekly.stories.length} 篇文章</span>
          </div>
        )
      ) : comic ? (
        <ComicLaunch fallback={cover!} />
      ) : showCover ? (
        <figure className="reading-cover">
          <img src={cover} alt="" fetchPriority="high" />
        </figure>
      ) : (
        <div className="reading-rule" aria-hidden="true" />
      )}
    </>
  );
  const footer = issue ? (
    <footer className="reading-close">
      {doc.modifiedAt && (
        <time data-content-time="modified" dateTime={doc.modifiedAt}>
          更新于 {formatContentTime(doc.modifiedAt)}
        </time>
      )}
      <IssueNavigation previous={weekly?.previous} next={weekly?.next} />
    </footer>
  ) : (
    <Closing
      index={index}
      doc={doc}
      base={base}
      avatarErrors={avatarErrors}
      returnTo={weekly?.returnTo}
      {...links}
    />
  );
  const prepared = readerDocument(readingDoc, base);
  const directory = issue ? renderIssueDirectory(prepared, base, index?.books ?? []) : undefined;
  return { doc: prepared, options, beforeTitle, metadata, footer, directory };
}

export function ReadingFrame({ doc, children }: { doc: Doc; children: ReactNode }) {
  return (
    <div
      lang={doc.data.lang === "en" ? "en" : undefined}
      className={
        doc.root === "weekly"
          ? "reading-paper " + (isWeeklyIssueIndexDoc(doc) ? "journal-issue" : "journal-story")
          : "reading-paper"
      }
    >
      {children}
    </div>
  );
}
