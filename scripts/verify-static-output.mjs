import { existsSync, readFileSync, readdirSync } from "node:fs";
import { relative, resolve } from "node:path";
import { parseFolioDoc } from "@uichat-mira/folio";
import { load } from "cheerio";
import { parseBookManifest } from "../src/content/book-manifest.ts";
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

function routeFile(route) {
  if (route === "/") return resolve(distRoot, "index.html");
  return resolve(distRoot, route.replace(/^\//, ""), "index.html");
}

function routeUrl(route) {
  return `${siteUrl}${expectedBase}${route === "/" ? "/" : `${route}/`}`;
}

function bookManifests() {
  if (!existsSync(booksRoot)) return [];
  return readdirSync(booksRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => resolve(booksRoot, entry.name, "_book.yml"))
    .filter(existsSync)
    .map((path) => parseBookManifest(readFileSync(path, "utf8"), path))
    .filter((book) => !["draft", "archived"].includes(book.status));
}

const failures = [];
for (const removedRoot of removedRoots) {
  if (existsSync(resolve(pagesRoot, removedRoot))) failures.push(`已删除分类仍存在: ${removedRoot}`);
}
for (const category of removedBlogCategories) {
  if (existsSync(resolve(pagesRoot, "blogs", category))) failures.push(`已删除博客分类仍存在: ${category}`);
}

const visibleRoutes = new Set(["/", "/about", "/blogs", "/books", "/weekly", "/works", "/projects", "/authors", "/search"]);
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
  if (!html.includes(`<link rel="canonical" href="${siteUrl}${expectedBase}/">`)) failures.push("首页 canonical 缺失或 base 不正确");
  if (!html.includes('property="og:site_name" content="Tomz Dang"')) failures.push("首页缺少个人站 Open Graph 站点信息");
  if (!html.includes('type="application/ld+json"')) failures.push("首页缺少 JSON-LD");
  if ((html.match(/name="description"/g) || []).length !== 1) failures.push("首页 description meta 不是唯一值");
  if (!html.includes("独立作者的数字图书馆")) failures.push("首页缺少个人站定位");
  const $ = load(html);
  if ($("h1").text() !== "Tomz" || !$(".ancient-tree img[alt]").attr("src")?.endsWith("/brand/ancient-tree.webp")) {
    failures.push("首页缺少独立作者或古树插图");
  }
  const links = $(".home-writing li h3 a").map((_, a) => $(a).attr("href")).get();
  const dates = $(".home-writing li time").map((_, t) => $(t).attr("datetime")).get();
  const toTime = (s) => Date.parse(s.length === 10 ? s + "T00:00:00+08:00" : s);
  if (!links.length || links.some((link) => !link.startsWith(expectedBase + "/blogs/")) ||
      dates.length !== links.length || dates.some((s,i) => i && toTime(s) > toTime(dates[i-1]))) {
    failures.push("首页近作缺失、顺序错误或混入杂志");
  }
  const latest = [...docsByRoute.keys()].filter((path) => /^\/weekly\/\d+$/.test(path))
    .sort((a,b) => Number(b.split("/").at(-1)) - Number(a.split("/").at(-1)))[0];
  const issue = docsByRoute.get(latest);
  if (issue) {
    const cover = $(".magazine .cover img").attr("src");
    const source = issue.cover.startsWith("/") ? expectedBase + issue.cover : issue.cover;
    if (source !== cover || $(".magazine h3 a").attr("href") !== expectedBase + latest ||
        !$(".magazine li > a").length || !$(".magazine li > a").toArray().every(
          (node) => $(node).attr("href").startsWith(expectedBase + latest + "/"))) {
      failures.push("首页期刊不是最新已发行目录与封面");
    }
  }
  if (!html.includes("我是 Tomz，一名独立开发者和产品设计师")) failures.push("首页缺少个人介绍");
  if (html.includes(">MiraDocs</a>") || html.includes('href="/mira-docs-api') || html.includes('href="/design-md')) failures.push("顶部导航仍残留 MiraDocs 分类");
  if (!html.includes(">书架</a>")) failures.push("首页静态导航缺少书架");
}

if (existsSync(notFoundPath)) {
  const html = readFileSync(notFoundPath, "utf8");
  if (!html.includes('content="noindex,nofollow"')) failures.push("404 页面没有 noindex,nofollow");
}

for (const [route, doc] of docsByRoute) {
  const file = routeFile(route);
  if (!existsSync(file)) continue;
  const $ = load(readFileSync(file, "utf8"));
  const expect = (value, why) => { if (!value) failures.push(`${route}: ${why}`); };
  const byline = $(".byline [data-author]").map((_, e) => $(e).attr("data-author")).get();
  const signature = $(".author-signature [data-author]").map((_, e) => $(e).attr("data-author")).get();
  const declared = Array.isArray(doc.data.author) ? doc.data.author : String(doc.data.author).split(/\s*[|,，]\s*/);
  const json = JSON.parse($('script[type="application/ld+json"]').first().text());
  expect($("main h1").length === 1 && $("main h1").text().trim() === doc.title, "静态标题不唯一或与原文不符");
  expect($("[data-article-body]").length === 1 && $("[data-article-body]").text().trim(), "缺少静态正文");
  expect($('link[rel="canonical"]').attr("href") === routeUrl(route), "canonical 与路由不符");
  expect($('nav#navigation a[href="' + expectedBase + '/books"]').length === 1, "主导航缺少书架");
  for (const [index, id] of byline.entries()) {
    const destination = docsByRoute.has("/submissions/" + id) ? "/submissions/" + id : "/authors/" + id;
    expect($(".byline a[data-author]").eq(index).attr("href") === expectedBase + destination, "文章作者链接不符 " + id);
    expect($(".author-signature a[data-author]").eq(index).attr("href") === expectedBase + destination, "落款作者链接不符 " + id);
    expect(json.author?.[index]?.url === routeUrl(destination), "结构化数据作者链接不符 " + id);
    expect(existsSync(routeFile(destination)), "作者页不存在 " + id);
  }
  if (/^\/submissions\/[^/]+\/[^/]+/.test(route)) {
    expect($("[data-article-body]").text().includes("免责声明"), "来稿免责声明缺失");
  }
  expect(byline.join() === declared.join() && signature.join() === byline.join(), "文章署名缺失或顺序错误");
  expect($(".byline [data-author]").map((_, e) => $(e).text()).get().join() === json.author?.map(a => a.name).join(), "JSON-LD 署名与静态正文不符");
  for (const [kind, field] of [["published", "datePublished"], ["modified", "dateModified"]]) {
    const time = $('.article-header time[data-content-time="' + kind + '"]');
    expect(time.text() && time.attr("datetime") === json[field], "时间字段缺失或不一致 " + field);
  }
  if (route.startsWith("/blogs/")) {
    expect(!doc.group || $(".article-header").text().includes(doc.group), "博客文章分类缺失");
  }
  if (route.startsWith("/projects/")) {
    expect(byline.join() === "tomz" && json.author[0].name === "Tomz Dang", "项目署名错误");
    expect(!existsSync(routeFile(route + "/index")), "生成了冗余 index 路由");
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
  // An MPA worker must let the origin resolve every navigation, including
  // /about/origin and the legacy article redirects. No HTML fallback at all.
  if (/NavigationRoute|createHandlerBoundToURL|url:["'][^"'?]+\.html|assets\/optional\//.test(serviceWorker)) {
    failures.push("PWA 不能接管页面导航，预缓存 HTML 或下载按需资源");
  }
  const version = JSON.parse(readFileSync(resolve(distRoot, "folio-version.json"), "utf8"));
  if (!version.version || !serviceWorker.includes(version.version) || !serviceWorker.includes("SKIP_WAITING")) {
    failures.push("PWA 缺少静态内容版本或更新机制");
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
  console.error("Folio 静态产物检查失败：");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Folio static output passed: ${visibleRoutes.size} content routes; ${books.length} books; migration SEO and redirects verified.`);
