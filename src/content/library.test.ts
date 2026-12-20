import { describe, expect, it } from "vitest";
import { parseFolioDoc } from "@uichat-mira/folio";
import { createLibrary, selectRecentWriting } from "./library";
import { issueContents } from "../features/weekly/contents";
import type { Doc } from "./publication";

function post(path: string, body = "正文", extra = "") {
  return parseFolioDoc(
    path + ".md",
    `---
title: "${path}"
author: tomz
writtenBy: tomz
${extra}
---
${body}`,
  );
}

describe("the static library", () => {
  it("orders a month boundary and a same-day release by actual publication precision", () => {
    const posts = [post("blogs/a"), post("blogs/b"), post("blogs/c")];
    const { blogs } = createLibrary(posts, [], {
      "blogs/a.md": { publishedAt: "2026-08-31T21:00:00+08:00" },
      "blogs/b.md": { publishedAt: "2026-09-01T01:00:00+08:00" },
      "blogs/c.md": { publishedAt: "2026-09-01" },
    });
    expect(blogs.map((b) => b.path)).toEqual(["/blogs/b", "/blogs/c", "/blogs/a"]);
  });
  it("features the newest piece from quieter columns once, keeping chronology", () => {
    const posts = Array.from({ length: 13 }, (_, index) => ({
      path: index,
      group: index === 3 ? "Mira 来信" : index >= 9 ? "共同思考" : "开发者生活",
    }));
    expect(selectRecentWriting(posts as unknown as Doc[]).map((d) => d.path)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 9,
    ]);
  });
  it("rejects duplicate article paths before generation", () => {
    expect(() => createLibrary([post("blogs/a"), post("blogs/a")], [], {})).toThrow("/blogs/a");
  });
  it("uses the issue editor's order and skips duplicate buttons and outside links", () => {
    const posts = [
      post(
        "weekly/009/index",
        "## 一\n[B](/weekly/009/b) [再读](/weekly/009/b/) [作者](/blogs/c)\n## 二\n[A](/weekly/009/a)",
      ),
      post("weekly/009/a"),
      post("weekly/009/b"),
      post("blogs/c"),
      post("weekly/010/index", "[专题](/weekly/010/d)", "issue: 10"),
      post("weekly/010/d"),
      post("weekly/011/index", "未发行", "status: draft"),
      post("weekly/011/e"),
    ];
    const library = createLibrary(posts, [], {});
    const toc = library.contents.get("/weekly/009")!;
    expect(toc.entries.map((e) => e.path)).toEqual(["/weekly/009/b", "/weekly/009/a"]);
    expect(toc.groups.map((g) => g.title)).toEqual(["一", "二"]);
    expect(toc.featured).toEqual(toc.entries);
    expect(library.byPath.has("/weekly/011/e")).toBe(false);
    expect(() =>
      issueContents(library.byPath.get("/weekly/009")!, [library.byPath.get("/weekly/010/d")!]),
    ).toThrow("/weekly/010/d");
  });
});
