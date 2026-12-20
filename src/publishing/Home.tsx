import { homeIntro } from "../site.config";
import { homeRecentSnapshot, type HomeRecentItem } from "../content/home-recent.generated";
import { homeFocusSnapshot } from "../content/home-focus.generated";
import { Magazine } from "./Weekly";
import { AncientTree } from "./AncientTree";
import { EntryList, Heading, useLibrary } from "./Site";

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
