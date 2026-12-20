import assert from "node:assert/strict";
import { readCorpus } from "./corpus.mjs";
import { prepare, recall, delta } from "./retrieve.mjs";
import { assess } from "./assess.mjs";

const directory = process.argv[2] || "dist";
const testPath =
  process.argv.slice(3).find((arg) => !arg.startsWith("--")) || "/weekly/014/knuths-last-check";
const readStart = performance.now();
const { docs } = readCorpus(directory);
console.log(
  JSON.stringify({ readMs: Math.round(performance.now() - readStart), node: process.version, testPath }),
);

function batch(name, corpus, previous, stress = false) {
  const start = performance.now();
  const { snapshot, changed, deleted, ms } = prepare(corpus, previous?.snapshot);
  const { pairs, counts, buildMs, queryMs } = recall(corpus, snapshot.features);
  const proposed = [...pairs.values()];
  const newPairs = delta(pairs, changed, previous?.pairs);
  const review = stress ? null : assess(corpus, proposed);
  assert.ok([...counts.values()].every((n) => n <= 8));
  assert.ok(pairs.size <= counts.size * 8);
  const result = {
    name,
    documents: corpus.size,
    works: counts.size,
    newFeatures: changed.size,
    deleted: deleted.length,
    candidates: pairs.size,
    newOrChanged: newPairs.length,
    ...(review && {
      pending: review.queue.length,
      connections: review.current.length,
      stale: review.stale.length,
    }),
    extractMs: ms,
    buildMs,
    queryMs,
    totalMs: Math.round(performance.now() - start),
    peakMiB: Math.ceil(process.resourceUsage().maxRSS / 1024),
  };
  console.log(JSON.stringify(result));
  return { snapshot, pairs, result };
}

assert.ok(docs.get(testPath)?.work, "Select one public work to exercise deletion and reinstatement");
const first = batch("all", docs);
const again = batch("no-change", docs, first);
assert.equal(again.result.newOrChanged, 0);
assert.equal(again.result.newFeatures, 0);
assert.equal(again.result.pending, first.result.pending);
const heldOut = new Map(docs);
heldOut.delete(testPath);
const subset = batch("remove-one", heldOut, again);
assert.equal(subset.result.deleted, 1);
assert.equal(subset.result.newFeatures, 0);
const back = batch("add-back-one", docs, subset);
assert.equal(back.result.newFeatures, 1);
assert.equal(back.result.pending, first.result.pending);
assert.deepEqual([...back.pairs.keys()], [...first.pairs.keys()]);
assert.equal(back.result.connections, first.result.connections);

if (process.argv.includes("--scale")) {
  // A capacity fixture, never a measure of semantic quality or unique articles.
  const corpus = new Map();
  const work = [...docs.values()].filter((row) => row.work);
  for (let n = 0; n < 3000; n++) {
    const doc = work[n % work.length];
    const path = "/fixture/" + n + doc.path;
    corpus.set(path, { ...doc, path, links: [] });
  }
  const stress = batch("synthetic-repetition-3000", corpus, undefined, true);
  assert.equal(stress.result.works, 3000);
}
