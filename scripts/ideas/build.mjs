import { readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { missingHomepageAiConfiguration } from "../homepage-ai-opencode.mjs";
import { currentIdeas, pairKey, outdated } from "../../src/content/idea-evidence.ts";
import { digest } from "../../src/publishing/idea-source.ts";
import rejected from "../../docs/folio/idea-rejections.json" with { type: "json" };
import { prepare, recall, version } from "./retrieve.mjs";
import { decode, evidence, judge } from "./judge.mjs";

const file = ".mira-cache/ideas-build/state.json";
const revision = "ideas-1:" + version;
const limit = 2;
const fingerprint = (d) => digest(JSON.stringify([d.path, d.sourceHash]));
const key = (p) => pairKey(p.from, p.to);
const stamp = (p, lookup) =>
  digest(JSON.stringify([key(p), ...[p.from, p.to].sort().map((path) => lookup(path)?.sourceHash)]));
const log = (s) => console.log("[ideas] " + s);

function load() {
  try {
    const state = JSON.parse(readFileSync(file, "utf8"));
    if (state.version !== revision || ![state.revisions, state.pending, state.decisions].every(Array.isArray))
      throw Error();
    return state;
  } catch (error) {
    if (error.code !== "ENOENT") log("unreadable cache, using committed evidence");
  }
}

function save(state) {
  mkdirSync(dirname(file), { recursive: true });
  const temp = file + "." + process.pid + ".tmp";
  writeFileSync(temp, JSON.stringify(state) + "\n");
  renameSync(temp, file);
}

// Curated links and explicit rejections always win. A cached decision belongs to
// exactly two revisions, including when a source has since ceased to be public.
export function restore({ previous, current, saved, lookup }) {
  const locked = new Set(current.map(key));
  for (const row of rejected.decisions) if (!outdated(row, rejected.sources, lookup)) locked.add(key(row));
  const pinned = new Map(saved.relations.map((r) => [key(r), r]));
  const decisions = new Map();
  for (const d of previous?.decisions ?? []) {
    if (
      !d ||
      typeof d.from !== "string" ||
      typeof d.to !== "string" ||
      !lookup(d.from) ||
      !lookup(d.to) ||
      locked.has(key(d)) ||
      d.stamp !== stamp(d, lookup)
    )
      continue;
    if (d.row) {
      if (d.row.kind !== "inference" || d.row.from !== d.from || d.row.to !== d.to) continue;
      try {
        check(d.row, lookup, pinned);
      } catch {
        continue;
      }
    }
    decisions.set(key(d), d);
  }
  return { locked, pinned, decisions };
}

function check(row, lookup, pinned) {
  const expected = pinned.get(key(row))?.id ?? "auto-" + digest(key(row)).slice(0, 16);
  if (row.id !== expected) throw Error("verdict_id");
  const sources = Object.fromEntries([row.from, row.to].map((p) => [p, lookup(p).sourceHash]));
  currentIdeas({ version: 1, sources, relations: [row] }, lookup);
}

// Only endpoints whose published evidence changed can start new work. A change in
// corpus-wide word frequencies alone must not spend another request on two old texts.
export function plan(docs, previous, { decisions, locked, pinned }) {
  const revisions = [...docs.values()].map(fingerprint);
  const known = new Set(previous?.revisions);
  const pending = new Map(previous?.pending?.map((id, i) => [id, i]));
  const changed = new Set([...docs.values()].filter((d) => !known.has(fingerprint(d))).map((d) => d.path));
  if (!changed.size && !pending.size) return { revisions, items: [], later: [] };
  const { pairs } = recall(docs, prepare(docs).snapshot.features);
  const pool = [];
  for (const [k, pair] of pairs) {
    if (locked.has(k) || decisions.has(k)) continue;
    const id = stamp(pair, (path) => docs.get(path));
    const waiting = pending.has(id);
    if (!waiting && !changed.has(pair.from) && !changed.has(pair.to)) continue;
    const a = docs.get(pair.from),
      b = docs.get(pair.to);
    pool.push({ pair, stamp: id, existing: pinned.get(k), waiting, cross: a.section !== b.section });
  }
  pool.sort(
    (a, b) =>
      (pending.get(a.stamp) ?? Infinity) - (pending.get(b.stamp) ?? Infinity) ||
      Number(b.cross) - Number(a.cross) ||
      a.pair.rank - b.pair.rank ||
      b.pair.score - a.pair.score,
  );
  // Prefer distinct works on cold start. Later, shortlist at most two readings
  // per changed work, including incoming hits. Keep overflow for later builds.
  const items = [],
    used = new Map(),
    later = [];
  for (const item of pool) {
    const paths = [item.pair.from, item.pair.to];
    if (!item.waiting && paths.some((p) => changed.has(p) && (used.get(p) ?? 0) >= (previous ? limit : 1)))
      continue;
    const passages = evidence(item.pair, docs);
    if (!passages.a.lines.length || !passages.b.lines.length) continue;
    for (const p of paths) used.set(p, (used.get(p) ?? 0) + 1);
    if (items.length === limit) later.push(item.stamp);
    else items.push({ ...item, passages });
    if (!previous && items.length === limit) break;
  }
  return { items, revisions, later };
}

export async function update({ docs, previous, current, saved, lookup, prompt = judge }) {
  const basis = restore({ previous, current, saved, lookup });
  const { items, revisions, later } = plan(docs, previous, basis);
  const { decisions, pinned } = basis;
  const start = performance.now();
  // plan caps this at two. Validate in isolation, then commit in stable plan order.
  const results = await Promise.allSettled(
    items.map(async (item) => {
      const answer = await prompt([item.passages]);
      const [decision] = decode(answer, [item]);
      if (decision.row) check(decision.row, lookup, pinned);
      return decision;
    }),
  );
  let added = 0;
  const pending = [...later];
  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      const reason = String(result.reason?.message ?? "");
      const safe =
        /^(?:verdict_[a-z_]+|structured_output_[a-z_]+|opencode_prompt_timeout:\d+ms|opencode_server_failed|opencode_startup_timeout|model_error:APIError:status=\w+:retryable=\w+)$/.test(
          reason,
        )
          ? reason
          : "model_unavailable";
      log("deferred " + safe);
      pending.push(items[index].stamp);
      continue;
    }
    const decision = result.value;
    decisions.set(key(decision), decision);
    if (decision.row) added++;
  }
  log(
    "cold=" +
      !previous +
      " sources=" +
      revisions.length +
      " sent=" +
      items.length +
      " accepted=" +
      added +
      " pending=" +
      pending.length +
      " modelMs=" +
      Math.round(performance.now() - start),
  );
  return { version: revision, revisions, pending, decisions: [...decisions.values()] };
}

export async function enrich({ lookup, corpus, current, saved, infer }) {
  const started = performance.now();
  const previous = load();
  const input = { lookup, current, saved, previous };
  const configured = infer && !missingHomepageAiConfiguration().length;
  if (!configured && !previous) {
    if (infer) log("AI not configured, using committed evidence");
    return current;
  }
  let decisions;
  if (configured) {
    const { contentTimes } = await import("../../src/content/content-times.generated.ts");
    const state = await update({ ...input, docs: corpus(contentTimes) });
    decisions = state.decisions;
    try {
      save(state);
    } catch {
      log("could not persist AI cache");
    }
  } else {
    decisions = [...restore(input).decisions.values()];
    log("inference disabled, checking local decisions");
  }
  const extra = decisions.filter((d) => d.row).map((d) => d.row);
  log("cachedAndNew=" + extra.length + " elapsedMs=" + Math.round(performance.now() - started));
  return [...current, ...extra];
}
