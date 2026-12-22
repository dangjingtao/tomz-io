import { folioStaticHref } from "@uichat-mira/folio";
import type { Doc } from "../../content/publication";

export function resolveCoverSource(doc: Doc, base: string) {
  const cover = doc.cover?.trim();
  if (!cover) return "";
  return cover.startsWith("/") ? folioStaticHref(base, cover, "asset") : cover;
}
