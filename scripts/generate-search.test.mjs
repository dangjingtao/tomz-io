import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";

it("indexes only unique live canonicals and removes stale search fragments on regeneration", () => {
  const dist = mkdtempSync(join(tmpdir(), "tomz-index-"));
  try {
    for (const path of ["", "first/", "second/", "private/"]) {
      mkdirSync(join(dist, path), { recursive: true });
      writeFileSync(
        join(dist, path, "index.html"),
        `<link rel="canonical" href="https://tomz.io/${path}"><main><h1>题名 ${path}</h1>` +
          (path ? `<p data-article-body>读者查找的正文 ${path}</p>` : "<nav>重复目录</nav>") +
          "</main>",
      );
    }
    function generate(paths) {
      const xml = ["", ...paths].map((path) => `<url><loc>https://tomz.io/${path}</loc></url>`).join("");
      writeFileSync(join(dist, "sitemap.xml"), `<urlset>${xml}</urlset>`);
      return execFileSync(process.execPath, ["scripts/generate-search.mjs", dist], {
        stdio: "pipe",
        encoding: "utf8",
      });
    }
    const fragments = () => readdirSync(join(dist, "pagefind/fragment"));
    expect(generate(["first/", "second/"])).toMatch("2 unique search documents");
    expect(fragments()).toHaveLength(2);
    expect(generate(["first/"])).toMatch("1 unique search documents");
    expect(fragments()).toHaveLength(1);
    expect(() => generate(["first/", "first/"])).toThrow("Duplicate search URL");
    expect(
      JSON.parse(readFileSync(join(dist, "pagefind/pagefind-entry.json"), "utf8")).languages.zh.page_count,
    ).toBe(1);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
}, 20000);
