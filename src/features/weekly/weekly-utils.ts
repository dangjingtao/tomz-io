import { renderFolioMarkdown } from "@uichat-mira/folio";
import policy from "../../../site-policy.json";
import { lexer, walkTokens } from "marked";
import { compareWeeklyDocs, type Doc } from "../../content/publication";

export function weeklyIssueNumber(doc: Doc) {
  if (doc.root === "weekly") {
    const directoryIssue = doc.directory.split("/").filter(Boolean)[0];
    if (directoryIssue && /^\d+$/.test(directoryIssue)) {
      return Number(directoryIssue);
    }
  }
  return doc.issue ?? doc.order;
}

export function weeklyDisplayTitle(doc: Doc) {
  return doc.title.replace(/^(?:见π|周刊)\s*#?\d+\s*[｜|：:·-]\s*/, "");
}

export function isWeeklyIssueIndexDoc(doc: Doc) {
  if (doc.root !== "weekly") return false;
  const segments = doc.path.split("/").filter(Boolean);
  return segments.length === 2 && /^\d+$/.test(segments[1] || "");
}

export function weeklyIssueIndexDocs(docs: Doc[]) {
  return docs.filter(isWeeklyIssueIndexDoc).sort(compareWeeklyDocs);
}

export function weeklyIssuePath(doc: Doc) {
  return `/weekly/${issueNumber(doc)}`;
}

export function issueNumber(doc: Doc) {
  return String(weeklyIssueNumber(doc)).padStart(3, "0");
}

// The issue's published links own the reading order. Markdown also links to
// previous issues, outside sources and blogs, none of which are adjacent stories.
export function issueContents(issue: Doc, docs: Doc[]) {
  const stories = new Map(docs.filter((d) => d.path.startsWith(issue.path + "/")).map((d) => [d.path, d]));
  const positions = new Map<Doc, { order: number; fragment: string; inTitle: boolean }>();
  const blocks = lexer(issue.body);
  let heading = -1;
  // An introduction can link ahead to a story. Use the linked headline for
  // ordering and navigation, or the enclosing section for an untitled link.
  blocks.forEach((block, order) => {
    const inTitle = block.type === "heading" && block.depth >= 2 && block.depth <= 4;
    if (inTitle) heading++;
    walkTokens([block], (token) => {
      if (token.type !== "link") return;
      const href = token.href
        .replace(/^https:\/\/tomz\.io\//, "/")
        .split(/[?#]/)[0]
        .replace(/\/$/, "");
      const story = stories.get(href);
      if (!story) return;
      const existing = positions.get(story);
      if (existing && (!inTitle || existing.inTitle)) return;
      const id = issue.headings[heading]?.id;
      positions.set(story, { order, inTitle, fragment: id ? "#" + id : "" });
    });
  });
  const ordered = [...positions].sort((a, b) => a[1].order - b[1].order).map(([story]) => story);
  // A few early issues put the jacket under the first story. Move only its
  // standalone image, retaining its alt and the original order of all prose.
  let jacketAlt = "";
  let moved = false;
  const body = blocks
    .map((block) => {
      if (!moved && block.type === "paragraph" && block.tokens.length === 1) {
        const image = block.tokens[0];
        if (image.type === "image" && image.href === issue.cover) {
          jacketAlt = image.text;
          moved = true;
          return "";
        }
      }
      return block.raw;
    })
    .join("");
  return { stories: ordered, positions, body, jacketAlt };
}

export function weeklyContext(doc: Doc, docs: Doc[]) {
  const issues = weeklyIssueIndexDocs(docs);
  const path = weeklyIssuePath(doc);
  const issue = issues.find((i) => i.path === path);
  if (!issue) return;
  const contents = issueContents(issue, docs);
  const isIssue = doc.path === path;
  const sequence = isIssue ? issues.reverse() : contents.stories;
  const current = sequence.findIndex((d) => d.path === doc.path);
  return {
    issue,
    isIssue,
    ...contents,
    returnTo: issue.path + (contents.positions.get(doc)?.fragment ?? ""),
    previous: current < 0 ? undefined : sequence[current - 1],
    next: current < 0 ? undefined : sequence[current + 1],
  };
}
// Folio 0.6 supplies the entire document and its IDs. Issue pages can contain
// dozens of full-size illustrations, and links within headings otherwise leak
// escaped <a> markup into the anchor's spoken label.
export function renderIssueDirectory(doc: Doc, base: string, books: readonly { path: string }[]) {
  return renderFolioMarkdown(doc.body, { removeH1: true, staticBase: base })
    // Keep the published link in editions that intentionally omit an
    // external book. Never redirect a missing native chapter to production.
    .replace(/<a href="([^"?#]+)([?#][^"]*)?"/g, (link, href: string, suffix = "") => {
      if (!href.startsWith(base)) return link;
      const path = "/" + href.slice(base.length).replace(/\/$/, "");
      if (!policy.externalBookReferences.includes(path)) return link;
      if (books.some((book) => path === book.path || path.startsWith(book.path + "/"))) return link;
      return '<a href="' + policy.siteUrl + path + '/' + suffix + '"';
    })
    .replace(/<img (?=src=")/g, '<img loading="lazy" decoding="async" ')
    .replace(/aria-label="链接到 [^"]*"/g, (label) => label.replace(/&lt;\/?a(?: [^"]*?)?&gt;/g, ""));
}
