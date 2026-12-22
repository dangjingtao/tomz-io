import type { Doc } from "./publication";
import { docsByProjectDirectory } from "../features/docs/docs-utils";
import { lexer, walkTokens } from "marked";

export type ProjectLinks = Record<string, { website?: string; writing?: string[] }>;

export function projectIndex(docs: Doc[], links: ProjectLinks) {
  const groups = docsByProjectDirectory(docs);
  const projects = groups.map(({ id, overview }) => {
    if (!overview) throw Error("Missing project overview: " + id);
    return overview;
  });
  const byPath = new Map(docs.map((doc) => [doc.path, doc]));
  const backlinks = new Map<Doc, Doc[]>();
  for (const path of Object.keys(links)) {
    if (!projects.some((project) => project.path === path))
      throw Error(`Unknown project in project-links.json: ${path}`);
  }
  const information = new Map(
    projects.map((project, i) => {
      const { website, writing = [] } = links[project.path] || {};
      if (website && !/^https:\/\/[^/]+/.test(website)) throw Error(`Invalid project website ${website}`);
      let repository: string | undefined;
      walkTokens(lexer(project.body), (token) => {
        if (token.type === "link" && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(token.href))
          repository ??= token.href;
      });
      const entries = [...groups[i].articles];
      for (const path of writing) {
        const entry = byPath.get(path);
        if (!entry || entry.root !== "blogs" || entries.includes(entry)) {
          throw Error(`project-links.json: invalid or duplicate writing ${path} for ${project.path}`);
        }
        entries.push(entry);
      }
      for (const entry of entries) backlinks.set(entry, [...(backlinks.get(entry) ?? []), project]);
      return [project, { website, repository, entries }] as const;
    }),
  );
  return { projects, projectInfo: information, projectBacklinks: backlinks };
}
