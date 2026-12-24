import { isWeeklyIssueIndexDoc, issueContents } from "./src/features/weekly/weekly-utils";
import { Channels, channelTitles } from "./src/features/library/Channels";
import Ideas from "./src/features/library/Ideas";
import BookEntry from "./src/features/bookshelf/BookshelfHub";
import { library, manifests } from "./src/content/library";
import type { Book } from "./src/content/collections";
import { buildDocumentContext } from "./src/content/document-context";
import { render, staticArchive, staticReading, staticWeeklyArchive } from "./src/publishing/blog";
import { StaticRouter } from "react-router-dom";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Homepage from "./src/Homepage";
import { folioStaticHref, type FolioConfig } from "@uichat-mira/folio";
import {
  folioAbsoluteAssetUrl,
  folioAbsoluteRouteUrl,
  folioEscapeHtml,
  type FolioStaticBuildContext,
  type FolioStaticBuildOptions,
  type FolioStaticRoute,
} from "@uichat-mira/folio/vite";
import { pageDescriptions, siteDescription, siteName, siteUrl } from "./src/site.config";
import { authorProfiles } from "./src/content/author-profiles";

import { publicDocuments, type Doc } from "./src/content/publication";
import { contentTimes } from "./src/content/content-times.generated";

import { wrapPage } from "./src/publishing/shell";
import { imageMetadata } from "./src/publishing/images";
import shareImages from "./src/content/share-images.json";

const logo = "/brand/tomz-mark.png";
const shareLogo = "/brand/tomz-share.png";
// Editorially selected share art; never injected into the reader or Article.image.
const editorialShareImages: Readonly<Record<string, string>> = shareImages;
type StaticDoc = Doc & { authors: string[] };

function collectionJsonLd(book: Book, base: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: book.title,
    description: book.description,
    url: folioAbsoluteRouteUrl(siteUrl, base, book.path),
    ...(book.cover ? { image: book.cover } : {}),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: book.chapters.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: entry.title,
        url: folioAbsoluteRouteUrl(siteUrl, base, entry.path),
      })),
    },
  };
}

function dataString(data: Record<string, unknown>, key: string): string | undefined {
  const value = data[key];
  if (Array.isArray(value)) return value.length ? String(value[0]) : undefined;
  if (value == null || value === "") return undefined;
  return String(value);
}

function docHref(path: string, context: FolioStaticBuildContext) {
  return folioStaticHref(context.base, path);
}

function notFoundBody(context: FolioStaticBuildContext): string {
  const main = `<main class="doc-main seo-static-content"><div class="doc-not-found"><h1>这条路径没有内容</h1><p>页面可能已经移动、被删除，或者地址输入有误。</p><a class="btn btn-primary" href="${docHref("/", context)}">返回首页</a></div></main>`;
  return main;
}

function imageUrl(doc: StaticDoc | undefined, context: FolioStaticBuildContext): string {
  const image = doc?.cover?.trim() || logo;
  if (/^https?:\/\//i.test(image)) return image;
  return folioAbsoluteAssetUrl(context.config.siteUrl || "", context.base, image);
}

function pageJsonLd(context: FolioStaticBuildContext, path: string, name: string, type = "CollectionPage"): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": type,
    name,
    url: folioAbsoluteRouteUrl(context.config.siteUrl || "", context.base, path),
  };
}

function documentJsonLd(doc: StaticDoc, context: FolioStaticBuildContext, docs: Doc[]): Record<string, unknown> {
  const url = folioAbsoluteRouteUrl(context.config.siteUrl || "", context.base, doc.path);
  return {
    "@context": "https://schema.org",
    "@type":
      doc.root === "blogs" || doc.root === "submissions" || doc.root === "weekly" || doc.root === "books" ? "Article" : "TechArticle",
    headline: doc.title,
    ...(isWeeklyIssueIndexDoc(doc) ? {
      hasPart: issueContents(doc, docs).stories.map((story, index) => ({
        "@type": "Article",
        position: index + 1,
        headline: story.title,
        url: folioAbsoluteRouteUrl(context.config.siteUrl || "", context.base, story.path),
      })),
    } : {}),
    description: doc.description,
    ...(dataString(doc.data, "lang") ? { inLanguage: dataString(doc.data, "lang") } : {}),
    url,
    image: imageUrl(doc, context),
    datePublished: doc.publishedAt,
    dateModified: doc.modifiedAt,
    author: doc.authors.map((name: string) => ({ "@type": "Person", name })),
    publisher: {
      "@type": "Person",
      name: siteName,
      url: context.config.siteUrl || undefined,
    },
  };
}

function routes(context: FolioStaticBuildContext): FolioStaticRoute[] {
  const docs = publicDocuments(context.docs, contentTimes, manifests).map((doc) => ({
    ...doc,
    authors: doc.author.map((id) => authorProfiles[id].name),
  }));
  const result: FolioStaticRoute[] = [
    {
      path: "/",
      title: "独立开发与产品设计",
      description: siteDescription,
      body: renderToStaticMarkup(
        createElement(
          StaticRouter,
          { basename: context.base, location: context.base },
          createElement(Homepage, { docs, base: context.base }),
        ),
      ),
      type: "website",
      jsonLd: pageJsonLd(context, "/", siteName, "WebSite"),
    },
  ];

  const index = library(docs);
  const base = context.base;
  result.push(
    {
      path: "/blogs",
      title: "博客",
      description: pageDescriptions["/blogs"],
      body: staticArchive(
        docs.filter((d) => d.root === "blogs"),
        base,
      ),
      type: "website",
      jsonLd: pageJsonLd(context, "/blogs", "博客"),
    },
    {
      path: "/weekly",
      title: "见π",
      description: pageDescriptions["/weekly"],
      body: staticWeeklyArchive(
        docs.filter((d) => d.root === "weekly"),
        base,
      ),
      type: "website",
      jsonLd: pageJsonLd(context, "/weekly", "见π"),
    },
  );
  for (const [path, title] of Object.entries(channelTitles(index))) {
    const book = index.books.find((b) => b.path === path);
    const author = index.authors.find((a) => a.href === path);
    result.push({
      path,
      title,
      type: "website",
      description: book?.description ?? author?.profile.bio ?? pageDescriptions[path] ?? siteDescription,
      image: book?.cover,
      jsonLd: book
        ? collectionJsonLd(book, base)
        : author
          ? {
              ...pageJsonLd(context, path, title, "ProfilePage"),
              mainEntity: { "@type": "Person", name: author.label },
            }
          : pageJsonLd(context, path, title),
      body: render(
        base,
        path === "/ideas" ? createElement(Ideas, { index }) : createElement(Channels, { index, path, base }),
      ),
    });
  }
  for (const doc of docs) {
    const { previous, next } =
      doc.root === "weekly" || doc.root === "blogs" ? {} : buildDocumentContext(doc, docs);
    const book = doc.root === "books" ? index.books.find((b) => b.id === doc.book) : undefined;
    result.push({
      path: doc.path,
      title: doc.title,
      description: doc.description || siteDescription,
      body: book
        ? render(base, createElement(BookEntry, { entry: doc, book, base, library: index }))
        : staticReading(doc, docs, base, previous, next, index),
      type: "article",
      image: doc.cover || editorialShareImages[doc.path],
      lastmod: doc.modifiedAt,
      jsonLd: documentJsonLd(doc, context, docs),
      doc,
    });
  }

  return result;
}

export const folioStaticBuild: FolioStaticBuildOptions = {
  routes,
  notFound: (context: FolioStaticBuildContext): FolioStaticRoute => ({
    path: "/404",
    title: "页面不存在",
    description: "你访问的页面不存在，可能已经移动、被删除，或者地址输入有误。",
    body: wrapPage(notFoundBody(context), "/404", context.base, context.docs),
    type: "website",
    robots: "noindex,nofollow",
    jsonLd: pageJsonLd(context, "/404", "页面不存在", "WebPage"),
  }),
  locale: "zh_CN",
  siteName,
  defaultImage: shareLogo,
  image: imageMetadata(shareLogo),
  twitterCard: "summary_large_image",
  title: (route: FolioStaticRoute, config: FolioConfig): string => `${route.title} · ${config.title}`,
  sitemap: true,
  robots: true,
};
