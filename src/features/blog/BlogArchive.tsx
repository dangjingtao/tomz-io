import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { FolioEntryList, type FolioEntryListProps } from "@uichat-mira/folio";
import type { Doc } from "../../content/publication";
import { archive, categoryQuery, writingEntry } from "./writing";

// An engraved version of the old blog's orbital mark, in the inks of the homepage.
function Orbit() {
  return (
    <svg className="writing-orbit" viewBox="0 0 368 184" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="writing-sun">
          <stop stopColor="currentColor" stopOpacity=".19" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <path
          id="writing-star"
          d="M0 -15 Q1 -1 10 0 Q1 1 0 15 Q-1 1 -10 0 Q-1 -1 0 -15"
          fill="currentColor"
        />
      </defs>
      <ellipse cx="191" cy="94" rx="170" ry="84" fill="url(#writing-sun)" />
      <g stroke="currentColor" strokeWidth=".7" transform="translate(191 94)">
        {Array.from({ length: 11 }, (_, i) => (
          <ellipse
            key={i}
            rx={163 - i * 6}
            ry={31 + i * 3}
            transform={"rotate(" + (-18 + i * 3.6) + ")"}
            opacity={i % 5 === 0 ? 0.62 : 0.24}
            strokeDasharray={i % 5 === 0 ? "2 3" : undefined}
          />
        ))}
        <circle r="78" strokeDasharray="1 4" opacity=".5" />
        <circle r="66" opacity=".2" />
      </g>
      <use href="#writing-star" transform="translate(191 94) scale(1.45)" />
      <use href="#writing-star" transform="translate(287 42) scale(.67)" />
      <use href="#writing-star" transform="translate(84 135) scale(.56)" />
      <g fill="currentColor">
        {Array.from({ length: 95 }, (_, i) => {
          const t = i * 2.39996,
            r = Math.sqrt((i * 0.754877) % 1);
          return (
            <circle
              key={i}
              cx={191 + 163 * r * Math.cos(t)}
              cy={94 + 72 * r * Math.sin(t) - 24 * r * Math.cos(t)}
              r={i % 17 === 0 ? 2 : i % 4 === 0 ? 1 : 0.55}
              opacity={i % 3 === 0 ? 0.85 : 0.44}
            />
          );
        })}
      </g>
    </svg>
  );
}

type Props = {
  docs: Doc[];
  requested?: string | null;
  staticList?: (props: FolioEntryListProps) => ReactNode;
};

export function BlogArchive({ docs, requested = null, staticList }: Props) {
  const { posts, category, groups, months, search } = archive(docs, requested);
  const sections = Array.from(months, ([month, docs]) => {
    const [year, number] = month.split("-");
    return { month, year, number, docs, id: "month-" + (month || "undated") };
  });
  return (
    <div className="writing-archive">
      <header className="writing-head">
        <div>
          <div className="writing-kicker" lang="en">
            Writing
          </div>
          <h1>博客</h1>
          <p>关于产品、工程，以及人与 AI 的一些记录。</p>
          <nav className="discovery"><Link to="/archive">年月与主题 →</Link><Link to="/ideas">思想星图 ↗</Link></nav>
        </div>
        <Orbit />
      </header>
      <div className="writing-filters">
        {staticList ? (
          <span>全部文章</span>
        ) : (
          <nav aria-label="博客栏目">
            {["", ...groups].map((name) => (
              <Link
                key={name}
                to={"/blogs" + categoryQuery(name)}
                aria-current={name === category ? "page" : undefined}
              >
                {name || "全部"}
              </Link>
            ))}
          </nav>
        )}
        <details
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary aria-label={"按月浏览，共" + posts.length + "篇"}>
            按月
            <ChevronDown size={14} />
          </summary>
          <nav aria-label="月份">
            {sections.map((s) => (
              <a
                key={s.id}
                href={"#" + s.id}
                onClick={(e) => {
                  e.currentTarget.closest("details")!.open = false;
                }}
              >
                {s.month ? s.year + " 年 " + Number(s.number) + " 月" : "未注明日期"}{" "}
                <span>{s.docs.length}</span>
              </a>
            ))}
          </nav>
        </details>
      </div>
      {sections.map(({ month, year, number, docs, id }) => {
        const props: FolioEntryListProps = {
          entries: docs.map((doc) => writingEntry(doc, search)),
          headingLevel: "h3",
          showNumbers: false,
        };
        return (
          <section key={id} className="writing-month" id={id} aria-labelledby={id + "-label"}>
            <h2 id={id + "-label"}>
              {month ? (
                <>
                  <span>{year}</span>
                  <b>{number}</b> 月
                </>
              ) : (
                "未注明日期"
              )}
            </h2>
            {staticList ? staticList(props) : <FolioEntryList {...props} />}
          </section>
        );
      })}
    </div>
  );
}
