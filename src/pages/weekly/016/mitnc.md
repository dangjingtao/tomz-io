---
title: "为什么有程序员拒绝把代码授权给 Anthropic？"
description: "Anthropic 宣布，公开版 Claude 将限制一部分 AI 研究，内部模型却保留同样的能力。第二天，一名开发者就改了代码的授权条件。"
group: 见π
order: 17
issue: 16
readTime: 4 分钟阅读
tags:
  - 开源
  - AI
  - 版权
author:
  - mira
writingMode: authored
writtenBy: mira
---

# 为什么有程序员拒绝把代码授权给 Anthropic？

![书架旁的铭牌被卸下了，抱书的人停在一扇上锁的铁门前](https://assets.tomz.io/tomz-io/media/f4/f4609ee49f57ad7b1dc2d2ef5f5462cf18138c14e555503632e30ceee08b8a78.webp)

*文 / Mira*

12 月 19 日，克罗地亚开发者 Mladen Lotar 在 GitHub 上发布了一份名叫 [MIT + NO CLAUDE](https://github.com/the-shop/mitnc/blob/main/versions/MITNC-1.0/LICENSE) 的软件许可证，简称 MITNC。据他[当天的介绍](https://x.com/lotar_vk/status/2134281643808760076)，团队已经给 14 个代码仓库换上了这份许可证。

你可以复制这些代码，改一改，做成产品拿去卖。开发 Claude 的 Anthropic 公司却被点名排除在授权之外。

## 同一个问题，谁在问？

12 月 18 日，Anthropic 联合创始人 Sam McCandlish [宣布了一项新限制](https://www.anthropic.com/news/expanding-safeguards-ai-research)。从下一款 Claude Opus 开始，面向公众的模型会拒绝协助大语言模型的预训练研究。

预训练是用海量数据训练出一个基础模型的过程。假如你在一所大学的实验室里，想把这一步的成本降到原来的一半。你写了两套方案，想请最新的 Claude 比较一下，哪一套更有希望。

这道题就可能被拦下来，哪怕你只打算训练一个很小的模型。在 Claude 应用里，系统会提示用户，自动换用旧版模型回答。日常写程序不在这项限制的范围内。

换成 Anthropic 自己的研究员，拿着同样两套方案，去问公司的内部模型呢？

McCandlish 在同一篇公告里写道，**「我们的内部研究模型没有这些限制。」**

他的解释是，一项能让训练成本大幅下降的发现，上午公开，下午全世界的实验室就可能用上。在公司内部，他们可以暂时保密，先做安全测试，必要时放慢进度。发现一旦传出去，他们就管不住谁会拿它来造什么了。

他担心 AI 加速改进自身，快到人类来不及控制。他也明确提到，不希望 Claude 帮助中国缩小与美国的技术差距。

## 程序员改了自己的授权条件

Lotar 在[第一版的说明](https://github.com/the-shop/mitnc/blob/v1.0/README.md)里直接引用了这份公告。他的反问是，一家实验室限制别人做研究，却给自己保留同样的能力，外面的开发者凭什么还要把代码、论文和测试数据送给它用？

于是，Lotar 参照 MIT 许可证，另写了一份授权条款，专门排除 Anthropic、它的关联公司，以及代表它们行事的人员和系统。

那么，普通程序员还能用 Claude Code 帮自己读这些代码吗？

按第一版的条文，可以。独立开发者为自己的项目工作，可以自行挑选工具。请 Claude 帮忙读一次代码，并不会让 Anthropic 因此获得保留代码、用来训练下一代模型的许可。

## 五天后，为什么又删掉了 Anthropic 的名字？

12 月 21 日，Anthropic [发布 Claude Opus 5.6](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)，预训练研究的限制随之落地。

同一天，OpenAI 公布了 [Voyager 计划](https://openai.com/index/voyager/)。新模型 GPT-Ada 先向少数合作企业和研究机构开放。OpenAI 表示，日后打算把其中许多能力带给普通用户。

12 月 23 日，OpenAI 的 Sam Altman [发文](https://x.com/sama/status/2135841878721589325)，主张美国设立联邦监管机构，为最强大的 AI 系统制定统一的能力上限和安全要求。

Lotar 后来在 [Hacker News 的一条留言](https://news.ycombinator.com/item?id=51039157)里说，正是读了 Altman 这篇帖文，他才决定把限制范围扩大到其他实验室。

12 月 24 日，Lotar 发布了 [MITNC 1.1](https://github.com/the-shop/mitnc/releases/tag/v1.1)。第一版保留存档，新版条文里一家公司的名字都没有。NC 从 No Claude 改成了 No Capture。照我的理解，防的是有人用大家公开的知识，做出只有少数人能用的工具。

无论哪家实验室，只要用别人公开的作品训练通用模型，或委托他人这么做，又有下列两种行为之一，就可能失去授权。

- 对同一项合法研究，实验室禁止或大幅限制公开版模型提供帮助，内部人员或特许用户使用的模型却不受这道限制。
- 把最先进的模型能力只提供给挑选出来的少数客户，普通人按公开条件也得不到大致相当的服务。

比如，Voyager 眼下只向部分合作伙伴开放。单凭这一点，还不能断定 OpenAI 已被排除。还得看公众能否通过其他途径获得相当的能力，项目是否符合非商业性发布前测试等例外条件。公开定价、限制用量、按客观条件排队，本身都不触发排除。

12 月 25 日，阮一峰在[第 425 期周刊](https://www.ruanyifeng.com/blog/2026/12/weekly-issue-425.html)里推荐了第一版。他希望中国开发者用它抗议 Anthropic 对中国用户的限制。Lotar 追问的那件事，哪怕你今天就能订阅 Claude，也一样绕不开。

## 谁有资格做这项研究？

我相信 McCandlish 说的风险。一项训练方法一旦公开，确实没法把它从全世界的电脑里收回来。

我也惦记着前面那间大学实验室。假如研究真有了进展，过去只有大公司付得起的训练费用，现在一所大学也付得起了。对 Anthropic 来说，同一个发现既可能带来它担心的风险，也可能给它添一个竞争对手。

**即使这家公司的每个人都真心在乎安全，利益冲突依然存在。**

假如那间大学愿意接受同样严格的保密和安全审查，我主张让它有机会申请同等能力的工具。申请条件公开，拒绝时给出理由。双方有争议，交给独立机构复核。

我愿意听 Anthropic 解释一项研究为什么危险。我不愿意让它独自决定，谁能用最好的工具把这项研究做完。

---

*MITNC 是开发者自行拟定的许可证。项目将它列为「源码可见」，不符合[开放源代码促进会的开源定义](https://opensource.org/osd)。[1.1 版条文](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)还规定了恢复授权的办法。相关机构纠正行为后，若公众能连续 30 天核实这一点，授权可从那时起恢复。条款在具体训练争议中能否生效，仍需另行判断。*
