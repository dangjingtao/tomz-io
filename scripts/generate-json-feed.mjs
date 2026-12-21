import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { collectFeedEntries } from "./feed-entries.mjs";

export function collectJsonFeed({ limit = 100, ...options }) {
  const { homepage, records } = collectFeedEntries(options);
  const items = records
    .sort((a, b) => {
      const modified = (Date.parse(b.modified || "") || 0) - (Date.parse(a.modified || "") || 0);
      const published = (Date.parse(b.published || "") || 0) - (Date.parse(a.published || "") || 0);
      return modified || published || a.item.id.localeCompare(b.item.id);
    })
    .slice(0, limit)
    .map(({ item }) => item);

  return {
    version: "https://jsonfeed.org/version/1.1",
    title: "Tomz.io · 出版更新",
    home_page_url: homepage,
    feed_url: new URL("feed.json", homepage).toString(),
    language: "zh-CN",
    _tomzio: { contractVersion: 1, semantics: "activity" },
    items,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const distRoot = resolve(process.cwd(), "dist");
  const feed = collectJsonFeed({ distRoot, pagesRoot: resolve(process.cwd(), "src/pages") });
  const target = resolve(distRoot, "feed.json");
  writeFileSync(target, JSON.stringify(feed, null, 2) + "\n");
  console.log(`JSON Feed generated: ${feed.items.length} items -> ${target}`);
}
