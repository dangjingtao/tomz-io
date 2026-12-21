import { describe, expect, it } from "vitest";
import { StaticRouter } from "react-router-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { parseFolioDoc } from "@uichat-mira/folio";
import { publicDocuments } from "../../content/publication";
import Homepage from "../../Homepage";
import { publishedDay } from "../blog/writing";
import { homeEdition } from "./edition";

function source(path: string, group = "来信", body = "", extra = "") {
  return parseFolioDoc(
    path + ".md",
    `---
title: "${path}"
group: ${group}
author: [mira, tomz]
writtenBy: mira | tomz
${extra}
---
${body}`,
  );
}

const docs = publicDocuments(
  [
    source("blogs/older"),
    source("blogs/newer", "共同思考"),
    source("blogs/index", "归档"),
    source("blogs/later", "来信", "", "draft: true"),
    source(
      "weekly/015/index",
      "见π",
      "## 一\n### [B](/weekly/015/b)\n## 二\n### [A](/weekly/015/a)",
      "issue: 15",
    ),
    source("weekly/015/a"),
    source("weekly/015/b"),
    source("weekly/014/index", "见π", "", "issue: 14"),
  ],
  {
    "blogs/older.md": { publishedAt: "2026-06-01", modifiedAt: "2026-12-21" },
    "blogs/newer.md": { publishedAt: "2026-06-01T16:05:00Z" },
  },
);

describe("Library homepage", () => {
  it("orders public writing by publication in Shanghai, not modification", () => {
    const { posts } = homeEdition(docs);
    expect(posts.map((d) => d.path)).toEqual(["/blogs/newer", "/blogs/older"]);
    expect(posts.map(publishedDay)).toEqual(["2026-06-02", "2026-06-01"]);
  });
  it("orders the covers newest first without copying selected stories", () => {
    const { issues, book } = homeEdition(docs);
    expect(issues[0].path).toBe("/weekly/015");
    expect(issues.map((d) => d.path)).toEqual(["/weekly/015", "/weekly/014"]);
    expect(book).toBe(false);
    expect(homeEdition([...docs, ...publicDocuments([source("books/qishu/chapter")], {})]).book).toBe(true);
  });
  it.each(["/", "/tomz-io/"])(
    "keeps real, independently linked bylines and no-script navigation under %s",
    (base) => {
      const html = renderToStaticMarkup(
        <StaticRouter basename={base} location={base}>
          <Homepage docs={docs} base={base} />
        </StaticRouter>,
      );
      expect(html.match(/data-star=/g)).toHaveLength(2);
      expect(html).not.toContain("books/qishu");
      expect(html).not.toContain("weekly/015/a");
      for (const target of [
        "books",
        "blogs/newer",
        "about#about-mira-title",
        "about#about-intro-title",
        "weekly/015",
        "weekly/014",
        "rss.xml",
        "feed.json",
      ]) {
        expect(html.includes('href="' + base + target + '"'), target).toBe(true);
      }
      expect(html.indexOf(">Mira</a>")).toBeLessThan(html.indexOf(">Tomz Dang</a>"));
      expect(html).not.toContain('type="range"');
    },
  );
});
