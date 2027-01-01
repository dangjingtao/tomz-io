import { folioStaticHref } from "@uichat-mira/folio";
import type { Doc } from "../../content/publication";
import upper from "./published-manifest.json";
import lower from "./yuguang-vol-2.json";

const editions = [
  {
    manifest: upper,
    assetRoot: `https://assets.tomz.io/mira/comics/${upper.id}/current/`,
    label: "正式发行版",
    description: "男人第一次走进那家小店。上册收录封面与 32 页正文，以他的目光讲述第一次讲话之前与之后。",
  },
  {
    manifest: lower,
    assetRoot: `/works-data/${lower.id}/`,
    label: "修订本",
  },
];

type ComicSource = (typeof upper.pages)[number]["sources"][number];

export function comicFor(doc: Pick<Doc, "path" | "description">, base: string) {
  const edition = editions.find(({ manifest }) => doc.path === `/works/${manifest.id}`);
  if (!edition) return;
  const { manifest, assetRoot, label } = edition;
  const src = (path: string) =>
    assetRoot.startsWith("/") ? folioStaticHref(base, assetRoot + path, "asset") : assetRoot + path;
  const resolve = (sources: ComicSource[]) =>
    sources.map((source) => ({ ...source, src: src(source.src) }));
  return {
    ...manifest,
    label,
    description: edition.description ?? doc.description,
    cover: { ...manifest.cover, sources: resolve(manifest.cover.sources) },
    pages: manifest.pages.map((page) => ({ ...page, sources: resolve(page.sources) })),
    pageNumbers: manifest.pages.map((page) => page.number),
    progressKey: `mira:works:${manifest.id}:progress`,
  };
}

export type Comic = NonNullable<ReturnType<typeof comicFor>>;

export function pickComicSource(sources: ComicSource[], targetWidth: number) {
  const ordered = [...sources].sort((left, right) => left.width - right.width);
  return ordered.find((source) => source.width >= targetWidth) ?? ordered.at(-1) ?? null;
}

export function comicSrcSet(sources: ComicSource[]) {
  return [...sources]
    .sort((left, right) => left.width - right.width)
    .map((source) => `${source.src} ${source.width}w`)
    .join(", ");
}

export function readSavedPage({ progressKey, pageNumbers }: Comic) {
  if (typeof window === "undefined") return 1;
  try {
    const saved = Number(window.localStorage.getItem(progressKey));
    return pageNumbers.includes(saved) ? saved : 1;
  } catch {
    return 1;
  }
}
