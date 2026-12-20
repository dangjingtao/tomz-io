// Optional measurement tool. Keep the tokenizer and all examples outside
// the website bundle. This script never invokes a model or reads a key.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pairKey } from "./corpus.mjs";
import { assess } from "./assess.mjs";

const tokenizer = createRequire(import.meta.url)("js-tiktoken").getEncoding("o200k_base");
const read = (name) =>
  JSON.parse(readFileSync(join(process.argv[2] || ".mira-cache/ideas", name + ".json"), "utf8"));
const documents = new Map(read("documents").map((row) => [row.path, row]));
const proposals = read("candidates");
const { decisions, trial } = assess(documents, proposals);
const instruction =
  "比较两篇作品。若有超越同词、可由两段原文各自支持的联系，给出一个阅读问题、主题、两句原文和推断理由。不要把类比当作互引、作者意图或因果。依据不足时保留两句反例和拒绝理由。";
const tokens = (value) => tokenizer.encode(JSON.stringify(value), [], []).length;
function context(doc, quote) {
  const index = doc.body.indexOf(quote);
  return {
    path: doc.path,
    title: doc.title,
    date: doc.date,
    summary: doc.summary.slice(0, 120),
    text: doc.body.slice(Math.max(0, index - 160), index + quote.length + 160),
  };
}
function report(name, pairs) {
  const outcomes = pairs.map((p) => decisions.get(pairKey(p.from, p.to))).filter(Boolean);
  let input = 0,
    output = 0;
  for (const row of outcomes) {
    input += tokens({
      instruction,
      a: context(documents.get(row.from), row.source),
      b: context(documents.get(row.to), row.target),
    });
    output += tokens(row);
  }
  const count = outcomes.length;
  console.log(
    JSON.stringify({
      name,
      count,
      input,
      output,
      averageInput: Math.ceil(input / count),
      averageOutput: Math.ceil(output / count),
    }),
  );
}
report("stratified-verification", trial);
report("recorded-verification", proposals);
