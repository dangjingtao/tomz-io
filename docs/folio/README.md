# Folio 数字图书馆施工记录

[18 张任务卡的施工状态、复验命令与 DSH 清单](ACCEPTANCE.md)

工作分支为 `preview/folio-library`。本文记录分支实验与验收证据。Mira 工程终审、桌面 DSH 视觉总验收、Tomz 发布决定均待办。未更改生产流程或关闭任务卡。

## 第一阶段 · 环境与出版基线（#232、#233）

Tomz 最新决定将 #232 改为使用 Default environment，取消发布专用环境的前置要求。不发布环境配置。仓库在独立目录通过正常 GitHub HTTPS 单分支非浅克隆，初始 HEAD 与远端同时为 `d6be47886ed809118f1711f6af49ddd2a6524756`，可达历史 794 次提交。GitHub 显式返回 push 权限，`git push --dry-run origin HEAD:refs/heads/preview/folio-library` 返回 Everything up-to-date。无空提交、额外账号、生产密钥或权限变更。

- 会话由运行时明确标记为 Persistent。当前任务未切换模型或模式。环境状态不提供可选模型清单，未测试其他模型或无限时运行能力。
- Node 22.24.0、pnpm 11.5.2、Git 2.56.1、Chromium 156.0.8078.79。Playwright 通过浏览器内按钮点击与 DOM 回读。冻结安装通过，`pnpm test` 通过 61 + 18 项。npm、GitHub、Pages Preview 可以访问。无首页 AI 凭据，普通构建使用已提交快照。
- 普通和含外部书的两套目录都用同一分支同一 SHA，分别执行根与子路径构建和静态验证，四组均通过。`external-books.production.json` 指向 `dangjingtao/qishu@d0990fa97b917d9adc9392ee1cc270d0e72b4672`，在单独构建目录按原合同临时导入。无上传，无外部原稿入库。

| 实测口径（两种 base 各自验证） | 普通预览 | 导入外部书 |
| --- | ---: | ---: |
| sitemap 地址 | 258 | 262 |
| 正文指纹 | 246 | 249 |
| 301 规则 | 138 | 138 |
| RSS | 240 | 243 |
| JSON Feed / 发现资源 | 100 / 3 | 100 / 3 |
| 书 / 条目 | 5 / 68 | 6 / 71 |

[基线](baseline.json) 以 sitemap 原路径为键。`columns` 列出完整 canonical、结构化类型、标题、作者顺序、发布精度、修改时间、lastmod、正文与描述的 SHA-256、分享图和索引信号。正文剔除模板导航和签名后按可见文本折叠空白。原始正文另以 Git 版本核对。两种 base 分别严格断言 canonical，去除 `/tomz-io` 前缀后逐行相等才共享一份记录。404 单列。[外部书增量](external.json) 只追加有差异的四行和各自订阅指纹。可控反例成功定位缺失的 `/blogs/` 和署名交换的 `/weekly/001/`。

复现时在基线提交的独立、完整历史目录运行以下命令。含外部书的目录在构建前加跑 `pnpm run external-books:production`。将下列双路径输出留在工作树之外。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm run build && pnpm run verify:static-output && node scripts/verify-root-static.mjs
cp -a dist ../root
pnpm run build:github-pages && EXPECTED_BASE=tomz-io pnpm run verify:static-output
cp -a dist ../pages
```

从本分支运行独立产物比对器。`--sha` 填入实际构建版本，含外部书另加 `--external docs/folio/external.json`。差异写在输出文件旁的 `.diff.json`，不能以重新生成基线消除差异。

```sh
node scripts/audit-publication.mjs --root ../root --pages ../pages --sha "$(git rev-parse HEAD)" \
  --output ../comparison.json --compare docs/folio/baseline.json --test \
  --restorations docs/folio/restored-headings.json
CHROMIUM=/usr/bin/chromium node scripts/measure-reader.mjs ../root
```

冷启动口径为 1440 × 900、独立浏览器上下文、关闭 SW、外部请求计数后拦截、同源按 URL 去重并按本地字节统计。基线首页 16 个本地请求，《物质为什么会醒来》18 本地 + 4 外部，014 期 20 本地 + 57 外部。三者 JS 均为 4,188,958 B（gzip 1,522,027 B），CSS 177,614 B（gzip 43,392 B）。014 实际 WebP 被统一标为 PNG 420 × 420。

预览流程修正单独提交 `194bfed`。旧日志中 Wrangler 将分支别名截为 `preview-preview-folio-librar`。现在从部署输出提取固定域名，缺失则失败。用实际输出、仅别名、错误项目三组样本验证了提取逻辑。[该次 CI](https://github.com/dangjingtao/tomz-io/actions/runs/50632947989) 成功，固定站点 `c5a9514f.tomz-io.pages.dev` 实际 GET 回读该 SHA、分支名、响应头与 HTML noindex、robots 禁爬。此处仅证明预览链路。

## 第二阶段 · 内容入口（#234）

npm 正式版 `@uichat-mira/folio@0.5.0` 与 `vite-plugin-pwa@2.0.0` 冻结安装通过。迁移插件、虚拟模块、公开类型、`parseFolioDoc`、`extractHeadings` 与 `renderFolioMarkdown`。抽出 `publicDocuments` 汇总栏目、作者、别名、Git 时间、外部历史和合并文档。删除平行的 marked 渲染器和 slug 规则。246 份原稿、246 个唯一源路由，单测 65 + 18 通过。另用指定反例实测双路径比对器能拒绝根路径冒充子路径。

两篇开发者生活旧文 `electricity-and-token-wont-wait`、`hidden-in-unfinished-things` 的 writingMode 标记协作，但 author 和 writtenBy 一致指向 Tomz。按 AUTHORSHIP 优先级归一对外显示，不改动原稿。保留审核关系，禁止未知作者降级成 Tomz。

`verify:mira-docs` 只作既有 PR workflow 的命令转发，实际只执行 `verify:folio`。按本次仅修改分支预览流程的边界，等该 PR workflow 允许更名后即能删掉命令转发。旧包和虚拟模块均已解除。下一步清理静态模板的重复归属判断、时间后处理与两套页面输出。

## 第三阶段 · 静态出版与排版（#235、#236）

Folio 的 `staticRoutes` 负责逐页输出，开发环境用 `virtual:folio/content` 调用同一套 React 视图。每个地址的 HTML 含完整正文、署名、日期、目录和上下篇。共享页面在 `src/publishing/`，配色、字阶、键盘焦点与阅读行宽在 `src/styles.css`、`src/markdown.css`。浏览器只增强菜单、主题、分享等交互。图解和画册阅读器按需加载。删除了旧 SPA、整站内容 bundle、二次写入 Git 时间的脚本和退役样式。清退 Tailwind、Three.js 等不再使用的直接依赖。

- 双路径独立构建和静态校验通过。各有 259 个 sitemap 地址、246 篇正文、138 条重定向。新增搜索入口，旧 URL、canonical、署名顺序、发布时间与精度、修改时间零丢失。lastmod 转 UTC 的 246 处均对比到同一时刻。240 条 RSS、100 条 JSON Feed、5 本书与 68 个原生章节、3 个订阅资源通过合同检查。第三阶段先给出可用的标题和作者检索，全文索引见 #244。
- 代码围栏由 Folio 增加了语言标题。指纹仅排除生成的代码标题，不排除代码块。对旧构建复算，原基线不变。唯一区别在 `/books/agent/reflection-is-calibration-not-self-doubt/`。旧静态页丢掉了原稿第 196、482、549、673 行的大标题。新版按书籍阅读规则恢复为 H2。比对器保留差异，要求前后两份精确指纹、四行原稿和两套 HTML 的四个 H2 全部匹配，移除这四个标题后的指纹还必须等于原基线。没有改稿。
- 旧 UI 的源码字符串测试随旧模板退出。新检查直接读取每篇构建结果的正文、唯一标题、作者次序、JSON-LD、时间、导航、canonical。此阶段单测 26 + 18。开发服务器实测首页、文章、014、关于页面及未知地址的 404 内容。
- 两种 base 分别运行 `node scripts/check-reader.mjs <dist>`。子路径前置 `EXPECTED_BASE=tomz-io`。Chromium 156 在 390、768、1440 像素逐一验证 7 个代表入口，含中英长标题、代码、无图、共同署名、深色模式跨页保持、键盘跳转、菜单退出、无横向溢出。脚本禁用后仍能从首页到博客、正文、目录锚点，并从真实 404 返回首页。该测试不代替 DSH。
- `node scripts/check-pwa.mjs <上一版 dist> <新版 dist>` 在同一作用域切换两套实际构建，校验阅读不中断、新版本生效、旧 HTML 缓存清理和导航回源。旧 SPA 已发布的客户端使用 autoUpdate，无法显示等待提示。升级时需要关闭同域所有旧标签后重开。Folio 版本间由读者确认更新，两种 base 都要求切换到新版本号。本站不承诺所有文章可离线缓存。
- 这一阶段去掉了对所有分享图硬填 PNG 420 × 420 的旧逻辑。图像探测、出版物摘要及最终 SEO 差异集中在 #245 核验。

## 第四阶段 · 扉页、古树与《见π》入口（#237、#238）

扉页使用本次原生图像工具创作的透明底古树线描。原图为 1536 × 1024，部署文件为 [ancient-tree.webp](../../public/brand/ancient-tree.webp)，保留相同分辨率和透明通道，337,794 字节。六条细线直接对准原画星点。靠近时只显出邻近的连接，离开退去。触摸或 Enter 可保留全部连线，再按一次或 Escape 清除。脚本关闭仍有原画、文字与真实文章。星图入口留在右下方空白处，等 #247 路由可用后再接入。

> 当技术替我们做得越来越多，人会更自由吗？我一边创造，一边写下答案。

这段文字仅为 Tomz 待确认的预览候选。首页第一屏保持安静，正文是最新 7 篇博客加其余各栏目最近一篇，仍按发布时刻排序。当前共 8 篇，包括 Mira 的《不做更高效的家奴》与共同署名的《AI帮你买东西》。全部文章仍可进入博客按时间阅读。近况、长期关注改放在页尾的两个原生折叠区，保留来源和生成日期。没有配置模型时，Cloudflare 预览显示公开记录整理，本地沿用仓库快照。

最新期取已发布目录中的最大期号。当前为 014《何以为贵》，封面实际 GET 200，WebP 1086 × 1448。主文选读按期刊原始编排取不同小节各第一篇，不足三篇再依目录补齐，署名分别取自原文。三处链接包括《清晨的塞纳河》《给 AI 一千美元：创业的最后一道门槛》和《选语言不是选信仰：Zig、C、Rust 与 Go 的工程边界》。

运行 `node scripts/check-home.mjs <dist>`，子路径设置 `EXPECTED_BASE=tomz-io`。检查 390、768、1440 三种宽度的宣言与画面边界、无裁切、减弱动效、邻近与离开、触摸、键盘、选读和折叠交互，并比较无脚本状态下的文章顺序。此阶段单测 30 + 18。

## 第五阶段 · 从文章、目录到书架（#239–241）

- 博客按 Git 时间与原稿声明的精度排序，只列 49 篇博客。栏目选择保留在 URL。正文顶部、落款和 JSON-LD 用同一次署名解析。文末使用 Folio 的主题索引，避开上下篇，优先少见的共同标签，最多两篇，明示理由。46 篇能找到同题写作。只有同作者、同栏目的记录时，按此事实列一篇。没有证据便留空。
- 《见π》从 001 至 014，共 103 篇独立单篇。目录依原稿的分节和第一次出现的链接排序，去掉重复阅读按钮，保留原稿中的外部链接和其他引用。001 有 3 篇，014 有 27 篇。漏掉本站单篇会在构建时报出具体期和路径。单篇可直接回到展开的本期目录。JS 关闭时仍可开合。
- [OPC 探索](../../src/pages/books/opc/_book.yml) 按作者原有的五篇编号编排。原生图像工具创作的[书封](../../public/books/covers/opc.webp)采用一人工作室、窗外厂房与远山的版画构图，部署为 720 × 960 WebP。`entries` 是有序的原始文章路径，也可与本书原生章节混排。缺项、重复或跨书错误会注明书目和条目序号。书目页和目录订阅指回博客，不生成新正文。
- 两套路径各 260 个 sitemap 地址，246 篇正文，6 本书、73 个收录关系。另用独立完整 Git 目录运行 `pnpm run external-books:production`，逐项核对 `.mira-cache/external-content-history.json` 的来源与精确 SHA。《气数》三篇均来自 `dangjingtao/qishu@d0990fa97b917d9adc9392ee1cc270d0e72b4672`。外部书组合为 264 个地址、249 篇正文、7 本书、76 个收录关系，未把副本带入本站。两套组合均保留 138 条跳转，无旧 URL、作者或时间丢失。
- `node scripts/check-library.mjs <dist>` 在 390px 触摸环境测试分类、复制链接、Web Share 调用分支（模拟接收端）、杂志封面与目录、知薇单篇、第一和末篇到达、书籍原始地址、往返阅读。禁用脚本后在 768px 再测。导入外部书时自动核验《气数》。`EXPECTED_BASE=tomz-io` 切换子路径。此次 `pnpm run test` 为 32 + 18 项。
- 实测懒加载封面未到达前，旧期号的链接可能为零高度。现在用实测宽高预留位置。构建期 Sharp 直接读本地文件及暂存的 R2 对象，无网络依赖。远程分享图用 `node scripts/inspect-remote-images.mjs <根路径产物> [含外部书的根路径产物]` 增量读取公开图片，仅保存格式、宽高。这一阶段共 18 张，含 014 的 WebP 1086 × 1448。后续正文图片尺寸及复测方法见[恢复说明](PRESERVATION.md)。
- 历史风险在 `/blog-assets/cats-and-dogs-doing-ai/chat-selfmock.webp`。线上与仓库为同一份 10,640 字节的文件，RIFF 声明 13,350 字节。Chromium 156 能解码为 560 × 486，Sharp 拒绝解析。此前的 SVG 内嵌文件也不完整，未重画、补字节或替换脱敏原件。保留替代文字与明确的构建警告，跨浏览器完整性需用可核实的原始脱敏图复核。

## 第六阶段 · 项目、画廊与作者（#242、#243）

四个项目仍由 `projects/<id>/index.md` 自动发现，项目与原生手记均为 Tomz 署名。项目的 GitHub 入口来自原文。[补充链接](../../src/content/project-links.json)只记录已核验的官网和相关博客，双向展示而不改历史文章。缺失或重复引用会报错。实际访问了 [Mira](https://mira.tomz.io/)、[Mira Mobile](https://mira.tomz.io/mira/mobile/)、[UIChat](https://uichat.tomz.io/) 以及四个原稿仓库入口，均返回 200（含跟随重定向）。[ComDesign](https://github.com/dangjingtao/com-design) 使用原项目仓库及本站手记，没有臆造独立官网。

画廊沿用 `/works/yuguang-vol-1` 和独立媒体链。将过往手录的 960px 地址替换为[已发布清单](../../src/features/works/published-manifest.json)，与[线上 manifest](https://assets.tomz.io/mira/comics/yuguang-vol-1/current/manifest.json)逐项相符。版本 `upper-final-2026-08-03`，正式版 32 页完整，保留“实验版手记”中的缺页记录。未上传图片或改动发布流程。取公开的 manifest、report 和所列的 100 份派生图共 15,054,802 图片字节到独立临时目录。`pnpm run comic:verify <媒体目录>` 核对大小、SHA-256、宽高及清单。`COMIC_BUILD=<媒体目录> node scripts/check-gallery.mjs <dist>` 复用该校验，把相同的已验证字节送给浏览器。省略环境变量另测媒体不可用时的错误提示和本地缩略图。打开阅读器之前只加载封面，打开时仅请求当页。测试键盘、滑动、横屏尺寸变化、放大拖动、目录跳到 22、末页 32、退出恢复焦点、续读和无脚本原图直链。横屏锁定依赖设备能力，仍需实机复核。

页尾进入 `/authors`。站内作者页使用 ProfilePage 与 Person。客座作者 t-zt 的原页 `/submissions/t-zt` 与来稿路径继续有效。所有正文的可见署名、落款链接、Article/TechArticle 的 Person.name、Person.url 与来源署名有序比对。`node scripts/check-authors.mjs <dist>` 关闭脚本，逐个比对目录与全站署名反查所得作品集合。当前常规构建为 Tomz 155、Mira 186、知薇 23、Simon Willison 1、t-zt 3，共同作品计入每位作者。投稿说明、客座名录及个人简介不计入作品数。只参与审核的人不会被加入署名。各画像实际 URL 访问正常，远端不可用时保留首字母与全名。此阶段单测 34 + 18。

## 第七阶段 · 搜索与浏览（#244）

公开范围先于首页事实采集、合篇、书架与搜索。`src/content/visibility.ts` 排除草稿、删除项、未发行期号的单篇、未上架书目的原生章节。缺期号、合篇缺主篇或多主篇会报告来源。三个静态验证入口和两份首页衍生数据复用该规则。时间归档按原始发表时间、东八区自然月分组。普通构建共 243 篇作品，投稿说明、名录与客座介绍保留可检索性。主题使用 Folio 的文章档案，归并「智能体 / Agent」「多智能体 / Multi-Agent」，得到 358 个主题，无标签的作品仍在年月和全文索引中。

[Pagefind 1.6.0](https://pagefind.app/docs/api/) 在构建末尾按 sitemap 的最终 canonical 索引正文、书目简介、作者介绍和关于，共 257 个页面。目录导航、页脚与推荐链接不参与检索。构建产物为 344 个文件、4,397,287 字节，分片按查询加载，不预缓存。开发站首次搜索按需在内存建索引，改动来源后重建。使用连续词的短语命中约束默认前缀回退，按标题、署名、正文权重保留相关性排序。搜索不向第三方提供查询。网址包含 `?q=` 用于分享和刷新。

根路径本机 Chromium 单轮，从按下 Enter 到首组结果可用，统计包括 worker 在内请求对应的磁盘文件大小，未计传输压缩。此处为本地测量，公网延迟取决于设备和线路。

| 顺序 | 查询 | 命中 | 毫秒 | 请求 | 新读取字节 |
|---|---|---:|---:|---:|---:|
| 首查 | 高德纳 | 2 | 199 | 8 | 179,161 |
| 复用引擎 | Tool Calling | 5 | 121 | 7 | 118,516 |
| 复用引擎 | 一人公司 | 5 | 104 | 7 | 113,203 |
| 复用引擎 | 多智能体 | 7 | 144 | 8 | 124,003 |

`node scripts/check-search.mjs <dist>` 实测 Ctrl+K、中文合成输入、方向键、Esc、切换关键词、别名标签、两组空结果、更多、移动触屏、刷新直达、索引不可用、无脚本年月与主题进原文。子路径加 `EXPECTED_BASE=tomz-io`。用真实作者页和文章署名作检索元数据。`/books/agent/when-agents-have-social-problems` 的正文没有「多智能体」，仅标签为 Multi-Agent，仍命中。开发服务器实测 `/search/?q=高德纳` → 单篇 → 计算机史主题，展开两篇。单测 35 + 19 项，包含在独立目录删文重建分片及重复 canonical 拒绝用例。

双路径构建及上述浏览器测试均通过。267 个 sitemap 地址、246 篇正文、138 条历史跳转。与基线相比增 9 个地址、丢失 0。正文及作者验证维持此前修复说明。另在普通构建中扫描 16,353 条相对链接，片段错误 0，发现《见π》003 对《气数》书页及首篇的两条链接需要在未导入外部书时指向线上原文。已核实两条线上 canonical 均为 200，纳入 #245。

## 第八阶段 · 订阅和 SEO（#245）

[逐项变化、订阅规则、分享图尺寸、双路径与外部书核对](URL-SEO.md)。代码 `e35d31d`。独立校验以最终 HTML、RSS、JSON、sitemap 为准，验证摘要、整期目录、书介、原址和锚点。单测 35 + 21 项，含目录缺项、错序、重复、无效封面以及禁止把正文写入章节订阅的反例。普通版本与导入外部书的双路径均通过。第三方社交客户端的最终分享卡片不在命令行证据范围内。

上一阶段 [Cloudflare 预览](https://0932a837.tomz-io.pages.dev/search/) 已回读 `69abb6282df35804df08ecae8add30cab5aa2caf`、工作分支、noindex 和 robots 禁爬，Chrome 通过“高德纳 → 单篇 → 计算机史”。云环境对站点使用代理证书，浏览器临时测试上下文单独放行证书验证，自身无登录状态，命令行以系统信任链复查响应。

## 第九阶段 · 公开原文关联实验（#246）

在星图页面施工前，用第八阶段的完整出版物完成[关联实验](IDEAS.md)。固定样本、原话、反例、可复现脚本、撤下与恢复演练以及 3,000 篇容量读数已记录。两种路径与两套书目共四组测试。重复运行的增量为零，未判队列未丢失。TypeScript 和 39 + 21 项测试通过。

决定只展示核对过双边依据的联系，区分原文明示和 AI 推断。创作、自由、时间、记忆和判断是读图线索，不写回文章主题或作者资料。尚未独立测量外部模型账单和批量在线耗时，未使用付费调用。

## 第十阶段 · 思想星图与并读（#247）

[前置实验与维护说明](IDEAS.md) 先在 `941df8e38e0d897625e5978481bef2b5993d1fed` 独立交付。该次 Cloudflare 预览 [c101c6f3](https://c101c6f3.tomz-io.pages.dev/) 回读 200、SHA、noindex 均相符，所指为实验提交，还没有星图页面。

- `/ideas/` 提供全景、按问题并读、作品邻居和独立篇目。首页古树、页脚、搜索与归档都有入口。文章只展示自身相关的线索，明示引用方向与 AI 推断。站点不把关系摘要当作正文参与搜索或订阅。
- `scripts/ideas/verify.mjs` 并入最终静态检查，逐一对照原句、两侧地址、引用类型、互相可达性、独立作品集合以及每篇文章实际指向的作品。普通构建 268 个 URL，17,955 个站内链接，50 条关系。导入固定《气数》后为 272 个 URL，18,300 个站内链接，54 条关系。
- `node scripts/check-ideas.mjs <dist>` 验证宽度 320、375、430、740、768、1024、1440，深色触屏、键盘方向键、集中区域、旧片段、回退、孤立篇目、关闭 JS 和两种站点路径。初测极窄屏上有两颗星中心距不足 24px，调整后普通书目最小值 27.72px，完整书目 26.32px，按钮直径至少 24px。正文页网络记录没有星图 CSS、交互代码或原始数据文件。
- 普通版星图 HTML 199,798 B（gzip 41,526 B），专属样式 7,213 B，增强 JS 1,679 B。3,000 个测试节点和 24,000 条合成关系构成的稠密输入只花 107 ms 建局部索引和两幅有显示上限的布局。该单次读数不含所有关系的 HTML 渲染和浏览器绘制，不能外推页面加载时间。TypeScript 与单测 45 + 21 通过。

## 第十一阶段 · 长期保存、性能和无障碍（#248）

[保全清单与复现实验](PRESERVATION.md)涵盖独立阅读、原始历史和外部书恢复、媒体依赖、PWA、首屏体积、缩放与无障碍。代码 `fd616be`、`74d078a`、`6eca88e`，关闭预览 PWA 的补充清理 `0e48b55`。

- Node 22.24.0、pnpm 11.5.2，全新单分支完整副本，离线锁定安装，46 项站点测试及 21 项发布链测试通过。分别验证普通与含锁定外部书的根、子路径构建，均通过静态、链接和基线比对。删除单页与倒置合署的反例均能检出。无网络演练禁用可选动态、模型与包更新检查。Node 中观察到的外连尝试为 0，普通版与常规构建逐文件相同。静态归档在空目录解压后，从本地 HTTP 再读到正文和星图。
- 另用临时副本执行真实导入和本地媒体映射，14 个内容寻址对象、20 处替换，静态校验覆盖 272 个 URL、18,301 条站内链接、54 条关联及三类订阅。没有上传媒体。`VITE_DISABLE_PWA=1` 的独立构建也通过静态校验和无脚本路径。对旧 SPA 和后续 Folio 两种来源分别实测根与子路径的更新。使用现有 Pages Runtime 脚本验证预览禁爬、无斜杠地址、外部书与缺页。
- 清理期刊旧目录组装、重复书籍标题提取、未使用的复制文案和导出。目录测试直接使用实际出版逻辑和 Folio 目录。`pnpm exec tsc --noEmit --noUnusedLocals --noUnusedParameters` 通过。保留真实读者需要的 301、历史项目名称及 PR 命令转发。`react-router-dom` 为 Folio 的对等依赖。生产 workflow、原有文章和两份首页快照均无改动。
- 上一阶段[星图预览](https://ddc3d6fb.tomz-io.pages.dev/ideas/#read-byline)的部署回读为 `815c901e9d8e303a9f8a0954810336bfee1bdf8c`，已确认 noindex 和从星图到原始段落。最终联合验收应使用后续固定部署。


## 第十二阶段 · 联合验收准备（#249）

工程提交 `2f1f3ce` 更新依赖，`a79406b` 让页面内可在本版阅读的链接直接进入规范路径，`441991b` 修正 Pages 规则次序并补齐四个历史入口。旧预览 37 条配置存在却返回 404 的规则，在[本阶段工程预览](https://6174bcf4.tomz-io.pages.dev/)已恢复。新增只读脚本用完整 SHA、预览分支和实际 HTTP 响应逐项检查 142 个重定向。详见 [URL 与 SEO 差异](URL-SEO.md) 和[联合验收单](ACCEPTANCE.md)。最终只在交付单所列的同一候选 SHA 验收。尚未执行桌面端 DSH、Mira 终审或生产发布。
