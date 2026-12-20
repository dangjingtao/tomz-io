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
  --output ../comparison.json --compare docs/folio/baseline.json --test
CHROMIUM=/usr/bin/chromium node scripts/measure-reader.mjs ../root
```

冷启动口径为 1440 × 900、独立浏览器上下文、关闭 SW、外部请求计数后拦截、同源按 URL 去重并按本地字节统计。基线首页 16 个本地请求，《物质为什么会醒来》18 本地 + 4 外部，014 期 20 本地 + 57 外部。三者 JS 均为 4,188,958 B（gzip 1,522,027 B），CSS 177,614 B（gzip 43,392 B）。014 实际 WebP 被统一标为 PNG 420 × 420。

预览流程修正单独提交 `194bfed`。旧日志中 Wrangler 将分支别名截为 `preview-preview-folio-librar`。现在从部署输出提取固定域名，缺失则失败。用实际输出、仅别名、错误项目三组样本验证了提取逻辑。[该次 CI](https://github.com/dangjingtao/tomz-io/actions/runs/50632947989) 成功，固定站点 `c5a9514f.tomz-io.pages.dev` 实际 GET 回读该 SHA、分支名、响应头与 HTML noindex、robots 禁爬。此处仅证明预览链路。

## 第二阶段 · 内容入口（#234）

npm 正式版 `@uichat-mira/folio@0.5.0` 与 `vite-plugin-pwa@2.0.0` 冻结安装通过。迁移插件、虚拟模块、公开类型、`parseFolioDoc`、`extractHeadings` 与 `renderFolioMarkdown`。抽出 `publicDocuments` 汇总栏目、作者、别名、Git 时间、外部历史和合并文档。删除平行的 marked 渲染器和 slug 规则。246 份原稿、246 个唯一源路由，单测 65 + 18 通过。另用指定反例实测双路径比对器能拒绝根路径冒充子路径。

两篇开发者生活旧文 `electricity-and-token-wont-wait`、`hidden-in-unfinished-things` 的 writingMode 标记协作，但 author 和 writtenBy 一致指向 Tomz。按 AUTHORSHIP 优先级归一对外显示，不改动原稿。保留审核关系，禁止未知作者降级成 Tomz。

`verify:mira-docs` 只作既有 PR workflow 的命令转发，实际只执行 `verify:folio`。按本次仅修改分支预览流程的边界，等该 PR workflow 允许更名后即能删掉命令转发。旧包和虚拟模块均已解除。下一步清理静态模板的重复归属判断、时间后处理与两套页面输出。
