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
cover: "/images/weekly-012-editorial-cover.svg"
---

![《见π》012 编辑预览封面](/images/weekly-012-editorial-cover.svg)

**编辑预览 · 选材与版面骨架，尚未发行**

过去几年，开发者享受了模型迭代、价格竞争和资本补贴共同带来的红利。现在，商业政策与算力供应正在改变。我们希望辨认这些变化的真实程度，而不是用一次涨价或一次技术突破概括整个时代。

## 封面故事 · 如何同历史告别

### 如何同历史告别（待成稿）

从主流 AI 厂商的计费变化切入，追问低成本、高额度、可预期的开发者使用条件是否正在退场。比较订阅承诺、实际可用额度、模型访问权、API 单价和任务完成成本；同时观察中国厂商能否持续提供具有竞争力的替代模型。

**核心判断待论证：** 资本从获客走向收益兑现，以及先进算力的获取障碍，可能同时改变普通开发者能够接触的智能水平。不能将商业化直接等同于所有模型涨价，也不能将新增供应受限写成中国已经没有任何英伟达 GPU。

研究入口：[GitHub Copilot 代码审查计费政策](https://github.blog/changelog/2026-11-25-copilot-code-review-billing-will-default-to-the-organization/) · [OpenAI Codex 计费说明](https://learn.chatgpt.com/docs/pricing?codex-pricing-plans=individual) · [Google Cloud 更新](https://cloud.google.com/blog/topics/inside-google-cloud/whats-new-google-cloud)。

## 本期调查 · 中国前沿模型的算力困局

### 如果下一代模型迟到一年（待成稿）

11 月 26 日路透社报道，中国模型研发面临芯片限制与反蒸馏措施的双重压力，并援引知情人士讨论智谱发布进度和月之暗面的迭代周期。对这些说法继续核对企业回应与监管原文。关注新增先进训练集群、境外算力访问、存量 GPU、国产替代的集群效率及软件生态；区分训练和推理，讨论迭代周期的累积影响，不预设中国模型必然失败。

[路透社原文（11 月 26 日）](https://www.reuters.com/world/china/us-chip-curbs-distillation-crackdown-threaten-chinese-ai-model-development-2026-11-26/) · [美联社报道（11 月 19 日）](https://apnews.com/article/922a7ccb3ee1b1336af112ace0e3b288) · [华盛顿邮报：仍存在受限芯片销售（11 月 25 日）](https://www.washingtonpost.com/world/2026/11/25/top-nvidia-chips-are-still-offer-china-despite-us-ban/)

## 产业与资本 · 红利流向哪里

### AI 的疯狂造富

阮一峰第 421 期周刊以 Anthropic 上市讨论员工股权财富。读这篇文章时，我们更关心技术增长所创造的收益怎样分配，以及开发者作为消费者和生产者的不同处境。员工财富估算须区分持股、归属、税费和实际变现。

[阮一峰原文](https://www.ruanyifeng.com/blog/2026/11/weekly-issue-421.html)

### MEI：工程能力不只是一张排行榜

Models Engineering Index 将多项评测综合为工程能力指数，并列出相对成本和 Token 使用量。可用于讨论成本与能力的权衡，但不代替真实项目测量，也不等同于实际订阅额度。

[访问 MEI](https://git-aarvin.github.io/mei/)

## 科学现场 · 智能仍在加速

### 一位数学家的历史现场

Scott Aaronson 记录数学研究中不断出现的新证明声明，以及研究者面对这一变化的震动。保留作者亲历的意义，同时区分模型公司声明、形式验证和独立学术审查。

[Scott Aaronson 原文](https://scottaaronson.blog/?p=10379)

### 从药物化学推理到湿实验

MedChemBench 与 GPT-6 蛋白设计研究分别提供基准和实验两类信号。合为一组科学短报；强调通用模型、专用模型与实验验证的分工，不将有限成果等同于临床有效性。

[MedChemBench](https://openai.com/index/introducing-medchembench/) · [蛋白设计研究](https://openai.com/index/gpt-6-models-demonstrate-intrinsic-protein-design-capabilities/)

## 工程现场 · 生成便宜之后，验证有多贵

### 我们需要重新学习如何谈论测试

Alperen Keles 对常见测试分类提出批评。这是 2025 年的延伸阅读，不是本周新报道。将测试范围、判定依据与资源约束带回 AI 工程的现实问题。

[原文：A Better Vocabulary for Testing](https://alperenkeles.com/posts/vocab-for-testing/)

### 从 Python 到 Rust：什么时候值得重写？

Anthropic 的 API 迁移复盘与 fast-anything 的热点移植工具形成对照。前者关注整条生产链的行为一致性，后者关注局部可回退替换；不把各自的自报基准直接横向比较。

[Anthropic 工程复盘](https://www.anthropic.com/research/migrating-api-to-rust) · [fast-anything](https://github.com/EL4CTEO/fast-anything)

### 真正关心工程的人也会使用工具

Ian Duncan 讨论 AI 对认真负责与敷衍工作的不同放大作用。这里关注工程师的判断、责任和组织给予他们的维护空间。

[Ian Duncan 原文](https://www.iankduncan.com/engineering/2026-11-19-smart-people-who-give-a-shit-use-tools)

## 人的现场 · 创造究竟为了什么

### AI 作为一种生活方式

Graham Dumpleton 在休假与接近退休的生活中重新发现开发软件的乐趣。与资本造富文章形成对照：技术的收益也可以是一个人能够重新选择自己的工作与生活。

[Graham Dumpleton 原文](https://grahamdumpleton.me/posts/2026/11/ai-as-a-lifestyle-choice/)

## 独立开发者与鬼集

- [Worker 755](https://github.com/gulivan/worker755)：把人类玩家置于 AI 经理的任务验收体系里；关注判断权与责任，尚未试玩。
- [PhoneBox](https://github.com/ersinkoc/phonebox)：把旧安卓设备变成桌面控制面板；关注设备再利用，尚未实测。
- [unkernel](https://github.com/pithings/unkernel)：在 WebAssembly 环境运行 Linux 内核；关注浏览器计算边界，安全与性能仍需实测。
- [Carry](https://carry.md/)：跨平台聊天历史导出与本地存储，作为数据可携带性的独立产品观察，不写个人关系。

## 历史 · 科学怎样进入公共知识

### 《物种起源》出版 167 周年

以达尔文 1859 年 11 月 24 日致 Huxley 的信为入口，观察科学理论的出版、争议与修订，而不是将历史简化成一个天才的瞬间。

[达尔文原始通信](https://www.darwinproject.ac.uk/view/letters/DCP-LETT-2550)
