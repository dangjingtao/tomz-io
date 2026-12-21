import { currentIdeas, outdated, pairKey, verifyPair } from "../../src/content/idea-evidence.ts";
import { digest } from "../../src/publishing/idea-source.ts";
import conclusions from "../../src/content/ideas.json" with { type: "json" };
import counterexamples from "../../docs/folio/idea-rejections.json" with { type: "json" };

const root = (path) => path.split("/")[1];
const nonStory = (path) => /^\/weekly\/\d+$/.test(path);

// Fixed before judging. This is stratified by root, not a random sample
// of the whole site. Do not use the extra discoveries to estimate yield.
export function stratified(proposals) {
  const buckets = new Map();
  for (const pair of proposals) {
    const { from, to } = pair;
    if (nonStory(from) || nonStory(to) || root(from) === root(to)) continue;
    const key = [root(from), root(to)].sort().join(" / ");
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push({ pair, order: digest("tomz-public-1|" + [from, to].sort().join("|")) });
  }
  return [...buckets.keys()].sort().flatMap((key) =>
    buckets
      .get(key)
      .sort((a, b) => a.order.localeCompare(b.order))
      .slice(0, 2)
      .map((row) => row.pair),
  );
}

export function assess(docs, proposals, accepted = conclusions, rejected = counterexamples) {
  const lookup = (path) => docs.get(path);
  const { current, stale } = currentIdeas(accepted, lookup);
  const decisions = new Map();
  const candidates = new Set(proposals.map((p) => pairKey(p.from, p.to)));
  const inferred = current.filter((row) => row.kind === "inference");
  for (const row of inferred) decisions.set(pairKey(row.from, row.to), row);
  const removed = [];
  for (const row of rejected.decisions) {
    const key = pairKey(row.from, row.to);
    if (outdated(row, rejected.sources, lookup)) {
      removed.push(key);
      continue;
    }
    if (decisions.has(key)) throw Error("Conflicting verdicts: " + key);
    verifyPair(row, docs.get(row.from), docs.get(row.to));
    decisions.set(key, row);
  }
  const trial = stratified(proposals);
  const judged = trial.map((p) => decisions.get(pairKey(p.from, p.to))).filter(Boolean);
  const work = [...docs.values()].filter((doc) => doc.work);
  const dates = inferred.map(
    (row) => Math.abs(Date.parse(docs.get(row.from).date) - Date.parse(docs.get(row.to).date)) / 864e5,
  );
  const reach = (rows) => new Set(rows.flatMap((row) => [row.from, row.to])).size;
  const summary = {
    current: current.length,
    cited: current.length - inferred.length,
    inferred: inferred.length,
    citedOrInferredWorks: reach(current),
    connectedWorks: reach(inferred),
    isolatedWorks: work.length - reach(current),
    crossRootInferences: inferred.filter((row) => root(row.from) !== root(row.to)).length,
    over60DaysInferences: dates.filter((d) => d >= 60).length,
    longestIntervalDays: Math.max(0, ...dates),
    rejections: rejected.decisions.length - removed.length,
    stale: stale.length + removed.length,
    noLongerRecalled: [...decisions.keys()].filter((key) => !candidates.has(key)).length,
    trial: trial.length,
    trialJudged: judged.length,
    trialAccepted: judged.filter((row) => row.kind === "inference").length,
    trialRejected: judged.filter((row) => row.cue).length,
  };
  const queue = proposals.filter((row) => !decisions.has(pairKey(row.from, row.to)));
  return { summary, trial, decisions, queue, current, stale };
}
