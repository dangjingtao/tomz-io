import { expect, it } from "vitest";
import { parseFolioDoc } from "@uichat-mira/folio";
import { publicDocuments } from "../../content/publication";
import { homeEdition } from "./edition";

const lines = "我把今天的稿子写完了。窗外开始下雨了。";
function entry(name: string, body: string, day: number, extra = "", author = "tomz") {
  const path = "blogs/desk/" + name + ".md";
  return publicDocuments(
    [
      parseFolioDoc(
        path,
        `---
title: ${name}
group: 随笔
author: ${author}
writtenBy: ${author}
${extra}
---
# ${name}

${body}`,
      ),
    ],
    { [path]: { publishedAt: "2026-10-0" + day } },
  );
}
const first = entry("rain", lines, 1, "cover: /media/rain.webp");
it("retains the last eligible edition through text-only posts, drafts and letters by another author", () => {
  const docs = [
    ...first,
    ...entry("letter", lines, 3, "cover: /media/mira.webp", "mira"),
    ...entry("plain", lines, 4),
    ...entry("draft", lines, 5, "draft: true\ncover: /media/draft.svg"),
  ];
  const { moment } = homeEdition(docs);
  expect(moment?.post.path).toBe("/blogs/desk/rain");
  expect(moment?.quote).toBe(lines);
  expect(moment?.src).toBe("/media/rain.webp");
});
it("takes an original SVG with two sentences from the same newer publication", () => {
  const text = "我沿着江边走了一段。\n\n晚风吹散了暑气。";
  const { moment } = homeEdition([...first, ...entry("river", "![江畔](/media/river.svg)\n\n" + text, 5)]);
  expect(moment?.post.path).toBe("/blogs/desk/river");
  expect(moment?.alt).toBe("江畔");
  expect(moment?.src).toBe("/media/river.svg");
  expect(moment?.quote.replace(/\s/g, "")).toBe(text.replace(/\s/g, ""));
});
it("does not attribute quoted text, code, or unrelated pictures to the author", () => {
  const body = "> " + lines + "\n\n~~~\n" + lines + "\n~~~";
  expect(homeEdition(entry("other", body, 2, "cover: /art.svg")).moment).toBeUndefined();
  expect(homeEdition(entry("no-image", lines, 3)).moment).toBeUndefined();
});

it("keeps context in a short three-sentence excerpt and skips ineligible newer pictures", () => {
  const quote = "朋友正在休假。我看着他有点羡慕。窗外又下起了雨。";
  const { moment } = homeEdition([
    ...entry("older", "那天的事情还记得。" + quote, 1, "cover: /rain.svg"),
    ...entry("newer", "这一句太短。", 2, "cover: /short.svg"),
    ...entry("unsafe", lines, 3, "cover: //example.com/a.jpg"),
  ]);
  expect(moment?.quote).toBe(quote);
  expect(moment?.post.path).toBe("/blogs/desk/older");
});
