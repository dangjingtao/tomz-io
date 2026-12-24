import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "scripts/generate-json-feed.test.mjs",
      "scripts/generate-feed-discovery.test.mjs",
      "scripts/homepage-ai-opencode.test.mjs",
      "scripts/generate-home-focus.test.mjs",
      "scripts/public-sources.test.mjs",
      "scripts/verify-share-images.test.mjs",
      "scripts/ideas/build.test.mjs",
    ],
  },
});
