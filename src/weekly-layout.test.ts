import { expect, it } from "vitest";
import { load } from "cheerio";
import { parseFolioDoc } from "@uichat-mira/folio";
import { publicDocuments } from "./content/publication";
import { staticWeeklyArchive, staticReading } from "./publishing/blog";

const issue = "weekly/004/index.md",
  story = "weekly/004/start.md";
const sources = [
  parseFolioDoc(
    issue,
    "---\ntitle: 见π 004｜这一期\nauthor: [mira, tomz]\nwrittenBy: mira | tomz\nissue: 4\ncover: /front.webp\n---\n![本期封面](/front.webp)\n\n## 开篇\n\n### [起点](/weekly/004/start)\n\n[阅读全文](/weekly/004/start) · [原文](https://example.org/)",
  ),
  parseFolioDoc(
    story,
    "---\ntitle: 起点\nauthor: tomz\nwrittenBy: tomz\nissue: 4\n---\n# 起点\n\n## 记忆\n\n### 旧事\n\n不重复标题。",
  ),
  parseFolioDoc(
    "weekly/003/index.md",
    "---\ntitle: 上期\nissue: 3\nauthor: tomz\nwrittenBy: tomz\ncover: /old.webp\n---\n## 观察",
  ),
];
const docs = publicDocuments(sources, {
  [issue]: { publishedAt: "2026-09-18" },
  [story]: { publishedAt: "2026-09-18" },
});
it.each(["/", "/tomz-io/"])(
  "renders the native shelf, issue and article at %s without JavaScript",
  (base) => {
    const shelf = load(staticWeeklyArchive(docs, base));
    expect(shelf(".journal-front").attr("href")).toBe(base + "weekly/004");
    expect(shelf(".folio-entry-list--shelf a.folio-entry").attr("href")).toBe(base + "weekly/003");
    expect(shelf(".folio-entry-cover").attr("src")).toBe(base + "old.webp");
    expect(shelf(".journal-imprint time").attr("datetime")).toBe("2026-09-18");
    const $ = load(staticReading(docs.find((d) => d.path === "/weekly/004")!, docs, base));
    expect($("main h1").text()).toBe("这一期");
    expect(
      $(".reading-meta a[rel=author]")
        .map((_, el) => $(el).text())
        .get(),
    ).toEqual(["Mira", "Tomz Dang"]);
    expect($("img[src$='front.webp']")).toHaveLength(1);
    expect($(".journal-jacket").attr("src")).toBe(base + "front.webp");
    expect($(".journal-copy h3 a.md-anchor").attr("aria-label")).toBe("链接到 起点");
    expect($(".folio-article-mobile-toc summary").text()).toBe("本期目录");
    expect($(".folio-article-layout > .folio-toc .folio-toc__list--nested a").text()).toBe("起点");
    expect($("[data-article-body] a[href='https://example.org/']").text()).toBe("原文");
    expect($("[data-article-body] a[href$='/start']").last().attr("href")).toBe(base + "weekly/004/start");
    const page = load(staticReading(docs.find((d) => d.path.endsWith("/start"))!, docs, base));
    expect(page("h1")).toHaveLength(1);
    expect(page(".reading-tools a").attr("href")).toBe(base + "weekly/004#起点");
    expect(page(".folio-toc__list--nested a")).toHaveLength(2);
    expect(page(".folio-markdown[data-article-body]").text()).toContain("不重复标题。");
    expect(page(".reading-cover, .journal-jacket")).toHaveLength(0);
  },
);
