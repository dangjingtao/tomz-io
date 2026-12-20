import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import remoteCovers from "../content/remote-covers.json";
import { siteUrl } from "../site.config";

type Image = { width: number; height: number; type: string };
const images = new Map<string, Image>(Object.entries(remoteCovers));

// Publishing only. Read the actual bytes, including local files that the
// existing R2 workflow has already converted and mapped to content URLs.
const local = new Map<string, string>();
for (const file of readdirSync("public", { recursive: true, encoding: "utf8" })) {
  if (/\.(?:png|webp|jpe?g|gif|svg|avif)$/i.test(file))
    local.set("/" + file.replaceAll("\\", "/"), join("public", file));
}
const cache = ".mira-cache/media-r2";
if (existsSync(join(cache, "manifest.json"))) {
  const staged = JSON.parse(readFileSync(join(cache, "manifest.json"), "utf8"));
  for (const object of staged.objects) {
    const file = join(cache, object.file);
    if (existsSync(file)) local.set(staged.publicBase + "/" + object.key, file);
  }
}

await Promise.all(
  Array.from(local, async ([url, file]) => {
    const metadata = await sharp(file)
      .metadata()
      .catch((error: Error) => {
        // A damaged historical inline image must not suppress the article.
        console.warn(`[publication] Image metadata unavailable for ${url}: ${error.message}`);
      });
    if (!metadata) return;
    const { format, width, height, autoOrient } = metadata;
    if (width && height && format) {
      const mime =
        format === "svg" ? "svg+xml" : format === "heif" && file.endsWith(".avif") ? "avif" : format;
      images.set(url, {
        type: "image/" + mime,
        width: autoOrient?.width || width,
        height: autoOrient?.height || height,
      });
    }
  }),
);

export function imageMetadata(src: string, base = "/") {
  let key = src.startsWith(siteUrl + "/") ? src.slice(siteUrl.length) : src;
  if (base !== "/" && key.startsWith(base)) key = "/" + key.slice(base.length);
  return images.get(key) ?? images.get(key.split(/[?#]/)[0]);
}

export function dimensions(src?: string, base = "/") {
  const image = src && imageMetadata(src, base);
  return image ? { width: image.width, height: image.height } : undefined;
}
