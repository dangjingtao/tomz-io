import assert from "node:assert/strict";
import snapshot from "../../src/content/ideas.json" with { type: "json" };
import { currentIdeas } from "../../src/content/idea-evidence.ts";
import { clean, ideaSource } from "../../src/publishing/idea-source.ts";

// Recheck the rendered publication, not just the files supplied to SSR.
export function checkIdeas(base) {
  let chart;
  const evidence = new Map();
  const recommendations = new Map();
  const work = new Set();
  const local = (path) => base + path.slice(1) + "/";
  function inspect($, path, url) {
    if (path === "/ideas") {
      chart = $;
      assert.equal($('link[href="' + base + 'brand/ideas.css"]').length, 1);
      return;
    }
    const article = $("[data-article-body]");
    if (!article.length) return;
    assert.equal($('link[href*="ideas.css"],script[src*="/sky-"],[data-sky]').length, 0, url);
    if (!path.startsWith("/submissions") || path.split("/").length > 3) work.add(local(path));
    const suggestion = $("[data-related-idea]");
    assert(suggestion.length <= 1, url);
    if (suggestion.length)
      recommendations.set(path, {
        id: suggestion.attr("data-related-idea"),
        href: suggestion.find("nav a").first().attr("href"),
        credit: suggestion.find("div span").text(),
      });
    if (!Object.hasOwn(snapshot.sources, path)) return;
    evidence.set(path, ideaSource(article.html() || "", clean($("main h1").text()), path, url));
  }
  function verify() {
    assert(chart, "Missing /ideas/");
    const { current, stale } = currentIdeas(snapshot, (path) => evidence.get(path));
    const visible = new Map(current.map((row) => [row.id, row]));
    assert.equal(chart("[data-pair]").length, current.length);
    for (const row of current) {
      const entry = chart("#read-" + row.id);
      assert.equal(entry.length, 1, row.id);
      const quotes = entry.find("blockquote");
      const quoted = quotes.first().text();
      assert.equal(quotes.last().text(), row.target, row.id);
      if (row.kind === "citation") {
        const source = evidence.get(row.from);
        assert(quoted.includes(row.source) && source.body.includes(quoted), row.id);
      } else assert.equal(quoted, row.source, row.id);
      assert.deepEqual(
        quotes.toArray().map((el) => chart(el).attr("cite")),
        [local(row.from), local(row.to)],
        row.id,
      );
      if (row.kind === "inference") assert.equal(entry.children("p").text(), row.reason, row.id);
      assert.equal(
        entry.siblings("summary").find("span").text(),
        row.kind === "inference" ? "AI 推断" : "原文引用",
      );
    }
    const connected = new Set(current.flatMap((row) => [row.from, row.to]));
    assert.deepEqual(new Set(recommendations.keys()), connected, "Missing or stale recommendations");
    for (const [path, rec] of recommendations) {
      const row = visible.get(rec.id);
      assert(row && [row.from, row.to].includes(path), path);
      assert.equal(rec.href, local(row.from === path ? row.to : row.from), path);
      assert.equal(
        rec.credit,
        row.kind === "inference" ? "AI 推断" : row.from === path ? "原文引用" : "被引用",
        path,
      );
    }
    const links = chart(".nearby h2 a, #unconnected li a")
      .toArray()
      .map((node) => chart(node).attr("href"));
    assert.equal(links.length, work.size);
    assert.deepEqual(new Set(links), work, "Works missing from the map or directory");
    assert.equal(chart(".nearby li").length, current.length * 2);
    if (connected.size <= 84 && current.length <= 110)
      assert.equal(chart("[data-star]").length, connected.size);
    assert(chart("[data-star]").length <= 84 && chart(".wide-sky line").length <= 110);
    assert.equal(chart(".wide-sky line").length, chart(".narrow-sky line").length);
    console.log(
      `PASS ideas · ${current.length} connections · ${connected.size} works · ${work.size - connected.size} isolated · ${stale.length} withheld`,
    );
  }
  return { inspect, verify };
}
