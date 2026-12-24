import { load } from "cheerio";
import { renderFolioMarkdown } from "@uichat-mira/folio";
import { expect, it } from "vitest";
import { prepareReadingMedia } from "./reader-media";

it.each(["/", "/tomz-io/"])("defers later standalone illustrations without changing Folio's document at %s", (base) => {
  const source = [
    "# 标题",
    "![第一张](/images/one.webp)",
    "## 章节",
    "正文 [链接](/blogs/story)",
    '![第二张 & 原图](/images/two.webp "题注")',
    "![第三张](https://example.test/three.webp)",
    '~~~html\n<img src="/sample.png">\n~~~',
    '<img src="/authored.webp" loading="eager" alt="原有 HTML">',
    "[![链接图](/images/link.webp)](/blogs/target)",
    "![引用图][photo]",
    "[photo]: /images/ref.webp",
  ].join("\n\n");
  const native = (text: string) => load(renderFolioMarkdown(text, { staticBase: base, removeH1: true }));
  const original = native(source);
  const result = native(prepareReadingMedia(source, base, true));
  const images = result("img").toArray();
  expect(result(images[0]).attr("loading")).toBeUndefined();
  expect(result(images[1]).attr("loading")).toBe("lazy");
  expect(result(images[2]).attr("loading")).toBe("lazy");
  expect(result(images[3]).attr("loading")).toBe("eager");
  expect(result(images[4]).attr("loading")).toBeUndefined();
  expect(result("img[alt='引用图']").length).toBe(1);
  expect(result("img[alt='第二张 & 原图']").attr("title")).toBe("题注");
  const comparable = ($: ReturnType<typeof load>) => ({
    text: $("body").text().replace(/\s+/g, " ").trim(),
    images: $("img").map((_, el) => [$(el).attr("src"), $(el).attr("alt"), $(el).attr("title") || ""]).get(),
    anchors: $("a").map((_, el) => $(el).attr("href")).get(),
    headings: $("h2").map((_, el) => $(el).attr("id")).get(),
    code: $("pre").text(),
  });
  // The existing authored HTML rebasing is expected on subpath builds only.
  if (base !== "/") original("img[alt='原有 HTML']").attr("src", base + "authored.webp");
  expect(comparable(result)).toEqual(comparable(original));
  expect(prepareReadingMedia(source, base, false)).not.toContain('loading="lazy"');
});
