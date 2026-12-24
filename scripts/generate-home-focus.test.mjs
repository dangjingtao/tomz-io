import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

const script = fileURLToPath(new URL("./generate-home-focus.mjs", import.meta.url));
const day = (ago) => new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);
const seed = { schemaVersion: 1, generatedAt: day(3), generatedBy: "ai", questions: ["甲问题？", "乙问题？", "丙问题？", "丁问题？"] };
const live = { schemaVersion: 1, generatedAt: day(6), generatedBy: "ai", questions: ["一问题？", "二问题？", "三问题？", "四问题？"] };
const source = ({ generatedAt, generatedBy, questions }) => `export const homeFocusSnapshot = {
  generatedAt: "${generatedAt}",
  generatedBy: "${generatedBy}" as const,
  questions: ${JSON.stringify(questions)} as string[],
};
`;
function build(response, { initial = seed, model = false, force = false } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "focus-test-"));
  try {
    mkdirSync(join(cwd, "src/content"), { recursive: true });
    writeFileSync(join(cwd, "src/content/home-focus.generated.ts"), source(initial));
    const shim = join(cwd, "mock-fetch.mjs");
    writeFileSync(shim, `
      globalThis.fetch = async (url, options) => {
        if (url !== "https://tomz.io/home-focus.json" || options.redirect !== "error") throw Error("unexpected fetch");
        const fixture = JSON.parse(process.env.FOCUS_TEST_RESPONSE);
        if (fixture.redirect) throw Error("redirect forbidden");
        return new Response(fixture.body, { status: fixture.status ?? 200, headers: { "Content-Type": fixture.type ?? "application/json" } });
      };
    `);
    const env = { ...process.env, CF_PAGES: "1", FOCUS_TEST_RESPONSE: JSON.stringify(response),
      HOMEPAGE_AI_FORCE: force ? "1" : "0", HOMEPAGE_AI_API_KEY: model ? "test-only" : "",
      HOMEPAGE_AI_MODEL: model ? "test-only" : "", OPENCODE_SDK_ENTRY: model ? join(cwd, "missing-sdk.mjs") : "" };
    const result = spawnSync(process.execPath, ["--import", shim, script], { cwd, env, encoding: "utf8", timeout: 10000 });
    expect(result.status, result.stderr).toBe(0);
    return { output: JSON.parse(readFileSync(join(cwd, "public/home-focus.json"), "utf8")),
      ts: readFileSync(join(cwd, "src/content/home-focus.generated.ts"), "utf8"),
      logs: result.stdout + result.stderr };
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

it("keeps the active published snapshot including rollback and skips an AI refresh before seven days", () => {
  const { output, ts, logs } = build({ body: JSON.stringify(live) }, { model: true });
  expect(output).toEqual(live);
  expect(ts).toContain(live.generatedAt);
  expect(ts).toContain(live.questions[0]);
  expect(logs).toContain("refresh skipped");
  expect(logs).not.toContain("AI attempt");
});

it("retains the last active published content when an eligible refresh fails", () => {
  const expired = { ...live, generatedAt: day(7) };
  const { output, logs } = build({ body: JSON.stringify(expired) }, { model: true });
  expect(output).toEqual(expired);
  expect(logs).toContain("AI attempt");
});

it.each([
  ["missing", { status: 404, body: "not found" }],
  ["HTML fallback", { type: "text/html", body: "<html>not JSON</html>" }],
  ["redirect", { redirect: true, body: "" }],
  ["malformed", { body: "{" }],
  ["oversize", { body: "x".repeat(17000) }],
  ["future date", { body: JSON.stringify({ ...live, generatedAt: day(-1) }) }],
  ["impossible date", { body: JSON.stringify({ ...live, generatedAt: "2026-11-31" }) }],
  ["duplicates", { body: JSON.stringify({ ...live, questions: ["重复？","重复？","其他？","最后？"] }) }],
  ["unknown schema", { body: JSON.stringify({ ...live, schemaVersion: 2 }) }],
])("retains the known good seed when the published endpoint is %s", (_, response) => {
  expect(build(response).output).toEqual(seed);
});
