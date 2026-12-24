import { describe, expect, it, vi } from "vitest";
import * as ai from "../homepage-ai-opencode.mjs";
import { plan, restore, update } from "./build.mjs";
import { evidence, decode } from "./judge.mjs";
import { publicationLookup } from "./publications.mjs";
import { prepare, recall } from "./retrieve.mjs";
import { readCorpus } from "./corpus.mjs";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { routeFile } from "../route-file.mjs";
import { digest } from "../../src/publishing/idea-source.ts";
import { currentIdeas } from "../../src/content/idea-evidence.ts";

const saved = { version: 1, relations: [], sources: {} };
const make = (count = 9) => {
  const docs = new Map();
  for (let i = 0; i < count; i++) {
    for (const prefix of ["甲", "乙"]) {
      const path = "/" + prefix + "/" + i,
        title = "timeline" + i;
      const body = prefix + "方在记录时间时记下了一段有具体含义的原句，序号为" + i + "。";
      docs.set(path, {
        path,
        work: true,
        title,
        hash: digest(body),
        sourceHash: digest(body),
        date: "2026-01-01",
        section: prefix,
        body,
        paragraphs: [body],
        tags: [],
        summary: "",
        links: [],
      });
    }
  }
  return { docs, lookup: (path) => docs.get(path), saved, current: [] };
};
const accept = (id) => ({
  id,
  keep: true,
  a: 0,
  b: 0,
  theme: "时间",
  title: "谁会记得第一次写下的日期？",
  reason: "两篇文章在各自的记录中留下了同一天，放在一起可以追问日期背后是谁在保存记忆。",
});
const decide = () => ({ results: [accept(0)] });

describe("incremental public idea inference", () => {
  it("bounds cold start and never drains the archive, even after negative decisions", async () => {
    const input = make();
    const prompt = vi.fn(decide).mockReturnValueOnce({ results: [{ id: 0, keep: false }] });
    const first = await update({ ...input, prompt });
    expect(first.decisions).toHaveLength(2);
    expect(first.decisions.filter((d) => d.row)).toHaveLength(1);
    expect(first.pending).toEqual([]);
    const next = await update({ ...input, prompt, previous: first });
    expect(prompt).toHaveBeenCalledTimes(2);
    expect(prompt.mock.calls.map(([pairs]) => pairs.length)).toEqual([1, 1]);
    expect(next).toEqual(first);
    expect(JSON.stringify(prompt.mock.calls[0][0])).not.toContain("/甲/");
    expect(JSON.stringify(next)).not.toContain("paragraphs");
  });
  it("handles a new publication, changed evidence and removal without touching unrelated pairs", async () => {
    const input = make();
    const first = await update({ ...input, prompt: decide });
    const more = make(10);
    const second = await update({ ...more, previous: first, prompt: decide });
    expect(second.decisions).toHaveLength(3);
    const added = second.decisions.at(-1);
    expect(added.row.id).toMatch(/^auto-/);
    const doc = more.lookup(added.to);
    doc.sourceHash = digest("updated");
    expect(restore({ ...more, previous: second }).decisions.size).toBe(2);
    const third = await update({ ...more, previous: second, prompt: decide });
    expect(third.decisions.at(-1).row.id).toBe(added.row.id);
    more.docs.delete(added.to);
    expect(restore({ ...more, previous: third }).decisions.size).toBe(2);
  });
  it("defers errors, retries without losing earlier answers and validates the entire reply", async () => {
    const input = make();
    const failed = await update({
      ...input,
      prompt: () => {
        throw Error("private detail");
      },
    });
    expect(failed.pending).toHaveLength(2);
    expect(failed.decisions).toHaveLength(0);
    const malformed = await update({
      ...input,
      prompt: () => ({ results: [accept(0), accept(0)] }),
    });
    expect(malformed.pending).toEqual(failed.pending);
    const partial = vi.fn(decide).mockReturnValueOnce({ results: [accept(1)] });
    const part = await update({ ...input, previous: malformed, prompt: partial });
    expect(partial).toHaveBeenCalledTimes(2);
    expect(part.decisions).toHaveLength(1);
    expect(part.pending).toHaveLength(1);
    const retry = vi.fn(decide);
    const fixed = await update({ ...input, previous: part, prompt: retry });
    expect(retry).toHaveBeenCalledTimes(1);
    expect(retry.mock.calls[0]).toEqual(partial.mock.calls[0]);
    expect(fixed.decisions).toHaveLength(2);
    expect(fixed.pending).toHaveLength(0);
    const next = await update({ ...make(10), previous: fixed, prompt: () => null });
    expect(next.decisions).toEqual(fixed.decisions);
    expect(next.pending).toHaveLength(1);
  });
  it("gives each idea prompt five minutes without overriding the provider's token budget", async () => {
    const run = vi.spyOn(ai, "runHomepageStructuredPrompt").mockResolvedValue(decide());
    try {
      const state = await update(make());
      expect(state.decisions).toHaveLength(2);
      expect(run).toHaveBeenCalledTimes(2);
      for (const [options] of run.mock.calls) {
        expect(options.timeoutMs).toBe(300_000);
        expect(options).not.toHaveProperty("maxOutputTokens");
      }
    } finally {
      run.mockRestore();
    }
  });

  it("starts both single-pair prompts before either settles and retries only the timed-out pair", async () => {
    const input = make();
    const stalled = Promise.withResolvers();
    const prompt = vi.fn(decide).mockImplementationOnce(() => stalled.promise);
    const first = update({ ...input, prompt });
    expect(prompt).toHaveBeenCalledTimes(2);
    const [[left], [right]] = prompt.mock.calls;
    expect(left).toHaveLength(1);
    expect(right).toHaveLength(1);
    expect(left).not.toEqual(right);
    stalled.reject(Error("opencode_prompt_timeout:300000ms"));
    const state = await first;
    expect(state.pending).toHaveLength(1);
    expect(state.decisions).toHaveLength(1);
    expect(state.decisions[0].row.source).toBe(right[0].a.lines[0]);
    const retry = vi.fn(decide);
    const last = await update({ ...input, prompt: retry, previous: state });
    expect(retry.mock.calls).toEqual([[left]]);
    expect(last.decisions).toHaveLength(2);
    expect(last.pending).toEqual([]);
  });

  it("keeps plan order even when the second prompt finishes first", async () => {
    const first = Promise.withResolvers();
    const prompt = vi.fn(decide).mockImplementationOnce(() => first.promise);
    const state = update({ ...make(), prompt });
    first.resolve(decide());
    expect((await state).decisions.map((d) => d.row.source)).toEqual(
      prompt.mock.calls.map(([[pair]]) => pair.a.lines[0]),
    );
  });

  it("reevaluates moved works even when title and text stay identical", async () => {
    const input = make();
    const first = await update({ ...input, prompt: decide });
    const target = input.lookup(first.decisions[0].to);
    input.docs.delete(target.path);
    target.path = "/moved";
    input.docs.set(target.path, target);
    const next = await update({ ...input, previous: first, prompt: decide });
    expect(next.decisions).toHaveLength(2);
    expect([next.decisions.at(-1).from, next.decisions.at(-1).to]).toContain("/moved");
  });
  it("chunks a large publication into bounded calls", async () => {
    const input = make(12);
    let previous = await update({ ...make(4), prompt: decide });
    const prompt = vi.fn(decide);
    for (let i = 0; i < 4; i++) previous = await update({ ...input, prompt, previous });
    expect(prompt.mock.calls.map(([rows]) => rows.length)).toEqual(Array(8).fill(1));
    expect(previous.decisions).toHaveLength(10);
  });
  it("rejects altered quotes, forged IDs and conflicts with curated links", async () => {
    const input = make();
    const previous = await update({ ...input, prompt: decide });
    const { row } = previous.decisions[0];
    const args = { ...input, previous };
    expect(restore({ ...args, current: [row] }).decisions.size).toBe(1);
    row.target = "forged";
    expect(restore(args).decisions.size).toBe(1);
    row.target = input.lookup(row.to).body;
    row.id = "wrong-id";
    expect(restore(args).decisions.size).toBe(1);
  });
  it("keeps linked works out of the model and emits verbatim passages only", async () => {
    const input = make();
    const first = input.lookup("/甲/0");
    first.links.push({ to: "/乙/0", quote: first.body });
    const state = await update({ ...input, prompt: decide });
    expect(state.decisions.some((d) => d.from === first.path || d.to === first.path)).toBe(false);
    const rel = state.decisions[0].row;
    const sources = Object.fromEntries([rel.from, rel.to].map((p) => [p, input.lookup(p).sourceHash]));
    expect(currentIdeas({ version: 1, sources, relations: [rel] }, input.lookup).current).toEqual([rel]);
  });
  it("constrains selection to the supplied pair and sentence indices", () => {
    const { docs } = make();
    const pair = { from: "/甲/0", to: "/乙/0", terms: ["记录"] };
    const passages = evidence(pair, docs);
    for (const invalid of [
      { id: -1 },
      { a: 3 },
      { b: -1 },
      { title: "https://bad.invalid？" },
      { theme: "other" },
    ]) {
      expect(() => decode({ results: [{ ...accept(0), ...invalid }] }, [{ pair, passages }])).toThrow();
    }
  });
});

describe("publication retrieval metadata", () => {
  const publication = (tags) => {
    const index = {
      path: "/blogs/test/one",
      title: "协作与证据",
      sourcePath: "blogs/test/one.md",
      group: "测试栏目",
      tags,
      description: "从实际证据出发",
      body: "原文不会因为标签拼写改变。",
      order: 0,
    };
    return { index, sources: [index] };
  };
  it("uses canonical topic tags, ignoring aliases, duplicates and group labels", () => {
    const old = publication(["智能体", "Agent", "测试栏目", "多智能体", "证据"]);
    const modern = publication(["Agent", "Multi-Agent", "证据"]);
    const read = (p) => publicationLookup([p]).corpus({}).get(p.index.path);
    expect(read(old).tags).toEqual(modern.index.tags);
    expect(read(old)).toEqual(read(modern));
    expect(old.index.tags).toEqual(["智能体", "Agent", "测试栏目", "多智能体", "证据"]);
  });
  it("changes retrieval features without rescheduling inference on unchanged evidence", async () => {
    const read = (tags) => publicationLookup([publication(tags)]).corpus({});
    const left = read(["证据"]);
    const right = read(["证据", "运行时"]);
    const path = publication([]).index.path;
    expect(left.get(path).sourceHash).toBe(right.get(path).sourceHash);
    expect(left.get(path).hash).not.toBe(right.get(path).hash);
    const warm = prepare(right, prepare(left).snapshot);
    expect([...warm.changed]).toEqual([path]);
    const basis = { decisions: new Map(), locked: new Set(), pinned: new Map() };
    const first = plan(left, undefined, basis);
    expect(plan(right, { revisions: first.revisions, pending: [] }, basis))
      .toEqual({ revisions: first.revisions, items: [], later: [] });
  });
});

describe("offline idea retrieval scope", () => {
  it("keeps weekly issue directories as readable records, not inference endpoints", () => {
    const dist = mkdtempSync(join(tmpdir(), "idea-corpus-"));
    try {
      const pages = [
        ["/", ""],
        ["/weekly/015", '<div data-article-body><p>本期阅读目录。</p></div>'],
        ["/weekly/015/story", '<div data-article-body><p>公开作品正文。</p></div>'],
        ["/blogs/test/story", '<div data-article-body><p>本篇引用<a href="/weekly/015">这一期杂志目录</a>作为背景。</p></div>'],
        ["/about", '<div class="about-page-main"><p>关于作者。</p></div>'],
      ];
      const origin = "https://tomz.io";
      writeFileSync(join(dist, "sitemap.xml"), "<urlset>" + pages.map(([path]) => "<url><loc>" + origin + path + "</loc></url>").join("") + "</urlset>");
      for (const [path, body] of pages) {
        const file = routeFile(dist, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, '<link rel="canonical" href="' + origin + path + '"><script type="application/ld+json">{"description":"公开内容"}</script><main><h1>标题</h1>' + body + "</main>");
      }
      const { docs, citations } = readCorpus(dist);
      expect(docs.get("/weekly/015").body).toBe("本期阅读目录。");
      expect(docs.get("/weekly/015").work).toBe(false);
      expect(docs.get("/weekly/015/story").work).toBe(true);
      expect(citations).toEqual([]);
    } finally { rmSync(dist, { recursive: true, force: true }); }
  });
  it("does not let nonworks change candidate ranks and drops their prior cached features", () => {
    const { docs } = make(6);
    const before = prepare(docs);
    const expected = recall(docs, before.snapshot.features).pairs;
    const directory = { ...docs.values().next().value, path: "/weekly/015", hash: "directory" };
    docs.set(directory.path, directory);
    const old = prepare(docs, before.snapshot);
    docs.set(directory.path, { ...directory, work: false });
    const fixed = prepare(docs, old.snapshot);
    expect(fixed.deleted).toEqual([directory.path]);
    expect(Object.keys(fixed.snapshot.features)).toEqual(Object.keys(before.snapshot.features));
    expect(recall(docs, fixed.snapshot.features).pairs).toEqual(expected);
  });
});
