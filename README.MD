# tomz-io

Tomz Dang 的个人主站，也是一个长期维护的个人出版空间。

生产站点：https://tomz.io

当前站点同时承载博客、《见π》周刊、客座投稿、项目记录、书架、画廊，以及首页的近期状态与长期关注主题。

## 技术栈

- Vite
- React 19
- TypeScript
- @uichat-mira/folio 0.5.0
- vite-plugin-pwa
- Cloudflare Pages

## 内容结构

正文统一从 src/pages/ 进入：

~~~text
src/pages/
├── blogs/        # Tomz / Mira 的博客内容
├── weekly/       # 《见π》周刊
├── submissions/  # 客座投稿与作者页
├── projects/     # 项目记录
├── books/        # 书架；每本书由 _book.yml 定义
└── works/        # 画廊
~~~

页面归属不能只看目录。作者、Group、Tag、Book、URL、canonical、SEO 和内容时间都有独立规则，见本文末尾的“正式规则”。

## 架构概览

~~~text
Markdown / _book.yml
        ↓
@uichat-mira/folio
        ↓
src/content/publication.ts
        ↓
src/content/library.ts → React 页面 → Folio 静态输出
        ↓
内容时间 / canonical / JSON-LD / sitemap / RSS
        ↓
dist/
        ↓
Cloudflare Pages → tomz.io
~~~

几个重要的站点级机制：

- **内容时间**：构建期从 Git 历史生成 publishedAt / modifiedAt 结果，不使用文件 mtime 冒充修改时间。
- **书架**：每本书使用 src/pages/books/<id>/_book.yml，书目与页面由数据驱动，不在 React 中维护固定书单。
- **首页 AI 摘要**：home-recent 与 home-focus 在构建期生成；AI 不可用时保留已提交快照或使用确定性 fallback，不能因为模型故障把首页构建打空。
- **静态 SEO / RSS**：公开正文同时生成静态 HTML、canonical、JSON-LD、sitemap 与 RSS；RSS 从最终 Article 输出派生，不维护第二套文章清单。
- **正文媒体**：生产构建会把通用正文媒体以内容哈希发布到 R2，并只在 CI 工作区替换为 `assets.tomz.io` 引用；Git 中的 Markdown 仍是正文事实源。
- **PWA**：站点带 manifest、Service Worker 与更新提示。
- **双构建目标**：生产是 Cloudflare Pages 根路径；GitHub Pages 模式保留用于兼容性 / 静态输出验证。

更完整的数据流和部署说明见 [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md)。

## 本地开发

仓库使用 pnpm lockfile。当前验证版本为 Node.js 22.24.0 与 pnpm 11.5.2。直接导入无运行时类型语法的 TS 文件需要 Node.js 22.18 或更高的 22.x。

~~~bash
pnpm install --frozen-lockfile
pnpm run dev
~~~

常用校验：

~~~bash
pnpm test
pnpm run verify:folio
pnpm run build
pnpm run verify:static-output
pnpm run check:reader
pnpm run build:github-pages
EXPECTED_BASE=tomz-io pnpm run verify:static-output
EXPECTED_BASE=tomz-io pnpm run check:reader
~~~

内容时间单独排查时，可以先生成索引；如果要运行完整 verifier，必须先有静态构建产物：

~~~bash
pnpm run generate:content-times
# 需要检查生成索引时，到这里即可

pnpm run build
pnpm run verify:content-times
~~~

`verify:content-times` 会读取 `dist/` 中的静态 HTML 与 `sitemap.xml`，因此它是 post-build 校验，不是仅生成时间索引后的独立检查。

媒体与连环画相关还有独立脚本，完整命令以 package.json 为准。

## 构建流程

pnpm run build 的核心顺序是：

~~~text
generate:content-times
→ verify:folio
→ generate:home-recent
→ generate:home-focus
→ tsc -b
→ vite build
→ generate:rss
→ generate:book-catalog
→ generate:json-feed
→ generate:feed-discovery
~~~

因此，构建不是单纯的前端 bundle。它同时承担内容校验、首页派生数据、内容时间、静态 SEO、RSS 与最终页面生成。

## 首页 AI 配置

首页生成脚本使用 OpenAI Chat Completions 兼容接口：

~~~text
{HOMEPAGE_AI_BASE_URL}/chat/completions
~~~

生产环境当前使用：

~~~text
HOMEPAGE_AI_BASE_URL
HOMEPAGE_AI_API_KEY
HOMEPAGE_AI_MODEL
HOMEPAGE_AI_FORCE
GITHUB_TOKEN
~~~

可选：

~~~text
HOMEPAGE_GITHUB_TOKEN
HOMEPAGE_GITHUB_REPOS
~~~

AI 输出只能总结脚本提供的公开事实。私聊、邮件、日历等私人来源不进入首页生成输入。

## 部署与验证

- main push 触发 .github/workflows/deploy-cloudflare-pages.yml。
- 生产构建使用完整 Git 历史，以保证内容时间推算一致。
- 生产部署先扫描正文媒体、上传缺失的内容寻址对象到 R2，再构建并通过 Wrangler 发布到 Cloudflare Pages 项目 tomz-io。
- PR 通过 .github/workflows/verify.yml 验证单测、媒体扫描、Folio、root build、GitHub Pages build 与静态输出。
- AI Review 由 `.github/workflows/ai-review-fallback.yml` 提供统一门禁：CodeRabbit 正常时采用兔子结论；兔子限流 / 不可用时自动复用已配置的 OpenAI-compatible 自定义模型。门禁实现从受信任的 base revision 执行，只读取 PR diff，不执行 PR 分支代码。
- 模型适配集中在 `.github/ai-review.config.json`。当前 MiniMax M3 preset 会设置 `temperature=1.0`、`top_p=0.95`、`thinking.type=disabled`，并额外清理遗留 `<think>` 块；可用 `AI_REVIEW_PROVIDER` 显式覆盖自动识别。
- GitHub Pages 不是当前生产宿主，主要保留为兼容和回归验证目标。

## 目录导览

~~~text
src/
├── main.ts                    # 页面交互与按需加载
├── publishing/                # 静态页面、路由与元数据
├── content/                   # 内容适配、书架、Tag、时间、首页派生数据
├── client/                    # 菜单、图解与 PWA
├── features/                  # 功能模块
├── pages/                     # Markdown / 内容事实源
└── site.config.ts             # 站点配置适配

scripts/
├── generate-content-times.mjs
├── generate-home-recent.mjs
├── generate-home-focus.mjs
├── generate-rss.mjs
├── generate-book-catalog.mjs
├── generate-json-feed.mjs
├── generate-feed-discovery.mjs
├── media-pipeline/
└── comic-pipeline/

src/publishing/routes.tsx             # Folio 静态页面 / SEO 输出
site-policy.json                # 站点身份与稳定策略
~~~

## 正式规则

修改内容、作者、书架、URL 或站点架构前，不要只参考 README。以下文件才是对应领域的正式规则：

1. [docs/AUTHORSHIP.md](docs/AUTHORSHIP.md) — 作者、共同署名、投稿作者与内容归属。
2. [docs/CONTENT_ARCHITECTURE.md](docs/CONTENT_ARCHITECTURE.md) — Group / Tag / Book、URL、canonical、内容时间与单一正文事实源。
3. [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md) — 当前代码、构建、首页派生数据、PWA 与部署架构。
4. [AGENTS.md](AGENTS.md) — AI Agent 在本仓库中的执行与验收规范。

书架的已落地模型和后续演进约束见 [docs/learning-space-plan.md](docs/learning-space-plan.md)。
