import { renderFolioStaticPageNav, renderFolioStaticToc } from "@uichat-mira/folio/vite";
import { extractHeadings } from "@uichat-mira/folio";
import { ComicLaunch } from "../features/works/ComicLaunch";
import { workRoute } from "../features/works/work";
import { Share2 } from "lucide-react";
import { authorProfiles, resolveAuthorAvatar } from "../content/author-profiles";
import type { Doc } from "../content/publication";
import { isWeeklyIssueIndexDoc, weeklyIssuePath } from "../features/weekly/weekly-utils";
import { normalizeBookArticleSource } from "../features/bookshelf/book-reader-source";
import { renderMarkdown } from "../utils/markdown";
import { Authors, DateLine, useLibrary } from "./Site";

function trailFor(doc: Doc, site: ReturnType<typeof useLibrary>) {
  if (doc.root === "weekly") {
    const issue = site.byPath.get(weeklyIssuePath(doc));
    if (!issue) throw Error(`${doc.sourcePath}: missing issue ${weeklyIssuePath(doc)}`);
    if (isWeeklyIssueIndexDoc(doc)) return { path: "/weekly", title: "见π · 历期", entries: site.issues };
    return { path: issue.path, title: issue.title, entries: site.below(issue.path) };
  }
  const book = site.books.find((book) => book.chapters.includes(doc));
  if (book) return { path: book.path, title: book.title, entries: book.chapters };
  if (doc.root === "projects") {
    const path = "/projects/" + doc.path.split("/")[2];
    const parent = site.byPath.get(path);
    if (parent && parent !== doc)
      return { path, title: parent.title, entries: [parent, ...site.below(path)] };
    return { path: "/projects", title: "项目", entries: [] };
  }
  if (doc.root === "works") return { path: "/works", title: "画廊", entries: site.below("/works") };
  if (doc.root === "submissions") {
    const isArticle = doc.path.split("/").length > 3;
    const path = isArticle ? doc.path.slice(0, doc.path.lastIndexOf("/")) : "/submissions";
    return {
      path,
      title: isArticle ? (site.byPath.get(path)?.title ?? "投稿") : "投稿",
      entries: isArticle ? site.below(path) : [],
    };
  }
  return { path: "/blogs", title: "博客", entries: site.blogs };
}

export function Reader({ doc }: { doc: Doc }) {
  const site = useLibrary();
  const { href, folio } = site;
  const trail = trailFor(doc, site);
  const index = trail.entries.indexOf(doc);
  const pageNav =
    index === -1
      ? ""
      : renderFolioStaticPageNav(folio, doc, {
          ariaLabel: trail.title + " · 连续阅读",
          pageNeighbors: { previous: trail.entries[index - 1], next: trail.entries[index + 1] },
        });
  const source = doc.root === "books" ? normalizeBookArticleSource(doc.body, doc.title) : doc.body;
  const headings = (source === doc.body ? doc.headings : extractHeadings(source)).filter(
    (h) => h.depth === 2 || (doc.root === "weekly" && h.depth === 3),
  );
  const toc = renderFolioStaticToc(headings, { title: "本页目录" });
  const html = renderMarkdown(source, folio.base);
  const cover = doc.cover && !html.includes(`src="${href(doc.cover)}"`) ? doc.cover : undefined;
  return (
    <article className={`reader ${doc.root}-reader`} lang={doc.data.lang === "en" ? "en" : undefined}>
      <header className="article-header">
        {trail.path !== doc.path && (
          <div className="kicker">
            <a href={href(trail.path)}>← {trail.title}</a>
            {doc.group !== trail.title && <span>　/　{doc.group}</span>}
          </div>
        )}
        <h1>{doc.title}</h1>
        {doc.description && doc.path !== workRoute && <p className="lede">{doc.description}</p>}
        <div className="metadata byline">
          <Authors doc={doc} />
          <DateLine doc={doc} detail />
          {doc.readTime && <span>{doc.readTime}</span>}
          <button hidden data-share="">
            <Share2 size={15} />
            <span>分享</span>
          </button>
        </div>
        {cover && <img className="opening-image" src={href(cover)} alt={doc.title} />}
      </header>
      {doc.path === workRoute && <ComicLaunch />}
      {toc && (
        <details className="outline">
          <summary>本页目录</summary>
          <div dangerouslySetInnerHTML={{ __html: toc }} />
        </details>
      )}
      <div className="markdown" data-article-body="" dangerouslySetInnerHTML={{ __html: html }} />
      <footer className="reader-footer">
        <div className="author-signature">
          {doc.author.map((id) => (
            <img
              key={id}
              src={resolveAuthorAvatar(authorProfiles[id].avatar, folio.base)}
              alt=""
              width="38"
              height="38"
              loading="lazy"
            />
          ))}
          <Authors doc={doc} />
          {doc.commitUrl && <a href={doc.commitUrl}>原始版本</a>}
          <a className="subscribe" href={href("/rss.xml")}>
            订阅更新
          </a>
        </div>
        {pageNav && <div dangerouslySetInnerHTML={{ __html: pageNav }} />}
        <a className="return-link" href={href(trail.path)}>
          返回{trail.title}
        </a>
      </footer>
    </article>
  );
}
