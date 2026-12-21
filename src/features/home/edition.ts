import { weeklyIssueIndexDocs } from "../weekly/weekly-utils";
import { compareBlogDocs, compareDocs, compareWeeklyDocs, type Doc } from "../../content/publication";
import { contentTimeSortValue } from "../../content/content-time";

// Use the site's +08 calendar even for UTC Git timestamps. Do not invent a day for an undated post.
export function publishedDay(doc: Doc) {
  const timestamp = contentTimeSortValue(doc.publishedAt || doc.date);
  return timestamp ? new Date(timestamp + 8 * 3600000).toISOString().slice(0, 10) : "";
}

export function homeEdition(docs: Doc[]) {
  const posts = docs.filter((d) => d.root === "blogs" && d.group !== "归档").sort(compareBlogDocs);
  const issue = weeklyIssueIndexDocs(docs).sort(compareWeeklyDocs)[0];
  const book = docs.some((d) => d.book === "qishu");
  const stories = issue ? docs.filter((d) => d.path.startsWith(issue.path + "/")).sort(compareDocs) : [];
  // Give the opening, the first feature and the middle of the issue a place.
  // Older issues without a structured contents page fall back to reading order.
  const byPath = new Map(stories.map((d) => [d.path, d]));
  const chapters =
    issue?.body.split(/^## /m).flatMap((section) => {
      const path = section.match(/^### \[.+?\]\((\/weekly\/[^)]+)\)/m)?.[1];
      const entry = path && byPath.get(path);
      return entry ? [entry] : [];
    }) ?? [];
  const selected = [...chapters.slice(0, 2), ...chapters.slice(Math.floor(chapters.length / 2)), ...chapters];
  return { posts, issue, book, picks: [...new Set([...selected, ...stories])].slice(0, 3) };
}
