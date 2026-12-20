import { ComicCover } from "../features/works/ComicLaunch";
import { work, workRoute } from "../features/works/work";
import { dimensions } from "./images";
import type { Book } from "../content/bookshelf";
import { EntryList, Authors, DateLine, Heading, useLibrary } from "./Site";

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
        <p>开发者生活、Mira 来信，以及我们一起想过的问题。</p>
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
      <EntryList entries={blogs} heading="h2" />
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
              <img {...dimensions(book.cover)} src={href(book.cover)} alt="" loading="lazy" />
            </a>
          )}
          <div>
            <h2>
              <a href={href(book.path)}>{book.title}</a>
            </h2>
            <p>{book.description}</p>
            <small>
              {book.category && book.category + " · "}
              {book.chapters.length} 篇{book.status === "completed" && " · 已完结"}
            </small>
          </div>
        </article>
      ))}
    </>
  );
}

export function BookIndex({ book }: { book: Book }) {
  const { href } = useLibrary();
  const first = book.chapters[0];
  return (
    <>
      <header className="book-presentation">
        <a className="kicker" href={href("/books")}>
          ← 书架
        </a>
        <div className="book">
          {book.cover && (
            <img {...dimensions(book.cover)} src={href(book.cover)} alt={book.title + " 封面"} />
          )}
          <div>
            <h1>{book.title}</h1>
            <p>{book.description}</p>
            {first && (
              <a className="quiet-link" href={href(first.path)}>
                从第一篇读起 <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
        </div>
      </header>
      <Heading title={`目录 · ${book.chapters.length} 篇`} />
      <ol className="chapters">
        {book.chapters.map((doc) => (
          <li key={doc.path}>
            <div>
              <h3>
                <a href={href(doc.path)}>{doc.title}</a>
              </h3>
              <div className="metadata">
                <Authors doc={doc} />
                <DateLine doc={doc} />
                {doc.root === "blogs" && <span>收录自博客 · {doc.group}</span>}
              </div>
            </div>
          </li>
        ))}
      </ol>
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
            {doc.cover &&
              (doc.path === workRoute ? (
                <ComicCover fallback={href(doc.cover)} />
              ) : (
                <img {...dimensions(doc.cover)} src={href(doc.cover)} alt={doc.title} />
              ))}
            <h2>
              {doc.title} <span aria-hidden="true">→</span>
            </h2>
          </a>
          <div className="metadata">
            <Authors doc={doc} />
            <span>{doc.group}</span>
            {doc.path === workRoute && <span>上册 · {work.availablePages} 页</span>}
          </div>
          <p>{doc.path === workRoute ? work.description : doc.description}</p>
        </article>
      ))}
    </>
  );
}
