# Tomz.io 项目架构

> 本文描述当前代码已经存在的项目事实：内容如何进入站点、构建时发生什么、首页派生数据如何生成、静态 SEO / RSS 如何落地，以及生产如何发布。
>
> 作者 / 署名规则见 `docs/AUTHORSHIP.md`；Group / Tag / Book / URL / 内容时间语义见 `docs/CONTENT_ARCHITECTURE.md`；正文媒体发布细节见 `docs/MEDIA_PIPELINE.md`。

## 1. 产品边界

Tomz.io 是个人主站和长期出版空间，不是单一博客模板。

当前公开内容根：

~~~text
/blogs
/weekly
/submissions
/projects
/books
/works
~~~

首页 `/` 负责聚合近期状态、长期关注、最近写作与主要内容入口。

## 2. 内容入口与运行时数据流

本仓库原生源内容位于 `src/pages/`。外部项目 Book 是例外：其内容真相保留在项目仓库，tomz.io 只在 CI 工作区按精确 commit SHA 临时导入，导入结果不提交回本仓库。

Folio Vite 插件读取 Markdown 后，静态构建与开发服务器使用同一条出版链。

~~~text
src/pages/**
  ↓
@uichat-mira/folio
  ↓
src/content/publication.ts
  ↓
src/content/library.ts / bookshelf.ts
  ↓
src/publishing/routes.tsx → Folio staticRoutes → 每个地址的完整 HTML
~~~

适配层统一 route / root / directory、作者字段、Tag canonicalization、Book 归属、内容时间、headings 与 merged content。不要在不同页面组件重新发明一套内容解析逻辑。

顶部公开导航由 `src/site.config.ts` 的 `siteNavigation` 提供。`src/publishing/Site.tsx` 为所有页面渲染同一份导航。开发服务器通过 `virtual:folio/content` 读取内容，生产浏览器只加载交互增强，正文与导航不依赖脚本。

## 3. 六个内容根

### blogs

Tomz / Mira 的持续写作。Blog Group 是正文自身的一级内容性质。稳定 Group 与物理目录映射由 `site-policy.json` 管理。

### weekly

《见π》的出版空间。`/weekly` 是历期索引，单期索引与详情文章仍由 Markdown 驱动；静态 SEO 中详情按 Article 输出，并进入统一内容时间、RSS 与 sitemap 链路。

### submissions

客座投稿单独拥有内容根：

~~~text
src/pages/submissions/<github-username>/
~~~

它不是 Blog Group。作者页、投稿正文、署名与机器元数据都应保持客座作者身份。

### projects

公开项目记录。项目页作者归属以 `docs/AUTHORSHIP.md` 为准。

### books

书架是独立内容空间：

~~~text
src/pages/books/<book-id>/
├── _book.yml
└── *.md
~~~

`readBookManifests` 在构建期读取 YAML，`src/content/bookshelf.ts` 检查章节归属与目录顺序。新增公开书籍无需在 React 中维护书单。

### works

画廊保留独立的 `/works` 路由。连环画相关还有独立素材检查、构建与 R2 发布 pipeline；它与通用正文媒体链分开维护。

### External Book

长期研究 / 写作项目可以由独立仓库持有正文与出版合同：

~~~text
project repository @ exact SHA
├── publication.json
└── essays / source content
        ↓
scripts/import-external-book.mjs
        ↓
CI workspace: src/pages/books/<book-id>/**
        ↓
现有 Folio / Bookshelf / static SEO
~~~

边界：

- 项目仓库是正文、Book 元数据、条目关系与署名声明的单一真相源；
- tomz.io 不提交外部 Book 的 Markdown 副本；
- importer 不执行外部仓库代码，只读取 `publication.json` 和被声明的 Markdown；
- 外部来源必须固定到精确 commit SHA，不使用浮动 branch 作为实际构建输入；
- `external-books.production.json` 只保存生产渠道当前采用的外部仓库与精确 SHA，不复制正文；生产构建临时 clone 并导入这些版本；
- External Book Preview checkout 外部仓库完整 Git 历史；importer 只在 CI 工作区生成外部内容历史 sidecar，内容时间生成器据此计算 publishedAt / modifiedAt / sitemap lastmod，不把 tomz.io 临时导入提交冒充来源历史；
- 署名必须由项目仓库显式声明，tomz.io 不允许用默认作者推断补齐；
- Preview 输出通过 Cloudflare Pages Preview Deployment 发布；它不写入生产 `main`，也不再覆盖 `gh-pages`。

## 4. 内容时间

内容时间不是页面组件临时计算。

构建前：

~~~text
scripts/generate-content-times.mjs
  ↓
Git file history
  ↓
src/content/content-times.generated.ts
.mira-cache/content-times.json
~~~

构建时 `src/content/publication.ts` 把派生时间与 Folio 文稿合并。

`src/publishing/Reader.tsx` 直接输出可见时间。`routes.tsx` 使用同一数据生成 JSON-LD 和 sitemap lastmod。blogs、submissions 与 weekly 统一按文章元数据处理。

正式语义：

~~~text
publishedAt = publishedAt > date > Git fallback
modifiedAt  = 正文源最近一次真实 Git 修改
~~~

生产 CI 必须 checkout 完整历史；不得用文件 mtime 代替 Git。

## 5. 首页派生数据

首页有两类构建期快照。

### 5.1 最近状态：home-recent

生成器：`scripts/generate-home-recent.mjs`

输出：`src/content/home-recent.generated.ts`

输入包括本仓库近期公开 blogs / projects、配置的 GitHub 仓库近期 commits，以及程序明确注册的公开 source。

AI 只负责从输入事实中选 3 条并写短摘要。链接不是模型自由生成：模型返回 sourceId，程序再映射到允许的 href。

如果 AI 不可用：

- `home-recent` 的模型请求只尝试一次（包括禁用结构化输出重试），等待上限为 150 秒，不含启动、建会话与收尾；失败后根据当次公开 writing / projects / GitHub facts 生成确定性近期 fallback，避免后续生产发布把首页回滚到明显陈旧的已提交快照；
- Cloudflare Pages 未配置 AI 时（包括分支预览），也从当次公开事实生成确定性近期 fallback，不向预览分发模型凭据；首页把它标为「公开记录整理」。本地与普通 PR 构建仍优先保留已提交快照；
- 当前公开事实不足以组成近期 fallback 且没有可用快照时，才使用静态确定性 fallback；
- 不因为 AI 故障让首页构建失败或出现空块。

### 5.2 长期关注：home-focus

生成器：`scripts/generate-home-focus.mjs`

输出：`src/content/home-focus.generated.ts`

它从公开 blogs / projects / books 中收集证据，默认按周期刷新；`HOMEPAGE_AI_FORCE` 可以强制刷新。

生产构建可以直接使用本次成功生成的结果，但生产 workflow 不直接写回受保护的 main。仓库中的已提交快照继续作为稳定 fallback；如需持久化更新，必须走仓库允许的 PR / 合并流程。

### 5.3 AI 协议

首页生成器不直接维护 provider endpoint。生产构建会安装与 Mira Organization AI Review 同版本的隔离 OpenCode runtime / SDK，由共享适配器 `scripts/homepage-ai-opencode.mjs` 创建 OpenCode session，并用 `provider + model` route 发起请求。

当前生产 route：

~~~text
provider = opencode-go
model    = deepseek-v4.1-flash
~~~

`home-recent` 与 `home-focus` 都通过 `@opencode-ai/sdk/v2` 的平铺参数合同创建 session / prompt，并使用 OpenCode 原生 `format: { type: "json_schema" }` structured output。OpenCode 负责把结构化结果写入 assistant message，生成器再执行站点业务校验、公开事实边界和 fallback；不恢复旧的 `<think>` 清洗、代码围栏剥离、平衡括号猜测等宽松解析，也不自行处理 provider-specific endpoint / session header。

生产 workflow 将 OpenCode runtime 安装在 runner 临时目录，并通过 `OPENCODE_SDK_ENTRY` 把 `@opencode-ai/sdk/v2` entry 交给生成器；runtime 不进入网站应用依赖树。OpenCode 在本地启动受限 runtime server，provider adapter 自己解析上游 endpoint；旧的 `HOMEPAGE_AI_BASE_URL` 已退役，不再参与生产路由。

主要环境变量：

~~~text
HOMEPAGE_AI_PROVIDER
HOMEPAGE_AI_API_KEY
HOMEPAGE_AI_MODEL
OPENCODE_SDK_ENTRY
HOMEPAGE_AI_FORCE
HOMEPAGE_GITHUB_TOKEN
HOMEPAGE_GITHUB_REPOS
GITHUB_TOKEN
~~~

私人聊天、邮件、日历默认不属于生成输入。

## 6. 构建链

`package.json` 的 `prepare:site`：

~~~text
generate:content-times
→ verify:folio
→ generate:home-recent
→ generate:home-focus
→ tsc -b
~~~

Root production build：

~~~text
prepare:site
→ vite build
→ generate:rss
→ generate:book-catalog
→ generate:json-feed
→ generate:feed-discovery
→ generate:search
~~~

GitHub Pages build：

~~~text
prepare:site
→ vite build --mode github-pages
→ generate:rss
→ generate:book-catalog
→ generate:json-feed
→ generate:feed-discovery
→ generate:search
~~~

两种模式共享内容、静态 SEO 与 RSS 逻辑，主要差别是 base：

- Cloudflare / root：`/`
- GitHub Pages：`/tomz-io/`

## 7. 静态 SEO 与 RSS

主要入口：

~~~text
src/publishing/routes.tsx
vite.config.ts
scripts/feed-entries.mjs
scripts/generate-rss.mjs
scripts/generate-json-feed.mjs
scripts/verify-rss.mjs
scripts/verify-publication.mjs
~~~

公开页面构建时输出或校验静态正文 HTML、canonical、metadata、JSON-LD、Article / CollectionPage 语义、sitemap、lastmod、404 / noindex 行为与历史 URL redirect。

RSS 不维护第二套文章清单，而是从最终静态 HTML 中的 canonical 与 Article JSON-LD 派生 `dist/rss.xml`，并把 RSS alternate link 写回静态 HTML。这样 RSS、SEO 与实际公开正文共用同一事实源。

书籍原生内容、客座投稿与《见π》都进入同一条静态 SEO 与内容时间链。两种更新流使用共同的 `scripts/feed-entries.mjs`。博客、单篇、投稿使用摘要，期号按 Article.hasPart 的编排加入目录，原生章节补上书介和书页入口。博客逻辑收录保留原文地址。RSS 保持全部 Article，JSON Feed 按最近修改取 100 条。书架目录独立提供全量状态。

Folio 0.5 的图片类型和尺寸选项是站点级配置。`src/publishing/share.ts` 在 Folio 输出之后、PWA 生成版本之前读取各页真实 og:image，按 `src/publishing/images.ts` 的实测值附加类型和尺寸。新增远端分享图先按 [施工记录](folio/README.md) 补充图像实测。历史原稿及改动见 [URL 与 SEO 差异](folio/URL-SEO.md)。

`src/content/visibility.ts` 统一过滤未发行内容。搜索索引只处理正式输出的 sitemap 与规范页。Pagefind 按查询读取分片，主题索引使用 Folio 标签归档。`/archive/` 与 `/topics/` 使用普通链接和原生折叠区，关闭浏览器脚本仍能找到正文。

思想星图的离线索引只读取同一公开出版物，脚本在 `scripts/ideas/`。`src/content/ideas.json` 保存有双边原句和来源指纹的判断，`src/publishing/reading.ts` 在同一篇 Folio 渲染稿上核对证据，未导入或改动过的作品不沿用旧关系。`/ideas/` 的排布在构建时完成。该页提供静态引文、邻居和全景。维护方法和成本口径见[思想关联实验](folio/IDEAS.md)。

《见π》期号索引的封面已经由本期 Markdown frontmatter `cover` 声明，并投影到最终静态页面的 Article JSON-LD `image`。JSON Feed 1.1 的期号条目应从**最终发布的 Article.image** 输出标准 `items[].image`，不得解析正文第一张图片或按期号猜路径；存在期号但未声明真实封面、或最终静态页面缺失有效封面时构建失败。普通文章不得被附加虚构的期号封面；媒体管线将本地图片改为 R2 URL 时，以最终静态产物为准。

公开书架元数据订阅的只读 JSON 派生输出详见 [Book catalog subscription](BOOK_CATALOG_SUBSCRIPTION.md)。它从已有书架 CollectionPage / ItemList 静态输出生成，不复制原始书籍正文；现有 RSS 仍负责 Article 篇章更新。

## 8. 通用正文媒体与 R2

通用 Markdown 媒体链位于 `scripts/media-pipeline/`，详细合同见 `docs/MEDIA_PIPELINE.md`。

核心原则：

- GitHub 中 Markdown / 本地资源仍是内容事实源；
- `media:prepare` 扫描并优化可处理图片，生成内容哈希 manifest，不改源码；
- `media:publish` 只把缺失的内容寻址对象上传到 Cloudflare R2；
- `media:apply` 只在生产 CI 的临时工作区把引用改为 `https://assets.tomz.io/...`；
- PR / GitHub Pages 只测试和扫描，不上传 R2，也不改写源码；
- 相同最终字节共用同一个 SHA-256 key，不按 commit 复制整套媒体。

连环画仍使用 `scripts/comic-pipeline/` 的独立发行协议，不与通用正文媒体链混用。

## 9. PWA

`@uichat-mira/folio/pwa` 基于 `vite-plugin-pwa` 生成 manifest、Service Worker 与 `folio-version.json`。预缓存只包含入口、样式、图标及版本等必要资源，排除 HTML 与按需脚本。联网时导航由源站决定，保留真实重定向和 404。六个公开根目录的下级阅读页采用 Workbox NetworkFirst，浏览器断网时可尝试按原地址重开之前读取成功的页面。按部署 base 隔离，最多 30 项、14 天，带查询参数和认证头的请求除外。

`src/main.ts` 联网空闲时加载 `src/client/pwa.tsx`。`FolioPwaUpdatePrompt` 让读者选择更新时间。微信内和显式关闭 PWA 的构建清理本作用域的旧注册、预缓存及阅读缓存。新旧资产切换期间，按需模块不可用仍应保留静态阅读和普通链接。

发布前执行[断网重开、升级与恢复演练](folio/PRESERVATION.md)。该文也说明如何盘点外部媒体、从公开资料恢复历史以及保留静态存档。

## 10. 生产部署

生产入口：

~~~text
.github/workflows/deploy-cloudflare-pages.yml
~~~

触发：push to main 或 manual workflow dispatch。

主要步骤：

~~~text
checkout (fetch-depth: 0)
→ pnpm install --frozen-lockfile
→ external-books:production
→ media:prepare
→ media:publish -- --confirm
→ media:apply
→ pnpm run build
→ 确认 Cloudflare Pages 项目
→ wrangler pages deploy dist
→ 验证 tomz.io domain active
~~~

生产 workflow 对仓库内容保持只读，不直接提交或推送生成快照。外部 Book 与媒体 URL 的导入 / 替换都只发生在 CI 工作区。

外部 Book 的生产发布版本由 `external-books.production.json` 固定到精确 commit SHA。该文件是渠道部署锁，不是正文或出版合同的第二份真相；正文、Book 元数据和署名仍以外部项目仓库的 `publication.json` 与源 Markdown 为准。

生产项目名：`tomz-io`。GitHub Pages 不是当前生产宿主。

### 10.1 工作分支 Cloudflare Preview

内容施工分支直接作为 Preview 环境，不再经过共享 `gh-pages` 槽位。

当前入口：

~~~text
.github/workflows/deploy-cloudflare-preview.yml
~~~

触发范围：

~~~text
content/**
preview/**
~~~

每个工作分支 push 后，workflow 使用生产同一个 Cloudflare Pages 项目 `tomz-io`，但通过：

~~~text
wrangler pages deploy dist --project-name=tomz-io --branch=preview/<当前 Git 分支>
~~~

生成独立 Preview Deployment。

边界：

- `main` 仍是唯一生产分支，继续由 `.github/workflows/deploy-cloudflare-pages.yml` 发布到 `tomz.io`；Preview workflow 同时硬拒绝 `main`，并只使用 `preview/...` Cloudflare branch namespace；
- 每个非生产工作分支映射到 `preview/<Git 分支>` Cloudflare branch namespace，拥有自己的 Preview Deployment，不与其他分支共享可变部署槽；
- 同一分支的新提交只更新自己的 branch alias，并保留 Cloudflare 的 commit deployment；
- Preview 使用 root build（`/` base），运行环境更接近生产 Cloudflare Pages；
- Preview 继续执行 `prepare-pages-preview.mjs`，在静态 HTML 加入 `noindex,nofollow` 并阻止 robots 抓取；
- Cloudflare Pages Preview 还会默认附加 `X-Robots-Tag: noindex`；
- Preview 只做媒体扫描，不上传 R2，也不改写正文源文件；
- workflow concurrency 按分支隔离；一个分支的新提交只会取消该分支自己的旧 Preview 构建；
- 部署产物保留 `preview-source-sha.txt` / `preview-source-branch.txt`，workflow 会从 Wrangler 实际返回的本次固定预览地址回读 SHA，并验证 Cloudflare Preview 的 `X-Robots-Tag: noindex` 后才算成功。

`.github/workflows/pages-preview.yml` 不再发布 `gh-pages`。它只提供手工 GitHub Pages base / 静态输出兼容性验证；PR 的 `Verify Site` 仍会自动执行 GitHub Pages 构建与静态校验，防止 `/tomz-io/` 构建能力在后续修改中退化。

因此：

~~~text
GitHub Actions / GitHub Pages mode = 兼容性验证
Cloudflare Preview                 = 真人施工预览
Cloudflare Production              = 正式发布
~~~

### 10.2 External Book Cloudflare Preview

入口：

~~~text
.github/workflows/external-book-preview.yml
~~~

触发仍支持：

- `workflow_dispatch`：人工提供公开项目仓库与精确 SHA；
- `repository_dispatch: external-book-preview`：由项目仓库在晋级 preview 后通知。

工作流始终 checkout tomz.io `main` 作为受信任渲染器，再 checkout 外部项目的精确 SHA。导入只发生在 runner 工作区。

构建完成后：

- 使用 root production-shaped build；
- 执行静态页面存在性与 `noindex,nofollow` / robots 隔离检查；
- 以 `preview/external-book/<book-id>` 作为 Cloudflare Preview branch 发布到同一个 `tomz-io` Pages 项目；
- 真人验收优先使用 Wrangler 返回的**本次不可变 deployment URL**，不要把稳定 branch alias 当作内容已刷新的唯一证据；同一 alias 在已有浏览器 profile 中可能仍受旧 PWA Service Worker 控制；workflow 只能验证 alias 的网络源站已更新，不能检测客户端 Service Worker 是否仍在返回旧页面；
- 稳定 branch alias 继续保留为便捷入口与自动化定位，但 workflow 的部署后校验改为读取本次 immutable deployment，并同时检查外部 Book 的正文路由；
- 保留 `preview-source-sha.txt`、`preview-source-repository.txt`、`preview-renderer-sha.txt` 等来源证据，并在部署后回读校验；
- 不再覆盖 `gh-pages`，也不会与《见π》或其他施工分支互相取消 / 抢占预览。

## 11. PR 验证

PR 验证入口：

~~~text
.github/workflows/verify.yml
~~~

当前核心确定性校验 job：`reduction-and-build`，覆盖：

~~~text
unit tests
→ media pipeline unit tests
→ external book importer tests
→ production external book import
→ media production scan（不上传、不改源码）
→ Folio parse / route uniqueness
→ root build
→ root static output
→ GitHub Pages build
→ GitHub Pages static output
~~~

另有 Pages-like runtime smoke，验证构建产物在接近 GitHub Pages 的运行环境中可以正常工作。

PR 另有统一 AI Review Gate；其 provider / fallback 规则以当前 `.github` 配置与 workflow 为准，不在本文复制第二套运行合同。

## 12. 生成数据与事实源

人工事实源：

- `src/pages/**`（tomz.io 原生内容）
- 外部 Book：对应项目仓库的 `publication.json` + 被其引用的正文，按精确 SHA 读取；tomz.io 中的临时导入目录不是人工事实源
- `src/pages/books/*/_book.yml`
- `site-policy.json`
- `src/site.config.ts`
- 正式规则文档

构建派生：

- `src/content/content-times.generated.ts`
- `src/content/home-recent.generated.ts`
- `src/content/home-focus.generated.ts`
- `.mira-cache/content-times.json`
- `.mira-cache/media-r2/**`
- `dist/**`

原则：修生成器，不要为了让结果“看起来对”长期手改派生文件。

## 13. 修改边界

涉及作者 / 署名、Tag canonicalization、内容时间、Book 定义、canonical / sitemap / JSON-LD、顶部导航、首页 AI source / link policy、媒体发布或 deployment base 时，不应只在单个 React 页面修补。

这些属于站点级合同，必须检查运行时、静态输出和生产链是否一致。
