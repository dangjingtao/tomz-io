# Folio 数字图书馆施工记录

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
