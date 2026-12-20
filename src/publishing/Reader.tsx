import { dimensions } from "./images";
import { renderFolioStaticPageNav, renderFolioStaticToc } from "@uichat-mira/folio/vite";
import { extractHeadings, normalizeFolioArticleArchiveId } from "@uichat-mira/folio";
import { ComicLaunch } from "../features/works/ComicLaunch";
import { workRoute } from "../features/works/work";
import { Share2 } from "lucide-react";
import type { Doc } from "../content/publication";
import { isWeeklyIssueIndexDoc, weeklyIssuePath } from "../features/weekly/weekly-utils";
import { partner } from "./constellations";
import { ReadingThread } from "./Ideas";
import { ProjectLinks, ProjectReferences } from "./Projects";
import { IssueDirectory } from "./Weekly";
import { relatedWriting } from "../content/topics";
import { Authors, Portrait, DateLine, useLibrary } from "./Site";

function trailFor(doc: Doc, site: ReturnType<typeof useLibrary>) {
  if (doc.root === "weekly") {
    const issue = site.byPath.get(weeklyIssuePath(doc));
    if (!issue) throw Error(`${doc.sourcePath}: missing issue ${weeklyIssuePath(doc)}`);
    if (isWeeklyIssueIndexDoc(doc))
      return { path: "/weekly", title: "见π · 历期", entries: [...site.issues].reverse() };
    return { path: issue.path, title: issue.title, entries: site.contents.get(issue.path)!.entries };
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
  const volumes = site.books.filter((book) => book.chapters.includes(doc));
  const star = site.ideas().stars.get(doc.path);
  const nearest = star?.lines[0];
  const linked = nearest ? site.byPath.get(partner(nearest, doc.path)) : undefined;
  const related =
    doc.root === "blogs"
      ? relatedWriting(
          doc,
          site.topics,
          [trail.entries[index - 1], trail.entries[index + 1], linked],
          site.blogs,
        )
      : [];
  const pageNav =
    index === -1
      ? ""
      : renderFolioStaticPageNav(folio, doc, {
          ariaLabel: trail.title + " · 连续阅读",
          pageNeighbors: { previous: trail.entries[index - 1], next: trail.entries[index + 1] },
        });
  const { source, html } = site.text(doc);
  const headings = (source === doc.body ? doc.headings : extractHeadings(source)).filter(
    (h) => h.depth === 2 || (doc.root === "weekly" && h.depth === 3),
  );
  const issueIndex = isWeeklyIssueIndexDoc(doc);
  const toc = issueIndex ? "" : renderFolioStaticToc(headings, { title: "本页目录" });
  const cover = doc.cover && !html.includes(`src="${href(doc.cover)}"`) ? doc.cover : undefined;
  return (
    <article
      className={`reader ${doc.root}-reader${issueIndex ? " issue-reader" : ""}`}
      lang={doc.data.lang === "en" ? "en" : undefined}
    >
      <header className="article-header">
        {trail.path !== doc.path && (
          <div className="kicker">
            <a href={href(trail.path)}>← {trail.title}</a>
            {doc.root !== "weekly" && doc.group !== trail.title && (
              <span>
                　/　
                {doc.root === "blogs" ? (
                  <a href={href("/blogs/?category=" + encodeURIComponent(doc.group))}>{doc.group}</a>
                ) : (
                  doc.group
                )}
              </span>
            )}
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
        {cover && doc.path !== workRoute && (
          <img {...dimensions(cover)} className="opening-image" src={href(cover)} alt={doc.title} />
        )}
      </header>
      {doc.root === "projects" && <ProjectLinks doc={doc} />}
      {doc.path === workRoute && <ComicLaunch fallback={href(doc.cover!)} />}
      {issueIndex && <IssueDirectory issue={doc} />}
      {volumes.map((book) => (
        <details className="outline volume" key={book.id}>
          <summary>
            {book.title}　·　第 {book.chapters.indexOf(doc) + 1} / {book.chapters.length} 篇
          </summary>
          <nav aria-label={book.title + " · 全书目录"}>
            <a href={href(book.path)}>全书目录</a>
            <ol>
              {book.chapters.map((entry) => (
                <li key={entry.path}>
                  <a href={href(entry.path)} aria-current={doc === entry ? "page" : undefined}>
                    {entry.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </details>
      ))}
      {toc && (
        <details className="outline">
          <summary>本页目录</summary>
          <div dangerouslySetInnerHTML={{ __html: toc }} />
        </details>
      )}
      <div className="markdown" data-article-body="" dangerouslySetInnerHTML={{ __html: html }} />
      <footer className="reader-footer">
        {doc.tags.length > 0 && (
          <ul className="subjects" aria-label="文章主题">
            {doc.tags.map((tag) => (
              <li key={tag}>
                <a href={href("/topics#topic-" + site.topics.get(normalizeFolioArticleArchiveId(tag))!.slug)}>
                  {tag}
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className="author-signature">
          {doc.author.map((id) => (
            <Portrait key={id} id={id} />
          ))}
          <Authors doc={doc} />
          {doc.commitUrl && <a href={doc.commitUrl}>原始版本</a>}
          <a className="subscribe" href={href("/rss.xml")}>
            订阅更新
          </a>
        </div>
        <ProjectReferences doc={doc} />
        {star && nearest && linked && <ReadingThread star={star} line={nearest} next={linked} />}
        {related.length > 0 && (
          <section className="related-writing">
            <h2>延伸阅读</h2>
            <ul>
              {related.map(({ entry, labels }) => (
                <li key={entry.path}>
                  <a href={href(entry.path)}>{entry.title}</a>
                  <span>
                    {labels.length
                      ? "共同主题 · " + labels.slice(0, 2).join("、")
                      : "同一作者与栏目 · " + entry.group}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {pageNav && <div dangerouslySetInnerHTML={{ __html: pageNav }} />}
        <a
          className="return-link"
          href={href(doc.root === "weekly" && !issueIndex ? trail.path + "#issue-contents" : trail.path)}
        >
          返回{trail.title}
        </a>
      </footer>
    </article>
  );
}
