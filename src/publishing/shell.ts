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
  const columns: Record<string, { group: string; description: string }> = {
    开发者生活: { group: "独立写作", description: "做产品、写代码的日常" },
    共同思考: { group: "对话与书信", description: "Tomz 与 Mira 的讨论" },
    "Mira 来信": { group: "对话与书信", description: "Mira 的独立随笔" },
  };
  const blogs = groups.map((label) => {
    const column = columns[label];
    const count = counts.get(label);
    return {
      label,
      href: "/blogs?category=" + encodeURIComponent(label),
      group: column?.group ?? "独立写作",
      description: [column?.description, count && count + " 篇"].filter(Boolean).join(" · "),
    };
  });
  const about = [
    { label: "作者名录", href: "/authors", group: "作者", description: "按署名查找作品" },
    {
      label: "客座作者",
      href: "/submissions/contributors",
      group: "作者",
      description: "作者介绍与已发表的文章",
    },
    { label: "投稿", href: "/submissions", group: "参与", description: "投稿方式、署名与编辑规则" },
  ];
  const menus = {
    blogs: {
      panel: {
        eyebrow: "BLOG GARDEN",
        title: "文章归档",
        overviewLabel: "文章归档",
        description: "关于产品、工程，以及人与 AI 的一些记录。",
      },
      activeMatch: ["/ideas", "/archive"],
      children: blogs,
    },
    about: {
      panel: {
        eyebrow: "ABOUT",
        title: "关于 Tomz.io",
        overviewLabel: "关于 Tomz.io",
        description: "认识 Tomz、Mira 与知薇。",
      },
      activeMatch: ["/submissions", "/authors"],
      children: about,
    },
  };
  const config: FolioConfig = {
    title: siteName,
    description: siteDescription,
    github: githubProfileUrl,
    navigation: siteNavigation.map(({ key, label, path }) => ({
      label,
      href: path,
      ...(key === "blogs" || key === "about" ? menus[key] : {}),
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
