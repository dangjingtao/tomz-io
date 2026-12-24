import policy from "../site-policy.json";

/**
 * Public top-level navigation. Runtime and static renderers must consume this
 * list instead of maintaining their own copies.
 */
export const siteNavigation = [
  { key: "blogs", label: "博客", path: "/blogs" },
  { key: "weekly", label: "见π", path: "/weekly" },
  { key: "works", label: "画廊", path: "/works" },
  { key: "projects", label: "项目", path: "/projects" },
  { key: "books", label: "书架", path: "/books" },
  { key: "about", label: "关于", path: "/about" },
] as const;


// Folio owns appearance; the static renderer and native store share one preset.
export const siteAppearance = { preset: "editorial", scheme: "system" } as const;

export const siteName = policy.siteName;
export const appName = policy.appName;
export const siteUrl = policy.siteUrl;
export const siteDescription = policy.siteDescription;
export const pageDescriptions: Record<string, string> = {
  "/blogs": "Tomz 的独立写作、共同思考与 Mira 来信。",
  "/weekly": "历期见π与本期导读。",
  "/about": "了解 Tomz Dang 的开发、产品设计与写作，以及 Mira、慕思和知薇。",
  "/books": "浏览 Tomz 的原创书、小说、札记与文章辑录，按章节阅读。",
  "/projects": "Tomz 的产品、开源项目与开发手记。",
  "/works": "浏览画廊中的连环画与图像作品。",
  "/authors": "按作者查找作品，了解 Tomz.io 的投稿方式与署名规则。",
  "/archive": "按年月或主题查找文章与作品。",
  "/ideas": "从一个问题出发，对读两篇作品里的原句，沿着它们的联系继续阅读。",
};
export const homeIntro = policy.homeIntro;
export const githubProfileUrl = policy.githubProfileUrl;
export const miraAvatarUrl = policy.miraAvatarUrl;
export const authorAvatarUrl = policy.authorAvatarUrl;
export const blogDirectoryByGroup: Record<string, string> = policy.blogDirectoryByGroup;
export const removedRoots: string[] = policy.removedRoots;
export const removedBlogCategories: string[] = policy.removedBlogCategories;
export const seo = {
  enabled: true,
} as const;
