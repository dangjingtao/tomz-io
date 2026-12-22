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

it("indexes Folio article text without the reader's outline, signature or suggestions", () => {
  const body = `<main><aside>本文目录</aside><article class="folio-doc-page">
    <h1>第一篇</h1><p class="folio-lede">导语</p>
    <span class="reading-authors">Mira × Tomz</span>
    <time data-content-time="published" datetime="2026-07-31T16:05:00Z"></time>
    <div class="folio-markdown" data-article-body data-tags="随笔"><p>正文</p></div>
    <footer><section class="author-signature"><h4>落款</h4></section>延伸阅读</footer>
  </article></main>`;
  const $ = load(searchable({ path: "/blogs/first", body })!);
  expect($('[data-pagefind-meta="author"]').text()).toBe("Mira × Tomz");
  expect($('[data-pagefind-meta="date"]').text()).toBe("2026-08-01");
  expect($("body").text()).toMatch(/第一篇.*导语.*随笔.*正文/);
  expect($("body").text()).not.toMatch(/目录|落款|延伸阅读/);
});
