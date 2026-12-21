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
import { siteDescription, siteName, siteUrl } from "./src/site.config";
import { authorProfiles } from "./src/content/author-profiles";

import { publicDocuments, type Doc } from "./src/content/publication";
import { contentTimes } from "./src/content/content-times.generated";

import { wrapPage } from "./src/publishing/shell";
import { imageMetadata } from "./src/publishing/images";

const logo = "/brand/tomz-mark.png";
type StaticDoc = Doc & { authors: string[] };

function collectionJsonLd(book: Book) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: book.title,
    description: book.description,
    url: `${siteUrl}/books/${book.id}`,
    ...(book.cover ? { image: book.cover } : {}),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: book.chapters.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: entry.title,
        url: `${siteUrl}${entry.path}`,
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

function websiteJsonLd(context: FolioStaticBuildContext, path: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: folioAbsoluteRouteUrl(context.config.siteUrl || "", context.base, path),
  };
}

function documentJsonLd(doc: StaticDoc, context: FolioStaticBuildContext): Record<string, unknown> {
  const url = folioAbsoluteRouteUrl(context.config.siteUrl || "", context.base, doc.path);
  return {
    "@context": "https://schema.org",
    "@type":
      doc.root === "blogs" || doc.root === "submissions" || doc.root === "weekly" ? "Article" : "TechArticle",
    headline: doc.title,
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
      jsonLd: websiteJsonLd(context, "/"),
    },
  ];

  const index = library(docs);
  const base = context.base;
  result.push(
    {
      path: "/blogs",
      title: "博客",
      description: "Tomz 的独立写作、共同思考与 Mira 来信。",
      body: staticArchive(
        docs.filter((d) => d.root === "blogs"),
        base,
      ),
      type: "website",
      jsonLd: websiteJsonLd(context, "/blogs"),
    },
    {
      path: "/weekly",
      title: "见π",
      description: "历期见π与本期导读。",
      body: staticWeeklyArchive(
        docs.filter((d) => d.root === "weekly"),
        base,
      ),
      type: "website",
      jsonLd: websiteJsonLd(context, "/weekly"),
    },
  );
  for (const [path, title] of Object.entries(channelTitles(index))) {
    const book = index.books.find((b) => b.path === path);
    const author = index.authors.find((a) => a.href === path);
    result.push({
      path,
      title,
      type: "website",
      description: book?.description ?? author?.profile.bio ?? siteDescription,
      image: book?.cover,
      jsonLd: book
        ? collectionJsonLd(book)
        : author
          ? {
              "@context": "https://schema.org",
              "@type": "ProfilePage",
              mainEntity: { "@type": "Person", name: author.label },
            }
          : { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: siteUrl + path },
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
      image: doc.cover,
      lastmod: doc.modifiedAt,
      jsonLd: documentJsonLd(doc, context),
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
    jsonLd: websiteJsonLd(context, "/404"),
  }),
  locale: "zh_CN",
  siteName,
  defaultImage: logo,
  image: imageMetadata(logo),
  twitterCard: "summary_large_image",
  title: (route: FolioStaticRoute, config: FolioConfig): string => `${route.title} · ${config.title}`,
  sitemap: true,
  robots: true,
};
