import { compareBlogDocs, isWriting, type Doc } from "./publication";
import { siteDate } from "./content-time";

export function timeArchive(docs: Doc[]) {
  const years = new Map<string, Map<string, Doc[]>>();
  for (const doc of docs.filter(isWriting).sort(compareBlogDocs)) {
    const date = siteDate(doc.publishedAt || doc.date);
    const [year, month] = date ? date.split("-") : ["未标年", "未标月"];
    const months = years.get(year) ?? new Map<string, Doc[]>();
    const entries = months.get(month) ?? [];
    entries.push(doc);
    months.set(month, entries);
    years.set(year, months);
  }
  return [...years].map(([year, months]) => ({
    year,
    months: [...months].map(([month, entries]) => ({ month, entries })),
  }));
}
