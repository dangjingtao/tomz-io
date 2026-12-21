import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { FolioEntryList, type FolioEntryListProps } from "@uichat-mira/folio";
import type { Doc } from "../../content/publication";
import { publishedDay } from "../blog/writing";
import { resolveCoverSource } from "../article/article-cover";
import { issueContents, issueNumber, weeklyDisplayTitle, weeklyIssueIndexDocs } from "./weekly-utils";

export function Jacket({ issue, base, alt }: { issue: Doc; base: string; alt?: string }) {
  const cover = resolveCoverSource(issue, base);
  return cover ? (
    <img
      className="journal-jacket"
      src={cover}
      alt={alt || "《见π》" + issueNumber(issue) + " 期封面"}
      fetchPriority="high"
    />
  ) : null;
}

export function IssueDate({ issue }: { issue: Doc }) {
  const date = publishedDay(issue);
  return date ? <time dateTime={date}>{date.replaceAll("-", " · ")}</time> : null;
}

export function WeeklyListPage({
  docs,
  base,
  staticList,
}: {
  docs: Doc[];
  base: string;
  staticList?: (props: FolioEntryListProps) => ReactNode;
}) {
  const [latest, ...issues] = weeklyIssueIndexDocs(docs);
  if (!latest) return null;
  const { stories, jacketAlt } = issueContents(latest, docs);
  const years = new Map<string, Doc[]>();
  for (const issue of issues) {
    const year = publishedDay(issue).slice(0, 4);
    const group = years.get(year);
    if (group) group.push(issue);
    else years.set(year, [issue]);
  }
  return (
    <main className="writing-page journal-archive">
      <header className="journal-mast">
        <h1>见π</h1>
        <div>
          <p>见π，取意于「见几」。</p>
          <p>几者，动之微。</p>
        </div>
      </header>
      <section className="journal-latest" aria-labelledby="latest-title">
        <Link className="journal-front" to={latest.path}>
          <Jacket issue={latest} base={base} alt={jacketAlt} />
        </Link>
        <div className="journal-feature">
          <div className="journal-imprint">
            <span>最新一期</span>
            <span>NO. {issueNumber(latest)}</span>
            <IssueDate issue={latest} />
          </div>
          <h2 id="latest-title">
            <Link to={latest.path}>{weeklyDisplayTitle(latest)}</Link>
          </h2>
          {latest.description && <p>{latest.description}</p>}
          <div className="journal-open">
            <Link to={latest.path}>
              阅读本期 <ArrowRight size={18} aria-hidden="true" />
            </Link>
            {stories.length > 0 && <span>{stories.length} 篇文章</span>}
          </div>
        </div>
      </section>
      {issues.length > 0 && (
        <section className="journal-collection" aria-labelledby="back-title">
          <div className="journal-heading">
            <h2 id="back-title">过往各期</h2>
            <span aria-hidden="true">Archive</span>
          </div>
          {[...years].map(([year, items]) => {
            const props: FolioEntryListProps = {
              entries: items.map((issue) => ({
                title: weeklyDisplayTitle(issue),
                href: issue.path,
                cover: issue.cover,
                coverAlt: "《见π》" + issueNumber(issue) + " 期封面",
                date: publishedDay(issue),
                meta: "第 " + issueNumber(issue) + " 期",
              })),
              variant: "shelf",
              headingLevel: "h3",
              showNumbers: false,
            };
            return (
              <div className="journal-year" key={year} aria-label={year || undefined}>
                {years.size > 1 && year && <p>{year}</p>}
                {staticList ? staticList(props) : <FolioEntryList {...props} />}
              </div>
            );
          })}
        </section>
      )}
      <footer className="journal-note">
        <h2>关于见π</h2>
        <p>
          很多真正重要的变化，在成为趋势以前，只是一些尚未连成线的细微信号。我们每周从技术、产品、开源、商业、研究、历史与生活里，留下那些已经开始发生，却还没有完全显形的东西。
        </p>
      </footer>
    </main>
  );
}

export function IssueNavigation({ previous, next }: { previous?: Doc; next?: Doc }) {
  return (
    <nav className="journal-turn" aria-label="相邻期刊">
      {previous ? (
        <Link to={previous.path}>
          <span>上一期 · {issueNumber(previous)}</span>
          <strong>{weeklyDisplayTitle(previous)}</strong>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link to={next.path}>
          <span>下一期 · {issueNumber(next)}</span>
          <strong>{weeklyDisplayTitle(next)}</strong>
        </Link>
      ) : (
        <Link to="/weekly">
          <span>见π</span>
          <strong>
            查看历期 <ArrowUpRight aria-hidden="true" size={15} />
          </strong>
        </Link>
      )}
    </nav>
  );
}
