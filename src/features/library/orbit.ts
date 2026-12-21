import { ideaThemes, type Idea } from "../../content/idea-evidence";
import type { StarIndex } from "../../publishing/constellations";
import { decodedPathname } from "../../utils/decode";

export type View = { center: string; row: Idea; open: boolean };
export type OrbitState = { pivot: string; open: boolean; stepped: boolean };

export function companion({ center, row }: View) {
  return center === row.from ? row.to : row.from;
}

function after<T>(items: T[], item: T) {
  return items[(items.indexOf(item) + 1) % items.length];
}

export function orbit(rows: Idea[], stars: StarIndex) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const byKey = new Map(Object.entries(stars).map(([path, star]) => [star.key, path]));
  const groups = ideaThemes
    .map((theme) => ({ theme, rows: rows.filter((row) => row.theme === theme) }))
    .filter((group) => group.rows.length);
  // Rotate through themes, including disconnected pairs. Every question appears once per pass.
  const tour = Array.from({ length: Math.max(0, ...groups.map((g) => g.rows.length)) }, (_, i) =>
    groups.flatMap((group) => group.rows.slice(i, i + 1)),
  ).flat();
  const links = (path: string) => stars[path].links;
  function start(row: Idea, center?: string, open = false): View {
    const pivot =
      center === row.from || center === row.to
        ? center
        : links(row.from).length === 1 && links(row.to).length > 1
          ? row.to
          : row.from;
    return { center: pivot, row, open };
  }
  function resolve(hash: string, state?: OrbitState | null) {
    if (!rows.length) return;
    const id = decodedPathname(hash.slice(1));
    const path = byKey.get(id);
    if (path) return start(byId.get(links(path)[0].id)!, path);
    if (id.startsWith("read-")) {
      const row = byId.get(id.slice(5));
      if (row) return start(row, state?.pivot, state?.open ?? true);
    }
    const group = groups.find((g) => "thread-" + g.theme === id);
    if (group) return start(group.rows[0]);
    const lead = byId.get("one-person-team");
    return lead ? start(lead, lead.to) : start(rows[0]);
  }
  function move(view: View) {
    const peer = companion(view);
    const center = links(peer).length > 1 ? peer : view.center;
    const options = links(center);
    if (options.length > 1) {
      const current = options.find((l) => l.id === view.row.id)!;
      const next = after(options, current);
      return {
        kind: center === peer ? "pivot" : "sibling",
        view: start(byId.get(next.id)!, center),
      } as const;
    }
    const related = groups.find((g) => g.theme === view.row.theme)!.rows;
    if (related.length > 1) return { kind: "theme", view: start(after(related, view.row)) } as const;
    return { kind: "tour", view: start(after(tour, view.row)) } as const;
  }
  return { groups, resolve, move, start, byId, shuffle: (row: Idea) => start(after(tour, row)) };
}

// Normalized locations keep a stable reading order when the panel expands.
// A large hub has separate pages of neighbours. No edge is discarded.
const slots: [number, number][][] = [
  [],
  [[0.73, 0.31]],
  [
    [0.77, 0.28],
    [0.235, 0.73],
  ],
  [
    [0.778, 0.27],
    [0.726, 0.765],
    [0.206, 0.37],
  ],
  [
    [0.217, 0.3],
    [0.77, 0.255],
    [0.756, 0.74],
    [0.244, 0.77],
  ],
  [
    [0.201, 0.33],
    [0.53, 0.19],
    [0.808, 0.35],
    [0.742, 0.76],
    [0.249, 0.763],
  ],
];

export function place(view: View, stars: StarIndex) {
  const all = stars[view.center].links;
  const capacity = slots.length - 1;
  const offset = Math.floor(all.findIndex((link) => link.id === view.row.id) / capacity) * capacity;
  const page = all.slice(offset, offset + capacity);
  const [x, y] = page.length === 1 ? [0.29, 0.61] : [page.length === 3 ? 0.465 : 0.5, 0.477];
  const nodes = [
    { path: view.center, id: view.row.id, x, y },
    ...page.map(({ id, to }, i) => {
      const [x, y] = slots[page.length][i];
      return { path: to, id, x, y };
    }),
  ];
  return { nodes, more: all.length > capacity ? all[(offset + capacity) % all.length] : undefined };
}
