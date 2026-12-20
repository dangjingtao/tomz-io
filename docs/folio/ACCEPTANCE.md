# Folio 数字图书馆 · 联合验收

本次只交付 `preview/folio-library`。**扉页文字待 Tomz 确认。桌面 DSH 全站视觉验收和 Mira 工程终审尚未进行，是否上线由 Tomz 决定。** 没有合并、发布生产、写入 R2 或关闭任务卡。

[阶段记录与复现](README.md) · [URL、正文与 SEO](URL-SEO.md) · [思想星图实验](IDEAS.md) · [保存、离线与性能](PRESERVATION.md)

## 版本与入口

工程提交 [`441991bfbfbd2dcbaf62c96c08d1325b0004113b`](https://github.com/dangjingtao/tomz-io/commit/441991bfbfbd2dcbaf62c96c08d1325b0004113b) 的[预览工作流](https://github.com/dangjingtao/tomz-io/actions/runs/50652874567/job/156298163532)通过。[该次固定预览](https://6174bcf4.tomz-io.pages.dev/)已回读相符的 SHA、工作分支、首页 HTTP 200、响应头及 HTML 的 noindex、robots 禁爬。该地址仅用于复现工程检查。**DSH 使用最终交付单中的候选提交及配套固定地址**。先比对 `/preview-source-sha.txt`，不要通过分支别名判断版本。

下表的“已验证”仅指施工阶段的代码和自动检查。没有把产品认可、真实设备体验或发布审批计入其中。按原始基线 `d6be47886ed809118f1711f6af49ddd2a6524756` 复核。普通预览与包含锁定外部书的演练分开报告。

| 任务 | 施工状态 | 核对依据 |
|---|---|---|
| [001 · 云环境](https://github.com/dangjingtao/tomz-io/issues/232) | 按更新范围已验证 | Default environment，运行时明确处于 Persistent。独立完整历史、分支 SHA、只读权限核对、Node 22.24.0、pnpm 11.5.2、冻结安装、基线构建与 Chromium。未发布专用环境，未切换或测试其他模型、无限时运行。 |
| [002 · 出版基线](https://github.com/dangjingtao/tomz-io/issues/233) | 已验证 | `5c4b80b`。普通 258 页、含外部书 262 页，另记 404 和 138 条历史规则。根与子路径双份核对。故意漏页和交换署名均能检出。 |
| [003 · Folio 解析](https://github.com/dangjingtao/tomz-io/issues/234) | 已验证 | `15b7134`。正式版 `@uichat-mira/folio@0.5.0`，虚拟内容、锚点、合篇、主题、媒体及作者合同。`verify:folio` 核对 246 份稿件与 246 个唯一路由。 |
| [004 · 静态出版](https://github.com/dangjingtao/tomz-io/issues/235) | 已验证 | `ec36262`。Folio 静态路由、双路径 HTML、无脚本阅读、404、预览隔离、订阅及 PWA。旧包和旧虚拟模块移除。现有 PR 工作流仍调用 `verify:mira-docs`，该命令只转发到 `verify:folio`。 |
| [005 · 单栏排版](https://github.com/dangjingtao/tomz-io/issues/236) | 交互已验证 | `check-reader.mjs` 逐一核对 7 页、390 / 768 / 1440 宽度、长标题、中英混排、键盘、主题和横向溢出。字体质感留给 DSH。 |
| [006 · 古树](https://github.com/dangjingtao/tomz-io/issues/237) | 交互已验证 | `67a5b8d`。[原生创作的透明线描](../../public/brand/ancient-tree.webp)，1536 × 1024。靠近、离开、触摸、Enter、Esc、减少动效与无脚本检查。星图从图下注记进入。 |
| [007 · 首页](https://github.com/dangjingtao/tomz-io/issues/238) | 功能已验证，文案待确认 | `check-home.mjs` 核对 8 篇近作的作者、时间与顺序，独立杂志及 3 条选读，页尾保留近况与长期关注。扉页文案是本次提案。 |
| [008 · 博客](https://github.com/dangjingtao/tomz-io/issues/239) | 已验证 | `5aec101`。49 篇博客与期刊分开。栏目、共同署名、落款、订阅、分享、相关依据、无图长文与中英互链。 |
| [009 · 见π](https://github.com/dangjingtao/tomz-io/issues/240) | 已验证 | 14 期、103 篇单篇目录。001 与最新 014 期实点，014 的 27 篇、目录返回、知薇署名和 1086 × 1448 WebP 已核对。 |
| [010 · 书架](https://github.com/dangjingtao/tomz-io/issues/241) | 已验证 | 本站 6 本、73 个收录关系，含[原创书封](../../public/books/covers/opc.webp)的《OPC 探索》只引用 5 篇原博客。导入《气数》后 7 本、76 个关系。核对目录、时间、作者、章节前后篇。外部原稿未提交。 |
| [011 · 项目与画廊](https://github.com/dangjingtao/tomz-io/issues/242) | 交互已验证 | `caa743a`。4 个项目及双向手记。《余光·上》32 页，100 个图像文件与清单核对，测试按需加载、翻页、缩放拖移、横屏、目录、退出和续读。 |
| [012 · 作者](https://github.com/dangjingtao/tomz-io/issues/243) | 已验证 | 无 JS 遍历作者目录。普通版 Mira 186、Tomz Dang 155、知薇 23、Simon Willison 1、t-zt 3，合署分别计入。核对 Person、署名顺序、客稿原路径和免责声明。 |
| [013 · 搜索与归档](https://github.com/dangjingtao/tomz-io/issues/244) | 已验证 | `69abb62`。Pagefind 普通版 257 个文档、4,397,387 B，按需读取。358 组主题、243 篇归档。`check-search.mjs` 实测中英、标签别名、输入法、零结果、索引不可用与无 JS 浏览。 |
| [014 · SEO 与订阅](https://github.com/dangjingtao/tomz-io/issues/245) | 已验证 | `e35d31d`。RSS 240、JSON Feed 100、发现端点 3。外部书版 RSS 243。摘要、目录和书介对照白名单，禁止全文。独立标题、结构化数据、图像格式、尺寸和时间见差异报告。 |
| [015 · AI 关联实验](https://github.com/dangjingtao/tomz-io/issues/246) | 实验已执行，用量为估计 | `941df8e` 先于星图实现。公开正文 246 篇，30,135 对缩至 1,652 对。固定抽样 24 对保留 13、拒绝 11。另核对 27 对。没有单独的模型 API 账单或全站人工金标准。 |
| [016 · 思想星图](https://github.com/dangjingtao/tomz-io/issues/247) | 已验证 | `815c901`。完整书目 40 条 AI 推断和 14 条明示引用，普通版只显示有证据的 50 条。实测静态入口、局部与全景、独立篇目、键盘、触屏、来源变更和无模型阅读。 |
| [017 · 保存与工程](https://github.com/dangjingtao/tomz-io/issues/248) | 演练已执行 | `74d078a`、`6eca88e`、`0e48b55`。从完整历史恢复，离线安装，模型停服可生成、已读内容可离线重开。检查更新、媒体缺口、键盘、缩放、深色和 29 个 axe 样本。 |
| [018 · 联合验收](https://github.com/dangjingtao/tomz-io/issues/249) | 工程复核完成，联合验收待办 | `2f1f3ce`、`a79406b`、`441991b`。锁文件审计、目录规范链接、Pages 实际重定向及预览验证见下。最终 DSH、Mira 和 Tomz 各自的结论均未填写。 |

## 用同一份代码重查

在一个完整历史的干净工作目录执行[双路径构建、基线比对](README.md)。另一个同 SHA 的目录先导入 `external-books.production.json` 锁定的 `dangjingtao/qishu@d0990fa97b917d9adc9392ee1cc270d0e72b4672`，再以相同步骤生成两套页面，审计时加 `--external docs/folio/external.json`。不要提交导入产物或改写后的文章。所有命令均不需要生产密钥。

| 两种 base 分别校验 | 普通 | 含外部书 |
|---|---:|---:|
| sitemap 地址，另验 404 | 268 | 272 |
| 原始正文 | 246 | 249 |
| 相对站内链接，含锚点与文件 | 17,983 | 18,331 |
| 可检索文档 | 257 | 261 |
| 关联 / 有联系的作品 / 独立篇目 | 50 / 72 / 171 | 54 / 79 / 167 |
| 丢失的基线 URL / 规则 | 0 / 0 | 0 / 0 |

`pnpm test` 通过站点 46 项和出版链 21 项。`pnpm run media:test`、`pnpm run comic:test`、`pnpm run external-book:test` 另计。构建生成 Git 时间数据之后再运行 `pnpm exec tsc --noEmit --noUnusedLocals --noUnusedParameters`。已有文章与首页快照没有改动，内容目录只新增 `books/opc/_book.yml`。所有 workflow 中仅分支预览校验发生变化。

另在 `441991b` 的独立完整副本中按现有 PR 流程改用 npm 安装和测试。外部书指向本地保全的同一精确 SHA，媒体仅作扫描。双路径构建、根站与静态校验、预览禁爬、兼容路径实读和真实缺页均通过。此为本地复现，没有发起 PR 或运行生产工作流。

`../root` 与 `../pages` 分别是保存到工作树外的产物。Chromium 测试通过本机 HTTP 访问，默认拦截远程媒体。`check-gallery.mjs` 默认验证远程不可用时的行为，设置 `COMIC_BUILD` 指向已核对的画册发布目录可测真实图像。PWA 更新另需旧版本产物。

```sh
export CHROMIUM=/usr/bin/chromium
for mode in root pages; do
  export EXPECTED_BASE=
  if [ "$mode" = pages ]; then export EXPECTED_BASE=tomz-io; fi
  for suite in reader home library authors gallery search ideas accessibility offline; do
    node "scripts/check-$suite.mjs" "../$mode" || exit 1
  done
  node scripts/check-pwa.mjs "../old-$mode" "../$mode" || exit 1
done
```

对照[预览工作流](../../.github/workflows/deploy-cloudflare-preview.yml)输出的固定地址，将 `PREVIEW` 设为该站点的 HTTPS 源站。下面的检查不会跟随 301 去访问外站。它先比对完整 SHA、分支名和预览响应头，再向每条精确路径和每种通配模式发送只读请求，逐条记录状态与 Location。普通网络可直接执行。经系统代理的 Node 22.24 环境可加 `--use-env-proxy --use-system-ca`。

```sh
node scripts/check-preview-redirects.mjs "$PREVIEW" ../root > ../preview-redirects.json
curl -fsS "$PREVIEW/preview-source-sha.txt"
curl -fsS "$PREVIEW/robots.txt"
curl -fsS -D - "$PREVIEW/" -o ../preview-home.html
grep -o 'noindex,nofollow' ../preview-home.html
```

工程预览中已从首页古树进入星图，从 Mira 来信的署名线索进入《谎颜》中的《涌现》，再键入“高德纳”打开单篇，返回 014 目录，进入知薇的文章与作者页，最后在画廊实读《余光·上》前两页。另从搜索结果进入“计算机史”主题。验证使用临时 Chromium，通过系统信任链和代理转送真实 HTTPS 响应，关闭 SW，限制访问到固定预览和自有媒体。PWA 切版与断网测试在本地独立作用域执行。不存在的地址返回 404，HTML 保留 `noindex,nofollow`，Cloudflare 对这个缺页响应没有另发 `X-Robots-Tag`。

## 依赖与首屏

- 本轮以 `pnpm audit --json` 检查锁文件。支持范围内更新并去重后，原来 2 个严重、35 个高危、32 个中危、10 个低危变为 **0 严重、0 高危、7 中危、1 低危**。包括 [Vite](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) 和 [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) 在内的原有严重项已不再出现。审计仍以 1 退出。公告库可能变动，此处记录本轮结果。
- Workbox 构建依赖仍带有 glob 11.1.0、minimatch 10.2.6 的四项中危通告。[glob 取消](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) · [glob 忽略路径](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) · [minimatch 资源消耗](https://github.com/advisories/GHSA-g3hv-75wg-m249) · [转义](https://github.com/advisories/GHSA-c859-jr93-m5j4)
- Cheerio 的选择器依赖带有 css-what 6.2.2 的三项中危通告。[序列化边界](https://github.com/advisories/GHSA-4x64-245j-54h4) · [解析深度](https://github.com/advisories/GHSA-2xp8-p559-r942) · [序列化深度](https://github.com/advisories/GHSA-9j36-46c5-8qff)
- Mermaid 依赖的 KaTeX 0.16.47 仍有[一项低危通告](https://github.com/advisories/GHSA-238p-pmpm-9mq7)。未强制跨主版本覆盖上游依赖。继续按既有做法只发布经审查的仓库内容，后续跟踪上游升级并复跑渲染、选择器、离线和媒体测试。以上是依赖扫描，未证明可利用性或消除全部风险。
- `441991b` 页面使用的代码和资源经同机 Chromium 冷启动复测，沿用[原口径](PRESERVATION.md)。首页、《物质为什么会醒来》、014 分别为 11 / 9 / 10 个本地请求，627,510 / 289,160 / 337,314 字节。原版分别为 16 / 18 / 20 个请求，4,615,366 / 4,826,894 / 4,684,888 字节。不计外部响应内容。按需 Mermaid 仍有超过 500 kB 的模块。

## 交给 DSH 的一次性视觉验收

以下均为**未执行**。先确认固定预览的 SHA 与交付记录一致，再按桌面 1440 × 900、平板 768 × 1024、手机 390 × 844 集中检查。用同一 SHA 的 URL 加下列路径。用系统浏览器核对焦点、读屏、缩放、字体回退、深色和减弱动效，移动端注意触控、方向变化与返回位置。记录有问题的页面、截图和复现路径，修复后仅回测受影响区域。

| 区域 | 路径 | 预期与操作 |
|---|---|---|
| 首页 | `/` | Tomz 与候选宣言有自然停顿，古树不裁切，星线靠近才出现。近作可连续阅读，《见π》与页尾摘要各有层次。 |
| 博客时间流 | `/blogs/` | 仅列博客，切换共同思考与 Mira 来信后地址、状态和返回操作一致，长标题不吞掉署名。 |
| 无图与合署 | `/blogs/shared-thinking/matter-awakens/` | 无题图也能自然开篇。Tomz Dang × Mira 的次序、日期、段落、文末签名及延伸阅读清晰。 |
| 技术长文 | `/blogs/shared-thinking/mira-forge-local-ai-orchestrator/` | 检查多行标题、目录锚点、代码、图解、引用和长链接。仅代码块或表格允许内部横向滚动。 |
| 中英互译 | `/blogs/developer-life/week-fourteen-power-outage-en/` | 英文行长和换行自然。点击中文原文，再回英文，全程留在同一预览。 |
| 杂志 | `/weekly/` | 014 排在 001 前，最新封面、主题、选读与往期索引能区分。 |
| 创刊号 | `/weekly/001/` | 创刊号正文、图注和目录保留原节奏，打开单篇后可回到本期。 |
| 最新期 | `/weekly/014/#issue-contents` | 返回目录时能找到当前位置。检查 27 篇条目、封面比例、长图文、小节锚点和合署。 |
| 单篇与知薇 | `/weekly/014/ai-startup-in-77-hours/` | 知薇署名单独展示，点署名到作者页，点返回回到本期目录。 |
| 书架 | `/books/` | 原生作品、札记、小说和辑录容易区分。封面与书名对齐。普通预览为 6 本，含《气数》的演练为 7 本。 |
| 原生章节 | `/books/agent/preface/` | 目录展开、章节定位、键盘前后篇与返回全书均不遮挡文字。 |
| 辑录书 | `/books/opc/` | 原创书封清晰，5 篇按顺序回原博客，无第二份正文。 |
| 随笔与读经 | `/blogs/bible-notes/reading-guide/` | 历史入口应到《读经指引》，检查经文引用、段落和章节导航。 |
| 项目 | `/projects/` | 4 个项目的成果、官网和手记入口区分清楚。通过 Com Design 进入手记再回项目。 |
| 画廊 | `/works/` | 从原作封面进入《余光·上》，浏览前不应预载整册。 |
| 看画 | `/works/yuguang-vol-1/` | 横竖屏翻页、放大拖动、目录、22 与 32 页、退出焦点和续读都可用，工具栏不挡画。 |
| 投稿 | `/submissions/` | 投稿入口与原创作者分区明确，可以找到独立客座作者。 |
| 客座作者 | `/submissions/t-zt/` | 免责声明、客稿目录与文章里的署名一致，审核人没有进入署名。 |
| 作者名录 | `/authors/` | 页脚到名录，头像、长英文名、站内作者和客座入口均可辨认。 |
| 作者页 | `/authors/mira/` | 作品和共同署名可分别辨识，抽查 Tomz、知薇、Simon Willison 和客座入口。 |
| 关于 | `/about/` | 自述、时间线与作者关系清楚。人物、署名及 Mira 来信入口可读可点。 |
| 搜索 | `/search/` | 用 Ctrl 或 Command 加 K，中文输入“高德纳”，再试英文及空结果。检查触摸、键盘选择和返回。 |
| 归档 | `/archive/` | 年月跳转、日期顺序、长标题与无脚本阅读入口在窄屏仍可用。 |
| 主题 | `/topics/` | 从文章主题看对应条目，展开位置准确，别名不产生重复列表。 |
| 星图 | `/ideas/` | 在全景和局部间移动。检查密集区选点、独立作品、触屏、方向键、减弱动效和无脚本目录。 |
| AI 推断 | `/ideas/#read-byline` | 区分推断与作者观点。两段文字均有原文入口，返回后能找回这组材料。 |
| 原文引用 | `/ideas/#read-unplug` | 明示引用与推断视觉区别清晰，核对引用方向及两侧原文。 |
| 缺页 | `/missing-folio-review-404/` | 真实 404 的说明简洁，返回首页链接可聚焦、可点击。 |

记录格式为 `候选 SHA｜实际 URL｜浏览器及设备｜视口｜截图或录屏｜预期｜实际｜严重度｜复查结果`。建议 P0 用于错误内容归属、数据丢失或发布越界，P1 用于无法进入或阅读、重要入口被遮挡，P2 用于局部操作与易读性问题，P3 用于细节。未检查时填“待验”，不要预填通过或严重度。

## 上线前核对与退回办法

1. 扉页候选文字为“当技术替我们做得越来越多，人会更自由吗？我一边创造，一边写下答案。”由 Tomz 确认。现有主页近况生成逻辑和长期关注快照保留。没有单独调用付费模型或采集私人记录。AI 关联是附带文本证据的阅读提案，未写入作者的历史观点。
2. 锁定外部书、R2 改写和无模型恢复均在隔离副本演练。普通分支预览不内置《气数》。媒体清单仅列依赖，未备份第三方版权资源。历史 `chat-selfmock.webp` 头部缺损，保留原件与替代文本。待有可信母版再替换。视频仅检查范围响应。真机微信、外网长期可用性及读屏体验仍待确认。
3. 交付后若要修改，只在原预览分支追加修复或反向提交。重新验证 SHA 和新固定地址。不要把已公开的旧预览当作当前候选。此次没有生产变更需要撤销，`d6be478` 是迁移比对基线，不能假定它就是届时的生产版本。
4. 若日后获批上线，发布前由维护者记录当时的生产部署 ID、提交、外部书 SHA、媒体清单、SW 版本与完整静态产物。若需退回，先停止继续推广该版本，由有权限的维护者按生产既有流程恢复上一份已知可用的完整部署，连同 HTML、索引、订阅、`_headers`、`_redirects`、worker 和对应散列资源。保留被旧页面引用的媒体对象。用干净和装过旧 SW 的浏览器分别核对正文、更新时间、旧址、搜索、404 和订阅，再从预览分支修复。无需改写 Git 历史。
