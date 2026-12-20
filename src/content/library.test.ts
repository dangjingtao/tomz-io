import { timeArchive } from "./archive";
import { describe, expect, it } from "vitest";
import { parseFolioDoc } from "@uichat-mira/folio";
import { createLibrary, selectRecentWriting } from "./library";
import { parseBookManifest } from "./book-manifest";
import { relatedWriting } from "./topics";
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
  it("counts only public work and keeps submission directories out of an author's bibliography", () => {
    const directory = post("submissions/contributors");
    const profile = post("submissions/index");
    const entry = post("blogs/one");
    const { authors } = createLibrary([directory, profile, entry], [], {});
    expect(authors.map((a) => [a.id, ...a.entries.map((d) => d.path)])).toEqual([["tomz", "/blogs/one"]]);
  });
  it("connects native and collected project notes without changing the blog path", () => {
    const project = post("projects/foo/index", "[代码](https://github.com/author/project)");
    const note = post("projects/foo/note/index");
    const blog = post("blogs/one");
    const links = { "/projects/foo": { website: "https://example.org/", writing: ["/blogs/one"] } };
    const site = createLibrary([project, note, blog], [], {}, links);
    const info = site.projectInfo.get(site.projects[0]);
    expect(info?.entries.map((d) => d.path)).toEqual(["/projects/foo/note", "/blogs/one"]);
    expect(info?.repository).toBe("https://github.com/author/project");
    expect(site.projectBacklinks.get(site.blogs[0])).toEqual(site.projects);
    expect(() => createLibrary([note], [], {})).toThrow("missing project overview");
    expect(() => createLibrary([project], [], {}, links)).toThrow("invalid or duplicate writing");
  });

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
  it("shares canonical records between native and collected chapters and validates all references", () => {
    const native = post("books/shelf/preface");
    const blog = post("blogs/one");
    const book = parseBookManifest("id: shelf\ntitle: 选集\nentries: [/blogs/one/, /books/shelf/preface]");
    const times = { "blogs/one.md": { publishedAt: "2026-05-06" } };
    const { docs, books, blogs } = createLibrary([blog, native], [book], times);
    expect(docs).toHaveLength(2);
    expect(books[0].chapters[0]).toBe(blogs[0]);
    expect(books[0].chapters[0].publishedAt).toBe("2026-05-06");
    expect(books[0].chapters[1].path).toBe("/books/shelf/preface");
    const collect = (...entries: string[]) => createLibrary([blog, native], [{ ...book, entries }], {});
    expect(() => collect("/blogs/no-such-article")).toThrow(
      "books/shelf/_book.yml entries[0]: missing or out-of-scope article /blogs/no-such-article",
    );
    expect(() => collect("/blogs/one", "/blogs/one/")).toThrow("entries[1]: duplicate entry");
    expect(() => collect("/blogs/one")).toThrow("missing native chapter /books/shelf/preface");
    expect(() => createLibrary([post("books/other/a", "正文", "book: shelf")], [book], {})).toThrow(
      "book must match",
    );
    expect(() => createLibrary([native], [], {})).toThrow("missing _book.yml");
    for (const status of ["draft", "archived"] as const) {
      const library = createLibrary([blog, native], [{ ...book, status }], {});
      expect(library.docs.map((d) => d.path)).toEqual(["/blogs/one"]);
      expect(library.books).toEqual([]);
    }
  });

  it("archives public originals once by local month and fails closed on orphan issues", () => {
    const documents = [
      post("blogs/jan", "上", "merge: series\nmergeIndex: true\ntags: [智能体, Agent]"),
      post("blogs/part", "下", "merge: series"),
      post("blogs/private", "隐藏", 'draft: "true"\nmerge: series'),
      post("blogs/removed", "删除", "status: deleted"),
      post("weekly/052/index", "草稿", "status: draft"),
      post("weekly/052/essay"),
      post("books/private/fragment", "书稿", "merge: series"),
    ];
    const shelf = parseBookManifest("id: private\ntitle: 书稿\nstatus: archived");
    const { docs, topics } = createLibrary(documents, [shelf], {
      "blogs/jan.md": { publishedAt: "2026-12-31T20:00:00Z" },
    });
    expect(docs.map((d) => d.path)).toEqual(["/blogs/jan"]);
    expect(docs[0].body).not.toMatch(/书稿|隐藏|删除/);
    expect([...topics.values()].map((topic) => [topic.title, topic.docs.length])).toEqual([["Agent", 1]]);
    expect(timeArchive(docs)).toEqual([{ year: "2027", months: [{ month: "01", entries: docs }] }]);
    expect(() => createLibrary([post("weekly/999/orphan")], [], {})).toThrow(
      "missing issue index /weekly/999",
    );
    expect(() =>
      createLibrary([documents[0], post("blogs/second", "重复", "merge: series\nmergeIndex: true")], [], {}),
    ).toThrow("exactly one");
  });

  it("can recommend shared topics without guessing or duplicating a reading neighbor", () => {
    const posts = ["智能体", "Agent", "Agent", "无关"].map((tag, i) =>
      post("blogs/" + i, "正文", "tags: [" + tag + "]"),
    );
    const { byPath, topics } = createLibrary(posts, [], {});
    const picks = relatedWriting(byPath.get("/blogs/0")!, topics, [byPath.get("/blogs/1")]);
    expect(picks.map(({ entry, labels }) => [entry.path, ...labels])).toEqual([["/blogs/2", "Agent"]]);
    expect(relatedWriting(byPath.get("/blogs/3")!, topics)).toEqual([]);
  });
});
