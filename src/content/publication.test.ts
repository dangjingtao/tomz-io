import { describe, expect, it } from "vitest";
import { parseFolioDoc } from "@uichat-mira/folio";
import { publicDocuments } from "./publication";
import { renderMarkdown } from "../utils/markdown";

import thumbnails from "./commons-thumbnails.json";
import images from "./remote-images.json";

function doc(path: string, extra = "", body = "## 来处") {
  return parseFolioDoc(path, `---
title: "题名"
group: 阅读
author: [mira, tomz]
writtenBy: mira | tomz
reviewedBy: zhiwei
tags: [智能体, Agent, 多智能体, 阅读]
${extra}
---
${body}`);
}

describe("Folio publications", () => {
  it("keeps paths, shared authors, tag identity and explicit precision across the six roots", () => {
    const paths = ["blogs/a.md", "weekly/014/index.md", "submissions/t-zt/a.md",
      "projects/p/index.md", "books/qishu/preface.md", "works/y.md"];
    const time = { publishedAt: "2015-08-01", publishedPrecision: "date" as const };
    const docs = publicDocuments(paths.map((p) => doc(p)), { [paths[4]]: time });
    expect(docs.map((d) => d.path).sort()).toEqual([
      "/blogs/a", "/books/qishu/preface", "/projects/p", "/submissions/t-zt/a", "/weekly/014", "/works/y",
    ]);
    expect(docs.find((d) => d.book === "qishu")).toMatchObject(time);
    for (const d of docs) {
      expect(d.author).toEqual(["mira", "tomz"]);
      expect(d.reviewedBy).toBe("zhiwei");
      expect(d.tags).toEqual(["Agent", "Multi-Agent"]);
    }
  });

  it("preserves the newest section time and renders the same anchors, including repeated links", () => {
    const start = doc("blogs/a.md", "order: 1\nmerge: essay\nmergeIndex: true", "## [来处](/blogs)");
    const end = doc("blogs/b.md", "order: 2\nmerge: essay");
    const result = publicDocuments([end, start], {
      "blogs/a.md": { modifiedAt: "2026-01-01" }, "blogs/b.md": { modifiedAt: "2026-02-02" },
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ path: "/blogs/a", modifiedAt: "2026-02-02" });
    expect(result[0].headings.map((h) => h.id)).toEqual(["来处", "来处-2"]);
    const html = renderMarkdown(result[0].body);
    expect(html.match(/aria-label="链接到 来处"/g)).toHaveLength(2);
    expect(html).not.toMatch(/aria-label="[^"]*&lt;a/);
    for (const h of result[0].headings) expect(html).toContain(`id="${h.id}"`);
    expect(() => publicDocuments([end], {})).toThrow("essay");
  });

  it("does not promote reviewers, unknown authors or unissued articles", () => {
    const bad = doc("blogs/a.md");
    bad.data.author = "unregistered";
    expect(() => publicDocuments([bad], {})).toThrow("blogs/a.md");
    expect(publicDocuments([doc("blogs/d.md", "draft: true"), doc("weekly/015/index.md", "status: draft"),
      doc("weekly/015/essay.md")], {})).toEqual([]);
  });

  it("uses the measured Commons rendition without rewriting the credit or link", () => {
    const measured = new Map(Object.entries(images));
    for (const [url, src] of Object.entries(thumbnails)) {
      const { width, height } = measured.get(src)!;
      const html = renderMarkdown(`![照片](${url}) [原始出处](${url})`, "/tomz-io/", (key) =>
        measured.get(key),
      );
      expect(html).toContain(`src="${src}"`);
      expect(html).toContain(`width="${width}" height="${height}"`);
      expect(html).toContain(`href="${url}"`);
      expect(new URL(src).origin).toBe("https://thumb.wikimedia.org");
      expect(new URL(src).search).toBe("");
      expect(src).toContain(
        "/" +
          width +
          "px-" +
          url
            .split("/")
            .at(-1)!
            .replace(/^1024px-/, ""),
      );
    }
  });

  it("rebases local media and links without moving external, network-relative or fragment URLs", () => {
    const html = renderMarkdown("![x](/a.webp) [b](/books) [c](#d) ![z](https://assets.tomz.io/a.webp) [cdn](//example.org/a)", "/tomz-io/");
    for (const value of ["/tomz-io/a.webp", "/tomz-io/books", "#d", "https://assets.tomz.io/a.webp", "//example.org/a"]) {
      expect(html).toContain('"' + value + '"');
    }
  });
});
