import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BookOpen, List, Shuffle, Undo2, X } from "lucide-react";
import { type Idea } from "../../content/idea-evidence";
import { stars, type Library } from "../../content/library";
import chart from "../../content/sky.generated.json";
import { StarField } from "./StarField";
import { starLabel, reading } from "./idea-copy";
import { orbit, companion, type OrbitState, type View } from "./orbit";
import { publishedDay } from "../blog/writing";

const rows = chart.current as Idea[];
const map = orbit(rows, stars);
const label = (index: Library, path: string) => starLabel(path, index.byPath.get(path)!.title);
const kind = (row: Idea) => (row.kind === "inference" ? "AI 推断" : "原文引用");
type Props = { index: Library };

function pair(view: View) {
  const { row, center } = view;
  return row.kind === "citation" ? [row.from, row.to] : [center, companion(view)];
}

function Passages({ index, view }: Props & { view: View }) {
  const { row } = view;
  const order = pair(view);
  return (
    <div className="parallel">
      {order.map((path) => {
        const doc = index.byPath.get(path)!;
        return (
          <figure key={path}>
            <figcaption>
              <Link to={path}>{doc.title} ↗</Link>
              <time>{publishedDay(doc)}</time>
            </figcaption>
            <blockquote>{path === row.from ? row.source : row.target}</blockquote>
          </figure>
        );
      })}
    </div>
  );
}

function Questions({ index, view, choose }: Props & { view: View; choose: (next: View) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [theme, setTheme] = useState(view.row.theme);
  const group = map.groups.find((g) => g.theme === theme)!;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setTheme(view.row.theme);
          ref.current?.showModal();
        }}
      >
        <List />
        全部问题 <span>{rows.length}</span>
      </button>
      <dialog
        ref={ref}
        className="orbit-index"
        aria-labelledby="orbit-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) ref.current?.close();
        }}
      >
        <div>
          <header>
            <h2 id="orbit-title">全部问题</h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label="关闭">
              <X />
            </button>
          </header>
          <nav aria-label="按主题浏览">
            {map.groups.map((g) => (
              <button
                type="button"
                key={g.theme}
                aria-pressed={theme === g.theme}
                onClick={() => setTheme(g.theme)}
              >
                {g.theme}
              </button>
            ))}
          </nav>
          <ol key={theme}>
            {group.rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  aria-current={row.id === view.row.id ? true : undefined}
                  onClick={() => {
                    ref.current?.close();
                    if (row.id !== view.row.id) choose(map.start(row));
                  }}
                >
                  {reading(row).title}
                  <small>
                    {label(index, row.from)} {row.kind === "citation" ? "→" : "×"} {label(index, row.to)}
                  </small>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </dialog>
    </>
  );
}

// Folio renders every permalink as ordinary text links when scripts are unavailable.
// The browser mounts just the current reading, so a tap never jumps into a long list.
function TextAtlas({ index }: Props) {
  return (
    <div className="orbit-text">
      {Object.entries(stars).map(([path, star]) => (
        <section className="orbit-neighbours" key={path} id={star.key}>
          <h2>
            <Link to={path}>{index.byPath.get(path)!.title} ↗</Link>
          </h2>
          {star.links.map(({ id }) => (
            <a key={id} href={"#read-" + id}>
              {reading(map.byId.get(id)!).title}
            </a>
          ))}
          <a href="#sky">回到星图 ↑</a>
        </section>
      ))}
      <nav id="questions">
        {map.groups.map(({ theme }) => (
          <a key={theme} href={"#thread-" + theme}>
            {theme}
          </a>
        ))}
      </nav>
      {map.groups.map(({ theme, rows }) => (
        <section key={theme} id={"thread-" + theme}>
          <h2>{theme}</h2>
          {rows.map((row) => (
            <article key={row.id} id={"read-" + row.id}>
              <h3>
                <a href={"#read-" + row.id}>{reading(row).title}</a>
              </h3>
              <div>
                <small>{kind(row)}</small>
                <p>{reading(row).reason}</p>
                <Passages index={index} view={map.start(row)} />
                <nav>
                  <a href={"#" + stars[row.from].key}>从前一篇出发</a>
                  <a href="#sky">回到星图 ↑</a>
                  <a href={"#" + stars[row.to].key}>从后一篇出发</a>
                </nav>
              </div>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}

export default function Ideas({ index }: Props) {
  const location = useLocation(),
    navigate = useNavigate();
  const state = location.state as OrbitState | null;
  const view = map.resolve(location.hash, state);
  const drag = useRef<number | null>(null);
  const layout = useRef<HTMLDivElement>(null);
  function endDrag() {
    drag.current = null;
    layout.current?.removeAttribute("data-pulling");
    layout.current?.style.removeProperty("--pull");
  }
  const interactive = typeof window !== "undefined";
  if (!view)
    return (
      <main className="writing-page orbit">
        <h1>思想星图</h1>
        <Link to="/archive">年月与主题 ↗</Link>
      </main>
    );
  const { row, center, open } = view;
  const peer = companion(view);
  const next = map.move(view);
  const cta =
    next.kind === "pivot"
      ? "从「" + label(index, peer) + "」出发"
      : next.kind === "sibling"
        ? "看另一条关联"
        : next.kind === "theme"
          ? "同主题下一问"
          : "下一个问题";
  const { title, reason } = reading(row);
  const order = pair(view);
  function show(next: View, replace = false) {
    const memory: OrbitState = { pivot: next.center, open: next.open, stepped: !replace || !!state?.stepped };
    navigate({ hash: "#read-" + next.row.id }, { state: memory, replace });
  }
  function expand(value: boolean) {
    if (open !== value) show({ center, row, open: value }, true);
  }
  function pick(id: string) {
    if (id === row.id) expand(!open);
    else show(map.start(map.byId.get(id)!, center));
  }
  return (
    <main className="writing-page orbit" data-open={open}>
      <header className="orbit-bar" id="sky">
        <h1>思想星图</h1>
        <nav aria-label="星图导航">
          {interactive && state?.stepped && (
            <button type="button" onClick={() => navigate(-1)}>
              <Undo2 />
              上一步
            </button>
          )}
          {interactive ? (
            rows.length > 1 && (
              <button type="button" onClick={() => show(map.shuffle(row))}>
                <Shuffle />
                换个问题
              </button>
            )
          ) : (
            <a href="#questions">全部问题</a>
          )}
        </nav>
      </header>
      <div className="orbit-layout" ref={layout}>
        <StarField index={index} view={view} pick={interactive ? pick : undefined} />
        <article className="orbit-sheet" data-reading={row.id}>
          {interactive && (
            <div
              className="orbit-handle"
              aria-hidden="true"
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                drag.current = e.clientY;
                layout.current?.setAttribute("data-pulling", "");
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (e.isPrimary && drag.current !== null)
                  layout.current?.style.setProperty("--pull", e.clientY - drag.current + "px");
              }}
              onPointerUp={(e) => {
                if (!e.isPrimary || drag.current === null) return;
                const dy = e.clientY - drag.current;
                endDrag();
                expand(Math.abs(dy) > 14 ? dy < 0 : !open);
              }}
              onPointerCancel={endDrag}
            />
          )}
          <div className="orbit-reading" aria-live="polite" aria-atomic="true">
            <div key={row.id + (open ? "-open" : "")}>
              <div className="orbit-meta">
                <span>
                  <Link to={order[0]}>{label(index, order[0])}</Link> {row.kind === "citation" ? "→" : "×"}{" "}
                  <Link to={order[1]}>{label(index, order[1])}</Link>
                </span>
                <span>
                  {next.kind === "theme" && row.theme + " · "}
                  {kind(row)}
                </span>
              </div>
              <h2>{title}</h2>
              {open ? <Passages index={index} view={view} /> : <p>{reason}</p>}
            </div>
          </div>
          <div className="orbit-actions">
            {interactive ? (
              <>
                <button type="button" onClick={() => expand(!open)} aria-expanded={open}>
                  <BookOpen />
                  {open ? "看关联" : "对读原句"}
                </button>
                {rows.length > 1 && (
                  <button className="orbit-follow" type="button" onClick={() => show(next.view)}>
                    {cta}
                    <ArrowRight />
                  </button>
                )}
              </>
            ) : (
              <a href={"#read-" + row.id}>对读原句 ↓</a>
            )}
          </div>
        </article>
      </div>
      <nav className="orbit-tools" aria-label="更多阅读">
        {interactive ? (
          <Questions index={index} view={view} choose={show} />
        ) : (
          <a href="#questions">全部问题</a>
        )}
        <Link to="/archive">
          年月与主题
          <ArrowUpRight />
        </Link>
      </nav>
      {!interactive && <TextAtlas index={index} />}
    </main>
  );
}
