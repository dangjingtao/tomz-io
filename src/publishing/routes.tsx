import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  folioAbsoluteAssetUrl,
  folioAbsoluteRouteUrl,
  type FolioStaticBuildContext,
  type FolioStaticBuildOptions,
  type FolioStaticRoute,
} from "@uichat-mira/folio/vite";
import { latestModifiedAt } from "../content/content-time";
import { contentTimes } from "../content/content-times.generated";
import { readBookManifests } from "../content/book-manifest";
import { authorPath, authorProfiles, type AuthorKey } from "../content/author-profiles";
import { createLibrary } from "../content/library";
import type { Doc } from "../content/publication";
import { siteDescription, siteName, siteUrl } from "../site.config";
import AboutPage from "../features/about/AboutPage";
import { Blog, BookIndex, Gallery, Shelf } from "./Collections";
import { work, workRoute, comicCover } from "../features/works/work";
import { Archive, SearchIndex, Topics } from "./Explore";
import { Directory, Writer } from "./Authors";
import { Projects } from "./Projects";
import projectLinks from "../content/project-links.json";
import { Weekly } from "./Weekly";
import { Ideas } from "./Ideas";
import { Home } from "./Home";
import { Reader } from "./Reader";
import { Publication, Shell, siteContext } from "./Site";

type Page = {
  path: string;
  title: string;
  description: string;
  view: ReactNode;
  schema?: string;
  image?: string;
  entries?: { title: string; path: string }[];
  doc?: Doc;
  authorId?: AuthorKey;
  updatedFrom?: Doc[];
};

function pages(context: FolioStaticBuildContext) {
  const library = createLibrary(context.docs, readBookManifests(), contentTimes, projectLinks);
  const { base } = context;
  const canonical = (path: string) => folioAbsoluteRouteUrl(siteUrl, base, path);
  const person = (key: AuthorKey) => ({
    "@type": "Person",
    name: authorProfiles[key].name,
    url: canonical(authorPath(key)),
  });
  function route({
    path,
    title,
    description,
    view,
    schema = "CollectionPage",
    image,
    authorId,
    updatedFrom,
    doc,
    entries,
  }: Page): FolioStaticRoute {
    const url = canonical(path);
    const socialImage = image || (doc && "tomz-avatar.png");
    const lastmod =
      doc?.modifiedAt ?? (updatedFrom && latestModifiedAt(updatedFrom.map((entry) => entry.modifiedAt)));
    const directory = doc && library.contents.get(path);
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": schema,
      url,
      description,
      ...(socialImage && {
        image: /^https?:\/\//.test(socialImage)
          ? socialImage
          : folioAbsoluteAssetUrl(siteUrl, base, socialImage),
      }),
      ...(doc
        ? {
            headline: title,
            datePublished: doc.publishedAt,
            inLanguage: doc.data.lang || "zh-CN",
            author: doc.author.map(person),
            publisher: { "@type": "Person", name: siteName, url: siteUrl },
            keywords: doc.tags,
          }
        : { name: schema === "WebSite" ? siteName : title }),
      ...(lastmod && { dateModified: lastmod }),
      ...(directory && {
        hasPart: directory.entries.map((entry, i) => ({
          "@type": "Article",
          position: i + 1,
          headline: entry.title,
          url: canonical(entry.path),
          author: entry.author.map(person),
        })),
      }),
      ...(authorId && {
        mainEntity: { ...person(authorId), description: authorProfiles[authorId].bio },
      }),
      ...(entries && {
        mainEntity: {
          "@type": "ItemList",
          itemListElement: entries.map((entry, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: entry.title,
            url: canonical(entry.path),
          })),
        },
      }),
    };
    return {
      path,
      title,
      description,
      jsonLd,
      type: doc ? "article" : "website",
      image,
      doc,
      lastmod,
      body: renderToStaticMarkup(
        <Publication.Provider value={site}>
          <Shell path={path}>{view}</Shell>
        </Publication.Provider>,
      ),
    };
  }
  const { blogs, authors, issues, books, projects, docs, below } = library;
  const list: Page[] = [
    {
      path: "/",
      title: "独立作者的数字图书馆",
      description: siteDescription,
      schema: "WebSite",
      updatedFrom: [...library.writing, ...issues.slice(0, 1)],
      view: <Home />,
    },
    {
      path: "/search",
      title: "搜索",
      description: "在公开文章、书目和作者介绍中查找标题、署名、主题和正文。",
      schema: "SearchResultsPage",
      view: <SearchIndex />,
    },
    {
      path: "/archive",
      title: "时间归档",
      description: "按年、月和原始发表日浏览博客、期刊、书籍章节、项目、画廊和来稿。",
      updatedFrom: docs,
      view: <Archive />,
    },
    {
      path: "/ideas",
      title: "思想星图",
      description: "沿着创造、自由、时间、记忆与判断，在随笔、杂志、书和项目之间阅读。对照原文引用和 AI 提出的联系。",
      updatedFrom: docs,
      view: <Ideas />,
    },
    {
      path: "/topics",
      title: "主题索引",
      description: "从公开文章的主题标签出发，跨越栏目与年份阅读相关写作。",
      updatedFrom: docs.filter((doc) => doc.tags.length),
      view: <Topics />,
    },
    {
      path: "/blogs",
      title: "博客",
      description: "Tomz 与朋友的日常写作、开发者生活、Mira 来信和共同思考。",
      entries: blogs,
      updatedFrom: blogs,
      view: <Blog />,
    },
    {
      path: "/weekly",
      title: "见π",
      description: "《见π》历期杂志，从科技、历史与日常生活里，辨认变化最初的迹象。",
      image: issues[0]?.cover,
      entries: issues,
      updatedFrom: below("/weekly"),
      view: <Weekly />,
    },
    {
      path: "/books",
      title: "书架",
      description: "专题写作、阅读札记和小说，一本本持续生长的书。",
      entries: books,
      updatedFrom: books.flatMap((book) => book.chapters),
      view: <Shelf />,
    },
    {
      path: "/projects",
      title: "项目",
      description: "独立开发的产品与实验，记录设计判断、工程取舍和创造过程。",
      entries: projects,
      updatedFrom: below("/projects"),
      view: <Projects />,
    },
    {
      path: "/works",
      title: "画廊",
      description: "连环画与视觉叙事，收录 Tomz 与合作者的图像作品。",
      image: comicCover,
      entries: below("/works"),
      updatedFrom: below("/works"),
      view: <Gallery />,
    },
    {
      path: "/about",
      title: "关于 Tomz Dang",
      schema: "AboutPage",
      description: "关于独立作者 Tomz Dang 的写作、产品和同行者。",
      view: <AboutPage base={base} />,
    },
    {
      path: "/authors",
      title: "作者",
      description: "Tomz.io 的作者、杂志编辑、译作原作者与客座作者，按真实署名收录独立写作与合作文章。",
      entries: authors,
      updatedFrom: authors.flatMap((author) => author.entries),
      view: <Directory />,
    },
    ...authors
      .filter((author) => !author.profile.guest)
      .map((author) => ({
        path: author.path,
        title: author.title,
        schema: "ProfilePage",
        authorId: author.id,
        description: author.profile.bio,
        updatedFrom: author.entries,
        view: <Writer author={author} />,
      })),
    ...books.map((book) => ({
      path: book.path,
      title: book.title,
      description: book.description,
      image: book.cover,
      entries: book.chapters,
      updatedFrom: book.chapters,
      view: <BookIndex book={book} />,
    })),
    ...docs.map((doc) => ({
      path: doc.path,
      title: doc.title,
      description: doc.path === workRoute ? work.description : doc.description || doc.title,
      doc,
      image: doc.path === workRoute ? comicCover : doc.cover,
      schema: ["projects", "works"].includes(doc.root) ? "TechArticle" : "Article",
      view: <Reader doc={doc} />,
    })),
  ];
  const index = new Map(list.map((page) => [page.path, page]));
  if (index.size !== list.length) throw Error("Duplicate publication route");
  const site = siteContext(library, context, index);
  const missing: Page = {
    path: "/404",
    title: "页面不存在",
    schema: "WebPage",
    description: "没有找到这个地址。",
    view: (
      <section className="collection-head">
        <h1>这一页不在书架上</h1>
        <p>地址可能有误，或页面已经迁移。</p>
        <a href={base}>返回首页</a>
      </section>
    ),
  };
  return { list, index, missing, route };
}

export const staticOptions: FolioStaticBuildOptions = {
  siteName,
  locale: "zh_CN",
  defaultImage: "tomz-avatar.png",
  twitterCard: "summary_large_image",
  routes(context) {
    const { list, route } = pages(context);
    return list.map(route);
  },
  notFound(context) {
    const { missing, route } = pages(context);
    return { ...route(missing), robots: "noindex,nofollow" };
  },
};

export function developmentRoute(context: FolioStaticBuildContext, path: string) {
  const { index, missing, route } = pages(context);
  return route(index.get(path) ?? missing);
}
