import { compareBlogDocs, type Doc } from "../../content/publication";
import { contentDay } from "../../content/content-time";
import { authorProfiles, type AuthorKey } from "../../content/author-profiles";

export function blogPosts(docs: readonly Doc[]) {
  return docs.filter((d) => d.root === "blogs" && d.group !== "归档").sort(compareBlogDocs);
}

// Use the site's +08 calendar even for UTC Git timestamps. Do not invent a day for an undated post.
export function publishedDay(doc: Doc) {
  return contentDay(doc.publishedAt || doc.date) ?? "";
}

export function authorLink(id: AuthorKey) {
  const label = authorProfiles[id].name;
  const href = {
    tomz: "/about#about-intro-title",
    mira: "/about#about-mira-title",
    zhiwei: "/about#about-zhiwei-title",
    "t-zt": "/submissions/t-zt",
    "simon-willison": "https://simonwillison.net/",
  }[id];
  return { label, href };
}
export function writingEntry(doc: Doc, search = "") {
  const meta = doc.author.flatMap((id, i) => [...(i ? [" × "] : []), authorLink(id)]);
  return {
    href: doc.path + search,
    title: doc.title,
    description: doc.description,
    date: publishedDay(doc),
    group: doc.group,
    titleLang: doc.data.lang === "en" ? "en" : undefined,
    meta: [...meta, "　·　" + doc.group],
  };
}

export function categoryQuery(group: string) {
  return group ? "?category=" + encodeURIComponent(group) : "";
}
export function archive(docs: readonly Doc[], requested: string | null) {
  const all = blogPosts(docs);
  const groups = [...new Set(all.map((d) => d.group))];
  const category = requested && groups.includes(requested) ? requested : "";
  const posts = category ? all.filter((d) => d.group === category) : all;
  const months = new Map<string, Doc[]>();
  for (const doc of posts) {
    const month = publishedDay(doc).slice(0, 7);
    const rows = months.get(month) ?? [];
    rows.push(doc);
    months.set(month, rows);
  }
  return { all, posts, category, groups, months, search: categoryQuery(category) };
}

// Archive order runs newest first. Previous leads back in time within the chosen column.
export function readingLinks(doc: Doc, docs: readonly Doc[], category: string | null) {
  const all = blogPosts(docs);
  const active = category === doc.group ? category : "";
  const search = categoryQuery(active);
  const posts = active ? all.filter((d) => d.group === active) : all;
  const i = posts.findIndex((d) => d.path === doc.path);
  const target = (d?: Doc) => (d ? { path: d.path + search, title: d.title } : undefined);
  const previous = i < 0 ? undefined : posts[i + 1],
    next = posts[i - 1];
  const tags = new Set(doc.tags);
  const day = publishedDay(doc);
  const related = all
    .filter(
      (d) =>
        d !== previous &&
        d !== next &&
        d.path !== doc.path &&
        (d.data.lang ?? "zh") === (doc.data.lang ?? "zh"),
    )
    .map((d) => ({
      d,
      shared: d.tags.filter((tag) => tags.has(tag)).length,
      sameColumn: d.group === doc.group,
      sameDayInColumn: Boolean(day && d.group === doc.group && publishedDay(d) === day),
    }))
    .filter((row) => row.shared > 0 || row.sameDayInColumn)
    .sort(
      (a, b) =>
        Number(b.sameDayInColumn) - Number(a.sameDayInColumn) ||
        b.shared - a.shared ||
        Number(b.sameColumn) - Number(a.sameColumn),
    )
    .slice(0, 2)
    .map((row) => row.d);
  return { previous: target(previous), next: target(next), related, search };
}
