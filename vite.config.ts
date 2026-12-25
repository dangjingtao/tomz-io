import { readingCacheName } from "./src/utils/wechat-pwa";
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import AboutPage from "./src/features/about/AboutPage";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { folio, type FolioStaticRoute } from "@uichat-mira/folio/vite";
import { imageMetadata } from "./src/publishing/images";
import { wrapPage } from "./src/publishing/shell";
import { folioStaticBuild } from "./folio-static";
import { bookLegacyRedirects, publicSourcePaths } from "./scripts/public-sources.mjs";

import {
  blogDirectoryByGroup,
  appName,
  siteAppearance,
  seo as seoConfig,
  pageDescriptions,
  siteDescription,
  siteName,
  siteUrl,
} from "./src/site.config";

const projectRoot = dirname(fileURLToPath(import.meta.url));
const pagesRoot = resolve(projectRoot, "src/pages");

function markdownFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory()
      ? markdownFiles(path)
      : entry.name.endsWith(".md")
        ? [path]
        : [];
  });
}

function blogDirectoryCheck() {
  return {
    name: "blog-directory-check",
    buildStart(this: any) {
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
      lines.push(...bookLegacyRedirects);

      if (!lines.length) return;
      const output = resolve(process.cwd(), "dist/_redirects");
      const existing = existsSync(output) ? readFileSync(output, "utf8").trim().split(/\r?\n/) : [];
      // Cloudflare counts rules after the first wildcard against its dynamic limit.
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

function siteStaticBuild() {
  const sourceRoutes = folioStaticBuild.routes;
  return {
    ...folioStaticBuild,
    siteName,
    routes: (context: any) => {
      const routes = typeof sourceRoutes === "function"
        ? sourceRoutes(context)
        : sourceRoutes;
      const basename = context.base.replace(/\/$/, "");
      const about: FolioStaticRoute = {
        path: "/about",
        title: "关于 Tomz Dang",
        description: pageDescriptions["/about"],
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "关于 Tomz Dang",
          url: new URL(context.base + "about", siteUrl).href,
        },
        body: renderToStaticMarkup(
          createElement(
            StaticRouter,
            { basename, location: `${basename}/about` },
            createElement(AboutPage, { base: context.base }),
          ),
        ),
        type: "website",
      };

      return [...routes, about].map(route => ({
        ...route,
        imageMetadata: route.image ? imageMetadata(route.image, context.base) : undefined,
        body: wrapPage(route.body, route.path, context.base, context.docs),
      }));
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
    plugins: [
      {
        name: "tomz-development-shell",
        apply: "serve",
        transformIndexHtml(html, ctx) {
          return html.replace('<div id="root"></div>', () =>
            `<div id="root">${wrapPage("", ctx.path, base, [])}</div>`);
        },
      },
      folio({
        contentDir: "src/pages",
        config: {
          title: siteName,
          description: siteDescription,
          siteUrl,
          appearance: siteAppearance,
        },
        staticRoutes: seoConfig.enabled ? siteStaticBuild() : false,
        // Public builds must exclude hidden material before Folio serializes its virtual module.
        // The local serve manifest remains live for file changes; publicDocuments still filters it.
        exclude: (sourcePath) => /(^|\/)README\.md$/i.test(sourcePath) ||
          (command === "build" && !publicSourcePaths.has(sourcePath)),
      }),
      blogDirectoryCheck(),
      react(),
      tailwindcss(),
      VitePWA({
        disable: process.env.VITE_DISABLE_PWA === "1",
        // Auto-update prevents a stale service worker from keeping an old HTML
        // shell that points at hashed assets removed by a newer deployment.
        registerType: "autoUpdate",
        includeAssets: [
          "favicon-32x32.png",
          "apple-touch-icon.png",
          "pwa-icon-192.png",
          "pwa-icon-512.png",
          "pwa-maskable-512.png",
        ],
        manifest: {
          id: "./",
          name: appName,
          short_name: appName,
          description: siteDescription,
          lang: "zh-CN",
          start_url: "./",
          scope: "./",
          display: "standalone",
          theme_color: "#cc785c",
          background_color: "#faf9f5",
          icons: [
            {
              src: "pwa-icon-192.png",
              sizes: "192x192",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "pwa-icon-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "pwa-maskable-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          navigateFallback: null,
          globPatterns: ["assets/index-*.{js,css}", "assets/workbox-window*.js", "brand/*.{png,svg,ico}"],
          // A previously read, public page may reopen without a connection.
          // No navigation fallback, no HTML precache and no timeout that
          // could mask a slow but valid redirect, revision or real 404.
          runtimeCaching: [
            {
              urlPattern: ({ request, url, sameOrigin, event }) => {
                const root = new URL(".", self.location.href).href;
                const readingMessage = event?.type === "message" && request.mode === "same-origin" &&
                  request.credentials === "omit" && request.headers.get("X-Tomz-Public-Reading") === "1";
                if (!sameOrigin || (request.mode !== "navigate" && !readingMessage) || url.search || !url.href.startsWith(root))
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
                plugins: [{
                  // GenerateSW serializes this callback into the worker. Only
                  // the site's actual static 404 (or 410) invalidates a reading;
                  // transient host errors must leave existing offline copies.
                  fetchDidSucceed: async ({ request, response }) => {
                    if (response.status !== 404 && response.status !== 410) return response;
                    try {
                      const scope = new URL(".", self.location.href);
                      if (!response.url.startsWith(scope.href)) return response;
                      if (response.status === 404 &&
                        (!response.headers.get("content-type")?.includes("text/html") ||
                         !(await response.clone().text()).includes('<div class="doc-not-found">'))) return response;
                      const cache = await caches.open("tomz-public-reading-" + scope.pathname);
                      const clean = new URL(request.url);
                      clean.pathname = clean.pathname.replace(/\/$/, "");
                      await cache.delete(clean.href, { ignoreVary: true });
                      clean.pathname += "/";
                      await cache.delete(clean.href, { ignoreVary: true });
                    } catch {
                      // Do not turn an authoritative network response into a
                      // network failure (which could restore stale content).
                    }
                    return response;
                  },
                }],
              },
            },
          ],
        },
      }),
      bookshelfRedirects(),
    ],
    base,
  };
});
