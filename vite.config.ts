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
import { isProofPreview } from "./prototypes/config.mjs";
import { folio, folioStaticHref as hrefFor, folioEscapeHtml as escapeHtml } from "@uichat-mira/folio/vite";
import { imageMetadata } from "./src/publishing/images";
import { wrapPage } from "./src/publishing/shell";
import { folioStaticBuild } from "./folio-static";
import { contentTimes } from "./src/content/content-times.generated";
import { parseBookManifest, type BookManifest } from "./src/content/book-manifest";
import { contentTimeSortValue } from "./src/content/content-time";
import {
  blogDirectoryByGroup,
  appName,
  homeIntro,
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

function readBookManifests(): BookManifest[] {
  if (!existsSync(booksRoot)) return [];
  return readdirSync(booksRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const path = resolve(booksRoot, entry.name, "_book.yml");
      return existsSync(path)
        ? parseBookManifest(readFileSync(path, "utf8"), path)
        : undefined;
    })
    .filter((book): book is BookManifest => Boolean(book))
    .filter((book) => book.status !== "archived" && book.status !== "draft")
    .sort((left, right) => left.order - right.order || left.title.localeCompare(right.title));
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
        if (!book.legacyPrefix) continue;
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

function staticHomeBody(base: string) {
  const href = (path: string) => hrefFor(base, path);
  return `<main class="seo-static-content home-v1-static"><header class="wrap"><span>INDEPENDENT DEVELOPER / PRODUCT DESIGNER</span><h1>${siteName}</h1><p>${homeIntro}</p></header><section class="wrap"><h2>最近发生的事</h2><p>从公开的项目、写作与生活记录里挑选最能代表当下的近况。</p></section><section class="wrap"><h2>最近写了</h2><p><a href="${href("/blogs")}">查看最近文章 →</a></p></section><section class="wrap"><h2>关于</h2><p>我关注独立开发、产品设计，以及 AI 如何进入真实的工作与生活。</p></section></main>`;
}

function docsForBook(context: any, bookId: string): any[] {
  return (context.docs || [])
    .filter((doc: any) => doc.path.startsWith(`/books/${bookId}/`))
    .sort((left: any, right: any) => left.order - right.order || left.path.localeCompare(right.path));
}

function staticBookEntryPublishedAt(doc: any): string | undefined {
  const resolved = typeof doc.sourcePath === "string"
    ? contentTimes[doc.sourcePath]?.publishedAt
    : undefined;
  return resolved || doc.date;
}

function compareBookEntriesNewestFirst(left: any, right: any): number {
  return (
    contentTimeSortValue(staticBookEntryPublishedAt(right)) -
      contentTimeSortValue(staticBookEntryPublishedAt(left)) ||
    right.order - left.order ||
    left.path.localeCompare(right.path)
  );
}

function bookshelfStaticBody(context: any, books: BookManifest[]): string {
  const cards = books.map((book) => {
    const entries = docsForBook(context, book.id);
    const latest = [...entries].sort(compareBookEntriesNewestFirst)[0];
    const cover = book.cover ? `<img src="${escapeHtml(hrefFor(context.base, book.cover, "asset"))}" alt="《${escapeHtml(book.title)}》封面" loading="lazy">` : "";
    return `<article class="area-overview-card">${cover}<span class="doc-eyebrow">${escapeHtml(book.category || "BOOK")}</span><h2><a href="${hrefFor(context.base, `/books/${book.id}`)}">${escapeHtml(book.title)}</a></h2><p>${escapeHtml(book.description)}</p><p>${entries.length} 篇${latest ? ` · 最近：${escapeHtml(latest.title)}` : ""}</p></article>`;
  }).join("");
  const main = `<main class="doc-main seo-static-content"><div class="doc-title-block"><h1>书架</h1><p class="doc-lede">专题、阅读札记与未来的小说，以一本本书的方式放在这里。</p></div><section class="docs-sitemap-grid">${cards}</section></main>`;
  return main;
}

function bookStaticBody(context: any, book: BookManifest): string {
  const entries = docsForBook(context, book.id);
  const list = entries.map((doc: any) => `<li><a href="${hrefFor(context.base, doc.path)}"><span>${String(doc.order).padStart(2, "0")}</span> ${escapeHtml(doc.title)}</a>${doc.description ? `<p>${escapeHtml(doc.description)}</p>` : ""}</li>`).join("");
  const cover = book.cover ? `<img src="${escapeHtml(hrefFor(context.base, book.cover, "asset"))}" alt="《${escapeHtml(book.title)}》封面">` : "";
  const main = `<main class="doc-main seo-static-content" data-search-book>${cover}<div class="doc-eyebrow">${escapeHtml(book.category || "BOOK")}</div><div class="doc-title-block"><h1>${escapeHtml(book.title)}</h1><p class="doc-lede">${escapeHtml(book.description)}</p></div><section class="area-overview-card"><ol>${list}</ol></section></main>`;
  return main;
}

function collectionJsonLd(context: any, book: BookManifest, entries: any[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: book.title,
    description: book.description,
    url: `${siteUrl}/books/${book.id}`,
    ...(book.cover ? { image: book.cover } : {}),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: entries.map((entry: any, index: number) => ({
        "@type": "ListItem",
        position: index + 1,
        name: entry.title,
        url: `${siteUrl}${entry.path}`,
      })),
    },
  };
}

function siteStaticBuild() {
  const sourceRoutes = folioStaticBuild.routes;
  return {
    ...folioStaticBuild,
    siteName,
    routes: (context: any) => {
      const books = readBookManifests();
      const routes = typeof sourceRoutes === "function"
        ? sourceRoutes(context)
        : sourceRoutes;
      const transformed = routes.map((route: any) => {
          if (route.path === "/") {
            return {
              ...route,
              title: "独立开发与产品设计",
              description: siteDescription,
              body: staticHomeBody(context.base),
              jsonLd: {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: siteName,
                url: siteUrl,
              },
            };
          }

          if (route.path === "/books") {
            return {
              ...route,
              title: "书架",
              description: "Tomz.io 的书架：专题、阅读札记与未来的小说。",
              body: bookshelfStaticBody(context, books),
              jsonLd: {
                "@context": "https://schema.org",
                "@type": "CollectionPage",
                name: "书架",
                url: `${siteUrl}/books`,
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

      for (const book of books) {
        const path = `/books/${book.id}`;
        if (transformed.some((route: any) => route.path === path)) continue;
        const entries = docsForBook(context, book.id);
        transformed.push({
          path,
          title: book.title,
          image: book.cover,
          description: book.description,
          body: bookStaticBody(context, book),
          type: "website",
          jsonLd: collectionJsonLd(context, book, entries),
        });
      }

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
          navigateFallbackDenylist: [
            /^(?:\/tomz-io)?\/about\/origin\/?$/,
            // Proofs are static documents added after the PWA build. Never
            // substitute the cached app shell when returning from a book.
            ...(isProofPreview ? [/^\/proof(?:[/?]|$)/] : []),
          ],
        },
      }),
      bookshelfRedirects(),
    ],
    base,
  };
});
