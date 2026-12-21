import { weeklyIssueIndexDocs } from "../weekly/weekly-utils";
import { compareDocs, compareWeeklyDocs, type Doc } from "../../content/publication";
import { blogPosts } from "../blog/writing";

export function homeEdition(docs: Doc[]) {
  const posts = blogPosts(docs);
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
