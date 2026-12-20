import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";
import { slugify as slug } from "@uichat-mira/folio";

describe("renderMarkdown heading ids", () => {
  it("uses the shared slug contract for rendered heading anchors", () => {
    const heading = "两税法 / Tang fiscal reset";
    const html = renderMarkdown(`## ${heading}`);

    expect(html).toContain(`id="${slug(heading)}"`);
    expect(html).toContain(`href="#${slug(heading)}"`);
  });
});

it("rebases only actual attributes and keeps offscreen images lazy", () => {
  const html = renderMarkdown([
    '![first](/a.webp) ![next](/b.webp)',
    '',
    '<video controls poster="/cover.webp"><source src="/film.mp4"></video>',
    '',
    'Inline `<a href="/code">`',
  ].join("\n"), "/tomz-io/");
  expect(html).toContain('src="/tomz-io/a.webp"');
  expect(html).toContain('poster="/tomz-io/cover.webp"');
  expect(html).toContain('src="/tomz-io/film.mp4"');
  expect(html.match(/loading="lazy"/g)).toHaveLength(1);
  expect(html).not.toContain("/tomz-io/code");
});
