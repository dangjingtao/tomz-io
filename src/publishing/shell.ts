import type { FolioConfig, FolioDoc } from "@uichat-mira/folio";
import { renderFolioStaticHeader, renderFolioStaticFooter } from "@uichat-mira/folio/vite";
import { publicationNavigation } from "./navigation";
import {
  siteName,
  siteAppearance,
  siteDescription,
  githubProfileUrl,
} from "../site.config";

export function wrapPage(body: string, pathname: string, base: string, docs: FolioDoc[]) {
  const config: FolioConfig = {
    title: siteName,
    appearance: siteAppearance,
    description: siteDescription,
    github: githubProfileUrl,
    navigation: publicationNavigation(docs),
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
