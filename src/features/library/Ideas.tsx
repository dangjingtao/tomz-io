import { useEffect, useState, type CSSProperties } from "react";
import { decodedPathname } from "../../utils/decode";
import { Link, useLocation } from "react-router-dom";
import { ideaThemes, type Idea } from "../../content/idea-evidence";
import { stars, type Library } from "../../content/library";
import chart from "../../content/sky.generated.json";
import { CoverPage } from "./Channels";
import { publishedDay } from "../blog/writing";

type Position = Record<string, { x: number; y: number }>;
const wide: Position = chart.desktop,
  compact: Position = chart.mobile;
const lines = chart.current as Idea[];
const visible = lines.filter((row) => chart.visible.includes(row.id));
const positions = (key: string) =>
  ({
    "--x": wide[key].x + "%",
    "--y": wide[key].y + "%",
    "--mx": compact[key].x + "%",
    "--my": compact[key].y + "%",
  }) as CSSProperties;
function Chart({ index }: { index: Library }) {
  const [selected, select] = useState("");
  const draw = (points: Position) =>
    visible.map(({ id, from, to, kind }) => {
      const a = points[from],
        b = points[to];
      return (
        <line
          key={id}
          className={kind}
          data-lit={selected === from || selected === to}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          vectorEffect="non-scaling-stroke"
        />
      );
    });
  const linked = new Set(stars[selected]?.links.map((l) => l.to));
  return (
    <figure className="sky-chart" id="sky" onMouseLeave={() => select("")}>
      <div className="sky-plane">
        <svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">
          <g>{draw(wide)}</g>
          <g>{draw(compact)}</g>
        </svg>
        {ideaThemes
          .filter((t) => wide[t])
          .map((t) => (
            <a key={t} className="sky-label" style={positions(t)} href={"#thread-" + t}>
              {t}
            </a>
          ))}
        {Object.keys(stars)
          .filter((path) => wide[path])
          .map((path) => (
            <a
              key={path}
              style={positions(path)}
              data-star={stars[path].key}
              data-lit={selected === path || linked.has(path)}
              aria-label={index.byPath.get(path)!.title}
              onFocus={() => select(path)}
              onBlur={() => select("")}
              onMouseEnter={() => select(path)}
              href={"#" + stars[path].key}
            >
              <span />
            </a>
          ))}
      </div>
      <figcaption>
        {selected ? index.byPath.get(selected)?.title : "点星阅读　·　实线为原文引用，虚线为 AI 推断"}
      </figcaption>
    </figure>
  );
}
export default function Ideas({ index }: { index: Library }) {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(decodedPathname(hash.slice(1)))?.scrollIntoView();
  }, [hash]);
  function passage(path: string, quote: string) {
    const doc = index.byPath.get(path)!;
    return (
      <figure>
        <blockquote>{quote}</blockquote>
        <figcaption>
          <Link to={path}>{doc.title} ↗</Link>
          <small>{publishedDay(doc)}</small>
        </figcaption>
      </figure>
    );
  }
  return (
    <CoverPage title="思想星图" label="Constellations" aside={<Link to="/archive">年月与主题 ↗</Link>}>
      <Chart index={index} />
      <nav className="sky-index">
        {ideaThemes
          .filter((t) => wide[t])
          .map((t) => (
            <a key={t} href={"#thread-" + t}>
              {t}
            </a>
          ))}
      </nav>
      {Object.entries(stars).map(([path, star]) => (
        <section key={path} id={star.key} className="neighbours" data-current={hash === "#" + star.key}>
          <small>从这篇出发　/　{star.links.length} 条关联</small>
          <h2>
            <Link to={path}>{index.byPath.get(path)!.title} ↗</Link>
          </h2>
          {star.links.map(({ id, to, kind }) => (
            <p key={id}>
              <Link to={to}>{index.byPath.get(to)!.title} ↗</Link>
              <a href={"#read-" + id}>{kind === "citation" ? "原文引用" : "AI 推断"} · 对照原文 ↓</a>
            </p>
          ))}
          <a href="#sky">回到星图 ↑</a>
        </section>
      ))}
      {ideaThemes.map((theme) => {
        const rows = lines.filter((r) => r.theme === theme);
        if (!rows.length) return null;
        return (
          <section className="thread-group" key={theme} id={"thread-" + theme}>
            <h2>
              {theme} <small>{rows.length}</small>
            </h2>
            {rows.map((row) => (
              <article key={row.id} id={"read-" + row.id} data-current={hash === "#read-" + row.id}>
                <small>{row.kind === "citation" ? "原文引用" : "AI 推断"}</small>
                {row.kind === "inference" && (
                  <>
                    <h3>{row.title}</h3>
                    <p>{row.reason}</p>
                  </>
                )}
                <div className="parallel">
                  {passage(row.from, row.source)}
                  {passage(row.to, row.target)}
                </div>
                <nav>
                  <a href={"#" + stars[row.from].key}>从前一篇出发</a>
                  <a href="#sky">回到星图 ↑</a>
                  <a href={"#" + stars[row.to].key}>从后一篇出发</a>
                </nav>
              </article>
            ))}
          </section>
        );
      })}
    </CoverPage>
  );
}
