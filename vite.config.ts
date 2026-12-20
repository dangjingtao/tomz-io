import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { defineFolioConfig } from "@uichat-mira/folio";
import { folio } from "@uichat-mira/folio/vite";
import { folioPwa } from "@uichat-mira/folio/pwa";
import { readBookManifests } from "./src/content/book-manifest";
import { isPublicBook } from "./src/content/visibility";
import { readingCacheName } from "./src/utils/wechat-pwa";
import { shareMetadata } from "./src/publishing/share";
import { staticOptions } from "./src/publishing/routes";
import { blogDirectoryByGroup, appName, siteDescription, siteName, siteUrl } from "./src/site.config";

const config = defineFolioConfig({
  title: siteName,
  description: siteDescription,
  siteUrl,
  appearance: { preset: "editorial", scheme: "system", codePalette: "auto" },
});

function developmentPages(): Plugin {
  return {
    name: "tomz-dev-publication",
    apply: "serve",
    configureServer(server) {
      let pending: Promise<Map<string, Uint8Array>> | undefined;
      server.watcher.on("all", (_, file) => {
        if (file.includes("/src/")) pending = undefined;
      });
      server.middlewares.use("/pagefind/", async (request, response, next) => {
        try {
          const name = new URL(request.url ?? "", "http://localhost").pathname.slice(1);
          pending ??= server.ssrLoadModule("/src/publishing/dev.ts").then((m) => m.developmentSearch(config));
          const file = (await pending)!.get(name);
          if (!file) {
            response.statusCode = 404;
            response.end();
            return;
          }
          response.setHeader(
            "Content-Type",
            name.endsWith(".js")
              ? "text/javascript"
              : name.endsWith(".json")
                ? "application/json"
                : "application/octet-stream",
          );
          response.setHeader("Cache-Control", "no-store");
          response.end(file);
        } catch (error) {
          pending = undefined;
          next(error);
        }
      });
    },
    async transformIndexHtml(html, ctx) {
      if (!ctx.server) return html;
      const url = new URL(ctx.originalUrl ?? ctx.path, "http://localhost");
      const path = decodeURI(url.pathname).replace(/\/+$/, "") || "/";
      const { render } = await ctx.server.ssrLoadModule("/src/publishing/dev.ts");
      return render(html, path, config);
    },
  };
}

const projectRoot = dirname(fileURLToPath(import.meta.url));
const pagesRoot = resolve(projectRoot, "src/pages");
const booksRoot = resolve(pagesRoot, "books");

function markdownFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? markdownFiles(path) : entry.name.endsWith(".md") ? [path] : [];
  });
}

function blogDirectoryCheck(): Plugin {
  return {
    name: "blog-directory-check",
    buildStart() {
      const blogsRoot = resolve(pagesRoot, "blogs");
      for (const file of markdownFiles(blogsRoot)) {
        const relative = file.slice(blogsRoot.length + 1).replace(/\\/g, "/");
        const directory = relative.split("/")[0];
        const source = readFileSync(file, "utf8");
        const group = source.match(/^group:\s*(.+)$/m)?.[1]?.trim();
        const expected = group ? blogDirectoryByGroup[group] : undefined;
        if (expected && directory !== expected) {
          this.warn(
            `博客目录与分类不一致：${relative}，group 为“${group}”，建议放入 blogs/${expected}/。目录移动会改变文章 URL，请单独确认。`,
          );
        }
      }
    },
  };
}

function bookshelfRedirects(): Plugin {
  return {
    name: "bookshelf-legacy-redirects",
    apply: "build",
    enforce: "post",
    closeBundle() {
      const lines: string[] = [
        "/about/origin https://mira.tomz.io/about/origin/ 301",
        "/about/origin/ https://mira.tomz.io/about/origin/ 301",
        "/blogs/shared-thinking/why-mobile-agents-dont-allow-custom-api /submissions/t-zt/why-mobile-agents-dont-allow-custom-api 301",
        "/blogs/shared-thinking/why-mobile-agents-dont-allow-custom-api/ /submissions/t-zt/why-mobile-agents-dont-allow-custom-api 301",
        "/blogs/shared-thinking/why-agent-chat-sync-feels-laggy /submissions/t-zt/why-agent-chat-sync-feels-laggy 301",
        "/blogs/shared-thinking/why-agent-chat-sync-feels-laggy/ /submissions/t-zt/why-agent-chat-sync-feels-laggy 301",
      ];
      for (const book of readBookManifests()) {
        if (!book.legacyPrefix || !isPublicBook(book)) continue;
        for (const file of markdownFiles(resolve(booksRoot, book.id))) {
          const slug = basename(file).replace(/\.md$/i, "");
          const legacy = `${book.legacyPrefix}/${slug}`;
          const canonical = `/books/${book.id}/${slug}`;
          if (!existsSync(resolve("dist" + canonical, "index.html"))) continue;
          lines.push(`${legacy} ${canonical} 301`);
          lines.push(`${legacy}/ ${canonical} 301`);
        }
      }

      const output = resolve(process.cwd(), "dist/_redirects");
      const existing = existsSync(output) ? readFileSync(output, "utf8").trim().split(/\r?\n/) : [];
      // Pages counts rules after the first wildcard against its dynamic
      // limit. Keep the order within each group and put every exact path first.
      const exact: string[] = [];
      const dynamic: string[] = [];
      for (const rule of [...existing, ...lines]) {
        const source = rule.trim().split(/\s+/, 1)[0];
        (source.startsWith("/") && /[*:]/.test(source) ? dynamic : exact).push(rule);
      }
      writeFileSync(output, [...exact, ...dynamic].join("\n") + "\n");
      console.log(`Bookshelf redirects generated: ${lines.length} rules.`);
    },
  };
}

export default defineConfig(({ mode, command }) => {
  // Cloudflare Pages injects CF_PAGES=1. Treat it as a root deployment even if
  // an external build setting accidentally invokes the github-pages mode.
  // GitHub Actions does not set CF_PAGES, so the repository base remains intact.
  const isCloudflarePages = process.env.CF_PAGES === "1";
  const isGitHubPagesBuild = mode === "github-pages" && !isCloudflarePages;
  const base = isGitHubPagesBuild ? "/tomz-io/" : "/";

  return {
    server: {
      port: 5174,
    },
    // The React update hook imports a Vite virtual module. Let the PWA
    // plugin resolve it instead of dependency pre-bundling it in dev.
    optimizeDeps: { exclude: ["@uichat-mira/folio/pwa/react"] },
    plugins: [
      folio({
        contentDir: "src/pages",
        config,
        staticRoutes: staticOptions,
        exclude: (sourcePath) => /(^|\/)README\.md$/i.test(sourcePath),
      }),
      shareMetadata(base),
      developmentPages(),
      blogDirectoryCheck(),
      react(),
      ...folioPwa({
        config,
        lang: "zh-CN",
        disable: command === "serve" || process.env.VITE_DISABLE_PWA === "1",
        themeColor: "#cc785c",
        backgroundColor: "#faf9f5",
        manifest: { name: appName, short_name: appName },
        icons: [
          { src: "pwa-icon-192.png", sizes: "192x192" },
          { src: "pwa-icon-512.png", sizes: "512x512" },
          { src: "pwa-maskable-512.png", sizes: "512x512", purpose: "maskable" },
        ],
        includeAssets: ["favicon-32x32.png", "apple-touch-icon.png"],
        workbox: {
          // Keep the on-demand readers, diagrams and search out of precache.
          globIgnores: ["assets/optional/**", "brand/ideas.css"],
          // A previously read, public page may reopen without a connection.
          // No navigation fallback, no HTML precache and no timeout that
          // could mask a slow but valid redirect, revision or real 404.
          runtimeCaching: [
            {
              urlPattern: ({ request, url, sameOrigin }) => {
                const root = new URL(".", self.location.href).href;
                if (!sameOrigin || request.mode !== "navigate" || url.search || !url.href.startsWith(root))
                  return false;
                if (request.headers.has("Authorization")) return false;
                return /^(blogs|weekly|submissions|projects|books|works)\/[^.?#]+$/.test(
                  url.href.slice(root.length),
                );
              },
              handler: "NetworkFirst",
              options: {
                cacheName: readingCacheName(base),
                cacheableResponse: { statuses: [200] },
                expiration: { maxEntries: 30, maxAgeSeconds: 14 * 86400, purgeOnQuotaError: true },
              },
            },
          ],
        },
      }),
      bookshelfRedirects(),
    ],
    build: {
      rollupOptions: { output: { chunkFileNames: "assets/optional/[name]-[hash].js" } },
    },
    base,
  };
});
