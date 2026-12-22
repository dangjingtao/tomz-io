import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("Site header desktop dropdown layout contract", () => {
  it("leaves Mega Menu placement to Folio regardless of navigation order", () => {
    const cssPath = fileURLToPath(new URL("./styles/site-header.css", import.meta.url));
    const css = readFileSync(cssPath, "utf8");

    expect(css).not.toMatch(/li:(first|last)-child .*folio-nav-menu/);
    expect(css).not.toMatch(/\.folio-nav-menu(?:__panel)?\s*\{[^}]*(?:position|left|right|translate):/);
  });
});
