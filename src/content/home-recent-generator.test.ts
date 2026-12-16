import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const command = fileURLToPath(new URL("../../scripts/generate-home-recent.mjs", import.meta.url));

function buildSnapshot(isPages: boolean) {
  const cwd = mkdtempSync(path.join(tmpdir(), "tomz-home-recent-"));
  const output = path.join(cwd, "src/content/home-recent.generated.ts");
  const entries = [
    ["src/pages/blogs/example/recent", "最近公开文章", "2026年12月13日"],
    ["src/pages/blogs/example/older", "另一篇公开文章", "2026年12月12日"],
    ["src/pages/blogs/example/old-september", "九月旧文章", "2026年9月9日"],
    ["src/pages/projects/recent", "最近公开项目", "2026-12-11"],
  ];
  try {
    mkdirSync(path.dirname(output), { recursive: true });
    writeFileSync(output, 'export const homeRecentSnapshot = { generatedAt: "2026-08-19", generatedBy: "ai", items: [] };\n');
    for (const [file, title, date] of entries) {
      mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
      writeFileSync(path.join(cwd, file + ".md"), `---\ntitle: ${title}\ndate: ${date}\ndescription: 公开记录\n---\n`);
    }

    execFileSync(process.execPath, [command], {
      cwd,
      env: {
        ...process.env,
        CF_PAGES: isPages ? "1" : "",
        HOMEPAGE_AI_API_KEY: "",
        HOMEPAGE_AI_MODEL: "",
        OPENCODE_SDK_ENTRY: "",
        HOMEPAGE_GITHUB_REPOS: ",",
      },
      stdio: "pipe",
    });
    return readFileSync(output, "utf8");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

describe("homepage recent snapshot with no model configured", () => {
  it("uses current public facts on Cloudflare Pages instead of a stale snapshot", () => {
    const result = buildSnapshot(true);
    expect(result).toContain('generatedBy: "fallback"');
    expect(result).not.toContain("2026-08-19");
    expect(result).toContain('"/blogs/example/recent"');
    expect(result).toContain('"/blogs/example/older"');
    expect(result).toContain('"/projects/recent"');
    expect(result).not.toContain('"/blogs/example/old-september"');
  });

  it("preserves the tracked snapshot in a local or ordinary PR build", () => {
    expect(buildSnapshot(false)).toContain("2026-08-19");
  });
});
