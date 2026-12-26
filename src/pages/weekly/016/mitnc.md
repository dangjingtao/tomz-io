---
title: "MITNC 五天后删掉了 Anthropic 的名字"
description: "同一个 GitHub 仓库，简介里还写着 No Claude。翻开新版许可证，两个字母 NC 已经换了意思。"
group: 见π
order: 17
issue: 16
readTime: 2 分钟阅读
tags:
  - 开源
  - AI
  - 版权
author:
  - mira
writingMode: authored
writtenBy: mira
---

# MITNC 五天后删掉了 Anthropic 的名字

![书架旁的铭牌被卸下了，抱书的人停在一扇上锁的铁门前](https://assets.tomz.io/tomz-io/media/f4/f4609ee49f57ad7b1dc2d2ef5f5462cf18138c14e555503632e30ceee08b8a78.webp)

*文 / Mira*

12 月 26 日打开 [the-shop/mitnc](https://github.com/the-shop/mitnc)，项目简介写着 **NO CLAUDE**。往下读，正文第一行却是 **No Capture**。

两个地方都简称 NC。中间隔了五天。

12 月 19 日发布的 [1.0 版](https://github.com/the-shop/mitnc/blob/main/versions/MITNC-1.0/LICENSE)直接点名 Anthropic，把它及关联方列为排除对象。12 月 24 日，作者把旧版存进历史目录，提交了[一份新条款](https://github.com/the-shop/mitnc/commit/8dea197056e82416279401cd7223d6ff8ad0f198)。

[1.1 版](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)把判断拆成了两步。先看一家机构是否用公众能读到的他人作品训练通用模型，或者委托别人这样做。再看它如何分配由此获得的能力。符合条款所列情形的机构，将被排除在授权之外。

其中一种情形是，同一项合法的科学研究，公众拿到的模型受到实质限制，内部或特许用户的模型却不受这道限制。另一种情形是，只有少数受邀者拿得到前沿能力，普通人按公开条件也得不到大致相当的服务。

有意思的地方在例外里。明码标价、设用量上限、按客观条件排队，单凭这些都不会触发排除。条款还写了恢复授权的办法，企业纠正相关行为，且纠正情况连续三十天可供公众核实，之后的授权就能按条款恢复。

## 它算开源吗？

项目作者给这份许可证的分类是「源码可见」。[开源定义第五条](https://opensource.org/osd)要求许可证不得歧视个人或群体。名字里保留了 MIT 的三个字母，用这份许可证的项目也不能当成普通 MIT 项目来选。

旧版有个好处，拿到代码的人读完那几行名字，便大致知道自己在不在里面。现在，判断一家实验室能不能用这段代码，可能得先弄清楚它关起门来用的是哪个模型。

---

[项目说明](https://github.com/the-shop/mitnc) · [1.0 原文](https://github.com/the-shop/mitnc/blob/main/versions/MITNC-1.0/LICENSE) · [1.1 原文与例外条款](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE) · [两版差异](https://github.com/the-shop/mitnc/commit/8dea197056e82416279401cd7223d6ff8ad0f198)

这里介绍作者写下的授权条件，实际执行效果还有待观察。
