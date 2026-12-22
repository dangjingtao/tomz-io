import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { gzipSync } from "node:zlib";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Cold first view, same machine, no SW, no speculative downloads from the
// reader's history. Count remote requests, but exclude network variability.
const dir = process.argv[2] ?? "dist";
const port = process.env.PORT || "4546";
const origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/serve-pages-like.mjs", dir, "/", port], { stdio: ["ignore", "pipe", "inherit"] });
let browser;
try {
  await Promise.race([once(server.stdout, "data"), once(server, "exit").then(() => { throw Error("Server failed"); })]);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  console.log("Chromium", browser.version(), "1440 × 900, local resources, no SW or external response");
  for (const route of ["/", "/blogs/shared-thinking/matter-awakens", "/weekly/014"]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
    let external = 0;
    const files = new Set();
    await page.route("**/*", (request) => {
      const url = new URL(request.request().url());
      if (url.origin !== origin) {
        external++;
        return request.abort();
      }
      const file = url.pathname === "/" ? "/index.html" : url.pathname;
      files.add(existsSync(join(dir, decodeURIComponent(file) + ".html")) ? file + ".html" : file);
      return request.continue();
    });
    const response = await page.goto(origin + route, { waitUntil: "networkidle" });
    if (response.status() !== 200) throw Error(route);
    const totals = {};
    for (const path of files) {
      const type = path.split(".").at(-1);
      const bytes = readFileSync(join(dir, decodeURIComponent(path)));
      const stats = totals[type] ??= { count: 0, raw: 0, gzip: 0 };
      stats.count++;
      stats.raw += bytes.length;
      stats.gzip += gzipSync(bytes).length;
    }
    console.log(JSON.stringify({ route, local: files.size, external, totals }));
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
