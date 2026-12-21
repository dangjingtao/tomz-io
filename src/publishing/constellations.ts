import { ideaThemes, type Idea } from "../content/idea-evidence.ts";
import type { Doc } from "../content/publication";
import { digest } from "./idea-source.ts";

export type Star = {
  key: string;
  doc: Doc;
  lines: Idea[];
  theme: Idea["theme"];
};

export function partner(row: Idea, path: string) {
  return row.from === path ? row.to : row.from;
}

export function buildConstellations(relations: Idea[], docs: Map<string, Doc>) {
  const stars = new Map<string, Star>();
  for (const row of relations) {
    for (const path of [row.from, row.to]) {
      const doc = docs.get(path);
      if (!doc) throw Error("Missing idea source: " + path);
      const star = stars.get(path) ?? {
        doc,
        key: "star-" + digest(path).slice(0, 12),
        lines: [] as Idea[],
        theme: row.theme,
      };
      star.lines.push(row);
      stars.set(path, star);
    }
  }
  for (const star of stars.values()) {
    const count = new Map<Idea["theme"], number>();
    for (const row of star.lines) count.set(row.theme, (count.get(row.theme) || 0) + 1);
    star.theme = [...count].sort((a, b) => b[1] - a[1])[0][0];
  }
  const groups = ideaThemes
    .map((theme) => ({
      theme,
      lines: relations.filter((row) => row.theme === theme),
    }))
    .filter((group) => group.lines.length);
  return { stars, groups, relations };
}
export type Constellations = ReturnType<typeof buildConstellations>;
