import { siteName } from "../site.config";
import { docHref } from "../utils/paths";
import { allDocs, compareDocs, pageDirectories } from "./publication-data";
import { buildSiteAreas } from "./site-model-core";

export const siteAreas = buildSiteAreas(allDocs, pageDirectories, {
  compareDocs,
  docHref,
});
export const siteTitle = siteName;
