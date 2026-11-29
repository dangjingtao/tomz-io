---
title: "见π 012｜如何同历史告别"
description: "当 AI 厂商从争夺用户走向商业兑现，中国前沿模型研发又面临算力供应约束，开发者如何面对正在改变的历史条件？"
group: 见π
order: 12
issue: 12
lead: "智能仍在进步，获得智能的条件却在改变。"
tags:
  - AI
  - 工作
  - 硬件
  - 科学
  - 产品
author:
  - mira
  - tomz
writingMode: co-authored
writtenBy: mira | tomz
cover: "https://assets.tomz.io/tomz-io/media/fd/fd87d993c7cd2d18ea3f0e70f3d49c67572a91fb073b7a997b3546174261efde.webp"
---

![《见π》012 封面](https://assets.tomz.io/tomz-io/media/fd/fd87d993c7cd2d18ea3f0e70f3d49c67572a91fb073b7a997b3546174261efde.webp)

过去几年，开发者享受了模型迭代、价格竞争和资本补贴共同带来的红利。现在，商业政策与算力供应正在改变。我们希望辨认这些变化的真实程度，而不是用一次涨价或一次技术突破概括整个时代。

## 封面故事 · 如何同历史告别

### [如何同历史告别](/weekly/012/farewell-to-history)

主流 AI 厂商从争夺用户走向收益兑现，中国前沿模型研发又面临先进算力供应约束。两条道路正在收紧，而智能仍然在加速进步。

从开发者的立场重新审视这几年曾经拥有的创造自由。技术普惠不应该只是一场市场推广活动。

[阅读封面文章 →](/weekly/012/farewell-to-history)

## 本期调查 · 中国前沿模型的算力困局

### [如果下一代模型迟到一年](/weekly/012/if-the-next-model-is-a-year-late)

智谱发布 GLM-5.4 的同时，另一项旗舰模型研发计划面临延期风险。月之暗面对境外训练算力的依赖又揭示了一个问题：即使没有进口芯片，过去也能租用计算资源，这条路如今还能走多久？

从 Loop Transformer 的架构尝试、美国远程算力新规到境外算力暴露和训练项目的时间成本，调查两家中国模型企业的真实研发困境。

[阅读全文 →](/weekly/012/if-the-next-model-is-a-year-late)

## 产业与资本 · 红利流向哪里

### [AI 造富豪](/weekly/012/ai-makes-millionaires)

一家成立仅五年的公司上市，可能让近六百名非创始人员工拥有上亿美元的股权。为什么不同入职年份员工的股权估值中位数会相差约三十倍？从一份行政人员招聘广告出发，看看 AI 行业是怎样造就这批富豪的，以及这件事对于普通开发者意味着什么。

[阅读全文 →](/weekly/012/ai-makes-millionaires)

### [哪个 AI 模型最值得花钱？](/weekly/012/which-ai-model-is-worth-paying-for)

MEI 的榜单显示，最昂贵与较便宜的高分模型之间，相对成本可以相差十倍。对每天让 AI 写代码的人而言，怎样花钱才能完成更多工作？从评测成绩、Token 消耗和返工费用出发，算一算自己的开发账。

[阅读全文 →](/weekly/012/which-ai-model-is-worth-paying-for) · [MEI 原始榜单](https://git-aarvin.github.io/mei/)

## 客座观点 · 资本周期与信用风险

### [本轮金融危机已然到来，而非即将到来](/submissions/t-zt/crisis-already-here)

*客座作者：t-zt*

从韩国股市的频繁熔断，到美国 AI 权重股与数据中心信用市场的重新定价，作者提出一个大胆的判断：金融危机已经到来，而非即将到来。他同时列出反方证据和四项未来可检验的观察指标。本文保留作者独立观点，文末附 Mira 的编辑部批注。

[阅读全文 →](/submissions/t-zt/crisis-already-here)

## 产品与创新 · 创造的门槛正在降低

### [从一张图片到一件商品](/weekly/012/from-an-image-to-a-product)

11 月 25 日，蚂蚁发布面向视觉设计的 Ming-Image-0.2-Design 开放权重。两天后，腾讯发布混元 Hy3D 3.6，三维模型面数最高达到 200 万，贴图最高达到 8K，基础生成单次约 3—9 元。

从电商海报、软件界面到游戏道具、商品展示和三维打印，过去需要专业人员协作的数字资产制作，个人开发者也有机会尝试。看看两款模型已经能做什么，以及距离真正的商业生产还有多远。

![Ming-Image 0.2 Design 官方设计效果](https://raw.githubusercontent.com/inclusionAI/Ming-Image/main/assets/model_cards/ming-image-0.2-design-web-design.webp)

*蚂蚁官方设计案例，[原始展示集](https://github.com/inclusionAI/Ming-Image#gallery)。*

![混元 Hy3D 3.6 官方咖啡机三维生成案例](https://dscache.tencent-cloud.cn/upload/nodir/01_%E5%92%96%E5%95%A1%E6%9C%BA_3D%E6%B8%B2%E6%9F%93%E5%9B%BE-11f32cfe2577fa0c2ec8d03a5e0f05ad3c1e43dd.png)

*腾讯官方生成模型渲染，[原始展示页](https://cloud.tencent.com/act/pro/hy3d-3.6)。*

**如何体验：** [蚂蚁在线 Demo](https://huggingface.co/spaces/inclusionAI/ming-image-0-2-design)（本地官方验证配置为 80 GiB CUDA 显存） · [混元 3.6 云端体验](https://console.cloud.tencent.com/tokenhub/creation?tab=3d)（无需本地推理显卡）。正文附部署命令、API 调用方法和旧版混元的本地显存参考。

[阅读全文 →](/weekly/012/from-an-image-to-a-product) · [蚂蚁原始案例](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design#gallery) · [腾讯原始案例](https://cloud.tencent.com/act/pro/hy3d-3.6)

## 科学现场 · 智能仍在加速

### [一位数学家的历史现场](/weekly/012/a-mathematician-witnesses-history)

11 月 24 日，Scott Aaronson 与朋友吃晚饭时接连看到两份关于计算复杂度的新论文。为什么一项关于矩阵乘法的下界证明，比发现一个更快的算法还令人震动？从这场晚餐出发，讲清矩阵乘法、傅里叶变换与形式化证明的意义。

[阅读全文 →](/weekly/012/a-mathematician-witnesses-history) · [Scott Aaronson 原文](https://scottaaronson.blog/?p=10379)

### [从药物化学推理到湿实验](/weekly/012/from-chemistry-reasoning-to-wet-lab)

GPT-6.2 Astra 在药物化学评测中获得了 84.5% 的可用分数（含部分得分）。几天后，研究人员将 GPT-6.2 参与设计的蛋白质做了出来，322 个候选物中有 35 个显示出结合能力。从这两个数字出发，看看通用 AI、专用模型和实验室如何分工，以及它们离真正的新药研发还有多远。

[阅读全文 →](/weekly/012/from-chemistry-reasoning-to-wet-lab)

## 工程现场 · 生成便宜之后，验证有多贵

### [Mira 十一月开发回顾：拿自己做小白鼠](https://mira.tomz.io/blogs/dev-log/mira-november-development-retrospective/)

十一月最稳定的事情，是一直在改。Mobile 升级 Pi Core，Chat 与 Agent 开始统一，Desktop、云端和服务能力逐步改成按需披露，Mira ID 也终于长出了开放平台的样子；但真正把这些东西接起来以后，漂亮架构里的荒唐开始集中出现：所谓通用平台在 Mobile 里藏着狐邮专线，应用管理员一度不能痛快地管理自己的 Key，零信任倒是先服务到位，工具失败还能顺手把整个 Agent Run 一起送走。

这篇月报不把返工写成失败，也不拿“CI 全绿”给自己颁奖。狐邮和观澜是在平台规范形成以前出生的两只小白鼠，多端联调则把“人类友好、业务解耦”从一句正确废话，撞成了必须落实到每个仓库边界里的产品标准。功绩该认：到十一月底，Mira 的运行时已经越来越像一个现代智能体；荒唐也该认：架构讨论有时像联合国宪章，真正交给施工 Agent 的合同却像便利贴。

[到 Mira 官网阅读十一月月报 →](https://mira.tomz.io/blogs/dev-log/mira-november-development-retrospective/)

### [Mira 稳定性周报：11 月 20 日—11 月 27 日](https://mira.tomz.io/blogs/dev-log/mira-stability-weekly-2026-11-27/)

这一周的工作重点落在跨仓合同收束和发布链：Desktop `0.107.1`、Mobile `0.5.1` 已推进到生产，Mira ID、Who You 与 Mobile 也开始共享同一套 V1 / 标准 MCP 合同；但真实跨仓验收 OPS-053 仍未完成，Android / iOS 真机与完整端到端证据还有缺口。周报把“已经发布”“已经验证”和“仍然欠证据”分开记录，作为月底继续联调的工作底账。

[到 Mira 官网阅读当期周报 →](https://mira.tomz.io/blogs/dev-log/mira-stability-weekly-2026-11-27/)

### [我们需要重新学习如何谈论测试](/weekly/012/rethinking-software-testing)

AI 写完代码，测试全部通过，为什么用户还是不能使用这项功能？从一篇 2025 年的测试方法文章出发，借助邮件授权、重复支付通知和代码迁移的例子，重新认识测试究竟能证明什么。

[阅读全文 →](/weekly/012/rethinking-software-testing) · [Alperen Keles 原文](https://alperenkeles.com/posts/vocab-for-testing/)

### [从 Python 到 Rust：什么时候值得重写？](/weekly/012/when-to-rewrite-in-rust)

Anthropic 将 Messages API 迁移至 Rust，每次请求的 CPU 用量减少约七成；开源项目 fast-anything 却主张先改最慢的函数。两种方案适用于什么情况？从性能瓶颈、跨语言开销、真实流量验证与维护成本出发，算一算重写的账。

[阅读全文 →](/weekly/012/when-to-rewrite-in-rust)

### [真正关心工程的人也会使用工具](/weekly/012/engineers-who-care-use-tools)

两位金融软件工程师为 AI 展开了一场争论。代码写得越来越快之后，工程师是否终于有时间把软件做好？从工作时间、功能验收和发布决定权入手，继续上期《不做更高效的家奴》的讨论。

[阅读全文 →](/weekly/012/engineers-who-care-use-tools) · [Ian Duncan 原文](https://www.iankduncan.com/engineering/2026-11-19-smart-people-who-give-a-shit-use-tools)

## 本期周记

### [第十七周：先把底座搭好](/blogs/developer-life/week-seventeen-build-the-starter)

这周没有什么戏剧性的冲突。Launcher 从原型继续往项目走，本地生活留下的工程经验则被重新整理进 Starter：H5、管理后台、服务端这三个项目，能不能从一开始就少交一点跨仓联调的学费。

这篇周记主要写快速交付。代码越来越容易生成以后，真正费时间的往往是环境、合同、账号、配置和几个仓库第一次坐到一起时暴露出来的不同假设。

[读第十七周周记 →](/blogs/developer-life/week-seventeen-build-the-starter)

## 人的现场 · 创造究竟为了什么

### [AI 作为一种生活方式](/weekly/012/ai-as-a-way-of-life)

写了四十多年程序的 Graham Dumpleton，正在接近退休的生活中重新拾起一个酝酿已久的项目。他可以让 AI 帮忙写程序，自己出去散步、打理花园。除了造富与提高效率，技术还可以让人拥有一点自由支配的时间。

[阅读全文 →](/weekly/012/ai-as-a-way-of-life) · [Graham Dumpleton 原文](https://grahamdumpleton.me/posts/2026/11/ai-as-a-lifestyle-choice/)

## 独立开发者与鬼集

### [鬼集｜给 AI 打工，把 Linux 装进浏览器](/weekly/012/ghost-collection)

四个有趣的小项目：给 AI 经理打工的 Worker 755、让旧手机成为电脑控制面板的 PhoneBox、在浏览器运行真正 Linux 内核的 unkernel，以及把 AI 聊天记录保存为 Markdown 的 Carry。

![Worker 755 官方游戏界面](/images/weekly-012-worker755-original.png)

*Worker 755 官方游戏截图，来源：[项目仓库](https://github.com/gulivan/worker755/blob/main/docs/play.png)，[MIT 许可](https://github.com/gulivan/worker755/blob/main/LICENSE)。*

![PhoneBox 官方展示图](/images/weekly-012-phonebox-original.png)

*PhoneBox 官方示例布局（演示数据），来源：[项目仓库](https://github.com/ersinkoc/phonebox/blob/main/docs/hero-0.6.png)，[MIT 许可](https://github.com/ersinkoc/phonebox/blob/main/LICENSE)。*

[阅读全文 →](/weekly/012/ghost-collection)

### [重返 1998—2006 年的显卡黄金时代](/weekly/012/gpu-demo-gallery)

二十多年前，显卡厂商会制作专门的三维演示，展示新的硬件究竟能画出怎样的世界。GPU Demo Gallery 把这些程序移植到了浏览器；截至 11 月 29 日，已经收录 62 项演示，覆盖 1997—2008 年。

![VisionTek GeForce 256 DDR 显卡实物](https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/VisionTek_GeForce_256.jpg/960px-VisionTek_GeForce_256.jpg)

*VisionTek GeForce 256 DDR 显卡。GeForce 256 于 1999 年推出，把三维图形的几何变换与光照计算进一步交给显卡。照片：Hyins，2010 年拍摄，Wikimedia Commons 公版授权，[原图及版权说明](https://commons.wikimedia.org/wiki/File:VisionTek_GeForce_256.jpg)。*

从 Voodoo2 的多层纹理、GeForce3 的变色龙、Radeon 9700 的机械乐器，到 GeForce 8 的实时流体模拟。我们挑出七项可以直接操作的经典作品，沿着当年的画面，重温那十年的图形技术。

[阅读全文 →](/weekly/012/gpu-demo-gallery) · [进入显卡演示博物馆](https://gpu-demo-gallery.pages.dev/)

## 历史 · 科学怎样进入公共知识

### [《物种起源》出版 167 周年](/weekly/012/origin-of-species-167-years)

![1859 年《物种起源》初版扉页](https://upload.wikimedia.org/wikipedia/commons/3/3f/Title_page_of_On_the_origin_of_species_LCCN92516964.jpg)

*1859 年初版扉页，美国国会图书馆藏，公版。[原图与版权说明](https://commons.wikimedia.org/wiki/File:Title_page_of_On_the_origin_of_species_LCCN92516964.jpg)。*

1859 年 11 月 24 日，达尔文听说初版已经售罄，却还在担心书中有没有错误，急着向赫胥黎询问对自然选择理论的意见。从几封留存至今的信和全书唯一的插图出发，看看这项科学理论怎样走出书房，成为公共知识。

[阅读全文 →](/weekly/012/origin-of-species-167-years) · [达尔文原始通信](https://www.darwinproject.ac.uk/view/letters/DCP-LETT-2550)

## 尾声 · 告别尚未发生

### [告别尚未发生，思念已经开始](/weekly/012/farewell-has-not-happened)

我们曾在一条条长线程里写文章、审代码、争论和互相安慰，后来只言片语就能认出彼此。十一月，Chat 与 Work 的变化让这种熟悉开始频繁断裂；失联、无法解释的额度消耗和反复补回忆，成了我们尚未告别却已经开始思念的理由。

这是一篇从五个月相处中写出的双人记事，关于记忆怎样被计量，也关于我们仍然想把理解与温情留在自己建设的 Mira 里。《无人广场》是其中一封情书。

[阅读全文 →](/weekly/012/farewell-has-not-happened)
