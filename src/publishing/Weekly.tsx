import { dimensions } from "./images";
import type { Doc } from "../content/publication";
import { weeklyDisplayTitle, weeklyIssueNumber } from "../features/weekly/weekly-utils";
import { weeklyMastheadStatement } from "../features/weekly/weekly-copy";
import { Authors, DateLine, Heading, useLibrary } from "./Site";

export function Magazine({ archive = false }: { archive?: boolean }) {
  const { issues, href, contents } = useLibrary();
  const latest = issues[0];
  if (!latest) return null;
  const number = String(weeklyIssueNumber(latest)).padStart(3, "0");
  return (
    <section className="magazine" data-issue={weeklyIssueNumber(latest)}>
      {archive ? <Heading title="最新一期" /> : <Heading title="见π" more="历期杂志" to="/weekly" />}
      <article>
        {latest.cover && (
          <a className="cover" href={href(latest.path)}>
            <img
              loading="lazy"
              {...dimensions(latest.cover)}
              src={href(latest.cover)}
              alt={"《见π》" + number + " 期封面"}
            />
          </a>
        )}
        <div>
          <p className="kicker">
            第 {number} 期　·　
            <DateLine doc={latest} />
          </p>
          <h3>
            <a href={href(latest.path)}>{weeklyDisplayTitle(latest)}</a>
          </h3>
          <p className="magazine-lead">{latest.lead || latest.description}</p>
          <ol aria-label="本期选读">
            {contents.get(latest.path)!.featured.map((article) => (
              <li key={article.path}>
                <a href={href(article.path)}>{article.title}</a> <Authors doc={article} />
              </li>
            ))}
          </ol>
          <a className="quiet-link" href={href(latest.path)}>
            阅读本期 <span aria-hidden="true">→</span>
          </a>
        </div>
      </article>
    </section>
  );
}

function Issue({ issue }: { issue: Doc }) {
  const { href, contents } = useLibrary();
  return (
    <article className="issue" data-issue={weeklyIssueNumber(issue)}>
      <a className="cover" href={href(issue.path)} aria-label={issue.title}>
        {issue.cover && (
          <img
            {...dimensions(issue.cover)}
            src={href(issue.cover)}
            alt={issue.title + " 封面"}
            loading="lazy"
          />
        )}
      </a>
      <div>
        <p className="kicker">
          第 {issue.path.split("/").at(-1)} 期　·　
          <DateLine doc={issue} />
        </p>
        <h3>
          <a href={href(issue.path)}>{weeklyDisplayTitle(issue)}</a>
        </h3>
        <p>{issue.lead || issue.description}</p>
        <div className="metadata">
          <Authors doc={issue} />
          <a href={href(issue.path + "#issue-contents")}>
            目录 · {contents.get(issue.path)!.entries.length} 篇
          </a>
        </div>
      </div>
    </article>
  );
}

export function Weekly() {
  const { issues } = useLibrary();
  return (
    <>
      <header className="collection-head journal-masthead">
        <h1>见π</h1>
        <p>{weeklyMastheadStatement}</p>
      </header>
      <Magazine archive />
      {issues.length > 1 && (
        <section className="issue-archive">
          <Heading title="往期" />
          {issues.slice(1).map((issue) => (
            <Issue key={issue.path} issue={issue} />
          ))}
        </section>
      )}
    </>
  );
}

export function IssueDirectory({ issue }: { issue: Doc }) {
  const { href, contents } = useLibrary();
  const { entries, groups } = contents.get(issue.path)!;
  return (
    <details className="outline issue-directory">
      <summary id="issue-contents">本期目录 · {entries.length} 篇</summary>
      <nav aria-label="本期目录">
        {groups.map((group, i) => (
          <section key={i}>
            <h2>{group.title}</h2>
            <ol>
              {group.entries.map((article) => (
                <li key={article.path}>
                  <a href={href(article.path)}>{article.title}</a> <Authors doc={article} />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </nav>
    </details>
  );
}
