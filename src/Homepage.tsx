import { weeklyDisplayTitle, weeklyIssueNumber } from "./features/weekly/weekly-utils";
import { useState, useEffect, useMemo, useRef } from "react";
import { FolioEntryList, folioStaticHref } from "@uichat-mira/folio";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  Rss,
  Telescope,
  BookOpen,
  Feather,
} from "lucide-react";
import type { Doc } from "./content/publication";
import { homeFocusSnapshot as focus } from "./content/home-focus.generated";
import { githubProfileUrl, homeIntro, siteDescription } from "./site.config";
import { Nebula } from "./features/home/Nebula";
import { categoryQuery, writingEntry, publishedDay } from "./features/blog/writing";
import { homeEdition } from "./features/home/edition";

type Edition = ReturnType<typeof homeEdition>;
type Links = { base: string };

// Fine contours sit behind the tree like the engraved horizon of a bookplate.
function Horizon() {
  return (
    <svg className="horizon" viewBox="0 0 1440 250" fill="none" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 19 }, (_, i) => {
        const path = Array.from({ length: 181 }, (_, k) => {
          const x = k * 8;
          const edge = Math.pow(Math.abs(k - 90) / 90, 0.85);
          const peak =
            (Math.sin(x * 0.014 + i * 0.052) +
              0.5 * Math.cos(x * 0.027 + i * 0.12) +
              0.17 * Math.sin(x * 0.071 + i * 0.18) +
              0.06 * Math.cos(x * 0.24 + i * 0.33)) *
            19;
          const y = 154 + i * 3.6 - edge * (91 + peak - i * 3.2) + Math.sin(x * 0.01 + i * 0.1) * 3;
          return (k ? "L" : "M") + x + " " + y.toFixed(1);
        }).join("");
        return <path d={path} key={i} />;
      })}
    </svg>
  );
}

function Library({ posts, base, book, ready }: Links & Pick<Edition, "posts" | "book"> & { ready: boolean }) {
  const opening = posts.find((d) => d.path === "/blogs/shared-thinking/matter-awakens");
  const letter = posts.find((d) => d.path === "/blogs/mira-letters/cyber-workers-international-roadshow");
  return (
    <header className="atlas">
      <div className="exlibris">
        <span>Ex Libris</span>
        <b aria-hidden="true">✦</b>
        <span>私人图书馆</span>
      </div>
      <h1>Tomz Dang</h1>
      <p className="voice">
        技术给我创造的自由。
        <br />
        而我创造的东西，也在塑造我。
      </p>
      <div className="land">
        <Horizon />
        <Nebula posts={posts} base={base} ready={ready} />
        <nav className="paths" aria-label="选读">
          {opening && (
            <a href={folioStaticHref(base, opening.path)}>
              <small>01　{opening.group}</small>
              {opening.title}
            </a>
          )}
          <a href={folioStaticHref(base, book ? "/books/qishu" : "/books")}>
            <small>02　书架</small>
            {book ? "气数" : "浏览藏书"}
          </a>
          {letter && (
            <a href={folioStaticHref(base, letter.path)}>
              <small>03　{letter.group}</small>
              {letter.title}
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}

function Writing({ posts, base, ready }: Links & Pick<Edition, "posts"> & { ready: boolean }) {
  const [group, setGroup] = useState("");
  const list = useRef<HTMLDivElement>(null);
  function select(name: string) {
    const articles = list.current;
    if (articles && window.matchMedia("(max-width: 780px)").matches) {
      const offset = parseFloat(getComputedStyle(articles).scrollMarginTop);
      if (articles.getBoundingClientRect().top < offset) articles.scrollIntoView({ behavior: "instant" });
    }
    setGroup(name);
  }
  const groups = [...new Set(posts.map((post) => post.group))];
  const entries = posts
    .filter((d) => !group || d.group === group)
    .slice(0, 6)
    .map((doc) => writingEntry(doc, categoryQuery(group)));
  return (
    <section className="writing" id="writing">
      <div className="section-title">
        <h2>最近写了</h2>
        <small>Latest writing</small>
        <a href={folioStaticHref(base, "/blogs")}>
          全部文章 <ArrowRight size={15} />
        </a>
      </div>
      {ready && (
        <div className="filters" role="group" aria-label="按栏目浏览">
          {["", ...groups].map((g) => (
            <button type="button" key={g} onClick={() => select(g)} aria-pressed={group === g}>
              {g || "全部"}
            </button>
          ))}
        </div>
      )}
      <div ref={list} className="writing-entries" aria-live="polite">
        <FolioEntryList entries={entries} headingLevel="h3" showNumbers={false} />
      </div>
    </section>
  );
}

function Moment({ moment, base }: Links & Pick<Edition, "moment">) {
  if (!moment) return null;
  const { post, quote, src, alt } = moment;
  const day = publishedDay(post);
  return (
    <section id="now" className="moment" aria-labelledby="moment-label">
      <div className="section-title">
        <h2 id="moment-label">近况</h2>
        <small>Now</small>
        <time dateTime={day}>{day.replaceAll("-", " · ")}</time>
      </div>
      <a href={folioStaticHref(base, post.path)} className="moment-story">
        <img src={folioStaticHref(base, src, "asset")} alt={alt} loading="lazy" />
        <div>
          <blockquote>{quote}</blockquote>
          <span>
            {post.title} <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        </div>
      </a>
    </section>
  );
}

function Magazine({ issues, base, ready }: Links & Pick<Edition, "issues"> & { ready: boolean }) {
  const rail = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    const row = rail.current;
    if (!row) return;
    function syncEdges() {
      if (!row) return;
      setAtStart(row.scrollLeft <= 1);
      setAtEnd(row.scrollWidth - row.clientWidth - row.scrollLeft <= 1);
    }
    const resize = new ResizeObserver(syncEdges);
    resize.observe(row);
    row.addEventListener("scroll", syncEdges);
    return () => {
      resize.disconnect();
      row.removeEventListener("scroll", syncEdges);
    };
  }, [issues.length]);
  function step(direction: number) {
    const row = rail.current;
    if (!row) return;
    row.scrollBy({ left: direction * row.clientWidth * 0.86 });
  }
  if (!issues.length) return null;
  return (
    <section id="weekly" className="mag" aria-labelledby="mag-label">
      <div className="section-title">
        <h2 id="mag-label">见π</h2>
        <small>Weekly</small>
        <a href={folioStaticHref(base, "/weekly")}>
          查看历期 <ArrowUpRight size={15} />
        </a>
      </div>
      <div ref={rail} className="issue-shelf" aria-label="见π 历期封面" role="group">
        {issues.map((issue) => {
          const title = weeklyDisplayTitle(issue);
          const number = String(weeklyIssueNumber(issue)).padStart(3, "0");
          return (
            <a key={issue.path} href={folioStaticHref(base, issue.path)}>
              <div className="issue-jacket">
                {issue.cover ? (
                  <img
                    src={folioStaticHref(base, issue.cover, "asset")}
                    alt=""
                    loading="lazy"
                    width="600"
                    height="800"
                  />
                ) : (
                  <span>见π · {number}</span>
                )}
              </div>
              <small>第 {number} 期</small>
              <span>{title}</span>
            </a>
          );
        })}
      </div>
      {ready && issues.length > 1 && (
        <div className="shelf-controls">
          <button type="button" disabled={atStart} aria-label="查看较新各期" onClick={() => step(-1)}>
            <ChevronLeft size={18} />
          </button>
          <button type="button" disabled={atEnd} aria-label="查看更早各期" onClick={() => step(1)}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}

function Context({ base }: Links) {
  return (
    <>
      <section id="focus" className="questions" aria-labelledby="focus-label">
        <div className="section-title">
          <h2 id="focus-label">长期关注</h2>
          <small>Focus</small>
        </div>
        <p>一些我会反复回到、并愿意长期追问的问题。</p>
        <ol>
          {focus.questions.map((q, i) => (
            <li key={q}>
              <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              {q}
            </li>
          ))}
        </ol>
      </section>
      <p className="colophon">
        {homeIntro}{" "}
        <a href={githubProfileUrl}>
          GitHub <ArrowUpRight size={14} />
        </a>
      </p>
      <nav className="end-links" aria-label="继续探索">
        <a href={folioStaticHref(base, "/books")}>
          <BookOpen />
          书架
        </a>
        <a href={folioStaticHref(base, "/projects")}>
          <Telescope />
          项目
        </a>
        <a href={folioStaticHref(base, "/works")}>
          <Feather />
          作品
        </a>
        <a href={folioStaticHref(base, "/rss.xml", "asset")}>
          <Rss />
          RSS
        </a>
        <a href={folioStaticHref(base, "/feed.json", "asset")}>JSON Feed</a>
      </nav>
    </>
  );
}

export default function Homepage({ docs, base }: Links & { docs: Doc[] }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    document.querySelector('meta[name="description"]')?.setAttribute("content", siteDescription);
    setReady(true);
  }, []);
  const { posts, issues, book, moment } = useMemo(() => homeEdition(docs), [docs]);
  return (
    <main className="library-home">
      <Library posts={posts} book={book} base={base} ready={ready} />
      <div className="paper-frame">
        <Writing posts={posts} base={base} ready={ready} />
        <Moment moment={moment} base={base} />
        <Magazine issues={issues} base={base} ready={ready} />
        <Context base={base} />
      </div>
    </main>
  );
}
