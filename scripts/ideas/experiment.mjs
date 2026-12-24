import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { readCorpus } from "./corpus.mjs";
import { assess } from "./assess.mjs";
import { prepare, recall, delta } from "./retrieve.mjs";

const start = performance.now();
const source = process.argv[2] || "dist";
const out = process.argv[3] || ".mira-cache/ideas";
mkdirSync(out, { recursive: true });
const file = join(out, "index.json");
const previous = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const { docs, listings, citations } = readCorpus(source);
const readMs = Math.round(performance.now() - start);
const { snapshot, changed, deleted, ms: extractMs } = prepare(docs, previous);
const work = [...docs.values()].filter((doc) => doc.work);
const sorted = work.sort((a, b) => a.path.localeCompare(b.path, "en"));
const position = new Map(sorted.map((doc, i) => [doc.path, i]));
const { pairs, counts, buildMs, queryMs } = recall(docs, snapshot.features);
const proposals = [...pairs.values()];
const prior = new Set(previous.pairs || []);
const fresh = delta(pairs, changed, prior);
const review = assess(docs, proposals);
const summary = {
  sitemap: docs.size + listings.length,
  indexed: Object.keys(snapshot.features).length,
  listingOnly: listings,
  works: work.length,
  characters: [...docs.values()].reduce((n, d) => n + d.body.length, 0),
  recalled: [...counts.values()].filter((n) => n > 0).length,
  perWork: 8,
  allPairs: (work.length * (work.length - 1)) / 2,
  candidates: proposals.length,
  newOrChanged: fresh.length,
  crossSection: proposals.filter(({ from, to }) => docs.get(from).section !== docs.get(to).section).length,
  crossRoot: proposals.filter(({ from, to }) => from.split("/")[1] !== to.split("/")[1]).length,
  over60Days: proposals.filter(
    ({ from, to }) => Math.abs(Date.parse(docs.get(from).date) - Date.parse(docs.get(to).date)) >= 60 * 864e5,
  ).length,
  citedLinks: citations.length,
  addedOrUpdated: changed.size,
  deleted: deleted.length,
  readMs,
  extractMs,
  buildMs,
  queryMs,
  pending: review.queue.length,
  review: review.summary,
};
const write = (name, data) => writeFileSync(join(out, name), JSON.stringify(data) + "\n");
write("index.json", { ...snapshot, pairs: [...pairs.keys()] });
write("candidates.json", proposals);
write("delta.json", fresh);
write("queue.json", review.queue);
write("sample.json", review.trial);
write("stale.json", review.stale);
write("citations.json", citations);
write("documents.json", sorted);
write("metrics.json", summary);
writeFileSync(
  join(out, "review.tsv"),
  proposals
    .map(({ from, to, rank, terms }) =>
      [
        position.get(from),
        position.get(to),
        rank,
        docs.get(from).title,
        docs.get(to).title,
        terms.join(" "),
      ].join("\t"),
    )
    .join("\n") + "\n",
);
console.log(summary);
