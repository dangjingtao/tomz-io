import { homeIntro } from "../site.config";
import { homeRecentSnapshot, type HomeRecentItem } from "../content/home-recent.generated";
import { homeFocusSnapshot } from "../content/home-focus.generated";
import { weeklyDisplayTitle, weeklyIssueNumber } from "../features/weekly/weekly-utils";
import { AncientTree } from "./AncientTree";
import { Authors, DateLine, EntryList, Heading, useLibrary } from "./Site";

export function Frontispiece() {
  return (
    <header className="frontispiece">
      <div data-copy-state="candidate">
        <h1>Tomz</h1>
        <p>
          当技术替我们做得越来越多，
          <br />
          人会更自由吗？
          <br />
          我一边创造，一边写下答案。
        </p>
      </div>
      <AncientTree />
    </header>
  );
}

function Magazine() {
  const { issues, href, contents } = useLibrary();
  const latest = issues[0];
  if (!latest) return null;
  const number = String(weeklyIssueNumber(latest)).padStart(3, "0");
  return (
    <section className="home-magazine">
      <Heading title="见π" more="历期杂志" to="/weekly" />
      <article>
        {latest.cover && (
          <a className="cover" href={href(latest.path)}>
            <img
              loading="lazy"
              width="1086"
              height="1448"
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

function Desk() {
  const { href } = useLibrary();
  const source = (by: string) => (by === "ai" ? "AI 整理" : "公开记录整理");
  return (
    <section className="colophon">
      <h2>
        <a href={href("/about")}>关于 Tomz</a>
      </h2>
      <p>{homeIntro}</p>
      <nav aria-label="更多创作">
        <a href={href("/books")}>书架</a>
        <a href={href("/projects")}>项目手记</a>
        <a href={href("/works")}>画廊</a>
        <a href={href("/rss.xml")}>订阅 RSS</a>
      </nav>
      <details>
        <summary>近况</summary>
        <p className="snapshot-source">
          {source(homeRecentSnapshot.generatedBy)} · {homeRecentSnapshot.generatedAt}
        </p>
        <dl>
          {homeRecentSnapshot.items.map((item: HomeRecentItem) => (
            <div key={item.title}>
              <dt>
                {item.kind} · {item.href ? <a href={href(item.href)}>{item.title}</a> : item.title}
              </dt>
              <dd>{item.summary}</dd>
            </div>
          ))}
        </dl>
      </details>
      <details>
        <summary>长期关注的问题</summary>
        <p className="snapshot-source">
          {source(homeFocusSnapshot.generatedBy)} · {homeFocusSnapshot.generatedAt}
        </p>
        <ul>
          {homeFocusSnapshot.questions.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}

export function Home() {
  const { writing } = useLibrary();
  return (
    <>
      <Frontispiece />
      <section className="home-writing">
        <Heading title="近期写作" more="全部文章" to="/blogs" />
        <EntryList entries={writing} />
      </section>
      <Magazine />
      <Desk />
    </>
  );
}
