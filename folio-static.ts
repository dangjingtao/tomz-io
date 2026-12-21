import { staticArchive, staticReading } from "./src/publishing/blog";
import { StaticRouter } from "react-router-dom";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Homepage from "./src/Homepage";
import {
  folioStaticHref,
  type FolioConfig,
} from "@uichat-mira/folio";
import {
  folioAbsoluteAssetUrl,
  folioAbsoluteRouteUrl,
  folioEscapeHtml,
  type FolioStaticBuildContext,
  type FolioStaticBuildOptions,
  type FolioStaticRoute,
} from "@uichat-mira/folio/vite";
import {
  authorAvatarUrl,
  siteDescription,
  siteName,
  siteUrl,
} from "./src/site.config";
import { authorProfiles, resolveAuthorAvatar } from "./src/content/author-profiles";

import { publicDocuments, type Doc } from "./src/content/publication";
import { contentTimes } from "./src/content/content-times.generated";
import { formatContentTime } from "./src/content/content-time";
import { renderMarkdown } from "./src/utils/markdown";
import { wrapPage } from "./src/publishing/shell";
import { imageMetadata } from "./src/publishing/images";

const logo = "/brand/tomz-mark.png";
type StaticDoc = Doc & { authors: string[] };

function times(doc: Doc) {
  const published = formatContentTime(doc.publishedAt);
  const modified = formatContentTime(doc.modifiedAt);
  return [
    published && `<time data-content-time="published" datetime="${folioEscapeHtml(doc.publishedAt!)}">发布于 ${published}</time>`,
    modified && `<time data-content-time="modified" datetime="${folioEscapeHtml(doc.modifiedAt!)}">更新于 ${modified}</time>`,
  ].filter(Boolean).join('<span class="dot"></span>');
}

function dataString(data: Record<string, unknown>, key: string): string | undefined {
  const value = data[key];
  if (Array.isArray(value)) return value.length ? String(value[0]) : undefined;
  if (value == null || value === "") return undefined;
  return String(value);
}

function authorAvatar(name: string, base: string): string {
  const profile = Object.values(authorProfiles).find((entry) => entry.name === name);
  return resolveAuthorAvatar(profile?.avatar || authorAvatarUrl, base);
}

function authorBio(name: string): string {
  if (name === authorProfiles.zhiwei.name) return authorProfiles.zhiwei.bio;
  if (name.toLowerCase() === "t-zt") return authorProfiles["t-zt"].bio;
  if (name === "Simon Willison") return "开发者、Django 共同创建者。此篇为其公开演讲的中文译稿。";
  return "";
}

function docHref(path: string, context: FolioStaticBuildContext) {
  return folioStaticHref(context.base, path);
}

function pageNavigation(
  previous: StaticDoc | undefined,
  next: StaticDoc | undefined,
  context: FolioStaticBuildContext,
): string {
  if (!previous && !next) return "";
  const previousLink = previous
    ? `<a href="${docHref(previous.path, context)}"><span class="dir">上一篇</span><span class="to">← ${folioEscapeHtml(previous.title)}</span></a>`
    : "<span></span>";
  const nextLink = next
    ? `<a class="next" href="${docHref(next.path, context)}"><span class="dir">下一篇</span><span class="to">${folioEscapeHtml(next.title)} →</span></a>`
    : "";
  return `<div class="page-nav">${previousLink}${nextLink}</div>`;
}

function staticDirectory(doc: StaticDoc): string {
  const parts = doc.path.split("/").filter(Boolean);
  return parts.slice(1, -1).join("/");
}

function staticProjectId(path: string): string | undefined {
  const [root, projectId] = path.split("/").filter(Boolean);
  return root === "projects" ? projectId : undefined;
}

function staticNavigationDirectory(doc: StaticDoc): string {
  return staticDirectory(doc);
}

function staticDirectoryTitle(directory: string): string {
  if (!directory) return "文档";
  return directory
    .split("/")
    .filter(Boolean)
    .map((part) => part.replace(/[-_]+/g, " "))
    .join(" / ");
}

function staticProjectDocNav(
  doc: StaticDoc,
  docs: StaticDoc[],
  context: FolioStaticBuildContext,
): string {
  const groups = new Map<
    string,
    { title: string; order: number; overview?: StaticDoc; articles: StaticDoc[] }
  >();
  for (const candidate of docs.filter((item) => item.root === "projects")) {
    const id = staticProjectId(candidate.path);
    if (!id) continue;
    const group = groups.get(id) || {
      title: candidate.title,
      order: candidate.order,
      articles: [],
    };
    if (candidate.path === `/projects/${id}`) {
      group.overview = candidate;
      group.title = candidate.title;
      group.order = candidate.order;
    } else {
      group.articles.push(candidate);
    }
    groups.set(id, group);
  }

  const content = [...groups.entries()]
    .sort(([, left], [, right]) => left.order - right.order)
    .map(([id, group]) => {
      const overviewPath = group.overview?.path || `/projects/${id}`;
      const overview = `<a class="project-nav-overview${doc.path === overviewPath ? " active" : ""}" href="${docHref(overviewPath, context)}"><span class="project-nav-title">${folioEscapeHtml(group.title)}</span></a>`;
      const articles = group.articles
        .sort((left, right) => left.order - right.order || left.path.localeCompare(right.path))
        .map(
          (article) =>
            `<li><a${article.path === doc.path ? ' class="active" aria-current="page"' : ""} href="${docHref(article.path, context)}">${folioEscapeHtml(article.title)}</a></li>`,
        )
        .join("");
      return `<div class="project-nav-group">${overview}${articles ? `<ul class="project-nav-articles">${articles}</ul>` : ""}</div>`;
    })
    .join("");
  return `<nav class="docnav project-docnav"><h5>目录</h5><div class="project-nav-groups">${content}</div></nav>`;
}

function staticDocNav(
  doc: StaticDoc,
  docs: StaticDoc[],
  context: FolioStaticBuildContext,
): string {
  const root = doc.root;
  if (root === "projects") {
    return staticProjectDocNav(doc, docs, context);
  }
  const scoped = docs
    .filter((candidate) => candidate.root === root)
    .sort(
      (left, right) =>
        left.order - right.order || left.path.localeCompare(right.path),
    );
  const groups = new Map<string, StaticDoc[]>();
  for (const candidate of scoped) {
    const directory = staticNavigationDirectory(candidate);
    const group = groups.get(directory) || [];
    group.push(candidate);
    groups.set(directory, group);
  }
  const rootPath = `/${root}`;
  const rootTitle =
    scoped
      .filter((candidate) => candidate.root === root)
      .map((candidate) => dataString(candidate.data, "nav"))
      .find(Boolean) ||
    doc.group ||
    root;
  const sections = [...groups.entries()]
    .map(([directory, items]) => {
      const links = items
        .map(
          (item) =>
            `<li><a${item.path === doc.path ? ' class="active" aria-current="page"' : ""} href="${docHref(item.path, context)}">${folioEscapeHtml(item.title)}</a></li>`,
        )
        .join("");
      return `<div class="docnav-group"><h5>${folioEscapeHtml(staticDirectoryTitle(directory))}</h5><ul>${links}</ul></div>`;
    })
    .join("");
  return `<nav class="docnav"><h5>目录</h5><div class="docnav-group"><h5><a href="${docHref(rootPath, context)}">${folioEscapeHtml(rootTitle)}</a></h5></div>${sections}</nav>`;
}

function staticDocToc(doc: StaticDoc): string {
  if (!doc.headings.length) return "";
  const links = doc.headings
    .map(
      (heading) =>
        `<li class="toc-depth-${heading.depth}"><a href="#${folioEscapeHtml(heading.id)}">${folioEscapeHtml(heading.text)}</a></li>`,
    )
    .join("");
  return `<aside class="toc"><h5>本页目录</h5><ul>${links}</ul></aside>`;
}
function documentBody(
  doc: StaticDoc,
  previous: StaticDoc | undefined,
  next: StaticDoc | undefined,
  context: FolioStaticBuildContext,
  docs: StaticDoc[],
): string {
  const body = renderMarkdown(doc.body, context.base);
  const main = `<main class="doc-main seo-static-content"><div class="doc-eyebrow">${folioEscapeHtml(doc.group)} · ${String(doc.order).padStart(2, "0")}</div><div class="doc-title-block"><h1>${folioEscapeHtml(doc.title)}</h1>${doc.description ? `<p class="doc-lede">${folioEscapeHtml(doc.description)}</p>` : ""}</div><div class="post-meta content-time-meta" data-content-time-meta>${times(doc)}</div><article class="markdown" data-tags="${folioEscapeHtml(doc.tags.join("|"))}">${body}</article>${pageNavigation(previous, next, context)}</main>`;
  return `<div class="docs-app seo-static-docs-app"><div class="docs-shell">${staticDocNav(doc, docs, context)}${main}${staticDocToc(doc)}</div></div>`;
}

function articleToc(doc: StaticDoc): string {
  const headings = doc.headings.filter((heading) => heading.depth === 2);
  if (!headings.length) return "";
  const items = headings
    .map(
      (heading) =>
        `<li><a href="#${folioEscapeHtml(heading.id)}">${folioEscapeHtml(heading.text)}</a></li>`,
    )
    .join("");
  return `<aside class="article-toc"><h5>本文目录</h5><ul>${items}</ul></aside>`;
}

function weeklyArticleBody(
  doc: StaticDoc,
  previous: StaticDoc | undefined,
  next: StaticDoc | undefined,
  context: FolioStaticBuildContext,
): string {
  const body = renderMarkdown(doc.body, context.base);
  const authors = doc.authors.join(" × ");
  const meta = [authors, doc.readTime, doc.group]
    .filter(Boolean)
    .map((item) => `<span>${folioEscapeHtml(String(item))}</span>`)
    .join('<span class="dot"></span>');
  const visual = doc.cover
    ? `<div aria-hidden="true" class="article-header-visual"><img alt="" class="article-header-visual-image" src="${imageUrl(doc, context)}" /></div>`
    : "";
  const authorAvatars = doc.authors
    .map(
      (name) =>
        `<img alt="" class="author-signature-avatar" src="${authorAvatar(name, context.base)}" />`,
    )
    .join("");
  const authorCountClass = doc.authors.length > 1 ? "duo" : "solo";
  const bio = doc.authors.length === 1 ? authorBio(doc.authors[0]) : "";
  const main = `<main class="doc-main seo-static-content blog-post-page"${dataString(doc.data, "lang") === "en" ? ' lang="en"' : ""}><article class="article-header">${visual}<h1>${folioEscapeHtml(doc.title)}</h1>${doc.description ? `<p class="doc-lede">${folioEscapeHtml(doc.description)}</p>` : ""}<div class="post-meta post-meta-article">${meta}<span class="dot"></span>${times(doc)}</div></article><div class="article-shell"><div class="article-body markdown blog-markdown" data-tags="${folioEscapeHtml(doc.tags.join("|"))}">${body}<section class="author-signature author-signature-${authorCountClass}"><div class="author-signature-avatars author-signature-avatars-${doc.authors.length}">${authorAvatars}</div><div class="author-signature-copy"><h4>${folioEscapeHtml(authors)}</h4>${bio ? `<p>${folioEscapeHtml(bio)}</p>` : ""}</div></section>${pageNavigation(previous, next, context)}</div>${articleToc(doc)}</div></main>`;
  return `<div class="docs-app blog-app seo-static-docs-app"><div class="docs-shell blog-shell">${main}</div></div>`;
}

function areaBody(
  root: string,
  docs: StaticDoc[],
  context: FolioStaticBuildContext,
): string {
  const title =
    root === "weekly"
      ? "见π"
      : root === "projects"
        ? docs.map((doc) => dataString(doc.data, "nav")).find(Boolean) || "项目"
        : docs.find((doc: StaticDoc) => doc.root === root)?.title || root;
  if (root === "projects") {
    const groups = new Map<
      string,
      { title: string; order: number; overview?: StaticDoc; articles: StaticDoc[] }
    >();
    for (const doc of docs) {
      const id = staticProjectId(doc.path);
      if (!id) continue;
      const group = groups.get(id) || {
        title: doc.title,
        order: doc.order,
        articles: [],
      };
      if (doc.path === `/projects/${id}`) {
        group.overview = doc;
        group.title = doc.title;
        group.order = doc.order;
      } else {
        group.articles.push(doc);
      }
      groups.set(id, group);
    }
    const sections = [...groups.entries()]
      .sort(([, left], [, right]) => left.order - right.order)
      .map(([id, group]) => {
        const overviewPath = group.overview?.path || `/projects/${id}`;
        const articles = group.articles
          .sort((left, right) => left.order - right.order || left.path.localeCompare(right.path))
          .map(
            (article) =>
              `<li><a href="${docHref(article.path, context)}">${folioEscapeHtml(article.title)}</a></li>`,
          )
          .join("");
        return `<section class="area-directory-group"><h3><a href="${docHref(overviewPath, context)}">${folioEscapeHtml(group.title)}</a></h3>${group.overview?.description ? `<p>${folioEscapeHtml(group.overview.description)}</p>` : ""}${articles ? `<ol>${articles}</ol>` : ""}</section>`;
      })
      .join("");
    const main = `<main class="doc-main seo-static-content"><div class="doc-title-block"><h1>${folioEscapeHtml(title)}</h1></div><div class="area-directory-groups project-area-groups">${sections}</div></main>`;
    return `<div class="docs-app seo-static-docs-app"><div class="docs-shell">${main}</div></div>`;
  }
  const links = docs
    .filter((doc: StaticDoc) => doc.root === root)
    .map(
      (doc: StaticDoc) =>
        `<li><a href="${docHref(doc.path, context)}">${folioEscapeHtml(doc.title)}</a><p>${folioEscapeHtml(doc.description)}</p></li>`,
    )
    .join("");
  const main = `<main class="doc-main seo-static-content"><div class="doc-title-block"><h1>${folioEscapeHtml(title)}</h1></div><section class="docs-sitemap-grid"><section class="area-overview-card"><ol>${links}</ol></section></section></main>`;
  return `<div class="docs-app seo-static-docs-app"><div class="docs-shell">${main}</div></div>`;
}

function notFoundBody(context: FolioStaticBuildContext): string {
  const main = `<main class="doc-main seo-static-content"><div class="doc-not-found"><h1>这条路径没有内容</h1><p>页面可能已经移动、被删除，或者地址输入有误。</p><a class="btn btn-primary" href="${docHref("/", context)}">返回首页</a></div></main>`;
  return main;
}

function imageUrl(
  doc: StaticDoc | undefined,
  context: FolioStaticBuildContext,
): string {
  const image = doc?.cover?.trim() || logo;
  if (/^https?:\/\//i.test(image)) return image;
  return folioAbsoluteAssetUrl(
    context.config.siteUrl || "",
    context.base,
    image,
  );
}

function websiteJsonLd(
  context: FolioStaticBuildContext,
  path: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: folioAbsoluteRouteUrl(
      context.config.siteUrl || "",
      context.base,
      path,
    ),
  };
}

function documentJsonLd(
  doc: StaticDoc,
  context: FolioStaticBuildContext,
): Record<string, unknown> {
  const url = folioAbsoluteRouteUrl(
    context.config.siteUrl || "",
    context.base,
    doc.path,
  );
  return {
    "@context": "https://schema.org",
    "@type":
      doc.root === "blogs" || doc.root === "submissions" || doc.root === "weekly"
        ? "Article"
        : "TechArticle",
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

function siblingDocs(
  doc: StaticDoc,
  docs: StaticDoc[],
): { previous?: StaticDoc; next?: StaticDoc } {
  const project = staticProjectId(doc.path);
  const scoped = docs
    .filter(
      (candidate) =>
        candidate.root === doc.root &&
        (!project || staticProjectId(candidate.path) === project),
    )
    .sort(
      (left, right) =>
        left.order - right.order || left.path.localeCompare(right.path),
    );
  const index = scoped.findIndex((candidate) => candidate.path === doc.path);
  return {
    previous: index > 0 ? scoped[index - 1] : undefined,
    next: index >= 0 ? scoped[index + 1] : undefined,
  };
}

function routes(context: FolioStaticBuildContext): FolioStaticRoute[] {
  const docs = publicDocuments(context.docs, contentTimes).map(doc => ({ ...doc, authors: doc.author.map(id => authorProfiles[id].name) }));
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

  const roots = [...new Set(docs.map((doc: StaticDoc) => doc.root))];
  for (const root of roots) {
    const rootDocs = docs.filter((doc: StaticDoc) => doc.root === root);
    if (root === "submissions") {
      const landing =
        rootDocs.find((doc: StaticDoc) => doc.path === "/submissions") ||
        rootDocs[0];
      if (landing) {
        result.push({
          path: "/submissions",
          title: landing.title,
          description: landing.description,
          body: staticReading(landing, docs, context.base),
          type: "article",
          image: landing.cover,
          lastmod: landing.modifiedAt,
          jsonLd: documentJsonLd(landing, context),
          doc: landing,
        });
      }
      continue;
    }
    const title = root === "blogs" ? "博客" : root === "weekly" ? "见π" : rootDocs[0]?.title || root;
    result.push({
      path: `/${root}`,
      title,
      description: root === "blogs" ? "Tomz 的独立写作、共同思考与 Mira 来信。" :
        rootDocs[0]?.description || `${siteName} 的作品、文章与持续思考。`,
      body: root === "blogs" ? staticArchive(rootDocs, context.base) : areaBody(root, rootDocs, context),
      type: "website",
      jsonLd: websiteJsonLd(context, `/${root}`),
    });
  }

  for (const doc of docs) {
    if (doc.root === "submissions" && doc.path === "/submissions") continue;
    const { previous, next } = doc.root === "blogs" ? {} : siblingDocs(doc, docs);
    result.push({
      path: doc.path,
      title: doc.title,
      description: doc.description || `${siteName} 的个人网站文章与项目记录。`,
      body:
        doc.root === "blogs" || doc.root === "submissions"
          ? staticReading(doc, docs, context.base, previous, next)
          : doc.root === "weekly"
            ? weeklyArticleBody(doc, previous, next, context)
            : documentBody(doc, previous, next, context, docs),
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
  title: (route: FolioStaticRoute, config: FolioConfig): string =>
    `${route.title} · ${config.title}`,
  sitemap: true,
  robots: true,
};
