import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Use only the immutable address printed by Wrangler. Do not follow responses
// to another site. Verify what the edge actually serves, including wildcard
// captures, independently of the local file and the build-time assertions.
const [preview, dir = "dist"] = process.argv.slice(2);
assert.match(preview ?? "", /^https:\/\/[a-z0-9]+\.tomz-io\.pages\.dev\/?$/, "Missing immutable preview URL");
const origin = new URL(preview).origin;
const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
async function get(path) {
  assert.match(path, /^\/(?!\/)/);
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(15000) });
    } catch (error) {
      if (attempt >= 3) throw error;
    }
  }
}
async function provenance(path, expected) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("x-robots-tag") ?? "", /noindex/i, path);
  assert.equal((await response.text()).trim(), expected, path);
}
await provenance("/preview-source-sha.txt", sha);
await provenance("/preview-source-branch.txt", "preview/folio-v2");

const rules = readFileSync(join(dir, "_redirects"), "utf8")
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"));
assert(rules.length, "Missing historical routes");
const results = [];
let next = 0;
async function check() {
  while (next < rules.length) {
    const i = next++;
    const [pattern, destination] = rules[i].split(/\s+/);
    const sample = "journey/fragment/";
    const path = pattern.replace("*", sample);
    const expected = destination.replace(":splat", sample);
    const response = await get(path);
    const location = response.headers.get("location");
    await response.body?.cancel();
    const ok =
      response.status === 301 &&
      location &&
      new URL(location, origin + path).href === new URL(expected, origin).href;
    results[i] = { path, expected, status: response.status, location, ok: Boolean(ok) };
  }
}
await Promise.all([check(), check(), check()]);
const matches = results.filter((result) => result.ok).length;
console.log(JSON.stringify({ origin, sha, matches, total: rules.length, results }, null, 2));
assert.equal(matches, rules.length, "Unexpected redirect status or destination");
