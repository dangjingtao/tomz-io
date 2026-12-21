import { describe, expect, it } from "vitest";
import { parseFolioDoc } from "@uichat-mira/folio";
import { parseBookManifest } from "./book-manifest";
import { buildBooks } from "./collections";
import { publicDocuments } from "./publication";
import { projectIndex } from "./projects";
const manuscript = (path: string) =>
  parseFolioDoc(path, "---\ntitle: Reading\nauthor: [mira, tomz]\nwrittenBy: mira | tomz\n---\n## 正文");
const post = manuscript("blogs/notes/one.md");
const chapter = manuscript("books/one/opening.md");
const book = parseBookManifest("id: one\ntitle: 合集\nentries: [/blogs/notes/one, /books/one/opening]");
describe("Reading across collections", () => {
  it("uses original works in selected order with the original attribution", () => {
    const docs = publicDocuments([chapter, post], {}, [book]);
    const [volume] = buildBooks([book], docs);
    expect(volume.chapters.map((d) => d.path)).toEqual(book.entries);
    expect(volume.chapters[0]).toBe(docs.find((d) => d.path === post.path));
    expect(volume.chapters[0].author).toEqual(["mira", "tomz"]);
  });
  it("removes archived chapters without suppressing the independent blog", () => {
    const archived = { ...book, status: "archived" as const };
    const docs = publicDocuments([chapter, post], {}, [archived]);
    expect(docs.map((d) => d.path)).toEqual([post.path]);
    expect(buildBooks([archived], docs)).toEqual([]);
  });
  it("rejects duplicated, missing and omitted chapters", () => {
    const docs = publicDocuments([chapter, post], {});
    for (const entries of [[post.path, post.path + "/"], ["/blogs/missing"], [post.path]]) {
      expect(() => buildBooks([{ ...book, entries }], docs)).toThrow("_book.yml");
    }
  });
  it("links project notes in both directions without changing their URL", () => {
    const docs = publicDocuments(
      [post, manuscript("projects/demo/index.md"), manuscript("projects/demo/start.md")],
      {},
    );
    const index = projectIndex(docs, { "/projects/demo": { writing: [post.path] } });
    const project = index.projects[0];
    const notes = index.projectInfo.get(project)!.entries;
    expect(notes.map((d) => d.path)).toEqual(["/projects/demo/start", post.path]);
    for (const note of notes) expect(index.projectBacklinks.get(note)).toEqual([project]);
  });
});
