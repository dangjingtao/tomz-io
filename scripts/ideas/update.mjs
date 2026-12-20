// Consume an offline, structured model result. There is no provider,
// credential or client-side model dependency. Never send or store full bodies.
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { readCorpus, pairKey } from "./corpus.mjs";
import { assess } from "./assess.mjs";
import { prepare, recall } from "./retrieve.mjs";
import { mergeIdeas } from "../../src/content/idea-evidence.ts";

const [directory, input, action] = process.argv.slice(2);
if (!input || (action && action !== "--apply"))
  throw Error("Usage: pnpm run ideas:update <dist> <batch.json> [--apply]");
const { docs, citations } = readCorpus(directory);
const { snapshot } = prepare(docs);
const { pairs } = recall(docs, snapshot.features);
const batch = JSON.parse(readFileSync(input, "utf8"));
const path = "src/content/ideas.json";
const before = readFileSync(path, "utf8");
const saved = JSON.parse(before);

for (const row of batch.relations) {
  if (
    row.kind === "citation" &&
    !citations.some((c) => c.from === row.from && c.to === row.to && c.quote === row.source)
  )
    throw Error("Not an inline citation: " + pairKey(row.from, row.to));
}
const next = mergeIdeas(
  saved,
  batch,
  (path) => (docs.get(path)?.work ? docs.get(path) : undefined),
  new Set(pairs.keys()),
);
const checked = assess(docs, [...pairs.values()], next);
console.log({
  batch: batch.relations.length,
  previous: saved.relations.length,
  next: next.relations.length,
  ...checked.summary,
});
if (action === "--apply") {
  const temp = path + "." + process.pid + ".tmp";
  if (readFileSync(path, "utf8") !== before) throw Error("Ideas catalog changed, retry this batch");
  writeFileSync(temp, JSON.stringify(next, null, 2) + "\n", { flag: "wx" });
  renameSync(temp, path);
  console.log("Updated " + path);
} else console.log("Validation only. No files written.");
