import { describe, expect, it } from "vitest";
import { wrapPage } from "../publishing/shell";
import { load } from "cheerio";
import type { Doc } from "./publication-data";
import { buildSiteAreas } from "./site-model-core";

const appBase = "/tomz-io/";
const compareDocs = (left: Doc, right: Doc) => left.order - right.order;
const docHref = (path: string) => `${appBase}${path.replace(/^\//, "")}`;

function doc(overrides: Partial<Doc>): Doc {
  return {
    path: "/blogs/example",
    root: "blogs",
    data: {},
    directory: "",
    title: "Example",
    description: "Example description",
    group: "产品",
    order: 1,
    body: "",
    headings: [],
    ...overrides,
  } as Doc;
}

describe("site model", () => {
  it("builds areas from declared and discovered roots while dropping empty roots", () => {
    const areas = buildSiteAreas(
      [
        doc({ root: "blogs", path: "/blogs/example", nav: "博客" }),
        doc({ root: "weekly", path: "/weekly/001", nav: "见π" }),
      ],
      ["blogs", "weekly", "empty"],
      { compareDocs, docHref },
    );

    expect(areas.map((area) => area.key)).toEqual(["blogs", "weekly"]);
    expect(areas.map((area) => area.title)).toEqual(["博客", "见π"]);
  });

  it("keeps the top navigation order and excludes submissions", () => {
    const $ = load(wrapPage("", "/blogs", appBase, []));
    const links = $(".folio-desktop-nav__list > li");
    expect(links.map((_, el) => $(el).find("a").first().attr("href")).get()).toEqual(
      ["blogs", "weekly", "works", "projects", "books", "about"].map((path) => appBase + path),
    );
    for (const nav of [".folio-desktop-nav", ".folio-mobile-panel"]) {
      expect($(nav).find("a[href='/tomz-io/authors']").text()).toContain("作者与投稿");
      expect($(nav).find("a[href^='/tomz-io/submissions']")).toHaveLength(0);
    }
  });

  it("counts only public blog groups and shows a single archive entry", () => {
    const $ = load(
      wrapPage("", "/", appBase, [
        doc({ group: "产品" }),
        doc({ group: "产品" }),
        doc({ group: "工程" }),
        doc({ group: "归档" }),
        doc({ group: "草稿", status: "draft" }),
      ]),
    );
    const links = $(".folio-desktop-nav li:first-child .folio-nav-menu__entry");
    expect(links.map((_, el) => $(el).text()).get()).toEqual(["产品2 篇", "工程1 篇"]);
    for (const nav of [".folio-desktop-nav", ".folio-mobile-panel"]) {
      const archive = $(nav).find("a[href='/tomz-io/blogs']");
      expect(archive).toHaveLength(1);
      expect(archive.text()).toBe("文章归档");
      expect($(nav).text()).not.toContain("草稿");
    }
  });

  it("renders the same grouped sections on desktop and mobile", () => {
    const $ = load(
      wrapPage("", "/", appBase, [
        doc({ group: "共同思考" }),
        doc({ group: "开发者生活" }),
        doc({ group: "Mira 来信" }),
      ]),
    );
    for (const selector of [".folio-nav-menu__group-label", ".folio-mobile-group__label"]) {
      expect(
        $(selector)
          .map((_, el) => $(el).text())
          .get(),
      ).toEqual(["对话与书信", "独立写作"]);
    }
    expect($(".folio-nav-menu__entry small")).toHaveLength(4);
    expect($(".folio-nav-menu__entry[href$=authors]")).toHaveLength(1);
  });
});
