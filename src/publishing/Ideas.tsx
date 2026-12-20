import type { CSSProperties } from "react";
import type { Idea } from "../content/idea-evidence";
import { compareBlogDocs, isWriting, type Doc } from "../content/publication";
import { partner, type Star } from "./constellations";
import { sky } from "./sky";
import { Authors, DateLine, useLibrary } from "./Site";

const evidenceId = (row: Idea) => "read-" + row.id;
const topicId = (theme: Idea["theme"]) => "thread-" + theme;
const credit = (row: Idea, path: string) =>
  row.kind === "inference" ? "AI 推断" : row.from === path ? "原文引用" : "被引用";

export function ReadingThread({ star, line, next }: { star: Star; line: Idea; next: Doc }) {
  const { href } = useLibrary();
  const total = star.lines.length;
  return (
    <section className="idea-in-reader" aria-label="思想星图" data-related-idea={line.id}>
      <div>
        <a href={href("/ideas/#" + star.key)}>思想星图{total > 1 ? ` · ${total} 条关联` : ""} ↗</a>
        <span>{credit(line, star.doc.path)}</span>
      </div>
      {line.kind === "inference" && <h2>{line.title}</h2>}
      {line.kind === "inference" ? (
        <p>{line.reason}</p>
      ) : (
        <blockquote cite={href(next.path)}>
          {line.from === star.doc.path ? line.target : line.source}
        </blockquote>
      )}
      <nav aria-label="沿星图阅读">
        <a href={href(next.path)}>{next.title} →</a>
        <a href={href("/ideas/#" + evidenceId(line))}>对照原文</a>
      </nav>
    </section>
  );
}

function Chart() {
  const graph = useLibrary().ideas();
  const { paths, rows, desktop, mobile } = sky(graph);
  const style = (id: string) =>
    ({
      "--x": desktop.get(id)!.x + "%",
      "--y": desktop.get(id)!.y + "%",
      "--mx": mobile.get(id)!.x + "%",
      "--my": mobile.get(id)!.y + "%",
    }) as CSSProperties;
  const lines = (positions: typeof desktop) =>
    rows.map((row) => {
      const a = positions.get(row.from)!;
      const b = positions.get(row.to)!;
      return (
        <line
          key={row.id}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          className={row.kind}
          data-start={graph.stars.get(row.from)!.key}
          data-end={graph.stars.get(row.to)!.key}
          vectorEffect="non-scaling-stroke"
        />
      );
    });
  return (
    <figure className="celestial" data-sky="" aria-label="作品与关联">
      <div className="celestial-map">
        <svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">
          <g className="wide-sky">{lines(desktop)}</g>
          <g className="narrow-sky">{lines(mobile)}</g>
        </svg>
        {graph.groups.map(({ theme }) => (
          <a className="sky-theme" key={theme} style={style(theme)} href={"#" + topicId(theme)}>
            {theme}
          </a>
        ))}
        {[...paths].map((path) => {
          const { doc, key, lines } = graph.stars.get(path)!;
          return (
            <a
              href={"#" + key}
              style={style(path)}
              key={path}
              aria-label={doc.title}
              data-star={key}
              className={lines.length > 1 ? "bright" : undefined}
            >
              <span aria-hidden="true" />
            </a>
          );
        })}
      </div>
      <figcaption>
        <span data-star-caption="">点一颗星，从一篇作品出发。</span>
        {paths.size < graph.stars.size && <span>图中选列 {paths.size} 篇，完整关联见下方。</span>}
      </figcaption>
    </figure>
  );
}

// All panels are ordinary hash destinations. They remain linkable even
// without JavaScript. Source documents, quotes and related views are distinct.
function Neighbours({ star }: { star: Star }) {
  const { href, ideas } = useLibrary();
  const graph = ideas();
  return (
    <section className="nearby" tabIndex={-1} id={star.key} aria-label={"从" + star.doc.title + "出发"}>
      <a href="#sky" className="sky-back">
        回到全景 ↑
      </a>
      <h2>
        <a href={href(star.doc.path)}>{star.doc.title}</a>
      </h2>
      <p>
        <Authors doc={star.doc} />　<DateLine doc={star.doc} />
      </p>
      <ol>
        {star.lines.map((row) => {
          const other = graph.stars.get(partner(row, star.doc.path))!;
          return (
            <li key={row.id}>
              <a className="partner" href={href(other.doc.path)}>
                {other.doc.title} →
              </a>
              <div>
                <a href={"#" + evidenceId(row)}>
                  {credit(row, star.doc.path)} · {row.kind === "inference" ? row.title : "对照原文"}
                </a>
                {other.lines.length > 1 && <a href={"#" + other.key}>再看 {other.lines.length - 1} 条</a>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Passage({ star, quote }: { star: Star; quote: string }) {
  const { href } = useLibrary();
  const doc = star.doc;
  return (
    <figure>
      <blockquote cite={href(doc.path)}>{quote}</blockquote>
      <figcaption>
        <a href={href(doc.path)}>{doc.title} ↗</a>
        <span>
          <Authors doc={doc} />　<DateLine doc={doc} />
        </span>
        {star.lines.length > 1 && (
          <a className="branch" href={"#" + star.key}>
            沿此文再读 {star.lines.length - 1} 条
          </a>
        )}
      </figcaption>
    </figure>
  );
}

function Thread({ row, open }: { row: Idea; open: boolean }) {
  const { stars } = useLibrary().ideas();
  const a = stars.get(row.from)!;
  const b = stars.get(row.to)!;
  return (
    <details className="thread" open={open}>
      <summary>
        <span>{credit(row, row.from)}</span>
        <strong>{row.kind === "inference" ? row.title : a.doc.title + " → " + b.doc.title}</strong>
      </summary>
      <div id={evidenceId(row)} tabIndex={-1} data-pair={row.id}>
        {row.kind === "inference" && <p>{row.reason}</p>}
        <Passage star={a} quote={row.source} />
        <Passage star={b} quote={row.target} />
        <a href={"#" + evidenceId(row)} className="permalink">
          本条固定链接
        </a>
      </div>
    </details>
  );
}

export function Ideas() {
  const { docs, href, ideas } = useLibrary();
  const graph = ideas();
  const isolated = docs.filter((doc) => isWriting(doc) && !graph.stars.has(doc.path)).sort(compareBlogDocs);
  return (
    <div className="ideas">
      <link rel="stylesheet" href={href("/brand/ideas.css")} />
      <header id="sky">
        <h1>思想星图</h1>
        <nav aria-label="图例">
          <span>AI 推断</span>
          <span>原文引用</span>
          <a href="#readings">文字版 ↓</a>
        </nav>
      </header>
      {graph.stars.size > 0 && <Chart />}
      {[...graph.stars.values()].map((star) => (
        <Neighbours key={star.key} star={star} />
      ))}
      <div id="readings">
        <h2>沿着问题读下去</h2>
        <p>AI 推断是一种读法。原文引用可以循着作者留下的链接核对。</p>
        <nav aria-label="选择一条线索">
          {graph.groups.map(({ theme }) => (
            <a key={theme} href={"#" + topicId(theme)}>
              {theme}
            </a>
          ))}
          {isolated.length > 0 && <a href="#unconnected">独立篇目</a>}
        </nav>
        {graph.groups.map(({ theme, lines }, i) => (
          <section key={theme} id={topicId(theme)} className="trail">
            <a href="#sky" className="sky-back">
              回到全景 ↑
            </a>
            <h2>{theme}</h2>
            {lines.map((row, j) => (
              <Thread row={row} key={row.id} open={!i && !j} />
            ))}
          </section>
        ))}
        {isolated.length > 0 && (
          <details id="unconnected">
            <summary>独立篇目 · {isolated.length} 篇</summary>
            <p>这些作品暂时没有足够的关联依据，仍可直接阅读。</p>
            <ul>
              {isolated.map((doc) => (
                <li key={doc.path}>
                  <a href={href(doc.path)}>{doc.title}</a>
                </li>
              ))}
            </ul>
          </details>
        )}
        <a className="sky-back" href="#sky">
          回到全景 ↑
        </a>
      </div>
    </div>
  );
}
