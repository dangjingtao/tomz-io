import { weeklyDisplayTitle } from "./features/weekly/weekly-utils";
import { useState, useEffect, useMemo } from "react";
import { FolioEntryList, folioStaticHref } from "@uichat-mira/folio";
import { ArrowRight, ArrowUpRight, Rss, Telescope, BookOpen, Feather } from "lucide-react";
import type { Doc } from "./content/publication";
import { authorProfiles } from "./content/author-profiles";
import { homeFocusSnapshot as focus } from "./content/home-focus.generated";
import { homeRecentSnapshot as recent } from "./content/home-recent.generated";
import { githubProfileUrl, homeIntro, siteDescription } from "./site.config";
import { Nebula } from "./features/home/Nebula";
import { homeEdition, publishedDay } from "./features/home/edition";

type Edition = ReturnType<typeof homeEdition>;
type Links = { base: string };
const recentSource = { ai: "最近一次摘要", fallback: "公开记录整理" };
const byline = (d: Doc) => d.author.map((id) => authorProfiles[id].name).join(" × ");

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
  const groups = [...new Set(posts.map((post) => post.group))];
  const entries = posts
    .filter((d) => !group || d.group === group)
    .slice(0, 6)
    .map((doc) => {
      const meta = doc.author.flatMap((id, i) => {
        const label = authorProfiles[id].name;
        const target = id === "tomz" ? "intro" : id === "mira" || id === "zhiwei" ? id : null;
        return [...(i ? [" × "] : []), target ? { label, href: "/about#about-" + target + "-title" } : label];
      });
      return {
        href: doc.path,
        title: doc.title,
        description: doc.description,
        date: publishedDay(doc),
        group: doc.group,
        meta: [...meta, "　·　" + doc.group],
      };
    });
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
            <button type="button" key={g} onClick={() => setGroup(g)} aria-pressed={group === g}>
              {g || "全部"}
            </button>
          ))}
        </div>
      )}
      <div aria-live="polite">
        <FolioEntryList entries={entries} headingLevel="h3" showNumbers={false} />
      </div>
    </section>
  );
}

function Magazine({ issue, picks, base }: Links & Pick<Edition, "issue" | "picks">) {
  const href = folioStaticHref(base, issue.path);
  const all = folioStaticHref(base, "/weekly");
  const cover =
    issue.cover && (issue.cover.startsWith("/") ? folioStaticHref(base, issue.cover, "asset") : issue.cover);
  return (
    <section className="mag" aria-label="见π 最新一期">
      <div className="mag-grid">
        {cover && (
          <a className="issue-jacket" href={href}>
            <img src={cover} width="600" height="800" loading="lazy" alt={issue.title} />
          </a>
        )}
        <div className="issue-text">
          <div className="imprint">
            <a href={all}>见π</a>
            <small>第 {issue.path.split("/").at(-1)} 期</small>
          </div>
          <h2>
            <a href={href}>{weeklyDisplayTitle(issue)}</a>
          </h2>
          <p>{issue.lead || issue.description}</p>
          <div className="credit">
            {byline(issue)}
            {issue.author.length > 1 ? "　合编" : ""}
          </div>
          <ol>
            {picks.map((d) => (
              <li key={d.path}>
                <a href={folioStaticHref(base, d.path)}>{d.title}</a>
                <span>{byline(d)}</span>
              </li>
            ))}
          </ol>
          <div className="issue-links">
            <a href={href}>
              阅读本期 <ArrowUpRight size={16} />
            </a>
            <a href={all}>
              历期杂志 <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
function Context({ base }: Links) {
  return (
    <>
      <div className="desk">
        <section className="now">
          <h2>
            近况 <small>Now</small>
          </h2>
          {recent.items.slice(0, 3).map((item) => {
            const inside = (
              <>
                <span>{item.kind}</span>
                <strong>{item.title}</strong>
                {item.href && <ArrowUpRight size={15} />}
                <p>{item.summary}</p>
              </>
            );
            return item.href ? (
              <a
                key={item.title}
                href={item.href.startsWith("/") ? folioStaticHref(base, item.href) : item.href}
              >
                {inside}
              </a>
            ) : (
              <div key={item.title}>{inside}</div>
            );
          })}
          <div className="asof">
            {recentSource[recent.generatedBy]} · {recent.generatedAt}
          </div>
        </section>
        <section className="questions">
          <h2>
            长期关注 <small>Questions</small>
          </h2>
          {focus.questions.map((q, i) => (
            <p key={q}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {q}
            </p>
          ))}
        </section>
      </div>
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
  const { posts, issue, book, picks } = useMemo(() => homeEdition(docs), [docs]);
  return (
    <main className="library-home">
      <Library posts={posts} book={book} base={base} ready={ready} />
      <div className="paper-frame">
        <Writing posts={posts} base={base} ready={ready} />
        {issue && <Magazine issue={issue} picks={picks} base={base} />}
        <Context base={base} />
      </div>
    </main>
  );
}
