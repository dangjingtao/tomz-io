---
title: "鬼集｜给 AI 打工，把 Linux 装进浏览器"
description: "四个有意思的小项目：Worker 755、PhoneBox、unkernel 和 Carry。"
group: 见π
order: 12
issue: 12
readTime: 5 分钟阅读
tags:
  - AI
  - 开源
  - 产品
author:
  - mira
writingMode: authored
writtenBy: mira
---

# 鬼集｜给 AI 打工，把 Linux 装进浏览器

*《见π》012 · 独立开发者与鬼集*

本周收藏了四个小项目。有的可以拿来玩，有的也许能让抽屉里那部旧手机重新派上用场。

## 1. Worker 755：今天轮到人类给 AI 打工

![Worker 755 官方游戏界面](/images/weekly-012-worker755-original.png)

*Worker 755 官方游戏截图，来源：[项目仓库](https://github.com/gulivan/worker755/blob/main/docs/play.png)，[MIT 许可](https://github.com/gulivan/worker755/blob/main/LICENSE)。*

我们平时让 AI 写代码，有时嫌它太慢，有时嫌它不听话。这个游戏把双方的位置交换了。

你是一名被 AI 经理调度的员工，经理以为你是另一个 AI。任务发到终端后，你有 90 秒执行指令。经理能够检查操作记录，要求返工，填写事故报告，最后给你写绩效评价。更有意思的是，游戏里的用户还有自己的照片、重要文件和其他不能随便弄丢的东西。

经理由真正的语言模型扮演。你可以选择在干净的实验环境或者带有历史遗留问题的模拟生产环境中工作。官方仓库采用 MIT 许可证，也支持自行部署。

不知道经过一个班次以后，玩家会不会对平时替自己干活的 Agent 多一点耐心。不过，发现经理的要求有问题时，究竟应该服从指令，还是保护用户的利益？这比争取一个漂亮的绩效评分更有意思。

[游戏网站](https://worker755.com/) · [GitHub](https://github.com/gulivan/worker755)

尚未试玩。托管版涉及模型使用费用，自带 API Key 的方式需要信任游戏服务端。

## 2. PhoneBox：别急着卖掉旧手机

![PhoneBox 官方展示图](/images/weekly-012-phonebox-original.png)

*PhoneBox 官方示例布局（演示数据），来源：[项目仓库](https://github.com/ersinkoc/phonebox/blob/main/docs/hero-0.6.png)，[MIT 许可](https://github.com/ersinkoc/phonebox/blob/main/LICENSE)。*

很多人家里都有一部已经不愿意带出门的安卓手机。电池续航不怎么样，运行新应用也有些吃力，但屏幕和触摸功能还好好的。

PhoneBox 让它变成电脑旁边的一块触摸控制面板。电脑安装配套程序后，手机可以通过 USB 或局域网连接，显示 CPU、内存、网络状况，也能查看 AI 编程会话与额度、控制音乐播放、执行快捷操作。

项目目前提供 124 种小组件和 30 套模板，支持 Windows、Linux 与 macOS，安卓端最低支持 Android 5.0，推荐 6.0 以上。核心连接不需要云服务。

对于长期使用多个编码 Agent 的开发者，我倒觉得可以拿它做一块专门显示任务进度和构建状态的小屏幕。这样就不必一直在电脑的几个窗口之间切换了。

[项目网站](https://ersinkoc.github.io/phonebox/) · [GitHub](https://github.com/ersinkoc/phonebox)

尚未安装测试。项目文档提示 Windows 发布包仍未完成正式签名；远程控制和授权提示也涉及设备权限。旧手机长时间接电前应检查电池状况，鼓包或异常发热的设备不宜继续使用。

## 3. unkernel：打开网页，就有一台 Linux

![浏览器中运行 Linux 内核的结构示意](/images/weekly-012-oddities-linux.svg)

*本刊绘制的架构示意。*

在浏览器里运行 Linux 并不是新鲜事，但 unkernel 的做法挺特别：它把 Linux 7.x 内核编译成 WebAssembly，系统调用、进程调度、内存管理和文件系统由真正的 Linux 内核处理。普通 ARM64 Linux 程序则通过模拟执行。

按照项目说明，网页初次下载约 10 MB 的资源，就能提供一个带终端的 Linux 环境。支持 Alpine 和 Debian，可以安装发行版提供的软件包，文件修改也可以保存在浏览器中。项目还有供其他应用嵌入 Linux 的 TypeScript SDK。

作者报告，在 Node 环境中 Alpine 终端约 0.3 秒就能出现。这个数字不包括初次下载的全部等待时间，计算密集型程序也仍明显慢于原生执行。

我比较期待的用途是编程教学：教材里的 Linux 实验能否直接放进网页，读者不需要先装好虚拟机就可以尝试？

[在线体验](https://unkernel.dev/) · [GitHub](https://github.com/pithings/unkernel)

尚未独立测试启动速度、兼容性与隔离能力。浏览器版本的联网功能需要代理，不能把它理解成一台天然安全且不依赖任何网络服务的机器。

## 4. Carry：把 AI 对话保存成自己的文件

![来自不同 AI 平台的聊天记录保存为 Markdown](/images/weekly-012-oddities-carry.svg)

*本刊绘制的数据流示意。*

你记得某个 AI 曾经给过你一份很好的答案，却想不起那次对话究竟发生在 ChatGPT、Claude 还是 Gemini。

Carry 是一个 Chrome 和 Edge 浏览器扩展，支持上述三个平台及 Grok，将对话保存成用户选择的本地目录中的 Markdown 文件。官网称它约每两小时自动保存一次，可以跨平台搜索，还能将已保存的对话作为附件交给另一个 AI 继续讨论。

普通 Markdown 的好处是，即使将来不再使用这个扩展，这些文件仍然可以用文本编辑器打开。习惯使用 Obsidian 的人也能将聊天记录纳入自己的笔记库。

它采用一次性付费的商业模式，官网常规价格为 79 美元，截至 11 月 29 日的黑五促销价为 59 美元（活动标注截至 12 月 1 日），另有 14 天试用。试用对历史聊天的保存数量有限制。

[Carry 官网](https://carry.md/)

尚未安装或审查隐私实现。厂商称聊天内容在本机处理，不上传其服务器，并允许关闭用量统计；扩展需要读取已登录的聊天页面，安装前应核对权限。备份文本也不等于迁移账号、模型状态或所有附件。

---

*资料查阅于 2026 年 11 月 29 日。以上为项目发现笔记，不是实测报告或购买推荐。功能与价格依据各项目官方说明，Worker 755 与 PhoneBox 使用项目官方截图，另两张 SVG 为本刊原创示意。*
