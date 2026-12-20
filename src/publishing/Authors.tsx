import type { Author } from "../content/author-index";
import { EntryList, Portrait, useLibrary } from "./Site";

export function Directory() {
  const { authors, href } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>作者</h1>
      </header>
      <ol className="authors-directory">
        {authors.map((author) => (
          <li key={author.id}>
            <a href={href(author.path)} className="portrait-link">
              <Portrait id={author.id} />
              <div>
                <h2>{author.title}</h2>
                <p>{author.profile.roleLabel}</p>
              </div>
              <span className="quiet-link">
                {author.entries.length} 篇 <span aria-hidden="true">→</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
      <a className="quiet-link author-directory-link" href={href("/submissions")}>
        投稿与来稿说明 <span aria-hidden="true">→</span>
      </a>
    </>
  );
}

export function Writer({ author }: { author: Author }) {
  const { href } = useLibrary();
  return (
    <>
      <header className="collection-head author-head">
        <a className="kicker" href={href("/authors")}>
          ← 作者
        </a>
        <div className="portrait-link">
          <Portrait id={author.id} />
          <div>
            <h1>{author.title}</h1>
            <p>{author.profile.roleLabel}</p>
          </div>
        </div>
        <p>{author.profile.bio}</p>
      </header>
      <section aria-label="个人作品">
        <h2 className="author-works">作品与文章 · {author.entries.length} 篇</h2>
        <EntryList entries={author.entries} compact />
      </section>
    </>
  );
}
