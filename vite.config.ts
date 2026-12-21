import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import AboutPage from "./src/features/about/AboutPage";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { folio } from "@uichat-mira/folio/vite";
import { imageMetadata } from "./src/publishing/images";
import { wrapPage } from "./src/publishing/shell";
import { folioStaticBuild } from "./folio-static";

import { readBookManifests } from "./src/content/book-manifest";
import { isPublicBook } from "./src/content/visibility";

import {
  blogDirectoryByGroup,
  appName,
  seo as seoConfig,
  siteDescription,
  siteName,
  siteUrl,
} from "./src/site.config";

const projectRoot = dirname(fileURLToPath(import.meta.url));
const pagesRoot = resolve(projectRoot, "src/pages");
const booksRoot = resolve(pagesRoot, "books");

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
      for (const book of readBookManifests()) {
        if (!isPublicBook(book) || !book.legacyPrefix) continue;
        for (const file of markdownFiles(resolve(booksRoot, book.id))) {
          const slug = basename(file).replace(/\.md$/i, "");
          const legacy = `${book.legacyPrefix}/${slug}`;
          const canonical = `/books/${book.id}/${slug}`;
          lines.push(`${legacy} ${canonical} 301`);
          lines.push(`${legacy}/ ${canonical} 301`);
        }
      }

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
      const transformed = routes.map((route: any) => {
        if (route.path === "/") {
          return {
            ...route,
            title: "独立开发与产品设计",
            description: siteDescription,
            jsonLd: {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: siteName,
              url: siteUrl,
            },
          };
        }

        if (route.path.startsWith("/books/") && route.doc) {
          return {
            ...route,
            jsonLd: route.jsonLd
              ? { ...route.jsonLd, "@type": "Article" }
              : route.jsonLd,
          };
        }

        return route;
      });

      const basename = context.base.replace(/\/$/, "");
      transformed.push({
        path: "/about",
        title: "关于 Tomz Dang",
        description: "了解 Tomz Dang 的开发、产品设计与写作，以及 Mira 和知薇。",
        body: renderToStaticMarkup(
          createElement(
            StaticRouter,
            { basename, location: `${basename}/about` },
            createElement(AboutPage, { base: context.base }),
          ),
        ),
        type: "website",
      });

      return transformed.map(route => ({
        ...route,
        imageMetadata: route.image ? imageMetadata(route.image, context.base) : undefined,
        body: wrapPage(route.body, route.path, context.base, context.docs),
      }));
    },
  };
}

export default defineConfig(({ mode }) => {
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
        },
        staticRoutes: seoConfig.enabled ? siteStaticBuild() : false,
        exclude: (sourcePath) => /(^|\/)README\.md$/i.test(sourcePath),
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
          // Let legacy Mira product URLs reach Cloudflare so the permanent
          // cross-domain redirect is not swallowed by SPA navigation fallback.
          navigateFallbackDenylist: [/^(?:\/tomz-io)?\/about\/origin\/?$/],
        },
      }),
      bookshelfRedirects(),
    ],
    base,
  };
});
