import MiniSearch from "minisearch";
import { pairKey } from "./corpus.mjs";

export const version = "retrieval-1";
const segmenter = new Intl.Segmenter("zh-CN", { granularity: "word" });
const ignored = new Set(
  "这一 这个 这样 这些 一个 一种 一段 一条 一件 一些 一次 一直 第一次 有些 有人 开始 事情 每个 今天 昨天 后来 比如 他们 它们 我们 不是 不能 不是因为 可以 你们 自己 现在 时候 但是 还是 没有 知道 最后 已经 为什么 什么 怎么 需要 一个个 只是 如果 对于 其实 问题 真的 重要 可能 很多 一起 因为 所以 应该 发生 能够 什么样 人们 有点 重新 那个 那些 然后 起来 看到 还有 一样 之前 不断 这里 一天 这么 这是 觉得 那么 一下 多少 非常 这件 是不是 不再 也是 像是 别人 这次 到底 自己的 而是 并不 哪里 容易 比较 只有 人家 真正 本身 一点 也许 根本 完全 我想 同样 更好 对方 继续 允许 之后 出来 出现 甚至 具体 于是 很快 变成 跟着 结果 直接 不同 这个问题 每次 哪些 这篇 以下 见π 周刊 读者 学习 系列 文章 第几 天前 文中 作者 原文 阅读 tomz mira ai agent the this to an or and in of are with at it that for you be is on was from com https no his i as my by their we all its not one do me but out can if have there has about did they will who when your what been like more into".split(
    " ",
  ),
);

function words(text) {
  const terms = [];
  for (const { segment, isWordLike } of segmenter.segment(text.toLowerCase())) {
    if (
      isWordLike &&
      segment.length >= 2 &&
      segment.length < 28 &&
      !ignored.has(segment) &&
      !/^\d+$/.test(segment) &&
      /[\p{Script=Han}\p{Script=Latin}]/u.test(segment)
    )
      terms.push(segment);
  }
  return terms;
}

function features(doc) {
  const counts = new Map();
  for (const term of words(doc.body)) counts.set(term, (counts.get(term) || 0) + 1);
  const terms = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 230);
  return {
    hash: doc.hash,
    title: [...new Set(words(doc.title + " " + doc.tags.join(" ")))],
    lead: [...new Set(words(doc.summary))],
    terms,
  };
}

export function prepare(docs, previous = {}) {
  const start = performance.now();
  const cache = previous.version === version ? previous.features : {};
  const changed = new Set(),
    next = {};
  for (const doc of docs.values()) {
    if (!doc.work) continue;
    if (cache[doc.path]?.hash === doc.hash) next[doc.path] = cache[doc.path];
    else {
      next[doc.path] = features(doc);
      changed.add(doc.path);
    }
  }
  const deleted = Object.keys(cache).filter((path) => !docs.get(path)?.work);
  return {
    snapshot: { version, features: next },
    changed,
    deleted,
    ms: Math.round(performance.now() - start),
  };
}

const searchOptions = {
  boost: { title: 3.3, lead: 1.8 },
  prefix: false,
  fuzzy: false,
};
function buildIndex(features) {
  const store = new MiniSearch({
    fields: ["title", "lead", "text"],
    tokenize: (text) => text.split(" ").filter(Boolean),
    searchOptions,
  });
  const df = new Map();
  for (const [id, record] of Object.entries(features)) {
    const tokens = record.terms.map(([word]) => word);
    for (const term of new Set([...tokens, ...record.lead, ...record.title]))
      df.set(term, (df.get(term) || 0) + 1);
    store.add({
      id,
      title: record.title.join(" "),
      lead: record.lead.join(" "),
      text: tokens.join(" "),
    });
  }
  return { store, df };
}

function queryTerms(record, index) {
  const weight = new Map();
  const add = (term, score) => weight.set(term, (weight.get(term) || 0) + score);
  for (const term of record.title) add(term, 6);
  for (const term of record.lead) add(term, 2.5);
  for (const [term, count] of record.terms) if (count >= 2) add(term, Math.log2(1 + count));
  const scores = [];
  for (const [term, value] of weight) {
    const count = index.df.get(term);
    if (count < 2 || count > index.store.documentCount * 0.4) continue;
    scores.push([term, value * Math.log(1 + index.store.documentCount / count)]);
  }
  return scores
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([term]) => term);
}

export function recall(docs, features, { k = 8 } = {}) {
  const start = performance.now(),
    index = buildIndex(features);
  const indexed = performance.now();
  const pairs = new Map();
  const linked = new Set();
  for (const doc of docs.values()) for (const { to } of doc.links) linked.add(pairKey(doc.path, to));
  const counts = new Map();
  for (const doc of docs.values()) {
    if (!doc.work) continue;
    const terms = queryTerms(features[doc.path], index);
    const matches = index.store.search(terms.join(" ")).filter(({ id }) => {
      const target = docs.get(id);
      if (!target?.work || target === doc || linked.has(pairKey(doc.path, id))) return false;
      if (
        target.section === "weekly" &&
        doc.section === "weekly" &&
        (doc.path.startsWith(id + "/") || id.startsWith(doc.path + "/"))
      )
        return false;
      return true;
    });
    const selected = new Set();
    function take(limit, filter) {
      for (const match of matches) {
        if (selected.size >= limit) break;
        const target = docs.get(match.id);
        if (selected.has(match.id) || !filter(target)) continue;
        const key = pairKey(doc.path, match.id);
        selected.add(match.id);
        const existing = pairs.get(key);
        const rank = selected.size;
        if (!existing || rank < existing.rank) {
          pairs.set(key, {
            from: doc.path,
            to: target.path,
            rank,
            terms: match.terms.slice(0, 6),
            score: Number(match.score.toFixed(3)),
          });
        }
      }
    }
    take(Math.min(3, k), () => true);
    take(Math.min(6, k), (target) => doc.section !== target.section);
    take(
      k,
      (target) =>
        doc.section !== target.section &&
        Math.abs(Date.parse(doc.date) - Date.parse(target.date)) >= 60 * 864e5,
    );
    take(k, () => true);
    counts.set(doc.path, selected.size);
  }
  return {
    pairs,
    counts,
    buildMs: Math.round(indexed - start),
    queryMs: Math.round(performance.now() - indexed),
  };
}

// The shortlist can also shift for previously unchanged texts as term
// frequencies evolve. Compare pair identities as well as document hashes.
export function delta(pairs, changed, prior) {
  return [...pairs]
    .filter(([key, { from, to }]) => changed.has(from) || changed.has(to) || !prior?.has(key))
    .map(([, proposal]) => proposal);
}
