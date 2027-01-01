import { Link } from "react-router-dom";
import { submission } from "./submission";
import { FolioMarkdown, folioStaticHref } from "@uichat-mira/folio";
import type { ReactNode } from "react";
import { archives, type Library } from "../../content/library";
import { type Doc } from "../../content/publication";
import { resolveAuthorAvatar } from "../../content/author-profiles";
import { publishedDay } from "../blog/writing";
import { Byline } from "../blog/Reading";
import { ComicCover } from "../works/ComicLaunch";
import { comicFor } from "../works/work";

type Props = { index: Library; path: string; base: string };
export const channels: Record<string, string> = {
  "/books": "书架",
  "/projects": "项目",
  "/works": "画廊",
  "/authors": "作者名录",
  "/archive": "年月与主题",
  "/ideas": "思想星图",
};
export function channelTitles(index: Library) {
  return {
    ...channels,
    ...Object.fromEntries(index.authors.map((a) => [a.href, a.label])),
    ...Object.fromEntries(index.books.map((b) => [b.path, b.title])),
  };
}
export function CoverPage({
  title,
  label,
  children,
  aside,
}: {
  title: string;
  label: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <main className="writing-page channel">
      <header className="writing-head">
        <div>
          <div className="writing-kicker" lang="en">
            {label}
          </div>
          <h1>{title}</h1>
        </div>
        {aside}
      </header>
      {children}
    </main>
  );
}
function Entries({ items, ordered = false }: { items: Doc[]; ordered?: boolean }) {
  return (
    <ol className="channel-entries">
      {items.map((item, i) => (
        <li key={item.path}>
          <small>{ordered ? String(i + 1).padStart(2, "0") : publishedDay(item)}</small>
          <div>
            <Link to={item.path} lang={item.data.lang === "en" ? "en" : undefined}>
              {item.title}
            </Link>
            {ordered && item.description && <p>{item.description}</p>}
            <div>
              <Byline doc={item} />
              {item.group && "　" + item.group}
              {ordered && "　" + publishedDay(item)}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
function Archive({ index }: { index: Library }) {
  const { months, topics } = archives(index);
  return (
    <CoverPage title="年月与主题" label="Archive" aside={<Link to="/ideas">思想星图 ↗</Link>}>
      <nav className="month-nav">
        {[...months.keys()].map((key) => (
          <a key={key} href={"#m-" + key}>
            {key}
          </a>
        ))}
        <a href="#subjects">按主题</a>
      </nav>
      <div id="subjects" className="topic-cloud">
        {topics.map((t) => (
          <a key={t.id} href={"#topic-" + t.id}>
            {t.title} <small>{t.entries.length}</small>
          </a>
        ))}
      </div>
      {topics.map((t) => (
        <section key={t.id} id={"topic-" + t.id} className="topic-result">
          <h2>{t.title}</h2>
          <Entries items={t.entries} />
          <a href="#subjects">返回主题 ↑</a>
        </section>
      ))}
      <div className="month-list">
        {[...months].map(([month, items]) => (
          <section key={month} id={"m-" + month}>
            <h2>{month}</h2>
            <Entries items={items} />
          </section>
        ))}
      </div>
    </CoverPage>
  );
}
export function Channels({ index, path, base }: Props) {
  if (path === "/archive") return <Archive index={index} />;
  if (path === "/projects")
    return (
      <CoverPage title="项目" label="Projects">
        {index.projects.map((doc, i) => {
          const info = index.projectInfo.get(doc)!;
          const [name, ...subject] = doc.title.split("：");
          return (
            <section className="project-spread" key={doc.path}>
              <div>
                <small>
                  {String(i + 1).padStart(2, "0")}　/　{doc.group}
                </small>
                <h2>
                  <Link to={doc.path}>{name}</Link>
                </h2>
                {subject.length > 0 && <h3>{subject.join("：")}</h3>}
                <p>{doc.description}</p>
                <nav>
                  <Link to={doc.path}>项目介绍 →</Link>
                  {info.website && <a href={info.website}>官网 ↗</a>}
                  {info.repository && <a href={info.repository}>GitHub ↗</a>}
                </nav>
              </div>
              {info.entries.length > 0 && (
                <aside>
                  <small>项目手记</small>
                  {info.entries.map((d) => (
                    <Link key={d.path} to={d.path}>
                      {d.title}
                    </Link>
                  ))}
                </aside>
              )}
            </section>
          );
        })}
      </CoverPage>
    );
  if (path === "/works")
    return (
      <CoverPage title="画廊" label="Gallery">
        {index.works
          .filter((d) => d.root === "works")
          .map((doc) => ({ doc, comic: comicFor(doc, base) }))
          .map(({ doc, comic }) => (
            <article className="gallery-print" key={doc.path}>
              <Link to={doc.path}>
                {comic ? (
                  <ComicCover work={comic} fallback={folioStaticHref(base, doc.cover!, "asset")} />
                ) : (
                  doc.cover && <img src={folioStaticHref(base, doc.cover, "asset")} alt={doc.title} />
                )}
              </Link>
              <div>
                <small>
                  {doc.group}
                  {comic && "　/　" + comic.availablePages + " 页"}
                </small>
                <h2>
                  <Link to={doc.path}>{doc.title}</Link>
                </h2>
                <Byline doc={doc} />
                <p>{comic?.description ?? doc.description}</p>
                <Link className="begin" to={doc.path}>
                  进入作品 →
                </Link>
              </div>
            </article>
          ))}
      </CoverPage>
    );
  if (path.startsWith("/books")) {
    const selected = index.books.find((b) => b.path === path);
    return (
      <main className="writing-page channel library-shelf">
        {selected ? (
          <Link className="back" to="/books">
            ← 书架
          </Link>
        ) : (
          <header className="writing-head">
            <div>
              <div className="writing-kicker" lang="en">
                Bookshelf
              </div>
              <h1>书架</h1>
            </div>
          </header>
        )}
        {(selected ? [selected] : index.books).map((b) => (
          <article className="volume" key={b.path} data-search-book={selected ? "" : undefined}>
            <Link className="binding" to={b.path} tabIndex={-1} aria-hidden="true">
              {b.cover ? (
                <img src={folioStaticHref(base, b.cover, "asset")} alt={"《" + b.title + "》封面"} />
              ) : (
                <span>{b.title}</span>
              )}
            </Link>
            <div>
              <small>
                {b.category}　/　{b.chapters.length} 篇
              </small>
              {selected ? (
                <h1>{b.title}</h1>
              ) : (
                <h2>
                  <Link to={b.path}>{b.title}</Link>
                </h2>
              )}
              <p className="doc-lede">{b.description}</p>
              <nav>
                {!selected && <Link to={b.path}>查看目录</Link>}
                {b.chapters.length > 0 && <Link to={b.chapters[0].path}>从第一篇读起 →</Link>}
              </nav>
            </div>
          </article>
        ))}
        {selected && <Entries ordered items={selected.chapters} />}
      </main>
    );
  }
  const selected = index.authors.find((a) => a.href === path);
  return (
    <main className="writing-page channel writers">
      {selected ? (
        <Link className="back" to="/authors">
          ← 作者名录
        </Link>
      ) : (
        <header className="writing-head">
          <div>
            <div className="writing-kicker" lang="en">
              Authors
            </div>
            <h1>作者名录</h1>
          </div>
          <Link to="/authors#submit">如何投稿 ↓</Link>
        </header>
      )}
      {(selected ? [selected] : index.authors.filter((a) => a.profile.listed !== false)).map((a) => (
        <article className="writer" key={a.id}>
          <img src={resolveAuthorAvatar(a.profile.avatar, base)} alt="" width="96" height="96" />
          <div>
            {selected ? (
              <h1>{a.label}</h1>
            ) : (
              <h2>
                <Link to={a.href}>{a.label}</Link>
              </h2>
            )}
            <p>{selected ? a.profile.bio : a.profile.shortBio ?? a.profile.bio}</p>
            {selected && a.profile.contributor && (
              <a className="begin" href={"https://github.com/" + a.id}>@{a.id} ↗</a>
            )}
            {!selected && (
              <Link className="begin" to={a.href}>
                {a.entries.length} 篇作品 →
              </Link>
            )}
          </div>
        </article>
      ))}
      {selected ? (
        <>
          {selected.profile.contributor && <h2 id="来稿">来稿</h2>}
          <Entries items={selected.entries} />
          {selected.profile.contributor && (
            <p>
              <strong>免责声明：</strong> 本页用于客座作者介绍与文章索引。客座文章中的观点与结论由作者本人负责，不代表 Tomz.io、Tomz 或 Mira 的立场。
            </p>
          )}
        </>
      ) : (
        <section id="submit" className="submission" aria-labelledby="submit-title">
          <h2 id="submit-title">投稿</h2>
          <p>
            欢迎写下你的亲历和判断。在投稿目录下用你的 GitHub 用户名建一个文件夹，放入稿件并提交 Pull Request。刊出时保留你的署名。
          </p>
          <a className="begin" href="https://github.com/dangjingtao/tomz-io/tree/main/src/pages/submissions">去 GitHub 投稿 ↗</a>
          <details>
            <summary>Tomz 的投稿说明</summary>
            <FolioMarkdown as="div" source={submission} options={{ staticBase: base }} />
          </details>
        </section>
      )}
    </main>
  );
}
