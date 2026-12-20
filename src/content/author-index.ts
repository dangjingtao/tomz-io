import { authorPath, authorProfiles, type AuthorKey } from "./author-profiles";
import { compareBlogDocs, isWriting, type Doc } from "./publication";

export function authorIndex(docs: Doc[]) {
  const authors = Object.keys(authorProfiles) as AuthorKey[];
  return authors.flatMap((id) => {
    const profile = authorProfiles[id];
    const path = authorPath(id);
    const entries = docs.filter((doc) => doc.author.includes(id) && isWriting(doc)).sort(compareBlogDocs);
    if (!entries.length) return [];
    if (profile.guest && !docs.some((doc) => doc.path === path)) throw Error("Missing guest profile " + path);
    return [{ id, path, title: profile.name, profile, entries }];
  });
}
export type Author = ReturnType<typeof authorIndex>[number];
