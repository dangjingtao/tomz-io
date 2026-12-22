import type { SiteArea } from "../types/site";
import type { Doc } from "./publication-data";

type SiteAreaDependencies = {
  compareDocs: (left: Doc, right: Doc) => number;
  docHref: (path: string) => string;
};

function rootTitle(root: string, first?: Doc) {
  return (
    first?.nav ||
    (root === "blogs"
      ? "博客"
      : root === "weekly"
        ? "见π"
        : root
            .replace(/[-_]+/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase()))
  );
}

export function buildSiteAreas(
  docs: Doc[],
  declaredRoots: string[],
  { compareDocs, docHref }: SiteAreaDependencies,
): SiteArea[] {
  const roots = [...new Set([...declaredRoots, ...docs.map((doc) => doc.root)])];

  return roots
    .map((root) => {
      const rootDocs = docs
        .filter((doc) => doc.root === root)
        .sort(compareDocs);
      const first =
        (root === "projects"
          ? rootDocs.find(
              (doc) => doc.path.split("/").filter(Boolean).length === 2,
            )
          : rootDocs.find((doc) => doc.root === root)) ?? rootDocs[0];
      const path = `/${root}`;

      return {
        key: root,
        title: rootTitle(root, first),
        description: first?.description || "",
        docs: rootDocs,
        path,
        href: docHref(path),
      };
    })
    .filter((area) => area.docs.length > 0);
}
