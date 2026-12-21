import type { Idea } from "../content/idea-evidence.ts";
import { digest } from "./idea-source.ts";

export type StarIndex = Record<
  string,
  {
    key: string;
    links: { id: string; to: string; kind: Idea["kind"] }[];
  }
>;

// The article trails and the interactive map share these exact, stable anchors.
export function buildConstellations(relations: Idea[]) {
  const stars: StarIndex = {};
  for (const { id, from, to, kind } of relations) {
    for (const path of [from, to]) {
      const star = (stars[path] ??= { key: "star-" + digest(path).slice(0, 12), links: [] });
      star.links.push({ id, to: path === from ? to : from, kind });
    }
  }
  return stars;
}
