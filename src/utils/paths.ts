import { folioStaticHref } from "@uichat-mira/folio";

export const appBase = import.meta.env.BASE_URL;

export function docHref(path: string) {
  return folioStaticHref(appBase, path, "route");
}

export { decodedPathname } from "./decode";
