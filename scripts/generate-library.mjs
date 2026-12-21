// Only verified relations are published. The article index stays separate from the lazy reading data.
import { writeFileSync } from "node:fs";
import { books, publications } from "./public-sources.mjs";
import { currentIdeas } from "../src/content/idea-evidence.ts";
import saved from "../src/content/ideas.json" with { type: "json" };
import { buildConstellations } from "../src/publishing/constellations.ts";
import { publicationLookup } from "./ideas/publications.mjs";
import { enrich } from "./ideas/build.mjs";

const { lookup, corpus } = publicationLookup(publications);
const verified = currentIdeas(saved, lookup);
const current = await enrich({
  lookup,
  corpus,
  saved,
  current: verified.current,
  infer: process.argv.includes("--infer"),
});
const stars = buildConstellations(current);
const write = (name, data) =>
  writeFileSync("src/content/" + name + ".generated.json", JSON.stringify(data) + "\n");
write("library", { books, stars });
write("sky", { current });
console.log(
  "Verified",
  current.length,
  "connections,",
  Object.keys(stars).length,
  "works. Withheld:",
  verified.stale,
);
// As for home-focus, an already disposed SDK server can hold the CLI event loop open.
process.exit(0);
