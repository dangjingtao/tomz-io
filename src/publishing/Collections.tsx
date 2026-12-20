import { compareDocs, type Doc } from "../content/publication";
import type { Book } from "../content/bookshelf";
import { weeklyDisplayTitle } from "../features/weekly/weekly-utils";
import { weeklyMastheadStatement } from "../features/weekly/weekly-copy";
import { homeIntro } from "../site.config";
import { EntryList, Authors, Heading, useLibrary } from "./Site";

export function Home() {
  const { blogs, issues } = useLibrary();
  return (
    <>
      <header className="frontispiece">
        <h1>Tomz</h1>
        <p>{homeIntro}</p>
      </header>
      <section>
        <Heading title="近期写作" more="全部文章" to="/blogs" />
        <EntryList entries={blogs.slice(0, 8)} />
      </section>
      <section>
        <Heading title="见π" more="历期" to="/weekly" />
        {issues[0] && <Issue issue={issues[0]} />}
      </section>
    </>
  );
}

export function SearchIndex() {
  const { docs } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>搜索</h1>
        <label hidden data-search="">
          按标题、作者或栏目查找
          <input type="search" autoComplete="off" />
          <span role="status" />
        </label>
      </header>
      <EntryList compact entries={docs} />
    </>
  );
}

export function Blog() {
  const { blogs, href } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>博客</h1>
      </header>
      <nav className="filters" aria-label="博客分类">
        {["全部", ...new Set(blogs.map((d) => d.group))].map((label) => (
          <a
            key={label}
            data-category={label}
            href={href("/blogs/" + (label === "全部" ? "" : "?category=" + encodeURIComponent(label)))}
          >
            {label}
          </a>
        ))}
      </nav>
      <EntryList entries={blogs} />
    </>
  );
}

function Issue({ issue }: { issue: Doc }) {
  const { href } = useLibrary();
  return (
    <article className="issue">
      <a className="cover" href={href(issue.path)} aria-label={issue.title}>
        {issue.cover && <img src={href(issue.cover)} alt={issue.title + " 封面"} loading="lazy" />}
      </a>
      <div>
        <p className="kicker">第 {issue.path.split("/").at(-1)} 期</p>
        <h3>
          <a href={href(issue.path)}>{weeklyDisplayTitle(issue)}</a>
        </h3>
        <p>{issue.lead || issue.description}</p>
        <Authors doc={issue} />
      </div>
    </article>
  );
}

export function Weekly() {
  const { issues } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>见π</h1>
        <p>{weeklyMastheadStatement}</p>
      </header>
      {issues.map((issue) => (
        <Issue key={issue.path} issue={issue} />
      ))}
    </>
  );
}

export function Shelf() {
  const { href, books } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>书架</h1>
        <p>把散落在不同日子的思考，按阅读的线索编成书。</p>
      </header>
      {books.map((book) => (
        <article className="book" key={book.id}>
          {book.cover && (
            <a href={href(book.path)} tabIndex={-1} aria-hidden="true">
              <img src={href(book.cover)} alt="" loading="lazy" />
            </a>
          )}
          <div>
            <h2>
              <a href={href(book.path)}>{book.title}</a>
            </h2>
            <p>{book.description}</p>
            <small>
              {book.category} · {book.chapters.length} 篇
            </small>
          </div>
        </article>
      ))}
    </>
  );
}

export function BookIndex({ book }: { book: Book }) {
  const { href } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <a className="kicker" href={href("/books")}>
          书架
        </a>
        {book.cover && <img className="book-cover" src={href(book.cover)} alt={book.title + " 封面"} />}
        <h1>{book.title}</h1>
        <p>{book.description}</p>
      </header>
      <Heading title="目录" />
      <EntryList compact entries={book.chapters} />
    </>
  );
}

export function Projects() {
  const { projects, href, below } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>项目</h1>
      </header>
      {projects.sort(compareDocs).map((doc) => (
        <section className="project" key={doc.path}>
          <h2>
            <a href={href(doc.path)}>{doc.title}</a>
          </h2>
          <p>{doc.description}</p>
          <EntryList compact entries={below(doc.path)} />
        </section>
      ))}
    </>
  );
}

export function Gallery() {
  const { below, href } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>画廊</h1>
      </header>
      {below("/works").map((doc) => (
        <article className="gallery" key={doc.path}>
          <a href={href(doc.path)}>
            {doc.cover && <img src={href(doc.cover)} alt={doc.title} />}
            <h2>{doc.title}</h2>
          </a>
          <Authors doc={doc} />
        </article>
      ))}
    </>
  );
}
