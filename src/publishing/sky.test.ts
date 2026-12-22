import { describe, it, expect } from "vitest";
import { buildConstellations } from "./constellations";
import { orbit, place, companion } from "../features/library/orbit";
import { reading } from "../features/library/idea-copy";
import snapshot from "../content/ideas.json";
import { ideaThemes, type Idea } from "../content/idea-evidence";

const all = snapshot.relations as Idea[];

describe("reading an idea at a time", () => {
  it.each([true, false])("every verified question is reachable, external books = %s", (external) => {
    const rows = all.filter(
      (row) => external || ![row.from, row.to].some((path) => path.startsWith("/books/qishu/")),
    );
    const stars = buildConstellations(rows);
    const atlas = orbit(rows, stars);
    const first = atlas.resolve("")!;
    expect(first.row.id).toBe("one-person-team");
    expect(first.center).toBe("/projects/com-design");
    const seen = new Set();
    let current = first;
    for (let i = 0; i < rows.length; i++) {
      seen.add(current.row.id);
      current = atlas.shuffle(current.row);
    }
    expect(seen.size).toBe(rows.length);
    expect(current.row).toBe(first.row);
    for (const { theme, rows: group } of atlas.groups)
      expect(atlas.resolve("#thread-" + encodeURIComponent(theme))!.row).toBe(group[0]);
    for (const [path, star] of Object.entries(stars)) {
      expect(atlas.resolve("#" + star.key)?.center).toBe(path);
      for (const link of star.links) {
        const hash = "#read-" + link.id;
        expect(atlas.resolve(hash)?.open).toBe(true);
        const v = atlas.resolve(hash, { pivot: path, open: false, stepped: true })!;
        expect(v.center).toBe(path);
        expect(v.open).toBe(false);
        expect(companion(v)).toBe(link.to);
        const { nodes } = place(v, stars);
        expect(nodes.slice(1).map((n) => n.path)).toEqual(star.links.map((l) => l.to));
        for (const [i, node] of nodes.entries()) {
          for (const b of nodes.slice(0, i)) {
            const dx = 320 * Math.abs(node.x - b.x),
              dy = 214 * Math.abs(node.y - b.y);
            expect(Math.hypot(dx, dy)).toBeGreaterThan(44);
          }
        }
        const next = atlas.move(v);
        expect(next.view.row.id).not.toBe(link.id);
        if (stars[link.to].links.length > 1) expect(next.view.center).toBe(link.to);
        else if (star.links.length > 1) expect(next.view.center).toBe(path);
        else {
          expect(next.kind).toBe("theme");
          expect(next.view.row.theme).toBe(v.row.theme);
        }
      }
    }
    expect(atlas.resolve("#read-unknown")).toEqual(first);
    if (!external) expect(atlas.resolve("#read-choice-cost")).toEqual(first);
  });
  it("preserves source text and citation direction when pivoting", () => {
    const stars = buildConstellations(all);
    const atlas = orbit(all, stars);
    const lead = atlas.resolve("")!;
    const next = atlas.move(lead).view;
    expect(next.center).toBe(lead.row.from);
    expect(next.row.id).toBe("autonomy");
    for (const row of all) {
      const r = reading(row);
      if (row.kind === "inference") expect(r).toEqual({ title: row.title, reason: row.reason });
      else expect(r.title).not.toBe(row.source);
      const reverse = atlas.start(row, row.to);
      expect(reverse.row).toBe(row);
      expect(companion(reverse)).toBe(row.from);
    }
  });
  it("keeps all 24,000 relationships and bounds the visible neighbours per page", () => {
    const rows: Idea[] = [];
    const size = 3000;
    for (let i = 0; i < size; i++)
      for (let n = 1; n <= 8; n++)
        rows.push({
          id: "edge-" + i + "-" + n,
          from: "/p/" + i,
          to: "/p/" + ((i + n) % size),
          theme: ideaThemes[(i + n) % 5],
          kind: "citation",
          source: "A",
          target: "B",
        });
    const stars = buildConstellations(rows);
    const atlas = orbit(rows, stars);
    expect(Object.keys(stars)).toHaveLength(size);
    expect(atlas.byId.size).toBe(rows.length);
    expect(atlas.groups).toHaveLength(5);
    const path = "/p/0";
    expect(stars[path].links).toHaveLength(16);
    const seen = new Set();
    let view = atlas.start(rows[0], path);
    do {
      const { nodes, more } = place(view, stars);
      expect(nodes.length).toBeLessThanOrEqual(6);
      expect(nodes.slice(1).some((n) => n.id === view.row.id)).toBe(true);
      nodes.slice(1).forEach((n) => seen.add(n.id));
      view = atlas.start(atlas.byId.get(more!.id)!, path);
    } while (!seen.has(view.row.id));
    expect(seen.size).toBe(16);
  });
  it("never invents a neighbour", () => {
    expect(orbit([], buildConstellations([])).resolve("")).toBeUndefined();
    const only = all.slice(0, 1);
    const star = orbit(only, buildConstellations(only));
    expect(star.move(star.resolve("")!).view.row).toBe(only[0]);
  });
});
