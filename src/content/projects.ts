import type { Doc } from "./publication";
import { compareDocs } from "./publication";
import { renderFolioMarkdown } from "@uichat-mira/folio";
import { load } from "cheerio";

export type ProjectLinks = Record<string, { website?: string; writing?: string[] }>;

export function projectIndex(docs: Doc[], links: ProjectLinks) {
  const projects = docs.filter((d) => /^\/projects\/[^/]+$/.test(d.path)).sort(compareDocs);
  const byPath = new Map(docs.map((doc) => [doc.path, doc]));
  const backlinks = new Map<Doc, Doc[]>();
  const notes = docs.filter((d) => /^\/projects\/[^/]+\//.test(d.path));
  for (const path of Object.keys(links)) {
    if (!projects.some((project) => project.path === path))
      throw Error(`Unknown project in project-links.json: ${path}`);
  }
  for (const doc of notes) {
    if (!projects.some((project) => doc.path.startsWith(project.path + "/"))) {
      throw Error(`${doc.sourcePath}: missing project overview`);
    }
  }
  const information = new Map(
    projects.map((project) => {
      const { website, writing = [] } = links[project.path] || {};
      if (website && !/^https:\/\/[^/]+/.test(website)) throw Error(`Invalid project website ${website}`);
      const $ = load(renderFolioMarkdown(project.body), null, false);
      const repository = $('a[href^="https://github.com/"]')
        .map((_, a) => $(a).attr("href"))
        .get()
        .find((url) => /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(url));
      const entries = notes
        .filter((article) => article.path.startsWith(project.path + "/"))
        .sort(compareDocs);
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
