import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("Site header desktop dropdown layout contract", () => {
  it("keeps closed dropdown panels out of the document scroll area", () => {
    const cssPath = fileURLToPath(new URL("./styles/site-header.css", import.meta.url));
    const css = readFileSync(cssPath, "utf8");

    expect(css).toMatch(
      /\.folio-nav-menu:not\(\[open\]\) > \.folio-nav-menu__panel\s*\{[^}]*display:\s*none/,
    );
    expect(css).toMatch(/li:first-child \.folio-nav-menu__panel\s*\{[^}]*left:\s*0/);
    expect(css).toMatch(/li:last-child \.folio-nav-menu__panel\s*\{[^}]*right:\s*0[^}]*left:\s*auto/);
  });
});
