import type { Doc } from "../content/publication";
import { siteDate } from "../content/content-time";
import { timeArchive } from "../content/archive";
import { Authors, useLibrary } from "./Site";

function ExploreHead({ title, children }: { title: string; children?: React.ReactNode }) {
  const { href } = useLibrary();
  return (
    <header className="collection-head explore-head">
      <h1>{title}</h1>
      <nav aria-label="探索图书馆">
        {[
          ["搜索", "/search/"],
          ["时间归档", "/archive"],
          ["主题索引", "/topics"],
          ["思想星图", "/ideas/"],
        ].map(
          ([name, path]) =>
            name !== title && (
              <a key={name} href={href(path)}>
                {name} <span aria-hidden="true">→</span>
              </a>
            ),
        )}
      </nav>
      {children}
    </header>
  );
}

function ReadingLinks({ entries, short = false }: { entries: Doc[]; short?: boolean }) {
  const { href } = useLibrary();
  return (
    <ol className="reading-links">
      {entries.map((doc) => {
        const date = siteDate(doc.publishedAt);
        return (
          <li key={doc.path}>
            {date && (
              <time dateTime={doc.publishedAt}>{short ? date.slice(8, 10) : date.replaceAll("-", ".")}</time>
            )}
            <a href={href(doc.path)}>{doc.title}</a>
            {short && <Authors doc={doc} />}
          </li>
        );
      })}
    </ol>
  );
}

export function Archive() {
  const { docs } = useLibrary();
  const years = timeArchive(docs);
  return (
    <>
      <ExploreHead title="时间归档">
        <nav aria-label="按年月跳转" className="calendar">
          {years.map(({ year, months }) => (
            <div key={year}>
              <a href={"#year-" + year}>{year}</a>
              {months.map(({ month }) => (
                <a key={month} href={`#month-${year}-${month}`}>
                  {Number(month) ? Number(month) + " 月" : month}
                </a>
              ))}
            </div>
          ))}
        </nav>
      </ExploreHead>
      {years.map(({ year, months }) => (
        <section key={year} className="archive-year">
          <h2 id={"year-" + year}>{year}</h2>
          {months.map(({ month, entries }) => (
            <section key={month} className="archive-month">
              <h3 id={`month-${year}-${month}`}>{Number(month) ? Number(month) + " 月" : month}</h3>
              <ReadingLinks entries={entries} short />
              <a className="back-index" href="#main">
                回到年月 ↑
              </a>
            </section>
          ))}
        </section>
      ))}
    </>
  );
}

export function Topics() {
  const { topics } = useLibrary();
  const entries = [...topics.values()].sort(
    (a, b) => b.docs.length - a.docs.length || a.title.localeCompare(b.title, "zh-CN"),
  );
  return (
    <>
      <ExploreHead title="主题索引" />
      <section className="topic-index" aria-label="按收录篇数排序">
        {entries.map((topic) => (
          <details key={topic.id} className="topic-row">
            <summary id={"topic-" + topic.slug}>
              <span>{topic.title}</span> <small>{topic.docs.length} 篇</small>
            </summary>
            <ReadingLinks entries={topic.docs} />
          </details>
        ))}
      </section>
    </>
  );
}

export function SearchIndex() {
  const { topics, href } = useLibrary();
  const picks = [...topics.values()].sort((a, b) => b.docs.length - a.docs.length).slice(0, 8);
  return (
    <>
      <ExploreHead title="搜索">
        <form hidden role="search" data-search="" action={href("/search/")}>
          <label htmlFor="library-query">查找标题、作者、主题或正文</label>
          <div className="query-row">
            <input
              id="library-query"
              name="q"
              type="search"
              autoComplete="off"
              maxLength={120}
              enterKeyHint="search"
              aria-controls="search-results"
            />
            <button type="submit">搜索</button>
          </div>
          <p role="status" aria-live="polite"></p>
        </form>
        <noscript>
          <p>关闭脚本时，仍可从年月或主题进入文章。</p>
        </noscript>
      </ExploreHead>
      <ol id="search-results" aria-label="搜索结果" />
      <button hidden data-more-results="" type="button">
        更多结果 ↓
      </button>
      <section className="browse-topics" data-search-suggestions="">
        <h2>从主题开始</h2>
        <nav>
          {picks.map((topic) => (
            <a href={href("/topics#topic-" + topic.slug)} key={topic.id}>
              {topic.title} <small>{topic.docs.length}</small>
            </a>
          ))}
        </nav>
      </section>
    </>
  );
}
