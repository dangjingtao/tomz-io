import { momentFromArticle } from "./moment";
import { weeklyIssueIndexDocs } from "../weekly/weekly-utils";
import { compareWeeklyDocs, type Doc } from "../../content/publication";
import { blogPosts, publishedDay } from "../blog/writing";

// An image and a continuous excerpt must come from the same signed article.
// Walking newest first naturally keeps the last eligible piece between builds.
export function recentMoment(posts: Doc[]) {
  for (const post of posts) {
    if (post.author[0] !== "tomz" || !publishedDay(post)) continue;
    const moment = momentFromArticle(post);
    if (moment) return { post, ...moment };
  }
}

export function homeEdition(docs: Doc[]) {
  const posts = blogPosts(docs);
  const issues = weeklyIssueIndexDocs(docs).sort(compareWeeklyDocs);
  const book = docs.some((d) => d.book === "qishu");
  return { posts, issues, book, moment: recentMoment(posts) };
}
