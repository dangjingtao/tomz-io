import { load } from "cheerio";
import { expect, it, vi } from "vitest";
import { parseFolioDoc } from "@uichat-mira/folio";
import { library } from "../../content/library";
import { publicDocuments } from "../../content/publication";
import { staticArchive, staticReading } from "../../publishing/blog";
import { archive, categoryQuery, readingLinks } from "./writing";

vi.mock("../../content/library.generated.json", () => ({
  default: {
    books: [],
    stars: {
      "/blogs/second": {
        key: "star-second",
        links: [
          { id: "visible-fourth", to: "/blogs/fourth", kind: "inference" },
          { id: "visible-third", to: "/blogs/third", kind: "citation" },
          { id: "hidden", to: "/blogs/other", kind: "inference" },
        ],
      },
    },
  },
}));
vi.mock("../../content/project-links.json", () => ({ default: {} }));

function post(name: string, group = "来信", body = "## 小节\n\n正文") {
  return parseFolioDoc(
    "blogs/" + name + ".md",
    `---
title: ${name}
group: ${group}
author: [mira, tomz]
writtenBy: mira | tomz
tags: [写作]
---
${body}`,
  );
}
const docs = publicDocuments(
  [post("first"), post("second"), post("third", "共同思考"), post("fourth"), post("index", "归档")],
  {
    "blogs/first.md": { publishedAt: "2026-07-01" },
    "blogs/second.md": { publishedAt: "2026-07-31T16:05:00Z" },
    "blogs/third.md": { publishedAt: "2026-08-02" },
    "blogs/fourth.md": { publishedAt: "2026-08-03" },
  },
);
const [fourth, third, second, first] = archive(docs, null).posts;

it("groups in the Shanghai calendar and keeps the column across adjacent articles", () => {
  const filtered = archive(docs, "来信");
  expect([...filtered.months]).toEqual([
    ["2026-08", [fourth, second]],
    ["2026-07", [first]],
  ]);
  expect(archive(docs, "旧栏目").posts).toEqual([fourth, third, second, first]);
  const links = readingLinks(second, docs, "来信");
  expect(links.previous?.path).toBe(first.path + categoryQuery("来信"));
  expect(links.next?.path).toBe(fourth.path + categoryQuery("来信"));
  expect(links.related).toEqual([third]);
  expect(readingLinks(second, docs, "共同思考").next?.path).toBe(third.path);
  expect(readingLinks(first, docs, null).previous).toBeUndefined();
});

it("prefers the same column on a tie and never pairs a translation with its original", () => {
  const other = { ...first, path: "/blogs/tie", group: "共同思考" };
  const translation = { ...third, path: third.path + "-en", data: { ...third.data, lang: "en" } };
  expect(readingLinks(second, [...docs, translation, other], "来信").related).toEqual([third, other]);
  expect(readingLinks(second, [...docs, other], null).related[0]).toBe(fourth);
});

it("keeps companion pieces from the same day and column together even with different tags", () => {
  const companion = {
    ...second,
    path: "/blogs/companion",
    tags: ["哲学"],
    publishedAt: "2026-08-01T08:00:00+08:00",
  };
  const between = { ...third, publishedAt: "2026-08-01T07:00:00+08:00" };
  const links = readingLinks(second, [fourth, between, second, first, companion], null);
  expect(links.next?.path).toBe(between.path);
  expect(links.related[0]).toBe(companion);
});

it.each(["/", "/tomz-io/"])("prints a navigable archive and complete static reader under %s", (base) => {
  const index = load(staticArchive(docs, base));
  expect(index(".folio-entry-link")).toHaveLength(4);
  expect(index(".folio-entry-link").first().attr("href")).toBe(base + "blogs/fourth");
  const $ = load(staticReading(second, docs, base));
  expect($("h1")).toHaveLength(1);
  expect(
    $("[rel=author]")
      .map((_, a) => $(a).text())
      .get(),
  ).toEqual(["Mira", "Tomz Dang"]);
  expect($(".reading-cover")).toHaveLength(0);
  expect($("[data-article-body]").text()).toContain("正文");
  expect($(".folio-page-nav a").first().attr("href")).toBe(base + "blogs/first");
  expect($(".reading-subscribe a").last().attr("href")).toBe(base + "feed.json");
});

it("preserves authored images and literal examples in subpath builds", () => {
  const cover = "/blog-assets/a.jpg";
  const doc = { ...second, cover };
  const base = "/tomz-io/";
  expect(load(staticReading(doc, docs, base))(".reading-cover img").attr("src")).toBe("/tomz-io" + cover);
  const example = '<img src="/example.png">';
  const body = `![图片](${cover})\n\n<iframe src="/embed.html"></iframe>\n\n~~~html\n${example}\n~~~`;
  const $ = load(staticReading({ ...doc, body }, docs, base));
  expect($(".reading-cover")).toHaveLength(0);
  expect($("[data-article-body] img").attr("src")).toBe("/tomz-io" + cover);
  expect($("iframe").attr("src")).toBe("/tomz-io/embed.html");
  expect($("code").text()).toContain(example);
});

it.each(["/", "/tomz-io/"])("excludes only displayed star destinations before filling related reading under %s", (base) => {
  const other = { ...first, path: "/blogs/other", publishedAt: "2026-06-29" };
  const fallback = { ...first, path: "/blogs/fallback", publishedAt: "2026-06-28" };
  const all = [...docs, other, fallback];
  const index = library(all);
  const $ = load(staticReading(second, all, base, undefined, undefined, index));
  const links = (selector: string) => $(selector).map((_, a) => $(a).attr("href")).get();
  expect(links(".thread > div > a:first-child")).toEqual([base + "blogs/fourth", base + "blogs/third"]);
  expect(links(".thread > div > a:last-child")).toEqual([
    base + "ideas#read-visible-fourth",
    base + "ideas#read-visible-third",
  ]);
  expect(links(".reading-related a")).toEqual([base + "blogs/other", base + "blogs/fallback"]);
  expect(links(".folio-page-nav a")).toEqual([base + "blogs/first", base + "blogs/third"]);

  const noCandidates = load(staticReading(second, docs, base, undefined, undefined, index));
  expect(noCandidates(".reading-related")).toHaveLength(0);
  const withoutTrails = load(staticReading(second, all, base));
  expect(withoutTrails(".reading-related a").first().attr("href")).toBe(base + "blogs/fourth");
});
