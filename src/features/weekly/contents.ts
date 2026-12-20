import { load } from "cheerio";
import { renderFolioMarkdown } from "@uichat-mira/folio";
import type { Doc } from "../../content/publication";

export type IssueSection = { title: string; entries: Doc[] };

// The issue editor's links, not filenames or Git dates, define reading order.
// Outside links and reprinted blog links stay in the original editorial text.
export function issueContents(issue: Doc, articles: Doc[]) {
  const $ = load(renderFolioMarkdown(issue.body), null, false);
  const remaining = new Map(articles.map((doc) => [doc.path, doc]));
  const sections: IssueSection[] = [];
  let group: IssueSection = { title: "本期文章", entries: [] };
  sections.push(group);
  $("h2, a[href]").each((_, el) => {
    const entry = $(el);
    if (entry.is("h2")) {
      const title = entry.clone();
      title.find(".md-anchor").remove();
      group = { title: title.text().trim(), entries: [] };
      sections.push(group);
      return;
    }
    const path = entry
      .attr("href")!
      .replace(/^https:\/\/tomz\.io\//, "/")
      .split(/[?#]/)[0]
      .replace(/\/$/, "");
    const article = remaining.get(path);
    if (article) {
      group.entries.push(article);
      remaining.delete(path);
    }
  });
  if (remaining.size) {
    throw Error(`${issue.sourcePath}: issue directory missing ${[...remaining.keys()].join(", ")}`);
  }
  const groups = sections.filter((s) => s.entries.length);
  const entries = groups.flatMap((s) => s.entries);
  const firstInSection = groups.map((s) => s.entries[0]);
  // Choose a range of sections, then fill shorter issues in editorial order.
  const featured = [...new Set([...firstInSection, ...entries])].slice(0, 3);
  return { groups, entries, featured };
}
