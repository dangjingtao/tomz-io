// Preview-only. Consume the real Folio shell and publication data, after indexing.
import { build, createServer } from "vite";
import { folio } from "@uichat-mira/folio/vite";
import { load } from "cheerio";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL(".", import.meta.url));
const out = resolve("dist");
const dir = resolve(out, "proof");
mkdirSync(dir, { recursive: true });
const config = () => ({
  configFile: false,
  publicDir: false,
  plugins: [folio({
    contentDir: "src/pages",
    staticRoutes: false,
    exclude: path => /(^|\/)README\.md$/i.test(path),
  })],
});
const server = await createServer({
  ...config(), server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { render } = await server.ssrLoadModule("/prototypes/view.tsx");
  const shell = readFileSync(resolve(out, "index.html"), "utf8");
  for (const id of ["a", "b", "c"]) {
    const $ = load(shell);
    const { title, html } = render(id);
    $("head").append('<link rel="preload" href="/proof/song.woff2" as="font" type="font/woff2" crossorigin>');
    $("title").text(title + " · Tomz.io");
    $('script[type="module"],script[type="application/ld+json"],link[rel="modulepreload"],link[rel="canonical"],meta[property^="og:"]').remove();
    $('meta[name="robots"]').remove();
    $("head").append('<meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/proof/design.css">');
    $(".folio-brand").attr("href", "/proof/" + id);
    $("body").attr("data-edition", id);
    $("#tomz-page").html(html);
    $("body").append('<script type="module" src="/proof/entry.js"></script>');
    writeFileSync(resolve(dir, id + ".html"), $.html());
  }
} finally {
  await server.close();
}
// Vite middleware defaults NODE_ENV to development. This entry must use Pagefind.
process.env.NODE_ENV = "production";
await build({
  ...config(), build: {
    outDir: dir, emptyOutDir: false,
    rollupOptions: {
      // Static Pagefind needs no dev-only corpus in the browser.
      treeshake: { moduleSideEffects: id => !id.endsWith("/src/content/publication-data.ts") },
      input: resolve(src, "entry.ts"), output: { entryFileNames: "entry.js" } },
  },
});
for (const file of ["ancient-tree.webp", "design.css", "OFL.txt", "song.woff2"]) copyFileSync(resolve(src,file), resolve(dir,file));

copyFileSync(resolve(src, "board.html"), resolve(out, "proof.html"));
for (const prefix of ["original-", "a", "b", "c"]) {
  for (const width of [390,768,1440]) {
    const file = prefix + width + ".webp";
    copyFileSync(resolve(src,file), resolve(dir,file));
  }
}
