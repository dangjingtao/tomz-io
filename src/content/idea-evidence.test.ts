import { describe, expect, it } from "vitest";
import { ideaSource } from "../publishing/idea-source";
import { currentIdeas, mergeIdeas, pairKey, type Snapshot } from "./idea-evidence";

const from = "/blogs/essay";
const to = "/projects/tool";
const evidence = (path: string, html: string) =>
  ideaSource(html, "书名", path, "https://tomz.io" + path + "/");
const first = evidence(from, "<p>清晨的风。</p>");
const second = evidence(to, "<p>三月的树。</p>");
const view =
  (row: typeof first = first) =>
  (path: string) =>
    path === from ? row : path === to ? second : undefined;
const saved: Snapshot = {
  version: 1,
  sources: { [from]: first.sourceHash, [to]: second.sourceHash },
  relations: [
    {
      id: "spring",
      kind: "inference",
      theme: "时间",
      title: "春天",
      reason: "不同的时钟。",
      from,
      to,
      source: "清晨的风。",
      target: "三月的树。",
    },
  ],
};

describe("public passage evidence", () => {
  it("keeps quotations independent of site base and excludes navigation, code and hidden text", () => {
    const body = (base: string) =>
      evidence(
        from,
        `<nav>目录</nav><p>清晨的风。<a href="${base}projects/tool/#tree">一棵树</a></p><pre>command</pre><p hidden>隐藏</p><p aria-hidden="true">按钮</p>`,
      );
    expect(body("/")).toEqual(body("/tomz-io/"));
    expect(body("/").body).toBe("清晨的风。一棵树");
    expect(body("/").links).toEqual([{ to, quote: "一棵树", context: "清晨的风。一棵树" }]);
  });
  it("withdraws a changed or missing text without republishing old judgments, and reinstates a restored source", () => {
    const changed = evidence(from, "<p>清晨的风。新的一段。</p>");
    expect(currentIdeas(saved, view(changed)).stale).toEqual([{ id: "spring", reason: "edited" }]);
    expect(currentIdeas(saved, (path) => (path === to ? undefined : first)).stale).toEqual([
      { id: "spring", reason: "unavailable" },
    ]);
    expect(currentIdeas(saved, view()).current).toEqual(saved.relations);
  });
  it("refuses an invented quote, invented citation, empty explanation or duplicate pair", () => {
    const candidate = saved.relations[0];
    if (candidate.kind !== "inference") throw Error();
    const run = (row: Snapshot["relations"][number]) => currentIdeas({ ...saved, relations: [row] }, view());
    expect(() => run({ ...candidate, id: undefined as unknown as string })).toThrow("Invalid");
    expect(() => run({ ...candidate, target: "牧场" })).toThrow("verbatim");
    expect(() => run({ ...candidate, reason: " " })).toThrow("Unexplained");
    expect(() => run({ ...candidate, kind: "citation" })).toThrow("Missing citation");
    expect(() =>
      currentIdeas(
        { ...saved, relations: [candidate, { ...candidate, id: "other", to: from, from: to }] },
        view(),
      ),
    ).toThrow("duplicate");
  });
  it("checks the actual link destination and never presents linked texts as inferred", () => {
    const linked = evidence(from, `<p><a href="${to}">清晨的风。</a></p>`);
    const data = { ...saved, sources: { ...saved.sources, [from]: linked.sourceHash } };
    expect(() => currentIdeas(data, view(linked))).toThrow("linked pair");
    const relation = { ...saved.relations[0], kind: "citation" as const };
    expect(currentIdeas({ ...data, relations: [relation] }, view(linked)).current).toHaveLength(1);
    const external = evidence(from, `<p><a href="https://example.com${to}">清晨的风。</a></p>`);
    expect(external.links).toHaveLength(0);
  });
});

describe("batch updates", () => {
  const echoed = new Set([pairKey(from, to)]);
  it("can apply the same public result twice and preserves work URLs", () => {
    const next = mergeIdeas(saved, saved, view(), echoed);
    expect(next).toEqual(saved);
    const replace: Snapshot = { ...saved, relations: [{ ...saved.relations[0], id: "different" }] };
    expect(() => mergeIdeas(saved, replace, view(), echoed)).toThrow("permalink");
    expect(() => mergeIdeas(saved, saved, view(), new Set())).toThrow("Outside recall");
    expect(() => mergeIdeas(saved, saved, () => undefined, echoed)).toThrow("outdated");
  });
  it("revokes all old conclusions touching a changed work, without dropping an unimported book", () => {
    const third = "/books/guest";
    const old: Snapshot = {
      version: 1,
      sources: { ...saved.sources, [third]: "not-present" },
      relations: [
        ...saved.relations,
        { ...saved.relations[0], id: "left", to: third },
        { ...saved.relations[0], id: "right", from: third },
      ],
    };
    const changed = evidence(from, "<p>清晨的风。文章已经改过。</p>");
    const batch = { ...saved, sources: { ...saved.sources, [from]: changed.sourceHash } };
    const next = mergeIdeas(old, batch, view(changed), echoed);
    expect(next.relations.map((row) => row.id)).toEqual(["spring", "right"]);
    expect(currentIdeas(next, view(changed)).stale).toEqual([{ id: "right", reason: "unavailable" }]);
  });
});
