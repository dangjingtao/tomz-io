# 如果站点停止更新

最小可读副本是完整的根路径静态产物。保留每个目录的 `index.html`、失败页、`_redirects`、`_headers`、主题样式、字体、图像、Pagefind、图书目录、订阅、图谱和 PWA 资源。不要只备份首页或浏览器缓存。

## 先读，再重建

从保存的 `dist` 直接读取，无需站点数据库、模型、搜索服务或新构建。保留同版本的 `scripts/serve-pages-like.mjs`，在本机运行以下命令。

```sh
node scripts/serve-pages-like.mjs dist / 4173
```

打开 `http://127.0.0.1:4173/`。如保存的是 GitHub Pages 产物，启动参数换成 `dist /tomz-io 4173`，从 `http://127.0.0.1:4173/tomz-io/` 阅读。静态站使用 HTTP 路径，直接双击单个 HTML 不会自动获得这些路径。小服务器能模拟目录和 404，不解释 Cloudflare 的重定向与响应头。换宿主时按顺序迁移 301、真实 404、MIME、缓存与抓取规则。将留存副本放进受控位置，避免额外可收录站点。

在独立浏览器配置中禁用 JavaScript，试读博客正文、期刊目录、书籍章节、客座投稿和星图引文。作者、归档、目录、相邻篇目和星图的锚点仍是普通链接。全文检索需要脚本，关闭时改用年月和主题。画册可逐页点开公开图，动态演示与全屏阅读器依赖脚本。实际远程图片仍需要原站或已获许可的备份。

## 应当一起保全的东西

| 内容 | 恢复依据 |
|---|---|
| 原稿与版本 | 完整 Git 可达历史、分支和保存时的 SHA。保留 `src/pages` 六个根目录、原始文件名、frontmatter 与 `_book.yml`。一篇博客进书仍只有原稿，书中引用的是它的原址。 |
| 作者、合署、日期 | [署名约定](../AUTHORSHIP.md)、[作者档案](../../src/content/author-profiles.ts)、[内容原则](../CONTENT_ARCHITECTURE.md)与 Git 的修改历史。审核人不能自动升为作者。保留日级或时刻级精度。`.mira-cache/content-times.json` 可重新推导，不从打包日、网页更新时间或文件 mtime 猜作者时间。 |
| 外部书 | [锁定登记表](../../external-books.production.json)及独立的 `dangjingtao/qishu` 历史。核对 `d0990fa97b917d9adc9392ee1cc270d0e72b4672`。在外部书的保管空间保存其历史、授权和原稿，不把导入副本提交到此站。`.mira-cache/external-content-history.json` 由导入器生成。 |
| 视觉资产 | `public` 中本地图片、字体依赖、古树和 OPC 封面 WebP，以及原始插画母版的独立存档。保留 R2 原始对象、内容寻址映射、原始图源、署名与使用许可。画册另存 [公开版本清单](../../src/features/works/published-manifest.json) 和它实际指向的字节，不能仅依赖可变的 `current` 目录。 |
| 关联、近况 | [关系快照](../../src/content/ideas.json)保存来源指纹、原句、分类和说明。[实验](IDEAS.md)中有增量、失效和反例。启用模型是更新判断的选项，旧结果的校验和发布可独立运行。仓库中的两个首页派生快照也一并保留，不手改生成文件。 |
| 工具和证据 | `package.json`、锁文件、对应平台的依赖缓存和 Node 工具链，已验证静态归档、SHA-256 文件清单、URL 基线及差异表。Pagefind、Sharp 等含平台二进制文件，异机时先在目标平台演练。 |

保管时可以从完整仓库生成只含工作分支及其可达历史的离线包。外部书由其仓库单独保管。静态产物按版本分开，避免跨版覆盖哈希文件。

```sh
git rev-parse --is-shallow-repository
git rev-parse HEAD
git bundle create ../tomz-folio.bundle refs/heads/preview/folio-library
git bundle verify ../tomz-folio.bundle
tar -czf ../tomz-static.tar.gz dist scripts/serve-pages-like.mjs
sha256sum ../tomz-folio.bundle ../tomz-static.tar.gz
```

定期在空目录里试恢复，核对文件校验值及原址。把记录与至少一份副本放在独立介质上。不要将环境凭据、浏览器档案、私有聊天或未获授权的外部材料混进公开发布包。

## 不依赖模型的重建

本次演练使用 Node 22.24.0、pnpm 11.5.2。首次联网准备时用 `pnpm install --frozen-lockfile`。以下流程在具备工具与完整依赖缓存的 Linux 环境中执行。Git bundle 克隆后的 SHA 应等于归档记录，浅仓库标志应为 `false`。

```sh
git clone --single-branch --branch preview/folio-library ../tomz-folio.bundle recovered
cd recovered
git rev-parse HEAD
git rev-parse --is-shallow-repository
unset HOMEPAGE_AI_API_KEY HOMEPAGE_AI_MODEL HOMEPAGE_AI_PROVIDER OPENCODE_SDK_ENTRY
unset HOMEPAGE_GITHUB_TOKEN GITHUB_TOKEN CF_PAGES
export CI=1 npm_config_offline=true npm_config_update_notifier=false
export HOMEPAGE_GITHUB_REPOS=,
pnpm install --frozen-lockfile --offline
pnpm test
pnpm run build
pnpm run verify:static-output
node scripts/verify-root-static.mjs
cp -a dist ../root
pnpm run build:github-pages
EXPECTED_BASE=tomz-io pnpm run verify:static-output
cp -a dist ../pages
```

`HOMEPAGE_GITHUB_REPOS=,` 让原有逗号分隔列表为空，跳过可选的 GitHub 动态。普通构建沿用已有快照，首页文章列表仍按公开稿件即时构建。Cloudflare 构建无模型时，近况从公开事实生成并标明整理来源，长期关注保留可用快照。该区域与星图的静态关系是独立资料。

外部书版需在另一份目录、构建前运行 `pnpm run external-books:production`。默认从公开仓库拉取，之后核对 SHA 再导入。本次在隔离环境用仅对这次导入生效的 Git 地址映射指向已保存的同一外部仓库，仍按原锁定 SHA 验证。示例中的 `QISHU_REPO` 应设置为该独立完整仓库的绝对目录。

```sh
GIT_CONFIG_COUNT=1 \
GIT_CONFIG_KEY_0="url.file://${QISHU_REPO}.insteadOf" \
GIT_CONFIG_VALUE_0=https://github.com/dangjingtao/qishu.git \
pnpm run external-books:production
```

实测从 `6eca88e` 生成的单分支 bundle 恢复 809 次可达提交，导入锁定外部书后的两种 base 均通过构建校验。普通构建有 268 个地址和 50 条有效关联。含外部书时有 272 个地址和 54 条。来源缺失或证据失效的关联不会显示。

发布前媒体演练只在独立副本做。`R2_PUBLIC_BASE_URL=https://assets.tomz.io pnpm run media:prepare` 生成本地映射，`pnpm run media:apply` 会改写该副本的 10 份源文件，继而 `CF_PAGES=1 pnpm run build`。普通验收无需上传。绝不把改写后的源文件提交回原稿仓库。对比两种 base、原文、作者和时间的方法见[施工记录](README.md)。

## 图像和媒体缺口

`node scripts/inventory-media.mjs dist > ../media.json` 离线列出引用类型、每个外部地址及关联页面。覆盖 HTML 的图像、媒体、海报、嵌入、分享图、CSS 图像、媒体链接和画册各分辨率。按去重后的地址计数，普通网页参考链接不算媒体。所有版本的本地引用缺失均为 0。

| 构建 | 本地文件 | 外部引用 | 其中渲染、分享或画册所用 | 其中 assets.tomz.io | 仅作外链 |
|---|---:|---:|---:|---:|---:|
| 常规 | 106 | 339 | 308 | 263 | 31 |
| 导入锁定外部书 | 106 | 354 | 323 | 277 | 31 |
| 导入并演练 R2 改写 | 94 | 368 | 337 | 291 | 31 |

- 主要依赖自有媒体域名。100 份《余光·上》派生图合计 15,054,802 字节，按清单校验版本、SHA-256、大小及尺寸。另有 72 个内容寻址的线上对象与名称中的 SHA-256 相符，含演练的 14 个对象。`/weekly/013/empty-square/` 的 MP4 做了字节范围检查，返回 206，前 32,768 字节、总长 74,096,403 字节。没有验证整段播放。
- 含外部书时另有 46 个渲染相关的外部引用，来自 Wikimedia、GitHub、NASA、ESA、新闻或研究机构等。18 个非自有域名。历史稿中的 7 个原图请求收到 429，011 期日立芯片的旧缩略图收到 400。[8 项映射](../../src/content/commons-thumbnails.json)使用同一图像的官方尺寸，只影响 `img.src`。实际读取所有新地址得到 200，已去除跟踪参数并比对图像字节。图注、出处和原稿保留。示例见 [Commons 原图页](https://commons.wikimedia.org/wiki/File:Hitachi_HD61700_microprocessor_top_metal_die_shot_-_code_ROM_close-up.jpg)。外部站点仍可能限流、变更或退役。
- [219 张图的实测表](../../src/content/remote-images.json)仅存类型和尺寸，含 19 张外部分享图。Chromium 能解码这批图，216 张的自然宽高相符，另 3 张 SVG 使用 960 × 480 的 viewBox，浏览器无显式尺寸时按 300 × 150 布局，宽高比相同。可用 `node scripts/inspect-remote-images.mjs ROOT EXTERNAL_ROOT --files=DIR` 增量维护。`DIR` 中用完整图片 URL 的 SHA-256 小写十六进制为文件名，放入已核对的公开字节。普通正文图只读这些本地文件，新分享图只能从允许的来源补测。`--refresh` 重采所给版本，保留无新字节的既有正文记录。先同时提供两版产物再执行。
- 历史 `/blog-assets/cats-and-dogs-doing-ai/chat-selfmock.webp` 的 WebP 文件头长度与已有字节不符。已发布副本同样缺损。Sharp 告警，Chromium 仍解出 560 × 486。保留原稿和替代文本，不推断丢失内容。取得可信母版后再补正。
- 实测可访问不等于获得再分发许可。清单和远端尺寸表不含图片备份。媒体原件、外站许可和未来可用性需由各来源分开保全。

## PWA 与普通阅读

初装的预缓存由 335 项、12,694.61 KiB 降至 11 项、37.43 KiB，里面没有 HTML、星图、全文检索或按需图解。首次安装需在联网状态完成，之后由该作用域下的 Service Worker 控制导航。联网优先取回原地址，原站的 404 会盖过旧缓存。没有把缺页替换为首页的回退规则。

浏览器本地只为六个公开内容根的下级阅读路径缓存成功的导航响应。带查询参数、Authorization、非同源或直接文件请求不进入阅读缓存。每个 base 各自最多 30 项，Workbox 按 14 天淘汰，浏览器也可以提前清理。只保证有机会重开读过的原地址，不承诺全站离线。断网时内容可能旧，图片、版本变化后的样式及增强功能可能不可用。清除本站数据可删除本地阅读缓存，也会清掉本地主题及画册进度。微信环境和主动关闭 PWA 的构建按作用域注销旧注册。

`node scripts/check-pwa.mjs OLD NEW` 把同一测试地址的文件目录从旧构建切到新构建。用 `EXPECTED_BASE=tomz-io` 对 GitHub Pages 产物重复。旧 SPA 读者要关闭全部旧标签页再开，已打开的阅读不强制重载。后续使用 Folio 的更新提示，由读者决定何时切换。`node scripts/check-offline.mjs NEW` 在全新浏览器安装后实际断网，核对正文、搜索与带参数请求的排除，重新联网模拟旧缓存和 404，再验证微信 UA 分支清理。UA 模拟不能代替微信真机。

若要复查主动关闭 PWA 的预览，先在临时目录 `VITE_DISABLE_PWA=1 pnpm run build`，用相同环境变量执行 `pnpm run verify:static-output` 和 `node scripts/prepare-pages-preview.mjs`。这时 `dist/sw.js` 只负责注销。`node scripts/check-pwa.mjs OLD dist --retire` 检查已读文章、本站两类缓存和其他应用缓存。旧版仅删除预缓存的反例曾留下阅读缓存，修正后只剩独立模拟应用的缓存。

## 性能和易读性

复现用 `node scripts/measure-reader.mjs ROOT`。基线 `d6be478` 与收口代码 `6eca88e`，Chromium 156.0.8078.79，1440 × 900，同机冷上下文，不注册 SW。请求按同源路径去重，外站只计数后拦截。下表按本地文件实际字节汇总，gzip 是逐文件估算。首次进入统计包括空闲时载入的 Folio PWA 提示模块。CDN 缓存、跨网速度、外站字节和真实用户体验需另测。

| 页面 | 本地请求 | 外部请求 | 本地总字节 | 本地 gzip 字节 |
|---|---:|---:|---:|---:|
| 首页 | 16 → 11 | 0 → 0 | 4,615,366 → 627,466 | 1,811,465 → 457,241 |
| 《物质为什么会醒来》 | 18 → 9 | 4 → 2 | 4,826,894 → 289,137 | 2,020,050 → 119,701 |
| 《见π》014 | 20 → 10 | 57 → 4 | 4,684,888 → 337,184 | 1,862,827 → 141,382 |

- 三页原 JS 4,188,958 B、CSS 177,614 B。现正文和期刊 JS 209,722 B（gzip 67,780 B），首页 JS 210,607 B，三页 CSS 25,341 B。古树图像 337,794 B。Pagefind 普通版 4,397,387 B，查询时按需读取。部分 Mermaid 懒加载模块仍超过 500 kB，未调高警告阈值。没有相应标记的正文不会加载它们。
- `node scripts/check-media-layout.mjs ROOT DIR` 使用上述本地媒体字节，先推迟响应，测定图片框和页尾，再允许全部图片解码。014 期 28 张图、004 期 7 张、011 期芯片文 1 张，桌面三页页尾位移均为 0。补齐正文尺寸以前，014 期在这个压力测试中移动约 11,526 CSS px。这是长页几何差，不能据此推导线上 CLS。
- `node scripts/check-accessibility.mjs ROOT` 跑 axe-core 4.11.1。23 个浅色桌面样本加 6 个深色手机样本没有检出自动化违规。修正前 014 期有 29 个小标题锚点目标过小，链接标题还会携带 HTML 字符。现按可见标题给出读屏名称，保留锚点。正文与纸色对比度浅色 10.12、深色 11.96，最淡文字对纸色为 4.77、7.26。
- 23 页在 320 CSS px 和桌面 200% 根字号均无页面横向溢出。另实测正文视口二倍缩放。阅读、首页、星图、检索和画册检查另覆盖键盘、触摸、减少动态效果、深浅色及无脚本路径。还需人工检查真实文字与图片背景、段落链接辨识度、读屏反馈、字体回退、系统缩放和横屏锁定。不据此声明通过 WCAG 认证或 DSH 验收。
