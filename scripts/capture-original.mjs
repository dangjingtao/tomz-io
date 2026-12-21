import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";

mkdirSync(process.argv[3], { recursive: true });
const dir = process.argv[2] ?? "dist";
const base = process.env.EXPECTED_BASE ? "/tomz-io" : "";
const port = process.env.PORT || "4546";
const origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/serve-pages-like.mjs", dir, base || "/", port], {
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server failed");
    }),
  ]);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      serviceWorkers: "block",
    });
    await page.route("**/*", (r) =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
    );
    page.on("pageerror", (error) => console.error(error.message));
    for (const path of ["/", "/blogs", "/blogs/shared-thinking/matter-awakens", "/weekly", "/weekly/014"]) {
      const response = await page.goto(origin + base + path, { waitUntil: "networkidle" });
      if (response.status() !== 200) throw Error(path);
      await page.evaluate(() => document.fonts.ready);
      console.log(
        path,
        width,
        await page.evaluate(() => [document.title, document.documentElement.scrollWidth]),
      );
      await page.screenshot({
        path: process.argv[3] + "/" + width + (path === "/" ? "-home" : path.replaceAll("/", "-")) + ".png",
      });
    }
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
