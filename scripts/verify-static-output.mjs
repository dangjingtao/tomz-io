import { load } from "cheerio";
import { routeFile as outputFile } from "./route-file.mjs";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, relative, resolve } from "node:path";
import { parseFolioDoc } from "@uichat-mira/folio";
import policy from "../site-policy.json" with { type: "json" };

const root = process.cwd();
const pagesRoot = resolve(root, "src/pages");
const booksRoot = resolve(pagesRoot, "books");
const distRoot = resolve(root, "dist");
const { siteUrl, removedRoots, removedBlogCategories } = policy;
const configuredBase = (process.env.EXPECTED_BASE || "").replace(/^\/+|\/+$/g, "");
const expectedBase = configuredBase ? `/${configuredBase}` : "";

function markdownFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return entry.name.endsWith(".md") && !/^README\.md$/i.test(entry.name) ? [path] : [];
  });
}

function dataString(data, key) {
  const value = data[key];
  if (Array.isArray(value)) return value.length ? String(value[0]) : undefined;
  if (value == null || value === "") return undefined;
  return String(value);
}

function routeFor(sourcePath, doc) {
  const path = doc.path;
  return path || "/";
}

const routeFile = (route) => outputFile(distRoot, route);

function routeUrl(route) {
  return `${siteUrl}${expectedBase}${route}`;
}

function parseBookManifest(path) {
  const values = new Map();
  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf(":");
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values.set(key, value);
  }
  const id = values.get("id") || "";
  const expectedId = basename(dirname(path));
  if (id && id !== expectedId) {
    throw new Error(
      `Invalid book manifest ${path}: id "${id}" must match directory "${expectedId}".`,
    );
  }

  return {
    id,
    title: values.get("title") || "",
    legacyPrefix: values.get("legacyPrefix") || "",
  };
}

function bookManifests() {
  if (!existsSync(booksRoot)) return [];
  return readdirSync(booksRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => resolve(booksRoot, entry.name, "_book.yml"))
    .filter(existsSync)
    .map(parseBookManifest)
    .filter((book) => book.id && book.title);
}

const failures = [];
for (const removedRoot of removedRoots) {
  if (existsSync(resolve(pagesRoot, removedRoot))) failures.push(`已删除分类仍存在: ${removedRoot}`);
}
for (const category of removedBlogCategories) {
  if (existsSync(resolve(pagesRoot, "blogs", category))) failures.push(`已删除博客分类仍存在: ${category}`);
}

const visibleRoutes = new Set(["/", "/about"]);
const docsByRoute = new Map();
for (const file of markdownFiles(pagesRoot)) {
  const sourcePath = relative(pagesRoot, file).replace(/\\/g, "/");
  const doc = parseFolioDoc(sourcePath, readFileSync(file, "utf8"));
  const merge = dataString(doc.data, "merge");
  const mergeIndex = dataString(doc.data, "mergeIndex") === "true";
  if (merge && !mergeIndex) continue;
  const route = routeFor(sourcePath, doc);
  visibleRoutes.add(route);
  docsByRoute.set(route, doc);
}

const aboutFile = routeFile("/about");
if (existsSync(aboutFile)) {
  const aboutHtml = readFileSync(aboutFile, "utf8");
  if (!/<h1[^>]*>你好，我是 Tomz。<\/h1>/.test(aboutHtml) ||
      !aboutHtml.includes(`<link rel="canonical" href="${routeUrl("/about")}">`) ||
      !aboutHtml.includes("慕思") ||
      !aboutHtml.includes(`src="${expectedBase}/musi-avatar.jpg"`) ||
      !aboutHtml.includes(`href="${expectedBase}/authors/musi"`) ||
      !aboutHtml.includes("知薇") ||
      !aboutHtml.includes(`src="${expectedBase}/zhiwei-avatar.webp"`) ||
      !aboutHtml.includes(`href="${expectedBase}/weekly"`)) {
    failures.push("/about: 静态正文、作者图像或内部链接缺失");
  }
}

for (const route of visibleRoutes) {
  const file = routeFile(route);
  if (!existsSync(file)) failures.push(`缺少静态页面: ${route} -> ${file}`);
}

const indexPath = resolve(distRoot, "index.html");
const notFoundPath = resolve(distRoot, "404.html");
const sitemapPath = resolve(distRoot, "sitemap.xml");
const robotsPath = resolve(distRoot, "robots.txt");
const redirectsPath = resolve(distRoot, "_redirects");
const serviceWorkerPath = resolve(distRoot, "sw.js");
const pwaDisabled = process.env.VITE_DISABLE_PWA === "1";
for (const file of [indexPath, notFoundPath, sitemapPath, robotsPath, ...(pwaDisabled ? [] : [serviceWorkerPath])]) {
  if (!existsSync(file)) failures.push(`缺少构建产物: ${file}`);
}

if (existsSync(indexPath)) {
  const html = readFileSync(indexPath, "utf8");
  const fonts = load(html)('link#site-fonts[rel="stylesheet"]').attr("href");
  const url = fonts && new URL(fonts, siteUrl);
  if (!url || url.origin !== "https://fonts.googleapis.cn" ||
      !url.searchParams.getAll("family").some((family) => family.startsWith("Noto Serif SC:")) ||
      url.searchParams.has("text") || url.searchParams.get("display") !== "swap") {
    failures.push("首页应加载在线 Noto Serif SC，不按站内文字裁剪");
  }
  if (readdirSync(distRoot, { recursive: true }).some((file) => /\.(?:woff2?|otf|ttf)$/i.test(file))) {
    failures.push("构建产物不应包含本地字体");
  }
  if (!html.includes(`<link rel="canonical" href="${siteUrl}${expectedBase}/">`)) failures.push("首页 canonical 缺失或 base 不正确");
  if (!html.includes('property="og:site_name" content="Tomz Dang"')) failures.push("首页缺少个人站 Open Graph 站点信息");
  if (!html.includes('type="application/ld+json"')) failures.push("首页缺少 JSON-LD");
  if ((html.match(/name="description"/g) || []).length !== 1) failures.push("首页 description meta 不是唯一值");
  if (!html.includes("独立开发与产品设计")) failures.push("首页缺少个人站定位");
  if (!html.includes("我是 Tomz，一名独立开发者和产品设计师")) failures.push("首页缺少个人介绍");
  if (html.includes(">MiraDocs</a>") || html.includes('href="/mira-docs-api') || html.includes('href="/design-md')) failures.push("顶部导航仍残留 MiraDocs 分类");
  if (!html.includes(">书架</a>")) failures.push("首页静态导航缺少书架");
}

if (existsSync(notFoundPath)) {
  const html = readFileSync(notFoundPath, "utf8");
  if (!html.includes('content="noindex,nofollow"')) failures.push("404 页面没有 noindex,nofollow");
}

const archiveFile = routeFile("/blogs");
if (existsSync(archiveFile)) {
  const index = load(readFileSync(archiveFile, "utf8"));
  const articles = new Set(index(".writing-archive .folio-entry-link").map((_, link) => index(link).attr("href")).get());
  for (const [route, doc] of docsByRoute) {
    if (!route.startsWith("/blogs/") || doc.status === "draft" || doc.data.draft) continue;
    if (doc.group !== "归档" && !articles.has(expectedBase + route)) failures.push(`博客静态列表缺少文章: ${route}`);
    const file = routeFile(route);
    if (!existsSync(file)) continue;
    const $ = load(readFileSync(file, "utf8"));
    const body = $(".folio-markdown[data-article-body]");
    if ($("main article.folio-doc-page > h1").text() !== doc.title || $("main h1").length !== 1) failures.push(`博客标题与正文不一致: ${route}`);
    if (body.length !== 1 || !body.text().trim()) failures.push(`博客静态正文缺失或重复: ${route}`);
    if (!$(".reading-meta .reading-authors a[rel=author]").length || !$(".reading-meta time[datetime]").length) failures.push(`博客缺少署名链接或日期: ${route}`);
    if (!$(".author-signature").length || !$("[data-folio-header]").length) failures.push(`博客缺少落款或导航: ${route}`);
    if (doc.date && !doc.data.publishedAt && !$(".reading-meta").text().includes(String(doc.date))) failures.push(`博客缺少发布日期: ${route}`);
    if (doc.group && $(".reading-column").text() !== doc.group) failures.push(`博客分类错误: ${route}`);
    if (!doc.cover && !doc.data.image && $(".reading-cover").length) failures.push(`纯文字文章不应使用替代题图: ${route}`);
    if ($(".reading-subscribe a").length !== 2) failures.push(`博客缺少订阅链接: ${route}`);
  }
}

// A magazine remains navigable with JavaScript disabled, including on a subpath.
const weeklyArchive = load(readFileSync(routeFile("/weekly"), "utf8"));
const covers = new Set(weeklyArchive(".journal-front, .journal-collection a.folio-entry").map((_, a) =>
  weeklyArchive(a).attr("href")).get());
let issueCount = 0, storyCount = 0;
for (const [route, doc] of docsByRoute) {
  if (!route.startsWith("/weekly/") || doc.status === "draft" || doc.data.draft) continue;
  const issue = route.match(/^\/weekly\/\d+/)?.[0];
  if (!issue || !existsSync(routeFile(route))) continue;
  const $ = load(readFileSync(routeFile(route), "utf8"));
  const body = $("[data-article-body]");
  if ($("main h1").length !== 1 || body.length !== 1 || !body.text().trim()) failures.push("见π静态阅读器缺失或重复 " + route);
  if (!$(".reading-meta [rel=author]").length || !$("time[data-content-time=published]").length) failures.push("见π缺少署名或日期 " + route);
  const ids = new Set(body.find("[id]").map((_, el) => $(el).attr("id")).get());
  for (const link of $(".folio-toc a").toArray()) {
    const target = $(link).attr("href")?.slice(1);
    if (!ids.has(target)) failures.push("见π目录锚点缺失 " + route + "#" + target);
  }
  if (route === issue) {
    issueCount++;
    if (!covers.has(expectedBase + route)) failures.push("见π缺少往期入口 " + route);
    const jacket = $(".journal-plate img").attr("src");
    if (!jacket || body.find("img").toArray().some((img) => $(img).attr("src") === jacket)) failures.push("见π封面缺失或重复 " + route);
  } else {
    storyCount++;
    const back = $(".reading-tools a").attr("href")?.split("#")[0];
    if (back !== expectedBase + issue) failures.push("见π返回目标错误 " + route);
    for (const link of $(".folio-page-nav a").toArray()) {
      if (!$(link).attr("href")?.startsWith(expectedBase + issue + "/")) failures.push("见π文章翻页跨期 " + route);
    }
  }
}
console.log("见π静态阅读校验", issueCount, "期", storyCount, "篇");

const projectEntries = [...docsByRoute.entries()].filter(([route]) =>
  route.startsWith("/projects/"),
);
for (const [route, doc] of projectEntries) {
  const file = routeFile(route);
  if (!existsSync(file)) continue;
  const html = readFileSync(file, "utf8");
  if (!html.includes(`<link rel="canonical" href="${routeUrl(route)}">`)) {
    failures.push(`项目页 canonical 错误: ${route}`);
  }
  if (!html.includes(`<h1>${doc.title}</h1>`)) {
    failures.push(`项目页标题与元数据不一致: ${route}`);
  }
  if (!html.includes('"author":[{"@type":"Person","name":"Tomz Dang"}]')) {
    failures.push(`项目页 JSON-LD 作者不是 Tomz: ${route}`);
  }
  if (existsSync(routeFile(`${route}/index`))) {
    failures.push(`项目页生成了冗余 index 路由: ${route}/index`);
  }
}

const books = bookManifests();
if (!books.length) {
  failures.push("没有找到 Book Manifest");
} else {
  const shelfFile = routeFile("/books");
  if (!existsSync(shelfFile)) {
    failures.push("书架静态首页缺失: /books");
  } else {
    const html = readFileSync(shelfFile, "utf8");
    if (!html.includes(`<link rel="canonical" href="${routeUrl("/books")}">`)) failures.push("/books canonical 缺失或 base 不正确");
    if (!html.includes('"@type":"CollectionPage"')) failures.push("/books 缺少 CollectionPage JSON-LD");
    for (const book of books) {
      if (!html.includes(book.title)) failures.push(`/books 未展示书目: ${book.title}`);
      if (book.cover && !html.includes(book.cover)) failures.push(`/books 未展示书封: ${book.title}`);
    }
  }

  const redirects = existsSync(redirectsPath) ? readFileSync(redirectsPath, "utf8") : "";
  if (!existsSync(redirectsPath)) failures.push("缺少迁移重定向文件 dist/_redirects");
  for (const legacy of ["/about/origin", "/about/origin/"]) {
    const rule = `${legacy} https://mira.tomz.io/about/origin/ 301`;
    if (!redirects.includes(rule)) failures.push(`缺少 Mira 文档永久重定向: ${rule}`);
  }

  for (const book of books) {
    const bookRoute = `/books/${book.id}`;
    const bookFile = routeFile(bookRoute);
    const entryFiles = markdownFiles(resolve(booksRoot, book.id));
    if (!existsSync(bookFile)) {
      failures.push(`缺少书首页: ${bookRoute}`);
    } else {
      const html = readFileSync(bookFile, "utf8");
      if (!html.includes(`<link rel="canonical" href="${routeUrl(bookRoute)}">`)) failures.push(`书首页 canonical 错误: ${bookRoute}`);
      if (!html.includes('"@type":"CollectionPage"')) failures.push(`书首页缺少 CollectionPage JSON-LD: ${bookRoute}`);
      if (!html.includes('"@type":"ItemList"')) failures.push(`书首页缺少 ItemList JSON-LD: ${bookRoute}`);
      if (book.cover && !html.includes(book.cover)) failures.push(`书首页未展示书封: ${bookRoute}`);
      if (book.cover && !html.includes('"image"')) failures.push(`书首页 JSON-LD 缺少书封 image: ${bookRoute}`);
      for (const entryFile of entryFiles) {
        const slug = relative(resolve(booksRoot, book.id), entryFile).replace(/\\/g, "/").replace(/\.md$/i, "");
        const entryRoute = `${bookRoute}/${slug}`;
        const doc = docsByRoute.get(entryRoute);
        if (doc && !html.includes(doc.title)) failures.push(`书首页未列出条目: ${entryRoute}`);
      }
    }

    for (const entryFile of entryFiles) {
      const slug = relative(resolve(booksRoot, book.id), entryFile).replace(/\\/g, "/").replace(/\.md$/i, "");
      const entryRoute = `${bookRoute}/${slug}`;
      const entryStaticFile = routeFile(entryRoute);
      if (!existsSync(entryStaticFile)) continue;
      const html = readFileSync(entryStaticFile, "utf8");
      if (!html.includes(`<link rel="canonical" href="${routeUrl(entryRoute)}">`)) failures.push(`迁移条目 canonical 错误: ${entryRoute}`);
      if (!html.includes('"@type":"Article"')) failures.push(`迁移条目 JSON-LD 不是 Article: ${entryRoute}`);
      if (!html.includes('"author"')) failures.push(`迁移条目 JSON-LD 缺少 author: ${entryRoute}`);
      const doc = docsByRoute.get(entryRoute);
      if (doc?.date && !html.includes('"datePublished"')) failures.push(`迁移条目 JSON-LD 缺少 datePublished: ${entryRoute}`);

      if (book.legacyPrefix) {
        const legacyRoute = `${book.legacyPrefix}/${slug}`;
        if (existsSync(routeFile(legacyRoute))) failures.push(`旧 Blog 静态正文仍存在: ${legacyRoute}`);
        if (redirects && !redirects.includes(`${legacyRoute} ${entryRoute} 301`)) failures.push(`缺少永久重定向: ${legacyRoute} -> ${entryRoute}`);
      }
    }
  }
}

if (existsSync(sitemapPath)) {
  const sitemap = readFileSync(sitemapPath, "utf8");
  for (const route of visibleRoutes) {
    const url = routeUrl(route);
    if (!sitemap.includes(`<loc>${url}</loc>`)) failures.push(`sitemap 缺少路由: ${route}`);
  }
  for (const book of books) {
    for (const route of ["/books", `/books/${book.id}`]) {
      const url = routeUrl(route);
      if (!sitemap.includes(`<loc>${url}</loc>`)) failures.push(`sitemap 缺少书架 canonical: ${route}`);
    }
    if (book.legacyPrefix && sitemap.includes(`${book.legacyPrefix}/`)) failures.push(`sitemap 仍包含旧 Blog 内容: ${book.legacyPrefix}`);
  }
  for (const fragment of [
    "/mira-docs-api/",
    "/design-md/",
    "/about/origin/",
    "/about/author/",
    "/learning/",
    "/blogs/product-journal/",
    "/blogs/engineering/",
    "/blogs/agent-learning/",
    "/blogs/bible-notes/",
  ]) {
    if (sitemap.includes(fragment)) failures.push(`sitemap 仍包含已删除内容: ${fragment}`);
  }
}

if (pwaDisabled) {
  if (existsSync(serviceWorkerPath)) failures.push("PWA-disabled build still contains a generated worker");
  if (existsSync(resolve(distRoot, "manifest.webmanifest"))) failures.push("PWA-disabled build still contains a manifest");
  for (const route of visibleRoutes) {
    const file = routeFile(route);
    if (existsSync(file) && /<link\b[^>]*\brel=["\']manifest["\']/i.test(readFileSync(file, "utf8"))) {
      failures.push("PWA-disabled page still links a manifest: " + route);
    }
  }
} else if (existsSync(serviceWorkerPath)) {
  const serviceWorker = readFileSync(serviceWorkerPath, "utf8");
  // The origin resolves navigations, redirects and real 404s. The only
  // offline HTML is a prior successful request for the same public URL.
  if (/NavigationRoute|createHandlerBoundToURL|url:["'][^"'?]+\.html|assets\/(?:mermaid|cytoscape|katex|Ideas)/.test(serviceWorker)) {
    failures.push("PWA 不能用首页替代导航、预缓存 HTML 或下载按需资源");
  }
  if (!serviceWorker.includes("NetworkFirst") || !serviceWorker.includes("tomz-public-reading-" + expectedBase + "/")) {
    failures.push("PWA 缺少本作用域的联网优先阅读缓存");
  }
}

if (existsSync(robotsPath)) {
  const robots = readFileSync(robotsPath, "utf8");
  const expected = `Sitemap: ${siteUrl}${expectedBase}/sitemap.xml`;
  if (!robots.includes(expected)) failures.push("robots.txt sitemap 地址不正确");
}

for (const route of [
  "/about/origin",
  "/about/author",
  "/mira-docs-api/guide/what-is-mira-docs",
  "/design-md/视觉/product-design-system",
  "/learning/about",
  "/blogs/product-journal/2026-07-05-open-source-agent-ecosystem",
  "/blogs/engineering/insight-capture-pipeline",
  "/blogs/agent-learning/agent-is-an-old-dream",
  "/blogs/bible-notes/psalm-6-when-god-seems-silent",
]) {
  if (existsSync(routeFile(route))) failures.push(`已删除静态页面仍存在: ${route}`);
}

if (failures.length) {
  console.error("Homepage V1 / Bookshelf V2 静态产物检查失败：");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Homepage V1 / Bookshelf V2 static output passed: ${visibleRoutes.size} content routes; ${books.length} books; migration SEO and redirects verified.`);
