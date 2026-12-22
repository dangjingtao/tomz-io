import { parseFolioDoc } from "@uichat-mira/folio";
import { expect, it, vi } from "vitest";
import { library } from "./library";
import { publicDocuments } from "./publication";
import { channelTitles } from "../features/library/Channels";

vi.mock("./library.generated.json", () => ({ default: { books: [], stars: {} } }));
vi.mock("./project-links.json", () => ({ default: {} }));

function post(path: string, byline: string, extra = "") {
  return parseFolioDoc(path + ".md", [
    "---", "title: " + path, "author: " + byline, "writtenBy: " + byline,
    "reviewedBy: tomz", extra, "---", "正文",
  ].join("\n"));
}

it("builds contributor and regular pages from published bylines, including new and shared work", () => {
  const older = post("submissions/t-zt/older", "t-zt");
  const newer = post("submissions/t-zt/newer", "t-zt");
  const joint = post("weekly/015/index", "musi | t-zt");
  const draft = post("submissions/t-zt/draft", "t-zt", "draft: true");
  const times = {
    [older.sourcePath]: { publishedAt: "2026-08-01" },
    [newer.sourcePath]: { publishedAt: "2026-12-21" },
    [joint.sourcePath]: { publishedAt: "2026-12-18" },
  };
  const build = (...input: typeof older[]) => library(publicDocuments(input, times));
  const before = build(older, draft);
  expect(before.authors.map((a) => a.id)).toEqual(["t-zt"]);
  expect(before.authors[0].entries.map((d) => d.path)).toEqual([older.path]);

  const after = build(older, joint, draft, newer);
  expect(channelTitles(after)["/submissions/t-zt"]).toBe("t-zt");
  expect(channelTitles(after)["/authors/t-zt"]).toBeUndefined();
  const entries = (id: string) => after.authors.find((a) => a.id === id)?.entries.map((d) => d.path);
  expect(entries("t-zt")).toEqual([newer.path, joint.path, older.path]);
  expect(entries("musi")).toEqual([joint.path]);
  expect(entries("tomz")).toBeUndefined();
});
