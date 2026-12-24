import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const sourceModule = new URL("./public-sources.mjs", import.meta.url).href;
const folioModule = import.meta.resolve("@uichat-mira/folio/vite");
const timesScript = fileURLToPath(new URL("./generate-content-times.mjs", import.meta.url));
const published = ["blogs/public.md", "blogs/fragment.md", "weekly/001/index.md", "weekly/001/story.md", "books/open/chapter.md"];
const hidden = ["blogs/draft.md", "blogs/deleted.md", "weekly/002/index.md", "weekly/002/story.md", "books/closed/chapter.md"];

function fixture(run) {
  const root = mkdtempSync(join(tmpdir(), "public-sources-"));
  const write = (path, content) => {
    const file = join(root, "src/pages", path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  };
  const doc = (path, extra = "", body = "public text") =>
    write(path, `---\ntitle: "Fixture"\ndate: 2026-01-01\nauthor: [tomz]\nwrittenBy: tomz\n${extra}\n---\n# Fixture\n${body}\n`);
  try {
    doc(published[0], "merge: sample\nmergeIndex: true");
    doc(published[1], "merge: sample", "public fragment");
    for (const path of published.slice(2)) doc(path);
    doc(hidden[0], "draft: true", "SYNTHETIC-HIDDEN-BODY");
    doc(hidden[1], "status: deleted", "SYNTHETIC-HIDDEN-BODY");
    doc(hidden[2], "status: draft", "SYNTHETIC-HIDDEN-BODY");
    doc(hidden[3], "", "SYNTHETIC-HIDDEN-BODY");
    doc(hidden[4], "", "SYNTHETIC-HIDDEN-BODY");
    write("books/open/_book.yml", "id: open\ntitle: Open\nstatus: active\n");
    write("books/closed/_book.yml", "id: closed\ntitle: Closed\nstatus: draft\n");
    return run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

it("provides Folio only public source paths, including merged fragments", () => fixture((cwd) => {
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", `
    import { publicSourcePaths } from ${JSON.stringify(sourceModule)};
    import { folio } from ${JSON.stringify(folioModule)};
    const plugin = folio({ contentDir: "src/pages", config: { title: "Fixture", siteUrl: "https://example.test" }, exclude: path => !publicSourcePaths.has(path) });
    const id = plugin.resolveId("virtual:folio/content");
    const code = plugin.load(id);
    console.log(JSON.stringify({ paths: [...publicSourcePaths].sort(), code }));
  `], { cwd, encoding: "utf8" });
  expect(result.status, result.stderr).toBe(0);
  const { paths, code } = JSON.parse(result.stdout);
  expect(paths).toEqual([...published].sort());
  expect(code).toContain("public fragment");
  expect(code).not.toContain("SYNTHETIC-HIDDEN-BODY");
  for (const path of hidden) expect(code).not.toContain(path);
}));

it("exports public timestamps but keeps hidden source history in the build cache", () => fixture((cwd) => {
  const result = spawnSync(process.execPath, [timesScript], { cwd, encoding: "utf8" });
  expect(result.status, result.stderr).toBe(0);
  const generated = readFileSync(join(cwd, "src/content/content-times.generated.ts"), "utf8");
  const cache = JSON.parse(readFileSync(join(cwd, ".mira-cache/content-times.json"), "utf8"));
  for (const path of published) expect(generated).toContain(JSON.stringify(path));
  for (const path of hidden) {
    expect(generated).not.toContain(JSON.stringify(path));
    expect(cache).toHaveProperty([path]);
  }
}));

it("generates legacy aliases only for canonical public book chapters, including newly published material", () => fixture((cwd) => {
  const root = join(cwd, "src/pages/books");
  const write = (path, content) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  };
  const chapter = (path, metadata = "") =>
    write(path, `---\ntitle: Fixture\n${metadata}\n---\n# Fixture\n`);
  write("open/_book.yml", "id: open\ntitle: Open\nstatus: active\nlegacyPrefix: /old/open\n");
  write("closed/_book.yml", "id: closed\ntitle: Closed\nstatus: draft\nlegacyPrefix: /old/closed\n");
  chapter("open/index.md");
  chapter("open/README.md");
  chapter("open/draft.md", "draft: true");
  chapter("open/deleted.md", "status: deleted");
  chapter("open/nested/detail.md");
  chapter("open/essay.md", "merge: book-essay\nmergeIndex: true");
  chapter("open/fragment.md", "merge: book-essay");
  const getRules = () => {
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", `
      import { bookLegacyRedirects, docsByRoute } from ${JSON.stringify(sourceModule)};
      console.log(JSON.stringify({ rules: bookLegacyRedirects, routes: [...docsByRoute.keys()] }));
    `], { cwd, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    const { rules, routes } = JSON.parse(result.stdout);
    for (const rule of rules) expect(routes).toContain(rule.split(" ")[1]);
    return rules.sort();
  };
  const expected = (slugs) => slugs.flatMap(slug => ["", "/"].map(suffix =>
    `/old/open/${slug}${suffix} /books/open/${slug} 301`)).sort();
  expect(getRules()).toEqual(expected(["chapter", "essay", "nested/detail"]));
  chapter("open/draft.md");
  expect(getRules()).toEqual(expected(["chapter", "draft", "essay", "nested/detail"]));
}));
