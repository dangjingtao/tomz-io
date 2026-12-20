import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "cheerio";
import type { Plugin } from "vite";
import { imageMetadata } from "./images";

// Folio 0.5 provides one global image metadata object. Our share images
// vary by publication, including byte-addressed R2 assets. Read the actual
// final URL and attach only measurements whose provenance we can verify.
export function addShareDimensions(html: string, base: string) {
  const headEnd = html.indexOf("</head>");
  if (headEnd < 0) return html;
  const $ = load(html.slice(0, headEnd));
  const src = $('meta[property="og:image"]').attr("content");
  if (!src) return html;
  const meta = imageMetadata(src, base);
  if (!meta) {
    console.warn("[publication] No measured dimensions for share image", src);
    return html;
  }
  const tags = ["type", "width", "height"]
    .map((key) => {
      const value = meta[key as keyof typeof meta];
      return `<meta property="og:image:${key}" content="${value}">`;
    })
    .join("");
  return html.replace(/<meta property="og:image:secure_url"[^>]*>/, (secure) => secure + tags);
}

export function shareMetadata(base: string): Plugin {
  return {
    name: "tomz-share-metadata",
    apply: "build",
    writeBundle: {
      order: "post",
      sequential: true,
      handler({ dir }) {
        if (!dir) throw Error("Missing Folio output directory");
        for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
          if (!file.endsWith(".html")) continue;
          const path = join(dir, file);
          const html = readFileSync(path, "utf8");
          const output = addShareDimensions(html, base);
          if (html !== output) writeFileSync(path, output);
        }
      },
    },
  };
}
