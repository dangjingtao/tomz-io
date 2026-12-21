import { describe, expect, it } from "vitest";
import type { Doc } from "../../content/publication";
import {
  issueContents,
  renderIssueDirectory,
  weeklyContext,
  weeklyDisplayTitle,
  weeklyIssueNumber,
  weeklyIssuePath,
} from "./weekly-utils";
function doc(overrides: Partial<Doc>): Doc {
  return overrides as Doc;
}

describe("weekly helpers", () => {
  it.each(["/", "/tomz-io/"])("keeps external books readable with or without a local edition at %s", (base) => {
    const page = doc({ body: "[书架](/books/qishu) [唐](/books/qishu/tang-after-755#read) [本地](/books/agent)" });
    const plain = renderIssueDirectory(page, base, []);
    expect(plain).toContain('href="https://tomz.io/books/qishu/"');
    expect(plain).toContain('href="https://tomz.io/books/qishu/tang-after-755/#read"');
    expect(plain).toContain('href="' + base + 'books/agent"');
    const full = renderIssueDirectory(page, base, [{ path: "/books/qishu" }]);
    expect(full).toContain('href="' + base + 'books/qishu/tang-after-755#read"');
    expect(full).not.toContain("https://tomz.io/books/qishu");
  });

  it("derives a weekly article's issue from its containing directory", () => {
    expect(weeklyIssueNumber(doc({ root: "weekly", directory: "009", order: 3 }))).toBe(9);
    expect(weeklyIssueNumber(doc({ root: "weekly", directory: "009/feature", issue: 8, order: 3 }))).toBe(9);
    expect(weeklyIssuePath(doc({ root: "weekly", directory: "009", order: 3 }))).toBe("/weekly/009");
  });

  it("falls back to explicit issue metadata and then order when no numbered weekly directory exists", () => {
    expect(weeklyIssueNumber(doc({ root: "weekly", directory: "", issue: 7, order: 99 }))).toBe(7);
    expect(weeklyIssueNumber(doc({ order: 3 }))).toBe(3);
  });

  it("removes only the known issue prefix from display titles", () => {
    expect(weeklyDisplayTitle(doc({ title: "见π #12：Agent 之后" }))).toBe("Agent 之后");
    expect(weeklyDisplayTitle(doc({ title: "周刊 8 - 一周观察" }))).toBe("一周观察");
    expect(weeklyDisplayTitle(doc({ title: "没有编号的标题" }))).toBe("没有编号的标题");
  });
});
describe("Magazine sequencing", () => {
  const make = (path: string, body = "") =>
    doc({
      headings: [],
      root: "weekly",
      path,
      directory: path.split("/")[2],
      body,
      issue: Number(path.split("/")[2]),
      cover: "/front.svg",
    });
  const first = make("/weekly/005"),
    last = make("/weekly/007");
  const issue = make(
    "/weekly/006",
    "## 封面文章\n\n### [甲](/weekly/006/z)\n\n![原封面](/front.svg)\n\n[全文](/weekly/006/z) · [来源](https://external.test)\n\n[另一篇](https://tomz.io/weekly/006/a#para)\n\n![画作](/art.svg)",
  );
  const a = make("/weekly/006/a"),
    z = make("/weekly/006/z");
  const docs = [first, a, z, last, issue];
  it("moves just the jacket and preserves links, descriptions and other artwork", () => {
    const { body, jacketAlt, stories } = issueContents(issue, docs);
    expect(jacketAlt).toBe("原封面");
    expect(body).toBe(issue.body.replace("![原封面](/front.svg)", ""));
    expect(stories).toEqual([z, a]);
  });
  it("ignores teaser order when a later story has a linked heading", () => {
    const front = {
      ...issue,
      body: "[预告](/weekly/006/a)\n\n## 开篇\n\n### [甲](/weekly/006/z)\n\n### [乙](/weekly/006/a)",
      headings: [
        { id: "start", text: "开篇", depth: 2 },
        { id: "first", text: "甲", depth: 3 },
        { id: "other", text: "乙", depth: 3 },
      ],
    } as Doc;
    expect(weeklyContext(a, [front, a, z])).toMatchObject({ previous: z, returnTo: "/weekly/006#other" });
  });
  it("respects the editor's order and does not cross an issue boundary", () => {
    expect(weeklyContext(z, docs)).toMatchObject({ previous: undefined, next: a });
    expect(weeklyContext(a, docs)).toMatchObject({ previous: z, next: undefined });
    expect(weeklyContext(issue, docs)).toMatchObject({ previous: first, next: last });
    expect(weeklyContext(first, docs)?.previous).toBeUndefined();
    expect(weeklyContext(last, docs)?.next).toBeUndefined();
  });
});
