import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const command = fileURLToPath(new URL("../../scripts/generate-home-recent.mjs", import.meta.url));

function buildSnapshot(isPages: boolean, simulateTimeout = false) {
  const cwd = mkdtempSync(path.join(tmpdir(), "tomz-home-recent-"));
  const output = path.join(cwd, "src/content/home-recent.generated.ts");
  const entries = [
    ["src/pages/blogs/example/draft", "不应公开", "2026年12月15日"],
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
      writeFileSync(path.join(cwd, file + ".md"), `---\ntitle: ${title}\ndate: ${date}\n${file.endsWith("/draft") ? "draft: true\n" : ""}description: 公开记录\n---\n`);
    }

    const sdkEntry = path.join(cwd, "sdk.mjs");
    const trace = path.join(cwd, "trace.txt");
    if (simulateTimeout) {
      writeFileSync(sdkEntry, `
        import { appendFileSync } from "node:fs";
        const log = (value) => appendFileSync(${JSON.stringify(trace)}, value + "\\n");
        const schedule = globalThis.setTimeout;
        globalThis.setTimeout = (callback, delay, ...args) => {
          if (delay >= 45_000) {
            log("deadline:" + delay);
            return schedule(callback, 1, ...args);
          }
          return schedule(callback, delay, ...args);
        };
        export async function createOpencode() {
          return { client: { session: {
            create: async () => ({ data: { id: "test" } }),
            prompt: ({ format }) => {
              log("schema-retries:" + format.retryCount);
              return new Promise(() => {});
            },
          } } };
        }
      `);
    }

    execFileSync(process.execPath, [command], {
      cwd,
      env: {
        ...process.env,
        CF_PAGES: isPages ? "1" : "",
        HOMEPAGE_AI_API_KEY: simulateTimeout ? "fixture-key-not-a-secret" : "",
        HOMEPAGE_AI_MODEL: simulateTimeout ? "fixture-model" : "",
        OPENCODE_SDK_ENTRY: simulateTimeout ? sdkEntry : "",
        HOMEPAGE_GITHUB_REPOS: ",",
      },
      stdio: "pipe",
    });
    return {
      snapshot: readFileSync(output, "utf8"),
      trace: simulateTimeout ? readFileSync(trace, "utf8").trim().split("\n") : [],
    };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

describe("homepage recent snapshot with no model configured", () => {
  it("uses current public facts on Cloudflare Pages instead of a stale snapshot", () => {
    const { snapshot: result } = buildSnapshot(true);
    expect(result).toContain('generatedBy: "fallback"');
    expect(result).not.toContain("2026-08-19");
    expect(result).not.toContain("不应公开");
    expect(result).not.toContain("/example/draft");
    expect(result).toContain('"/blogs/example/recent"');
    expect(result).toContain('"/blogs/example/older"');
    expect(result).toContain('"/projects/recent"');
    expect(result).not.toContain('"/blogs/example/old-september"');
  });

  it("preserves the tracked snapshot in a local or ordinary PR build", () => {
    expect(buildSnapshot(false).snapshot).toContain("2026-08-19");
  });
});

describe("homepage recent model timeout", () => {
  it("allows 150 seconds once with no schema retry, then uses fresh public records", () => {
    const { snapshot, trace } = buildSnapshot(true, true);
    expect(trace).toEqual(["deadline:150000", "schema-retries:0"]);
    expect(snapshot).toContain('generatedBy: "fallback"');
    expect(snapshot).toContain('"/blogs/example/recent"');
    expect(snapshot).not.toContain("2026-08-19");
  });
});
