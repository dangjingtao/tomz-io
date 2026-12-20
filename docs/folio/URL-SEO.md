# URL、正文与搜索元数据差异

基线 `d6be47886ed809118f1711f6af49ddd2a6524756`。订阅与 SEO 首轮复核对应 `e35d31d5fb0e0cd08f998a9d9af912d5c64e0d54`。星图与工程收口复测使用 `6eca88e5521e64e3788c71ce75d88c79bac4d3f8`。各次核对都保留完整 Git 历史。根路径和 `/tomz-io/` 分别构建，去掉明确的部署前缀再作逐项比较。常规版与导入版分开比。历史输入为 [普通快照](baseline.json) 和 [外部书增量](external.json)。[复现命令](README.md) 生成逐地址原始数据及与基线的 `.diff.json`。

## 哪些地址发生了变化

订阅阶段的常规构建由 258 个 sitemap 地址增至 267 个。原有地址、canonical、138 条重定向均保留。新增 9 个地址。

| 地址 | 用处 |
|---|---|
| `/search/` | 全文检索，查询参数不进入 canonical |
| `/archive/`、`/topics/` | 按年月、主题浏览，细分入口用页内定位 |
| `/authors/`、`/authors/tomz/`、`/authors/mira/`、`/authors/zhiwei/`、`/authors/simon-willison/` | 作者目录和四个作者主页。客座作者 t-zt 仍以 `/submissions/t-zt/` 为原址 |
| `/books/opc/` | OPC 探索按原有次序引用五篇博客。每篇仍只有原博客一个正文地址 |

外部书仅在锁定 `dangjingtao/qishu@d0990fa97b917d9adc9392ee1cc270d0e72b4672` 后导入。普通预览不含这四个落地页。《见π》003 原有两条相对链接在未导入时指向已回读 200 的 `https://tomz.io/books/qishu/` 和 `https://tomz.io/books/qishu/tang-after-755/`，导入后站内阅读。006 的两条秦篇链接本来就是线上地址，核实亦为 200。历史原稿未改动。

星图阶段另加 `/ideas/` 一个 CollectionPage。线索、作品和成对阅读的定位全用片段，不生成第二个正文地址。至此常规版从 258 增至 268，含外部书从 262 增至 272，各新增 10 个。后文第八阶段的逐项比对仍按当时提交列示。

## 署名、时间与正文

- 246 个正文的规范地址、标题、署名顺序、发布日期、精度、Git 修改时刻一致。sitemap 将原 `+08:00` 改写为等值 UTC `Z`。校验对比毫秒时刻，并逐字对照 Article / TechArticle 的日期字段。
- 一处正文指纹变动。`/books/agent/reflection-is-calibration-not-self-doubt/` 中原有 4 个一级小标题曾在旧静态化中丢失，按二级恢复并加入目录。原始 Markdown 未动。[标题及前后指纹](restored-headings.json) 由脚本逐项核对，去掉这四处后必须复现旧指纹。
- 原先缺少日期的 `/`、`/blogs/`、`/weekly/`、`/projects/`、`/works/`、`/books/` 和 5 个旧书页补充日期。各列表按实际收录内容的 Git 最新修改时间生成 `dateModified` 与 sitemap `lastmod`。对这些既有页面，独立比对器同时要求旧日期为空、无原文、类型为索引、时间等于相关原文中的最新时间。篡改任何旧文章时间仍会失败。没有内容时间依据的关于页、空搜索表单和 404 不拿构建日填空。

## 标题、描述与类型

| 影响范围 | 有意变化 |
|---|---|
| `/` | 标题由“独立开发与产品设计”改为“独立作者的数字图书馆”，描述随站点定位更新，品牌保留 Tomz Dang |
| `/projects/`、`/works/` | 旧标题误用了 Com Design 的单篇标题及《余光·上》题名。改用“项目”“画廊”和独立栏目简介 |
| `/blogs/`、`/weekly/`、`/projects/`、`/works/` | 类型从 WebSite 转为 CollectionPage。内容列表由真实条目生成 ItemList，博客和杂志使用各自简介 |
| `/books/` | 保持 CollectionPage，更新介绍以包括专著、阅读札记与小说 |
| `/about/`、`/404.html` | 由 WebSite 分别改为 AboutPage、WebPage，描述与页面目的相符。404 保留 noindex,nofollow，不进入 sitemap |
| `/works/yuguang-vol-1/` | 介绍以已发布的 32 页定稿为准，历史实验手记及其当时的缺页说明保留 |

合计三个既有标题、九个描述、六个类型发生变化。文章作者增加可反查的 Person.url，姓名与顺序不变。期刊的 Article.hasPart 依照主编编排的目录提供单篇次序、标题、作者和 canonical。兼容构建的书架 JSON 继续沿用正式域名与既有 v1 URL 规则。

## 分享图核对

原有五个书页、杂志及画廊索引把头像替换为对应实图，《余光·上》从旧本地缩略图换成正式画册封面。其余地址保留原图。原先所有分享图都报 PNG 420 × 420。现按实际字节测定。普通构建有 36 个类型修正和 37 个尺寸修正。类型分别为 29 个 WebP、5 个 SVG 和 2 个 JPEG。014 实图为 1086 × 1448 WebP。远程图片证据见 [实测表](../../src/content/remote-images.json)，本地与待发布 R2 对象由 Sharp 读取。社交平台对 SVG 与 WebP 的抓取支持仍需在实际分享客户端核实。

| 原有地址 | 新 MIME | 实测尺寸 |
|---|---|---|
| `/blogs/developer-life/week-nine-sui-xiu-fu-xiu/` | image/webp | 1916×821 |
| `/blogs/developer-life/week-seven-moving-darkness/` | image/webp | 1916×821 |
| `/blogs/mira-letters/cyber-workers-international-roadshow/` | image/svg+xml | 1200×675 |
| `/books/agent-chronicle/` | image/svg+xml | 600×800 |
| `/books/agent/` | image/webp | 200×267 |
| `/books/huangyan/` | image/webp | 200×267 |
| `/books/product/` | image/webp | 300×400 |
| `/books/psalms/` | image/webp | 200×267 |
| `/weekly/` | image/webp | 1086×1448 |
| `/weekly/001/` | image/webp | 1086×1448 |
| `/weekly/001/painful-and-full/` | image/webp | 1086×1448 |
| `/weekly/002/` | image/jpeg | 1103×1426 |
| `/weekly/003/` | image/webp | 1080×1431 |
| `/weekly/003/laofu-38-not-yet/` | image/webp | 1080×1431 |
| `/weekly/004/` | image/webp | 1086×1448 |
| `/weekly/004/to-prove-mira-reliable-we-proved-ourselves-unreliable/` | image/webp | 1086×1448 |
| `/weekly/005/` | image/webp | 1086×1448 |
| `/weekly/005/mira-external-worker-hello-world/` | image/webp | 1086×1448 |
| `/weekly/006/` | image/webp | 1152×1536 |
| `/weekly/006/mira-please-calm-down/` | image/webp | 1152×1536 |
| `/weekly/007/` | image/jpeg | 1086×1448 |
| `/weekly/008/` | image/webp | 1086×1448 |
| `/weekly/008/2026-in-llms-so-far/` | image/webp | 1920×1080 |
| `/weekly/008/who-trusts-the-code/` | image/webp | 1086×1448 |
| `/weekly/009/` | image/webp | 1086×1448 |
| `/weekly/009/after-it-is-built/` | image/png | 1999×1333 |
| `/weekly/009/david-bowie-archive/` | image/webp | 1672×941 |
| `/weekly/009/domestic-workers-fifteen-years/` | image/svg+xml | 1000×520 |
| `/weekly/009/journalists-impunity/` | image/svg+xml | 1000×520 |
| `/weekly/009/living-emptiness/` | image/svg+xml | 1000×460 |
| `/weekly/010/` | image/webp | 1086×1448 |
| `/weekly/011/` | image/webp | 1055×1491 |
| `/weekly/012/` | image/webp | 1080×1440 |
| `/weekly/013/` | image/webp | 1086×1448 |
| `/weekly/014/` | image/webp | 1086×1448 |
| `/works/` | image/webp | 960×696 |
| `/works/yuguang-vol-1/` | image/webp | 960×696 |

## 订阅内容边界

[订阅生成器](../../scripts/feed-entries.mjs) 汇合已发布 Article、编排完的期刊与书架目录。它不读取正文来填充订阅字段。RSS 继续按发表时间排序，记录全部 240 篇 Article。JSON Feed 1.1 仍按修改时间取前 100 个唯一 canonical，沿用 `_tomzio.contractVersion=1`。日期精度保持，RSS 另有 dc:date 记录原值。项目和画廊延用 TechArticle，仍在两份活动流之外。

- 一般文章与投稿只供摘要和原文入口。逻辑入书的博客保留文章身份，在 JSON 中附原有书目关系。
- 14 期《见π》的 103 个单篇按编辑目录顺序投影到 Article.hasPart。RSS 的 description 提供有序链接，JSON 的 content_text 提供标题和入口，`_tomzio.contents` 另列作者、标题与 URL。两者封面仅使用最终期号 Article.image。目录缺项、重复、跨期、无效封面均有失败用例。
- 原生章节条目提供章节摘要、书目简介、整书入口及章节原文链接。书架状态仍由 `/books/catalog.json` 提供，保留书的简介、封面、原始篇章地址与位置。`/feeds.json` 仍列三种端点，静态 HTML 继续发现 RSS 与 JSON Feed。
- `node scripts/verify-publication.mjs <dist>` 逐页核对 canonical、标题、描述、结构化 URL、分享图、日期、ItemList、可达锚点，并将 RSS 和 JSON Feed 内容与允许字段逐条比对。`pnpm run verify:static-output` 已包含该检查。此脚本不访问远程服务，外站可用性单独核验。

## 外部书复核

独立完整 Git 目录安装冻结依赖，在 `e35d31d` 上执行 `pnpm run external-books:production`。三篇均核对外部来源 SHA 和内容时间。`/` 和 `/tomz-io/` 下各 271 个 sitemap 地址，249 篇正文，16,598 条站内链接，261 个搜索文档，243 条 RSS、100 条 JSON Feed、7 本书、76 个收录关系。对照含外部书的旧版 262 个 sitemap 地址，仍然只增加上述 9 个，未丢失旧地址或 138 条重定向。相比普通版，还为 `/books/qishu/` 增加了来源明确的更新时间和书封替换（实测 WebP，1055 × 1491），三个章节的标题、署名、修改时间和正文均与外部书基线一致。


## 联合复核 · 从浏览器入口反查（#249）

工程提交 `441991bfbfbd2dcbaf62c96c08d1325b0004113b`。双路径普通版 268 个地址，含外部书 272 个，各比基线多 10 个。既有 URL 缺失 0，canonical 变化 0，既有作者和正文发布时间变化 0。普通版 17,983 个站内链接，外部书版 18,331 个。旧文指纹仍只有上文记录的四个标题恢复。可用[联合验收命令](ACCEPTANCE.md)复查。

### 站内跳转

在 `1f7fd55` 对应的固定预览中，无斜杠的博客、作者、书章、期号、单篇五个样本均先返回 308，随后到带斜杠的 canonical。此前普通版指向已出版站内目录的 16,930 个链接中，11,592 处少了末尾的斜杠。`a79406b` 改为对照实际出版路由生成链接。28 处指向本版已收录页面的绝对链接也会留在当前站内，其中 25 处原本缺少斜杠。查询参数和锚点保留。没有收录的外部资料和原文引用地址仍可访问。

修复后同一范围缺斜杠的链接为 0。原来不带斜杠的外部入口仍能通过 308 到达。英文《第十四周》与中文原文互链、期刊回目录、主题定位和两侧原文链接均检查了根与子路径。静态 HTML 的链接变化不涉及 Markdown 改稿。这里的 16,930 仅计可在当前 sitemap 解析的页面目标，17,983 还计入本地文件等链接。

### 历史 301

原有 `_redirects` 的 138 条规则逐行都在，但在[修复前的预览](https://7759d9ca.tomz-io.pages.dev/)实际只命中 101 条。第 102 至 138 条均为 404。`/blog/*` 在文件第二条，之后的精确路径与通配规则落在一起。Cloudflare 说明精确规则需排在动态规则前面，两类上限分别为 2,000 和 100。[Pages 重定向文档](https://developers.cloudflare.com/pages/configuration/redirects/)

`441991b` 保留全部既有三元组及各组内部顺序，把通配符统一放在最后。另补齐《谎颜》四个旧来信路径的末尾斜杠形式，对应 `witness`、`after-june`、`between-glances` 和 `peripheral-glance`。旧的无斜杠跳转目标不变，可能仍需一次 308。新补的四条直接到规范地址。所有改动限于本分支站点构建与检查逻辑，未更改生产发布机制。

[修复后的同次固定预览](https://6174bcf4.tomz-io.pages.dev/)通过 `check-preview-redirects.mjs` 真实 GET 回读。137 个精确地址和 5 种通配规则各取一个目标，**142 / 142 返回 301 且 Location 正确**。例如 `/blogs/bible-notes/reading-guide/` 先到保留的 `/books/psalms/reading-guide`，再经 308 到 [读经指引](https://6174bcf4.tomz-io.pages.dev/books/psalms/reading-guide/)并返回 200。外站重定向只对照 Location，不把目标网站长期可用性计入通过项。新静态检查也会拒绝把精确地址放在通配之后的旧文件。
