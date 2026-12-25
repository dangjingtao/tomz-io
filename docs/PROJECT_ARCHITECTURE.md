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

Folio Vite 插件读取 Markdown 后，运行时数据主要经过：

~~~text
src/pages/**
  ↓
@uichat-mira/folio
  ↓
src/content/publication.ts
  ↓
site model / feature pages / bookshelf
  ↓
React 页面
~~~

适配层统一 route / root / directory、作者字段、Tag canonicalization、Book 归属、内容时间、headings 与 merged content。不要在不同页面组件重新发明一套内容解析逻辑。

发布构建与分支预览在 Folio Vite 插件序列化清单之前，使用现有公开出版物选择结果的 sourcePath 白名单（保留合并稿的所有公开片段）；仅公开文稿的时间索引进入客户端，完整 Git 时间缓存仍留在构建工作区。隐藏文稿及其期号子稿、隐藏书籍不会进入公开 JavaScript。本地开发服务保留实时文件变更读取，不是对外发布环境；public/ 内的静态资源仍会按原合同复制，未公开素材不应存放于此。

顶部公开导航由 `src/site.config.ts` 的 `siteNavigation` 提供单一真相源；运行时 Header、Folio 静态页面以及 Vite 生成的静态首页 / 书架都消费同一配置，不应再维护平行导航数组。

## 3. 六个内容根

### blogs

Tomz / Mira 的持续写作。Blog Group 是正文自身的一级内容性质。稳定 Group 与物理目录映射由 `site-policy.json` 管理。

### weekly

《见π》的出版空间。`/weekly` 是历期索引，单期索引与详情文章仍由 Markdown 驱动；静态 SEO 中详情按 Article 输出，并进入统一内容时间、RSS 与 sitemap 链路。

出版与阅读共用 Folio 0.6.0。历期页使用 `FolioEntryList` 的 `shelf` 样式，新刊封面与导读单独陈列。单期和文章共用博客的 `FolioArticleReader`、双端目录与静态渲染器。站点负责封面位置、栏目层级、署名和期内顺序。单期用 `renderFolioMarkdown` 生成目录正文，对屏幕外插图开启延迟加载并清理标题链接的无障碍名称。文章用 `FolioPageNav`，相邻期刊单独标为上一期、下一期。

期内顺序取自已发表索引中的本期链接。带链接的小标题优先于导读里的提前推荐。旧刊若仅有段内链接，按所在栏目定位。外站、博客和投稿链接原样保留，不参与期内翻页。封面与原稿独立图片相同时只前移该图一次，保留替代文字。日期取自统一发布时间，保留原有精度。

#### 核心页面的排版约定

| 元素 | 桌面 | 手机 |
| --- | --- | --- |
| 内容宽度 | 首页 930px、博客列表 960px、历期 1060px，均为最大宽度 | 左右各留至少 20px，往期双列，长题名自然换行 |
| 阅读列 | 长文最多 704px，单期采用最大 1230px 双栏，右侧为分组目录，封面和篇目图铺满左栏 | 目录在顶栏下折叠，与返回、分享同排，触摸区高度至少 44px |
| 标题与正文 | 宋体标题、无衬线正文。长文 18px、行高 2，单期导读 17px、行高 2 | 长文 17px、行高 1.95，导读 16px。博客居中起题，杂志左对齐 |
| 层级与交互 | 桌面单期用线分栏目，篇目用留白。历期相邻板块只保留一道分隔。陶土色标出期号、阅读入口和当前项，键盘焦点留轮廓 | 使用相同颜色变量。深色模式提高强调色亮度，减少动态效果时关闭封面浮动 |

字号与宽度的实际值由 `src/homepage.css`、`src/blog-list.css`、`src/features/blog/reading.css`、`src/weekly.css` 维护。杂志和博客共用全站在线字体。

### submissions

客座投稿单独拥有内容根：

~~~text
src/pages/submissions/<github-username>/
~~~

作者名录和投稿说明共用 `/authors`。旧投稿入口跳转到 `/authors#submit`。来稿不进入 Blog Group，作者页、投稿正文、署名与机器元数据都保留客座作者身份。

### projects

项目概览从原文提取 GitHub 链接。项目子目录的文章和 `src/content/project-links.json` 指向的博客共同组成手记，原文可返回所属项目。项目页作者归属以 `docs/AUTHORSHIP.md` 为准。

### books

书架是独立内容空间：

~~~text
src/pages/books/<book-id>/
├── _book.yml
└── *.md
~~~

`scripts/generate-library.mjs` 读取书目，`src/content/collections.ts` 将其与公开作品相连。默认按书内顺序阅读。可选的 `entries` 列出阅读顺序，允许直接引用博客原址或本书章节。书内翻页独立于博客前后篇。书籍缺席时，相关的星图证据也会隐去。

### works

画廊和作品页使用同一份正式版资源清单。封面与逐页原图链接随静态页面提供，打开阅读器时才加载翻页、缩放和续读交互。旧试读手记单独保留。连环画素材单独构建并发布至 R2。

### 作者、归档和思想星图

`src/content/library.ts` 按原始署名建立作者作品索引，客座作者沿用投稿页。年月采用上海日期，主题由 Folio 的 `buildFolioArticleArchiveIndex` 汇总。站内搜索只索引作品、书目介绍和关于页，排除重复列表。

`src/content/ideas.json` 保存两端原句、文本摘要值和关联类型。构建时核验来源与正文，撤下变更或缺失的证据。原文引用须有真实链接，推断单独标识。星图按当前作品展开直接关联，手机下方和桌面右侧显示同一问题及原句。换中心和对读沿用文章页星标、对读及主题锚点。没有后续直连时可以单独切换到同主题问题，不增加证据。地图短名和引用导读由 `src/features/library/idea-copy.ts` 提供，全文标题和原句仍取自出版索引与已核验证据。无脚本时按主题提供所有问题和静态原文链接。

`prepare:site` 在 Folio 校验后运行 `generate:library --infer`。星图复用首页的 OpenCode 配置、结构化输出适配器和隔离运行时，独立判断是否需要推理。`HOMEPAGE_AI_FORCE` 只影响首页。日常开发、测试和未配置密钥的预览只核验已提交或本地缓存的关联。

`scripts/ideas/publications.mjs` 从本次公开出版物提取证据，排除周刊目录和投稿者索引；主题标签复用站点的 canonicalization 后进入候选检索，标签变化不改变原文证据指纹。首次构建从全库挑选最多两对作品。此后只为新增或证据变化的作品各选至多两对，排除已有链接、已核验的关联及已否决的组合。没有变化和待处理项时不请求模型。每次构建最多并发两路，每路只提交一对作品，分别从发出推理请求起计时 300 秒。超出的候选留待后续构建。模型只收到标题和每篇至多四句原文，返回取舍、原句编号、主题、问题与理由。构建器从原文取句，校验作品、引文和固定链接后才发布推断。两路独立校验，按候选顺序写入同一份缓存。超时或校验失败的候选排到队尾，保留原有有效证据和另一路的采纳或否决结果。

生产工作流通过 Actions Cache 复用 `.mira-cache/ideas-build/state.json`，其中只有公开作品指纹、候选标记与采纳或否决结果。缓存失效后从仓库快照重新开始。构建不会回写 Git。若需长期保留新关联，在构建后运行 `pnpm run ideas:update dist <batch.json>` 检查审阅过的批次，显式加 `--apply` 才更新 `src/content/ideas.json`。独立的 `pnpm run ideas:index` 仍可更新本地检索索引；期号目录和其他非作品页面保留为公开记录，但不参与候选检索及词频统计。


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

运行时通过 `src/content/content-time.ts` 读取派生结果。

静态构建时，`folio-static.ts` 将同一套时间传给 Folio，直接生成可见 HTML / JSON-LD / sitemap 等静态输出。blogs、submissions 与 weekly 统一按文章元数据处理。

正式语义：

~~~text
publishedAt = publishedAt > date > Git fallback
modifiedAt  = 正文源最近一次真实 Git 修改
~~~

生产 CI 必须 checkout 完整历史；不得用文件 mtime 代替 Git。

## 5. 首页派生数据

### 5.1 近况与《见π》

首页在「最近写了」之后展示一则近况。由 `src/features/home/edition.ts` 按发布时间倒序查找 Tomz 署名首位的公开博客。优先使用封面，也支持正文 Markdown 图片（包括 SVG）。图片、日期、原文链接与两三句连续原话都来自同一篇文章。新文章没有合适的图文时，继续显示上一则。没有符合条件的文章时省略整段。

《见π》读取各期索引，以最新一期开头，按期号排列封面和主题。精选篇目仍可在各期内阅读。

全站通过 Google Fonts 加载在线字体。中文标题使用 Noto Serif SC，希腊字母 π 由 Noto Serif 补充。样式表或字体文件加载失败时，从 .cn 切换到 .com 一次，离线时使用系统字体。构建不扫描文稿收集字形，不裁剪或打包字体。

### 5.2 长期关注：home-focus

生成器：`scripts/generate-home-focus.mjs`

输出：`src/content/home-focus.generated.ts`

它从公开 blogs / projects / books 中收集证据，默认按周期刷新；`HOMEPAGE_AI_FORCE` 可以强制刷新。

Cloudflare Pages 构建先尝试读取当前生产站 `https://tomz.io/home-focus.json` 的版本化公开快照。该数据文件与首页在同次部署中发布，成功部署才成为后续构建的来源；预览或失败的构建不会成为正式输入。主动回滚生产部署时跟随回滚后的有效快照，不从缓存恢复较新的未采用内容。缺失、格式无效或网络不可用时保留仓库的有效种子（2026-12-22 已发布六问）；预览不需要模型密钥。保留原生成日期用于七天刷新阈值，生成失败时不改变已有问句。生产 workflow 不直接写回受保护的 main。

### 5.3 AI 协议

首页和星图生成器共用模型通道，均不直接维护 provider endpoint。首页单次推理限时 120 秒，星图每路限时 300 秒。站点不额外设置模型的输出 token 上限或思考强度。共享适配器为每次调用单独启动 `opencode serve --hostname=127.0.0.1 --port=0`，只对子进程设置运行配置和认证信息。各进程使用独立的内存数据库（`OPENCODE_DB=:memory:`），避免并发首次启动时争用 SQLite 建表。星图的增量缓存仍由站点在进程外保存。SDK 的 `createOpencodeClient` 连接实际分配的回环端口。调用结束或启动失败时，适配器等待自己启动的进程退出。子进程收到 SIGTERM 两秒后还未退出时，适配器用 SIGKILL 结束该进程。生产构建会安装与 Mira Organization AI Review 同版本的隔离 OpenCode runtime / SDK，由共享适配器 `scripts/homepage-ai-opencode.mjs` 创建 OpenCode session，并用 `provider + model` route 发起请求。

当前生产 route：

~~~text
provider = opencode-go
model    = deepseek-v4.1-flash
~~~

`home-focus` 通过 `@opencode-ai/sdk/v2` 的平铺参数合同创建 session / prompt，并使用 OpenCode 原生 `format: { type: "json_schema" }` structured output。OpenCode 负责把结构化结果写入 assistant message，生成器再执行站点业务校验、公开事实边界和 fallback；不恢复旧的 `<think>` 清洗、代码围栏剥离、平衡括号猜测等宽松解析，也不自行处理 provider-specific endpoint / session header。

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
→ generate:library --infer
→ generate:home-focus
→ tsc -b
~~~

Root production build：

~~~text
prepare:site
→ vite build
→ generate:rss → generate:book-catalog → generate:json-feed → generate:feed-discovery → generate:search
~~~

GitHub Pages build：

~~~text
prepare:site
→ vite build --mode github-pages
→ generate:rss → generate:book-catalog → generate:json-feed → generate:feed-discovery → generate:search
~~~

两种模式共享内容、静态 SEO 与 RSS 逻辑，主要差别是 base：

- Cloudflare / root：`/`
- GitHub Pages：`/tomz-io/`

## 7. 静态 SEO 与 RSS

主要入口：

~~~text
folio-static.ts
vite.config.ts
scripts/generate-search.mjs
scripts/generate-rss.mjs
scripts/verify-rss.mjs
~~~

公开页面构建时输出或校验静态正文 HTML、canonical、metadata、JSON-LD、Article / CollectionPage 语义、sitemap、lastmod、404 / noindex 行为与历史 URL redirect。

RSS 不维护第二套文章清单，而是从最终静态 HTML 中的 canonical 与 Article JSON-LD 派生 `dist/rss.xml`，并把 RSS alternate link 写回静态 HTML。这样 RSS、SEO 与实际公开正文共用同一事实源。

书籍原生内容、客座投稿与《见π》都必须进入同一套静态 SEO / 内容时间链，而不是只在客户端能打开。

《见π》期号索引的封面已经由本期 Markdown frontmatter `cover` 声明，并投影到最终静态页面的 Article JSON-LD `image`。JSON Feed 1.1 的期号条目应从**最终发布的 Article.image** 输出标准 `items[].image`，不得解析正文第一张图片或按期号猜路径；存在期号但未声明真实封面、或最终静态页面缺失有效封面时构建失败。普通文章不得被附加虚构的期号封面；媒体管线将本地图片改为 R2 URL 时，以最终静态产物为准。

静态 Open Graph / Twitter 分享图使用 Folio 的 route image：已有正文封面优先；没有封面时，`src/content/share-images.json` 记录经过编辑选择的原有配图（如《见π》015 的篇章题图），其他页面使用 `/brand/tomz-share.png` 的 1200 × 630 品牌分享图。此选择不改变文章封面、正文、Article.image、订阅输出或 Git 内容时间；不自动抓取任意首图。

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

普通文章阅读器保留第一张独立 Markdown 配图的原有加载行为，后续独立配图由浏览器按需加载。展示时仍使用 Folio 原生 Markdown 渲染与路径处理，不改稿件源文件、不覆盖作者明确编写的 HTML；期号目录沿用原有加载策略。此机制不推断未知图片尺寸或承诺离线保存所有媒体。

## 9. PWA

`vite-plugin-pwa` 提供 Web App Manifest、app icons、Service Worker、旧 cache 清理与更新可用事件。

`src/main.tsx` 注册 Service Worker；UI 监听 `mira:pwa-update-available` 提示用户刷新。

修改 PWA 时必须注意旧 HTML shell 引用已被清理的 hashed assets 这一类发布风险。

公开正文的首次阅读和站内 SPA 翻页均通过 Workbox 已有的 NetworkFirst 阅读缓存保留 HTML（最多 30 页、14 天）；不预缓存全站、不缓存带查询参数的页面，微信内嵌浏览器与禁用 PWA 的预览正常跳过。离线仅保证已成功缓存的正文可重开，不保证所有外部媒体资源可用。线上请求仍以真实响应为准。浏览器收到本站静态 404 或同站 410 时，仅清除当前作用域中该阅读地址的旧缓存（含末尾斜杠别名）；临时网关错误、非本站的 404 与网络故障不清除旧副本。尚未收到撤稿信号的离线设备无法获知撤稿。修改此机制后运行 `pnpm run check:offline`，再以 `EXPECTED_BASE=tomz-io` 检查 GitHub Pages 构建。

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
- 分支预览在媒体扫描前运行 `pnpm run external-books:production`，按 `external-books.production.json` 锁定的版本临时导入已发布的外部书籍及其提交历史。书稿副本仅保留在构建工作区。
- Preview 只做媒体扫描，不上传 R2，也不改写正文源文件；
- workflow concurrency 按分支隔离；一个分支的新提交只会取消该分支自己的旧 Preview 构建；
- 部署产物保留 `preview-source-sha.txt` / `preview-source-branch.txt`，workflow 会从 branch alias 实际回读 SHA，并验证 Cloudflare Preview 的 `X-Robots-Tag: noindex` 后才算成功。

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
- `src/content/home-focus.generated.ts`
- `src/content/library.generated.json` 和 `src/content/sky.generated.json`
- `.mira-cache/ideas-build/state.json`
- `.mira-cache/content-times.json`
- `.mira-cache/media-r2/**`
- `dist/**`

原则：修生成器，不要为了让结果“看起来对”长期手改派生文件。

## 13. 修改边界

涉及作者 / 署名、Tag canonicalization、内容时间、Book 定义、canonical / sitemap / JSON-LD、顶部导航、首页 AI source / link policy、媒体发布或 deployment base 时，不应只在单个 React 页面修补。

这些属于站点级合同，必须检查运行时、静态输出和生产链是否一致。
