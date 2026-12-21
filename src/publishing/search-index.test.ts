import { load } from "cheerio";
import { expect, it } from "vitest";
import { searchable } from "./search-index";

it("indexes image descriptions and link text without media URLs or encoded bytes", () => {
  const body = `<main><h1>标题</h1><article class="markdown">
    正文<picture><source srcset="large.webp"><img src="data:image/webp;base64,zzqqxx"
      alt="插图 &amp; &lt;猫&gt;"></picture>
    <a href="full.png"><img src="thumb.png" alt="">查看原图</a>
    <img src="photo.jpg" alt="https://example.org/photo.jpg">
    <video poster="cover.webp" src="film.mp4">影片介绍</video>
    <code>&lt;img src="example.jpg"&gt;</code>
  </article></main>`;
  const html = searchable({ path: "/example", body })!;
  const $ = load(html);
  expect($("body").text()).toContain("插图 & <猫>");
  expect($("body").text()).toContain("查看原图");
  expect($("body").text()).toContain("影片介绍");
  expect($("code").text()).toBe('<img src="example.jpg">');
  expect(html).not.toMatch(/zzqqxx|base64|large.webp|full.png|thumb.png|photo.jpg|cover.webp|film.mp4/);
  expect($("img, source, [src], [href], [poster], [srcset]")).toHaveLength(0);
});
