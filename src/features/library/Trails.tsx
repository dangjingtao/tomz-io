import { Link } from "react-router-dom";
import { FolioPageNav } from "@uichat-mira/folio";
import { stars, type Library } from "../../content/library";
import type { Doc } from "../../content/publication";

// The footer's visible evidence links also reserve their destinations in related reading.
export function visibleStarLinks(path: string) {
  return stars[path]?.links.slice(0, 2) ?? [];
}

export function Trails({ doc, index }: { doc: Doc; index: Library }) {
  const star = stars[doc.path];
  const info = index.projectInfo.get(doc);
  const projects = index.projectBacklinks.get(doc);
  const paths = doc.root === "blogs" ? index.books.filter((b) => b.chapters.includes(doc)) : [];
  if (!star && !info && !projects && !paths.length) return null;
  return (
    <div className="trails">
      {paths.map((b) => {
        const i = b.chapters.indexOf(doc);
        return (
          <nav className="book-trail" key={b.path} aria-label={"书内翻页 · " + b.title}>
            <Link to={b.path}>
              《{b.title}》 · 第 {i + 1} / {b.chapters.length} 篇
            </Link>
            <FolioPageNav previous={b.chapters[i - 1]} next={b.chapters[i + 1]} ariaLabel={b.title} />
          </nav>
        );
      })}
      {projects?.map((p) => (
        <Link className="trail-row" key={p.path} to={p.path}>
          <small>项目</small>
          {p.title}
        </Link>
      ))}
      {info && (
        <div className="project-exits">
          {info.website && <a href={info.website}>访问官网 ↗</a>}
          {info.repository && <a href={info.repository}>源代码 ↗</a>}
          {info.entries.map((note) => (
            <Link key={note.path} to={note.path}>
              <small>手记</small>
              {note.title}
            </Link>
          ))}
        </div>
      )}
      {star && (
        <nav className="thread" aria-label="思想星图">
          <Link to={"/ideas#" + star.key}>思想星图 · {star.links.length} 条关联 ↗</Link>
          {visibleStarLinks(doc.path).map(({ to, kind, id }) => (
            <div key={id}>
              <Link to={to}>{index.byPath.get(to)!.title}</Link>
              <Link to={"/ideas#read-" + id}>{kind === "inference" ? "AI 推断" : "原文引用"} · 对照原文</Link>
            </div>
          ))}
        </nav>
      )}
    </div>
  );
}
