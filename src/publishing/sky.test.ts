import { describe, expect, it } from "vitest";
import { buildConstellations } from "./constellations";
import { sky } from "./sky";
import type { Doc } from "../content/publication";
import snapshot from "../content/ideas.json";
import { ideaThemes, type Idea } from "../content/idea-evidence";

const bind = (rows: Idea[]) => {
  const docs = new Map(rows.flatMap((row) => [row.from, row.to]).map((path) => [path, { path } as Doc]));
  return buildConstellations(rows, docs);
};

function distance(model: ReturnType<typeof sky>, compact: boolean) {
  const points = compact ? model.mobile : model.desktop;
  const width = compact ? 287 : 646;
  const height = width * (compact ? 492 / 340 : 415 / 830);
  let minimum = Infinity;
  for (const [path, a] of points) {
    for (const [other, b] of points) {
      if (other === path) continue;
      const d = Math.hypot(((a.x - b.x) * width) / 100, ((a.y - b.y) * height) / 100);
      minimum = Math.min(minimum, d);
    }
  }
  return minimum;
}

describe("static map layout", () => {
  it.each([true, false])("keeps visible targets separate with external books = %s", (external) => {
    const rows = (snapshot.relations as Idea[]).filter(
      (row) => external || ![row.from, row.to].some((path) => path.startsWith("/books/qishu/")),
    );
    const model = sky(bind(rows));
    expect(model.mobile.size).toBe(model.paths.size + ideaThemes.length);
    expect(model.rows).toHaveLength(rows.length);
    expect(distance(model, true)).toBeGreaterThan(24);
    expect(distance(model, false)).toBeGreaterThan(26);
    const again = sky(bind(rows));
    expect(again.desktop).toEqual(model.desktop);
    expect(again.mobile).toEqual(model.mobile);
  });
  it("keeps the full local index and limits the overview at high density", () => {
    const start = performance.now();
    const rows: Idea[] = [];
    const size = 3000;
    for (let i = 0; i < size; i++) {
      for (let n = 1; n <= 8; n++) {
        rows.push({
          id: "edge-" + i + "-" + n,
          from: "/p/" + i,
          to: "/p/" + ((i + n) % size),
          theme: ideaThemes[(i + n) % ideaThemes.length],
          kind: "citation",
          source: "A",
          target: "B",
        });
      }
    }
    const graph = bind(rows);
    const model = sky(graph);
    expect(graph.stars.size).toBe(size);
    expect(graph.stars.get("/p/0")?.lines).toHaveLength(16);
    expect(model.paths.size).toBeLessThanOrEqual(84);
    expect(model.rows.length).toBeLessThanOrEqual(110);
    expect(new Set(model.rows.map((row) => row.theme)).size).toBe(5);
    console.log(
      "3,000 works / 24,000 synthetic links, index + two bounded layouts",
      Math.round(performance.now() - start),
      "ms",
      model.paths.size,
      "marks",
      model.rows.length,
      "lines",
      distance(model, true).toFixed(1),
      "px",
    );
    expect(distance(model, true)).toBeGreaterThan(24);
  });
  it("does not fabricate a neighbour for a work without evidence", () => {
    const isolated = buildConstellations([], new Map([["/p", { path: "/p" } as Doc]]));
    expect(isolated.stars.size).toBe(0);
    expect(isolated.groups).toEqual([]);
    expect(sky(isolated).rows).toEqual([]);
  });
});
