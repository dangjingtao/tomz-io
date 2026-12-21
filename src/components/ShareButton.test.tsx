import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ShareButton from "./ShareButton";

describe("ShareButton", () => {
  it("exposes a spoken label when only the icon is visible", () => {
    const markup = renderToStaticMarkup(<ShareButton title="见π 008" />);
    expect(markup).toContain('aria-label="分享"');
    expect(markup).toContain("<svg");
  });

  it("preserves the original share style on other pages", () => {
    const markup = renderToStaticMarkup(<ShareButton title="文章" />);
    expect(markup).toContain('class="btn btn-secondary share-button"');
  });
});
