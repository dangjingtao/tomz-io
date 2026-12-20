import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export type BookKind = "study" | "reading-notes" | "novel" | "collection" | "other";
export type BookStatus = "active" | "completed" | "draft" | "archived";

export type BookManifest = {
  id: string;
  title: string;
  description: string;
  cover?: string;
  category?: string;
  kind: BookKind;
  order: number;
  status: BookStatus;
  legacyPrefix?: string;
  entries?: string[];
};

export function parseBookManifest(source: string, sourcePath = "_book.yml"): BookManifest {
  const fail = (reason: string): never => {
    throw Error(`Invalid book manifest ${sourcePath}: ${reason}`);
  };
  const data = parse(source, { maxAliasCount: 0 });
  const text = (key: string): string => {
    const value = data?.[key] ?? "";
    return typeof value === "string" ? value.trim() : fail(key + " must be a string");
  };
  const id = text("id");
  const title = text("title");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !title) fail("id and title are required");
  const parent = sourcePath.replaceAll("\\", "/").split("/").at(-2);
  if (parent && parent !== id) fail(`id "${id}" must match directory "${parent}"`);
  const status = (text("status") || "active") as BookStatus;
  const kind = (text("kind") || "other") as BookKind;
  if (!["active", "completed", "draft", "archived"].includes(status)) fail("unknown status");
  if (!["study", "reading-notes", "novel", "collection", "other"].includes(kind)) fail("unknown kind");
  const cover = text("cover") || undefined;
  if (cover && !/^(?:https:\/\/|\/(?!\/))/.test(cover)) fail("invalid cover");
  const order = Number(data.order ?? 0);
  if (!Number.isFinite(order)) fail("invalid order");
  const entries: unknown = data.entries;
  if (
    entries !== undefined &&
    (!Array.isArray(entries) ||
      !entries.length ||
      entries.some((entry) => typeof entry !== "string" || !/^\/(?:blogs|books)\/[^?#]+$/.test(entry)))
  ) {
    fail("entries must be a non-empty sequence of article paths");
  }
  return {
    id,
    title,
    description: text("description"),
    cover,
    category: text("category") || undefined,
    kind,
    order,
    status,
    legacyPrefix: text("legacyPrefix") || undefined,
    entries: entries as string[] | undefined,
  };
}

export function readBookManifests() {
  const root = "src/pages/books";
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((dir) => dir.isDirectory())
    .map((dir) => {
      const path = join(root, dir.name, "_book.yml");
      return parseBookManifest(readFileSync(path, "utf8"), path);
    });
}
