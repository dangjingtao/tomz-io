export const ideaThemes = ["创造", "自由", "时间", "记忆", "判断"] as const;

export type Evidence = {
  sourceHash: string;
  body: string;
  links: { to: string; quote: string }[];
};

type Pair = {
  from: string;
  to: string;
  source: string;
  target: string;
};

export type Idea = Pair & {
  id: string;
  theme: (typeof ideaThemes)[number];
} & ({ kind: "inference"; title: string; reason: string } | { kind: "citation" });

export type Snapshot = {
  version: number;
  sources: Record<string, string>;
  relations: Idea[];
};

export const pairKey = (a: string, b: string) => [a, b].sort().join(" | ");

// An old decision must never follow a URL to a new work. Missing external
// books and edited texts can disappear independently of the model service.
export function outdated(
  pair: Pair,
  hashes: Record<string, string>,
  lookup: (path: string) => Evidence | undefined,
) {
  for (const path of [pair.from, pair.to]) {
    const doc = lookup(path);
    if (!doc) return "unavailable";
    if (!doc.sourceHash || doc.sourceHash !== hashes[path]) return "edited";
  }
}

export function verifyPair(pair: Pair, a: Evidence, b: Evidence) {
  if (pair.from === pair.to) throw Error("Self-reference: " + pair.from);
  if (
    !pair.source?.trim() ||
    !pair.target?.trim() ||
    !a.body.includes(pair.source) ||
    !b.body.includes(pair.target)
  )
    throw Error("Missing verbatim evidence: " + pairKey(pair.from, pair.to));
}

// This gate is shared by the offline experiment and static publication.
// Do not infer a citation from keywords or labels without an actual link.
export function currentIdeas(input: Snapshot, lookup: (path: string) => Evidence | undefined) {
  if (input.version !== 1) throw Error("Unsupported ideas snapshot");
  const seen = new Set<string>();
  const ids = new Set<string>();
  const current: Idea[] = [];
  const stale: { id: string; reason: string }[] = [];
  for (const row of input.relations) {
    const key = pairKey(row.from, row.to);
    if (
      typeof row.id !== "string" ||
      !/^[a-z][a-z0-9-]{1,60}$/.test(row.id) ||
      seen.has(key) ||
      ids.has(row.id)
    )
      throw Error("Invalid or duplicate connection: " + key);
    ids.add(row.id);
    seen.add(key);
    if (!ideaThemes.includes(row.theme)) throw Error("Unknown reading theme: " + row.id);
    const reason = outdated(row, input.sources, lookup);
    if (reason) {
      stale.push({ id: row.id, reason });
      continue;
    }
    const a = lookup(row.from)!;
    const b = lookup(row.to)!;
    verifyPair(row, a, b);
    if (row.kind === "citation") {
      if (!a.links.some((link) => link.to === row.to && link.quote === row.source))
        throw Error("Missing citation: " + row.id);
    } else if (row.kind === "inference") {
      if (!row.title?.trim() || !row.reason?.trim()) throw Error("Unexplained inference: " + row.id);
      if (a.links.some((link) => link.to === row.to) || b.links.some((link) => link.to === row.from))
        throw Error("A linked pair cannot be called inferred: " + row.id);
    } else throw Error("Unknown connection type: " + key);
    current.push(row);
  }
  return { current, stale };
}

// A batch can refresh one pair while a third work is no longer imported.
// Keep records for that temporarily absent book, but never let a refreshed
// document hash silently re-approve unrelated old conclusions about it.
export function mergeIdeas(
  saved: Snapshot,
  batch: Snapshot,
  lookup: (path: string) => Evidence | undefined,
  recalled: Set<string>,
) {
  const { current, stale } = currentIdeas(batch, lookup);
  if (stale.length) throw Error("Missing or outdated batch sources: " + stale.map((r) => r.id).join(", "));
  const previousIds = new Map(saved.relations.map((r) => [r.id, pairKey(r.from, r.to)]));
  const oldPairs = new Map(saved.relations.map((r) => [pairKey(r.from, r.to), r.id]));
  const refreshed = new Map<string, Idea>();
  const touched = new Set<string>();
  for (const row of current) {
    const key = pairKey(row.from, row.to);
    if (
      (previousIds.has(row.id) && previousIds.get(row.id) !== key) ||
      (oldPairs.has(key) && oldPairs.get(key) !== row.id)
    )
      throw Error("Cannot repoint a saved permalink: " + row.id);
    if (row.kind === "inference" && !recalled.has(key)) throw Error("Outside recall: " + key);
    for (const path of [row.from, row.to]) touched.add(path);
    const { id, theme, from, to, source, target, kind } = row;
    const record = { id, theme, from, to, source, target };
    refreshed.set(
      row.id,
      kind === "inference" ? { ...record, kind, title: row.title, reason: row.reason } : { ...record, kind },
    );
  }
  const revoked = (path: string) => touched.has(path) && saved.sources[path] !== batch.sources[path];
  const relations: Idea[] = [];
  for (const row of saved.relations) {
    const replacement = refreshed.get(row.id);
    if (replacement) {
      relations.push(replacement);
      refreshed.delete(row.id);
    } else if (!revoked(row.from) && !revoked(row.to)) relations.push(row);
  }
  relations.push(...refreshed.values());
  const paths = new Set(relations.flatMap((r) => [r.from, r.to]));
  const sources = Object.fromEntries(
    [...paths].sort().map((path) => [path, touched.has(path) ? batch.sources[path] : saved.sources[path]]),
  );
  const result = { version: 1, sources, relations };
  currentIdeas(result, lookup);
  return result;
}
