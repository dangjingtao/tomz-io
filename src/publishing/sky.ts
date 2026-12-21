import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import type { Constellations } from "./constellations";
import type { Idea } from "../content/idea-evidence.ts";

// Small screens have their own composition. These marks are the centres
// of the five reading themes, not fabricated article positions.
const wide = {
  width: 830,
  height: 415,
  anchors: { 创造: [154, 122], 自由: [670, 136], 时间: [247, 286], 记忆: [555, 296], 判断: [396, 134] },
};
const narrow = {
  width: 340,
  height: 492,
  anchors: { 创造: [72, 92], 自由: [258, 99], 时间: [72, 385], 记忆: [263, 392], 判断: [161, 237] },
};

type Point = SimulationNodeDatum & {
  id: string;
  x: number;
  y: number;
  theme: Idea["theme"];
  label: boolean;
};

function layout(paths: Set<string>, rows: Idea[], graph: Constellations, compact: boolean) {
  const { anchors, width, height } = compact ? narrow : wide;
  const points: Point[] = [];
  for (const { theme } of graph.groups) {
    const [x, y] = anchors[theme];
    points.push({ id: theme, theme, x, y, fx: x, fy: y, label: true });
  }
  for (const path of paths) {
    const { theme, key } = graph.stars.get(path)!;
    const [cx, cy] = anchors[theme];
    const jitter = (n: number) => parseInt(key.slice(n, n + 3), 16) / 4096 - 0.5;
    points.push({ id: path, theme, x: cx + jitter(5) * 120, y: cy + jitter(8) * 118, label: false });
  }
  const edges = rows.map((row) => ({ source: row.from, target: row.to }));
  const gap = compact ? 16 : 20;
  const extent = (v: number, max: number) => Math.min(max - gap, Math.max(gap, v));
  const simulation = forceSimulation(points)
    .stop()
    .force("x", forceX<Point>((d) => anchors[d.theme][0]).strength(0.09))
    .force("y", forceY<Point>((d) => anchors[d.theme][1]).strength(0.09))
    .force(
      "pull",
      forceLink<Point, (typeof edges)[number]>(edges)
        .id((d) => d.id)
        .distance(compact ? 51 : 71)
        .strength((_, i) =>
          graph.stars.get(rows[i].from)!.theme === graph.stars.get(rows[i].to)!.theme ? 0.36 : 0.018,
        ),
    )
    .force("repulsion", forceManyBody<Point>().strength(compact ? -9 : -19))
    .force("separation", forceCollide<Point>((d) => (d.label ? (compact ? 27 : 35) : gap + 1)).iterations(4));
  for (let i = 0; i < 150; i++) {
    simulation.tick();
    for (const p of points) {
      p.x = extent(p.x, width);
      p.y = extent(p.y, height);
    }
  }
  const positions = new Map(
    points.map((p) => [
      p.id,
      {
        x: +((100 * p.x) / width).toFixed(3),
        y: +((100 * p.y) / height).toFixed(3),
      },
    ]),
  );
  return positions;
}

// Keep targets legible as the library grows. If the overview fills up,
// sample across themes. The textual trails and local neighbours keep every edge.
export function sky(graph: Constellations) {
  const paths = new Set<string>();
  const rows: Idea[] = [];
  const { groups } = graph;
  const limit = Math.max(0, ...groups.map((g) => g.lines.length));
  for (let i = 0; i < limit && rows.length < 110; i++) {
    for (const group of groups) {
      const row = group.lines[i];
      if (!row || rows.length >= 110) continue;
      if (paths.size + Number(!paths.has(row.from)) + Number(!paths.has(row.to)) > 84) continue;
      paths.add(row.from);
      paths.add(row.to);
      rows.push(row);
    }
  }
  const desktop = layout(paths, rows, graph, false);
  const mobile = layout(paths, rows, graph, true);
  return { paths, rows, desktop, mobile };
}
