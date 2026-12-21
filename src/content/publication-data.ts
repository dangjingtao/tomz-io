import docs, { roots } from "virtual:folio/content";
import { contentTimes } from "./content-times.generated";
import { publicDocuments } from "./publication";

export * from "./publication";
export const pageDirectories = roots;
export const allDocs = publicDocuments(docs, contentTimes);
