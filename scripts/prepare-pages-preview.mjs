import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { readingCacheName } from "../src/utils/wechat-pwa.ts";

const dist = resolve(process.cwd(), "dist");
if (!existsSync(dist)) throw new Error("dist does not exist");

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = resolve(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

let htmlCount = 0;
for (const path of filesUnder(dist).filter((path) => path.endsWith(".html"))) {
  let html = readFileSync(path, "utf8");
  const robots = '<meta name="robots" content="noindex,nofollow">';
  if (/<meta\s+name=["']robots["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']robots["'][^>]*>/i, robots);
  } else {
    html = html.replace(/<head([^>]*)>/i, `<head$1>\n    ${robots}`);
  }
  writeFileSync(path, html);
  htmlCount += 1;
}

writeFileSync(resolve(dist, "robots.txt"), "User-agent: *\nDisallow: /\n");
if (process.env.VITE_DISABLE_PWA === "1") {
  const workerPath = resolve(dist, "sw.js");
  if (existsSync(workerPath) || existsSync(resolve(dist, "manifest.webmanifest"))) {
    throw new Error("Disabled preview unexpectedly contains active PWA artifacts");
  }
  // Existing registrations check the old script URL for updates. Serve an
  // unregister-only worker there; never register it from the preview page.
  writeFileSync(workerPath, `// Preview PWA retirement worker: no fetch handler or precaching.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  const clients = await self.clients.matchAll({ type: "window" });
  const scope = self.registration.scope;
  await Promise.allSettled([
    caches.delete("workbox-precache-v2-" + scope),
    caches.delete(${JSON.stringify(readingCacheName(""))} + new URL(scope).pathname),
  ]);
  await self.registration.unregister();
  await Promise.allSettled(clients.map(client => client.navigate(client.url)));
})()));
`);
  console.log("Preview PWA disabled; retirement worker emitted for existing registrations.");
}
console.log(`Preview noindex applied to ${htmlCount} HTML files; robots.txt disallows crawling.`);
