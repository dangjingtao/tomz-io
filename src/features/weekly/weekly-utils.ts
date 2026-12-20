import type { Doc } from "../../content/publication";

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
  return doc.title.replace(/^(?:见π|周刊)\s*#?\d+\s*[：:·｜|-]\s*/, "");
}

export function isWeeklyIssueIndexDoc(doc: Doc) {
  if (doc.root !== "weekly") return false;
  const segments = doc.path.split("/").filter(Boolean);
  return segments.length === 2 && /^\d+$/.test(segments[1] || "");
}

export function weeklyIssuePath(doc: Doc) {
  return `/weekly/${String(weeklyIssueNumber(doc)).padStart(3, "0")}`;
}
