import { readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { parseFolioDoc } from "@uichat-mira/folio";
import { routeFile } from "./route-file.mjs";
import { collectBookCatalog } from "./generate-book-catalog.mjs";
import {
  authorNames,
  canonicalFromHtml,
  filesUnder,
  isArticle,
  jsonLdObjects,
} from "./static-article-source.mjs";

const SITE = "https://tomz.io";
const SECTIONS = new Set(["blogs", "weekly", "books", "submissions"]);
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function canonical(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Published Article has no canonical URL");
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Invalid published Article canonical: " + value);
  }
  if (
    url.origin !== SITE ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("Invalid published Article canonical: " + value);
  }
  return url.toString();
}

function identity(value) {
  return canonical(value).replace(/\/$/, "");
}

// JSON Feed 1.1 item.image comes from the final published Article image,
// never from Markdown text, a filename convention, or a second cover list.
function publishedIssueImage(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Published Issue has no Article image");
  }
  let image;
  try {
    image = new URL(value);
  } catch {
    throw new Error("Invalid published Issue image: " + value);
  }
  if (
    image.protocol !== "https:" ||
    !["https://tomz.io", "https://assets.tomz.io"].includes(image.origin) ||
    image.username ||
    image.password ||
    image.hash ||
    image.pathname === "/" ||
    image.pathname.endsWith("/tomz-avatar.png") || image.pathname.endsWith("/tomz-mark.png")
  ) {
    throw new Error("Untrusted or placeholder published Issue image: " + value);
  }
  return image.toString();
}

function dateParts(value, field) {
  if (value == null || value === "") return {};
  if (typeof value !== "string") throw new Error("Invalid " + field + ": not a string");
  if (!DATE_ONLY.test(value) && !RFC3339.test(value)) {
    throw new Error("Invalid " + field + " precision: " + value);
  }
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    (RFC3339.test(value) && !Number.isFinite(Date.parse(value)))
  ) {
    throw new Error("Invalid " + field + " date: " + value);
  }
  if (DATE_ONLY.test(value)) return { date: value, precision: "date" };
  return { date: value, precision: "datetime" };
}

// Match a published route to its real source path; this is not a path-based
// guess about Issue membership. Issue linkage requires explicit frontmatter.
function sourceRoute(url, homepage) {
  const pathname = new URL(url).pathname.replace(/\/$/, "") || "/";
  const base = new URL(homepage).pathname.replace(/\/$/, "");
  return base && (pathname === base || pathname.startsWith(base + "/"))
    ? pathname.slice(base.length) || "/"
    : pathname;
}

function sourceMetadata(pagesRoot) {
  const byRoute = new Map();
  const issues = new Map();
  const draftIssues = new Set();
  for (const file of filesUnder(pagesRoot).filter((p) => p.endsWith(".md") && !/\/README\.md$/i.test(p))) {
    const source = relative(pagesRoot, file).split(sep).join("/");
    const doc = parseFolioDoc(source, readFileSync(file, "utf8"));
    const meta = doc.data || {};
    if (meta.merge && String(meta.mergeIndex) !== "true") continue;
    const section = source.split("/")[0];
    const number = Number(Array.isArray(meta.issue) ? meta.issue[0] : meta.issue);
    const issue = Number.isInteger(number) && number > 0 ? number : undefined;
    const isIssueIndex =
      section === "weekly" && /^weekly\/[^/]+\/index\.md$/.test(source) && issue !== undefined;
    const hasDeclaredCover = typeof meta.cover === "string" && Boolean(meta.cover.trim());
    const hidden = ["draft", "deleted"].includes(meta.status) || String(meta.draft) === "true";
    const record = { section, issue, isIssueIndex, hasDeclaredCover, hidden };
    byRoute.set(doc.path.replace(/\/$/, "") || "/", record);
    if (isIssueIndex) {
      if (issues.has(issue)) throw new Error("Duplicate source Issue metadata: " + issue);
      issues.set(issue, doc.path.replace(/\/$/, "") || "/");
      if (hidden) draftIssues.add(issue);
    }
  }
  return { byRoute, issues, draftIssues };
}

function bookMembership(catalog, homepage) {
  const byRoute = new Map();
  for (const book of catalog.books) {
    for (const entry of book.entries) {
      const url = canonical(entry.url);
      const route = sourceRoute(url, homepage);
      const current = byRoute.get(route) || [];
      if (!current.some((relation) => relation.id === book.id)) {
        current.push({ id: book.id, position: entry.position });
      }
      byRoute.set(route, current);
    }
  }
  for (const relations of byRoute.values()) relations.sort((a, b) => a.id.localeCompare(b.id));
  return byRoute;
}

/**
 * All activity items come from built public Article JSON-LD. Source frontmatter
 * provides only confirmed Issue relationships, and CollectionPage provides
 * only confirmed Book membership. No independent publication list is stored.
 */
export function collectFeedEntries({ distRoot, pagesRoot, catalog = collectBookCatalog(distRoot) }) {
  const homepageHtml = readFileSync(resolve(distRoot, "index.html"), "utf8");
  const homepage = canonical(canonicalFromHtml(homepageHtml));
  if (!homepage.endsWith("/")) throw new Error("Homepage canonical must end in /");
  const { byRoute, issues, draftIssues } = sourceMetadata(pagesRoot);
  const booksByRoute = bookMembership(catalog, homepage);
  const records = new Map();

  for (const file of filesUnder(distRoot)
    .filter((p) => p.endsWith(".html"))
    .sort()) {
    const section = relative(distRoot, file).split(sep)[0].replace(/\.html$/, "");
    if (!SECTIONS.has(section)) continue;
    const html = readFileSync(file, "utf8");
    const article = jsonLdObjects(html, { strict: true }).find(isArticle);
    if (!article) continue;
    const url = canonical(canonicalFromHtml(html));
    if (article.url && identity(article.url) !== identity(url)) {
      throw new Error("Article JSON-LD URL differs from canonical: " + file);
    }
    const key = identity(url);
    const title =
      typeof article.headline === "string" && article.headline.trim()
        ? article.headline.trim()
        : typeof article.name === "string" && article.name.trim()
          ? article.name.trim()
          : "";
    if (!title) throw new Error("Published Article lacks a title: " + file);
    const description = typeof article.description === "string" ? article.description.trim() : "";
    const route = sourceRoute(url, homepage);
    const source = byRoute.get(route);
    if (source?.hidden || (source?.issue && draftIssues.has(source.issue))) continue;
    const published = dateParts(article.datePublished, "datePublished");
    const modified = dateParts(article.dateModified, "dateModified");
    const names = authorNames(article.author);
    if (source?.isIssueIndex && !source.hasDeclaredCover) {
      throw new Error("Published Issue source has no declared cover: " + route);
    }
    const issueImage = source?.isIssueIndex ? publishedIssueImage(article.image) : undefined;

    const item = {
      id: url,
      url,
      title,
      ...(issueImage ? { image: issueImage } : {}),
      ...(description ? { summary: description } : {}),
      content_text: description || title,
      ...(published.precision === "datetime" ? { date_published: published.date } : {}),
      ...(modified.precision === "datetime" ? { date_modified: modified.date } : {}),
      ...(names.length ? { authors: names.map((name) => ({ name })) } : {}),
      _tomzio: {
        kind: source?.isIssueIndex ? "issue" : "article",
        section,
        ...(published.precision
          ? {
              publishedPrecision: published.precision,
              ...(published.precision === "date" ? { publishedDate: published.date } : {}),
            }
          : {}),
      },
    };
    // A legacy/alias output may declare an already-published canonical.
    // Prefer the file at that canonical route rather than arbitrary scan order.
    const preferred = file === resolve(routeFile(distRoot, route));
    const previous = records.get(key);
    if (!previous || (preferred && !previous.preferred)) {
      records.set(key, {
        item,
        route,
        issue: source?.issue,
        parts: source?.isIssueIndex ? article.hasPart : undefined,
        modified: modified.date,
        published: published.date,
        preferred,
      });
    }
  }

  // Resolve Issue references only after confirming the Issue index is itself
  // a published Article, never merely because an article has /weekly/N/ in its URL.
  const issueRefs = new Map();
  for (const [number, route] of issues) {
    const record = [...records.values()].find(
      (value) => value.route === route && value.item._tomzio.kind === "issue",
    );
    if (record) issueRefs.set(number, { number, url: record.item.url });
  }

  const bookInfo = new Map(catalog.books.map((book) => [book.id, book]));
  for (const record of records.values()) {
    if (record.issue && issueRefs.has(record.issue) && record.item._tomzio.section === "weekly") {
      record.item._tomzio.issue = issueRefs.get(record.issue);
    }
    const books = booksByRoute.get(record.route);
    const item = record.item;
    if (books?.length) item._tomzio.books = books;
    if (item._tomzio.section === "books" && books?.length) {
      const book = bookInfo.get(books[0].id);
      // The catalog is a root-domain contract even for a compatibility
      // build. Resolve the same book against this feed's actual base.
      const target = new URL(new URL(book.url).pathname.slice(1), homepage).href;
      record.book = { title: book.title, url: target, description: book.description };
      item.content_text = [item.content_text, `《${book.title}》｜${book.description}`, target].join("\n\n");
    }
    if (record.parts !== undefined) {
      if (!Array.isArray(record.parts)) throw Error("Invalid Issue directory " + item.id);
      const used = new Set();
      const contents = record.parts.map((part, i) => {
        const child = records.get(identity(part.url));
        if (
          !child ||
          child.item._tomzio.kind !== "article" ||
          child.item._tomzio.section !== "weekly" ||
          child.issue !== record.issue ||
          part["@type"] !== "Article" ||
          part.position !== i + 1 ||
          child.item.title !== part.headline ||
          used.has(child.item.id)
        ) {
          throw Error("Unconfirmed or duplicate Issue directory entry: " + part.url);
        }
        used.add(child.item.id);
        const { title, url, authors } = child.item;
        return { title, url, ...(authors?.length ? { authors } : {}) };
      });
      for (const other of records.values()) {
        if (
          other !== record &&
          other.issue === record.issue &&
          other.item._tomzio.section === "weekly" &&
          !used.has(other.item.id)
        )
          throw Error("Missing published Issue entry: " + other.item.id);
      }
      item._tomzio.contents = contents;
      if (contents.length) {
        const lines = contents.map(({ title, url }, i) => `${i + 1}. ${title}\n${url}`);
        item.content_text += "\n\n本期目录\n" + lines.join("\n");
      }
    }
  }
  if (!records.size) throw new Error("No published Article metadata found for JSON Feed");
  return { homepage, records: [...records.values()] };
}
