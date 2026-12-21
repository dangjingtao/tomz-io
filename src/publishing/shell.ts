import type { FolioConfig, FolioDoc } from "@uichat-mira/folio";
import { renderFolioStaticHeader, renderFolioStaticFooter } from "@uichat-mira/folio/vite";
import {
  siteNavigation,
  siteName,
  siteDescription,
  githubProfileUrl,
  blogDirectoryByGroup,
} from "../site.config";

export function wrapPage(body: string, pathname: string, base: string, docs: FolioDoc[]) {
  const counts = new Map<string, number>();
  for (const doc of docs) {
    if (
      doc.path.startsWith("/blogs/") &&
      doc.group &&
      doc.group !== "归档" &&
      doc.status !== "draft" &&
      !doc.data.draft
    )
      counts.set(doc.group, (counts.get(doc.group) ?? 0) + 1);
  }
  const groups = docs.length ? [...counts.keys()] : Object.keys(blogDirectoryByGroup);
  const blogs = [
    { label: "全部文章", href: "/blogs" },
    ...groups.map((label) => ({
      label,
      href: "/blogs?category=" + encodeURIComponent(label),
      description: counts.has(label) ? counts.get(label) + " 篇" : undefined,
    })),
    { label: "归档", href: "/blogs?category=" + encodeURIComponent("归档") },
  ];
  const about = [
    { label: "关于 Tomz", href: "/about" },
    { label: "投稿", href: "/submissions" },
    { label: "投稿人", href: "/submissions/contributors" },
  ];
  const config: FolioConfig = {
    title: siteName,
    description: siteDescription,
    github: githubProfileUrl,
    navigation: siteNavigation.map(({ key, label, path }) => ({
      label,
      href: path,
      activeMatch: key === "about" ? ["/submissions"] : undefined,
      children: key === "blogs" ? blogs : key === "about" ? about : undefined,
    })),
    footer: {
      brand: { name: "Tomz.io", logo: { src: "/brand/tomz-wordmark.png" } },
      legal: {
        copyright: `Copyright © 2026 ${siteName}`,
        links: [{ label: "Built with Folio", href: "https://github.com/uichat-mira/folio" }],
      },
    },
  };
  const header = renderFolioStaticHeader(
    { config, base },
    {
      pathname,
      brandHtml: `<img src="${base}brand/tomz-mark.png" alt="Tomz.io">`,
    },
  );
  return `${header}<div id="tomz-page">${body}</div>${renderFolioStaticFooter({ config, base })}`;
}
