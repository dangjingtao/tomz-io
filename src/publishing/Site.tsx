import { createContext, Fragment, useContext, type ReactNode } from "react";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { folioAbsoluteRouteUrl, type FolioStaticBuildContext } from "@uichat-mira/folio/vite";
import { siteName, siteNavigation, githubProfileUrl, siteUrl, externalBookReferences } from "../site.config";
import type { Library } from "../content/library";
import type { Doc } from "../content/publication";
import { authorProfiles, authorPath, resolveAuthorAvatar, type AuthorKey } from "../content/author-profiles";
import { readingEdition } from "./reading";
import { formatContentTime, siteDate } from "../content/content-time";

export function siteContext(
  library: Library,
  folio: FolioStaticBuildContext,
  pages: ReadonlyMap<string, unknown>,
) {
  const href = (path: string) => {
    const local = path.startsWith(siteUrl + "/") ? path.slice(siteUrl.length) : path;
    if (/^(?:https?:|mailto:|#|\/\/)/.test(local)) return path;
    // Static directories have a trailing slash. Match known pages before
    // appending the query/fragment, leaving assets and legacy aliases alone.
    const raw = local.split(/[?#]/, 1)[0];
    const key = raw.replace(/\/$/, "") || "/";
    const suffix = local.slice(raw.length);
    if (pages.has(key)) return folioAbsoluteRouteUrl("", folio.base, key) + suffix;
    if (local !== path) return path;
    // An edition may omit the external book. Only its known references may
    // fall back to the public originals.
    if (externalBookReferences.has(key)) return folioAbsoluteRouteUrl(siteUrl, "/", key) + suffix;
    return folio.base + path.replace(/^\/+/, "");
  };
  return { ...library, folio, href, ...readingEdition(library.byPath, folio.base, href) };
}

export const Publication = createContext<ReturnType<typeof siteContext> | null>(null);
export function useLibrary() {
  const site = useContext(Publication);
  if (!site) throw Error("Missing publication context.");
  return site;
}

export function Shell({ path, children }: { path: string; children: ReactNode }) {
  const { href } = useLibrary();
  return (
    <>
      <a className="skip" href="#main">
        跳到正文
      </a>
      <header className="site-header" id="top">
        <a className="wordmark" aria-label="Tomz.io 首页" href={href("/")}>
          Tomz<span>.</span>io
        </a>
        <nav id="navigation" aria-label="主导航">
          {siteNavigation.map((item) => (
            <a
              key={item.key}
              aria-current={
                path === item.path ? "page" : path.startsWith(item.path + "/") ? "location" : undefined
              }
              href={href(item.path)}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="utilities">
          <a aria-label="搜索" title="搜索 ⌘ K" href={href("/search/")}>
            <Search />
          </a>
          <button data-theme-toggle="" aria-label="切换深色模式" hidden>
            <Moon />
            <Sun />
          </button>
          <button data-menu="" aria-controls="navigation" aria-expanded="false" aria-label="菜单" hidden>
            <Menu />
            <X />
          </button>
        </div>
      </header>
      <main tabIndex={-1} id="main">
        {children}
      </main>
      <footer className="site-footer">
        <nav aria-label="更多入口">
          <a href={href("/archive")}>归档</a>
          <a href={href("/topics")}>主题</a>
          <a href={href("/ideas/")}>星图</a>
          <a href={href("/authors")}>作者</a>
          <a href={href("/submissions")}>投稿</a>
          <a href={href("/books/catalog.json")}>书目</a>
          <a href={href("/rss.xml")}>RSS</a>
          <a href={href("/feed.json")}>JSON Feed</a>
          <a href={githubProfileUrl}>GitHub</a>
        </nav>
        <p>
          © {siteName}　·　由 <a href="https://github.com/uichat-mira/folio">Folio</a> 出版
        </p>
      </footer>
    </>
  );
}

export function Portrait({ id }: { id: AuthorKey }) {
  const { folio } = useLibrary();
  const profile = authorProfiles[id];
  const src = resolveAuthorAvatar(profile.avatar, folio.base);
  return (
    <span aria-hidden="true" className="author-portrait">
      {profile.name[0].toUpperCase()}
      {src.startsWith("https:") ? (
        <span style={{ backgroundImage: `url("${src}")` }} />
      ) : (
        <img alt="" loading="lazy" width="88" height="88" src={src} />
      )}
    </span>
  );
}

export function Authors({ doc }: { doc: Doc }) {
  const { href } = useLibrary();
  return (
    <span className="authors">
      {doc.author.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && <span aria-hidden="true"> × </span>}
          <a data-author={id} href={href(authorPath(id))}>
            {authorProfiles[id].name}
          </a>
        </Fragment>
      ))}
    </span>
  );
}

export function DateLine({ doc, detail = false }: { doc: Doc; detail?: boolean }) {
  return (
    <>
      {doc.publishedAt && (
        <time dateTime={doc.publishedAt} data-content-time="published">
          {detail
            ? "发布于 " + formatContentTime(doc.publishedAt)
            : siteDate(doc.publishedAt)?.replaceAll("-", ".")}
        </time>
      )}
      {detail && doc.modifiedAt && (
        <time dateTime={doc.modifiedAt} data-content-time="modified">
          更新于 {formatContentTime(doc.modifiedAt)}
        </time>
      )}
    </>
  );
}

export function Heading({ title, more, to }: { title: string; more?: string; to?: string }) {
  const { href } = useLibrary();
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {to && (
        <a className="quiet-link" href={href(to)}>
          {more} <span aria-hidden="true">→</span>
        </a>
      )}
    </div>
  );
}

export function EntryList({
  entries,
  compact = false,
  heading: Title = "h3",
}: {
  entries: Doc[];
  compact?: boolean;
  heading?: "h2" | "h3";
}) {
  const { href } = useLibrary();
  return (
    <ol className={compact ? "entry-list compact" : "entry-list"}>
      {entries.map((doc) => (
        <li key={doc.path} data-group={doc.group}>
          <article>
            <DateLine doc={doc} />
            <div>
              <Title className="entry-title" lang={doc.data.lang === "en" ? "en" : undefined}>
                <a href={href(doc.path)}>{doc.title}</a>
              </Title>
              {!compact && doc.description && <p>{doc.description}</p>}
              <div className="metadata">
                <Authors doc={doc} />
                <span>{doc.group}</span>
              </div>
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}
