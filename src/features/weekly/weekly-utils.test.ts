import { describe, expect, it } from "vitest";
import { load } from "cheerio";
import { extractHeadings } from "@uichat-mira/folio";
import { renderFolioStaticToc } from "@uichat-mira/folio/vite";
import { siteDate } from "../../content/content-time";
import { readerHeadings, type Doc } from "../../content/publication";
import { weeklyDisplayTitle, weeklyIssueNumber, weeklyIssuePath } from "./weekly-utils";

function doc(overrides: Partial<Doc>): Doc {
  return overrides as Doc;
}

describe("weekly helpers", () => {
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

  it("normalizes Chinese calendar dates for magazine display", () => {
    expect(siteDate("2026年9月3日")).toBe("2026-09-03");
    expect(siteDate("2026-09-03")).toBe("2026-09-03");
    expect(siteDate("2026-09-03T18:00:00Z")).toBe("2026-09-04");
    expect(siteDate()).toBeUndefined();
  });
});

function toc(source: string) {
  const headings = readerHeadings(
    { root: "weekly", body: source, headings: extractHeadings(source) },
    source,
  );
  return load(renderFolioStaticToc(headings), null, false);
}

describe("Folio weekly article table of contents", () => {
  it("keeps older H2-only articles navigable", () => {
    const $ = toc("## 封面文章\n\n## 历史一页");
    expect(
      $("a")
        .toArray()
        .map((a) => $(a).attr("href")),
    ).toEqual(["#封面文章", "#历史一页"]);
    expect($("li li")).toHaveLength(0);
  });

  it("nests H3 arguments under the actual H2 chapter and omits minor subheads", () => {
    const $ = toc(
      "## 源代码失去中心地位\n\n### 代码审查\n\n### 单元测试\n\n#### 备注\n\n## Token 为王\n\n### Token 的门槛",
    );
    const chapters = $("nav div > ul > li");
    expect(chapters).toHaveLength(2);
    expect(
      chapters
        .children("a")
        .toArray()
        .map((a) => $(a).text()),
    ).toEqual(["源代码失去中心地位", "Token 为王"]);
    expect(
      chapters
        .eq(0)
        .children("ul")
        .find("li > a")
        .toArray()
        .map((a) => $(a).text()),
    ).toEqual(["代码审查", "单元测试"]);
    expect(chapters.eq(1).children("ul").find("li > a").text()).toBe("Token 的门槛");
  });

  it("preserves an orphan H3 in a weekly article", () => {
    const $ = toc("### [参考](/books)");
    expect($("a")).toHaveLength(1);
    expect($("a").attr("href")).toBe("#参考");
    expect($("a").text()).toBe("参考");
  });
});
