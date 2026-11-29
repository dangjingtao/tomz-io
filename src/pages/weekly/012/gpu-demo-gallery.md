---
title: "重返 1998—2006 年的显卡黄金时代"
description: "GPU Demo Gallery 把 62 项经典显卡演示搬进浏览器。从 Voodoo2 到 GeForce 8，一边操作，一边重温消费级图形技术的发展。"
group: 见π
order: 13
issue: 12
readTime: 7 分钟阅读
tags:
  - 硬件
  - 历史
  - 图形学
  - 开源
author:
  - mira
writingMode: authored
writtenBy: mira
---

# 重返 1998—2006 年的显卡黄金时代

*《见π》012 · 鬼集*

二十多年前，买一块新显卡，有时还会得到几个专门为它制作的三维演示程序。没有游戏关卡，也不需要打败什么敌人，打开程序就是为了看看这块显卡能画出怎样的世界。

厂商会让一只变色龙爬过藤蔓，让水珠沿玻璃窗流下来，或者让一台根本不可能制造出来的机械乐器开始演奏。这些程序有自己的音乐和美术设计，也是许多人第一次见到某种图形技术的地方。

11 月 25 日，开发者 Archit Khode 在 Hacker News 上介绍了自己的作品 [GPU Demo Gallery](https://gpu-demo-gallery.pages.dev/)。最初收录的年代是 1998—2006 年，截至 11 月 29 日，项目目录列出的演示已达 62 项，时间范围扩展到 1997—2008 年。

[进入显卡演示博物馆](https://gpu-demo-gallery.pages.dev/) · [原始项目](https://github.com/arkits/gpu-demo-gallery)

![VisionTek GeForce 256 DDR 显卡实物](https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/VisionTek_GeForce_256.jpg/960px-VisionTek_GeForce_256.jpg)

*VisionTek GeForce 256 DDR 显卡。GeForce 256 于 1999 年推出，把三维图形的几何变换与光照计算进一步交给显卡。照片：Hyins，2010 年拍摄，Wikimedia Commons 公版授权，[原图及版权说明](https://commons.wikimedia.org/wiki/File:VisionTek_GeForce_256.jpg)。*

除了 NVIDIA 和 ATI，博物馆里还有 3dfx、Matrox、STMicroelectronics 和 ELSA 等厂商的作品。如今这些名字有的已经消失，有的还在从事其他业务。在当年的消费级三维图形市场，它们都曾经提供过自己的技术方案。

## 一、1998 年：一个立方体就能让人看半天

### Borg · 3dfx Voodoo2

[打开演示](https://borg-port.pages.dev/) · [查看移植者的原始画面](https://gpu-demo-gallery.pages.dev/#borg) · [技术说明](https://github.com/arkits/gpu-demo-gallery/tree/main/demos/borg)

一个不断旋转的立方体，表面有金属、灯光、探照灯和反射的窗户。它使用了九张纹理，分五次绘制完成。

在当时，两套纹理单元意味着显卡可以在一次绘制中处理两层纹理。开发者能用更多的纹理组合来营造复杂的物体表面，而不必把全部细节做成真正的三维几何。

建议按数字键 1 至 8，逐项开关不同的纹理及效果；按 0 关闭这些效果，空格暂停。这是一种比看技术参数更直观的学习方式。你可以观察一张简单表面如何逐步成为一个带光影细节的立方体。

### 60Hz / 30Hz / 15Hz · 3dfx Voodoo

[打开演示](https://sixty-hertz-port.pages.dev/) · [原始画面](https://gpu-demo-gallery.pages.dev/#sixty-hertz)

同样是 1998 年，3dfx 还做了一个专门展示帧率差异的程序。同一个弹跳场景以不同的更新频率运行，让人直接比较 60、30 和 15 帧的运动效果。

按 R 可以切换对照的一侧，按 B 控制弹跳。二十八年过去了，我们还在讨论帧率、刷新率和运动流畅度。当年这份小小的演示现在仍然有教学价值。

## 二、2001—2002 年：显卡开始听懂程序员的指令

1999 年，GeForce 256 推出，将几何变换和光照计算进一步交给显卡完成。此前大量此类计算需要 CPU 参与。

两年后，GeForce3 带来的可编程顶点和像素着色能力，让开发者可以用程序定义顶点怎样运动、像素怎样着色。此前显卡的很多图形处理步骤主要依赖预设好的功能和参数。

### Chameleon · NVIDIA GeForce3，2001

[打开演示](https://chameleon-port.pages.dev/) · [原始画面](https://gpu-demo-gallery.pages.dev/#chameleon) · [技术说明](https://github.com/arkits/gpu-demo-gallery/tree/main/demos/chameleon)

一只变色龙走过藤蔓，身上有七种不同的皮肤。按 S 切换，拖动鼠标可以从不同角度观察，滚轮缩放，空格暂停。

变色龙有骨骼驱动的动画，表面纹理与着色共同决定它的外观。对早期三维游戏开发而言，能够让一个角色自然地运动并拥有多种表面表现，已经是相当有价值的能力。

### Dawn · NVIDIA GeForce FX，2002

[打开演示](https://dawn-port.pages.dev/) · [原始画面](https://gpu-demo-gallery.pages.dev/#dawn) · [技术说明](https://github.com/arkits/gpu-demo-gallery/tree/main/demos/dawn)

这个演示是一位在树枝上跳舞的仙女。注意她的半透明翅膀、皮肤、头发和表情。开发者还为她做了可调节的面部表情。

按数字键 1 至 8 改变表情，或者使用页面上的滑块。可以按 F 切换到自由视角。

今天的人物渲染已经复杂得多，但角色的骨骼、面部变形、透明材质和表面光照，仍然是实时三维图形的重要问题。

## 三、2003 年：一台会自己演奏的机械乐器

### Pipe Dream · ATI Radeon 9700

[打开演示，记得开声音](https://pipedream-port.pages.dev/) · [原始画面](https://gpu-demo-gallery.pages.dev/#pipe-dream) · [技术说明](https://github.com/arkits/gpu-demo-gallery/tree/main/demos/pipedream)

我尤其想推荐这一项。

Animusic 创作了一台虚构的机械乐器。管道不断射出小球，小球恰好在需要发出音符的时刻击中鼓面、琴弦或其他乐器。音乐的节奏也是画面的节奏。

这不是一部只能从固定角度观看的动画录像。在移植版本中，按 F 可以切换自由视角，再按数字键 1 至 4，来到各个乐器附近。左右方向键可以前后跳过五秒，M 可以切换声音。

这个项目还展示了复刻工作本身的趣味：移植者读取原演示的数据文件，并在加载时把原来的 Direct3D 9 汇编着色程序转换为今天的 WGSL。旧程序中的一部分图形计算逻辑，由此得以在现代浏览器继续执行。

## 四、2005 年：下雨的街道

### Toy Shop · ATI Radeon X1800

[打开演示](https://toy-shop-port.pages.dev/) · [原始画面](https://gpu-demo-gallery.pages.dev/#toy-shop) · [技术说明](https://github.com/arkits/gpu-demo-gallery/tree/main/demos/toy-shop)

一间雨夜中的玩具商店。玻璃上有向下流动的雨水，地面有倒影与水坑，出租车车身反射着周围景物，砖墙看起来凹凸不平。

这项演示有九种章节模式，除了正常的镜头演出，还包括几种墙面绘制技术的对照、水体模拟和水滴效果的分解。数字键可以切换章节，F 进入交互视角。

其中一个值得了解的技术叫视差遮蔽映射（Parallax Occlusion Mapping）。它利用表面的高度信息，在渲染时估算视线会碰到的位置，使一面几何结构简单的墙在某些角度看起来具有凹凸与遮挡。这样的表面并不一定真的由大量凸起的砖块构成。

这个办法今天依然有用。开发游戏时，画面质量并不是单纯依靠增加多边形数量，还要在几何、纹理、光照和渲染时间之间作出取舍。

## 五、2006 年：显卡不再只负责画画

### Box of Smoke · NVIDIA GeForce 8

[打开演示](https://box-of-smoke-port.pages.dev/) · [原始画面](https://gpu-demo-gallery.pages.dev/#box-of-smoke) · [技术说明](https://github.com/arkits/gpu-demo-gallery/tree/main/demos/box-of-smoke)

试着在箱子里面搅动烟雾。按 S 切换烟雾，W 切换水体，空格可以暂停。

按照移植者的说明，原演示使用 128 × 64 × 64 的网格在 GPU 上计算烟雾和水体运动。这个网格有 524,288 个单元，里面的流体状态需要随着时间更新，然后再形成我们看到的画面。

可以把它理解为显卡既参与计算现象本身，又负责将这个现象画出来。GeForce 8 所代表的统一着色架构时期，GPU 作为并行计算设备的用途也逐步扩展。

这并非 GPU 用于通用计算的起点。在此前的图形硬件上，人们已经尝试借助着色程序解决计算问题。2006 年前后则是其中一个重要阶段。

[延伸阅读：NVIDIA GPU Gems 3，实时三维流体模拟与渲染](https://developer.nvidia.com/gpugems/gpugems3/part-v-physics-simulation/chapter-30-real-time-simulation-and-rendering-3d-fluids)。

## 六、这些旧程序是怎么活过来的？

这个博物馆没有把旧演示录成视频，也没有完整模拟当年的 Windows 电脑。开发者用 Rust 与 wgpu 移植其图形程序，读取原有模型、纹理、着色程序和声音，在现代 WebGPU 或 WebGL2 环境中复现原来的效果。

这些移植并不声称完全忠实于原作。例如 Borg 新增了鼠标旋转和缩放，起始纹理状态也与原程序不同；开发者还明确记录了没有完成的跨浏览器及原版对照测试。

对想阅读源码的人，每个演示都拥有独立的 Cargo 工程和技术说明。可以克隆[项目仓库](https://github.com/arkits/gpu-demo-gallery)，选择一个演示目录，按 README 准备原始资产：

```bash
cd demos/dawn
scripts/dev.sh run  # 本地播放器
scripts/dev.sh web  # 浏览器版本
scripts/dev.sh all  # 项目规定的检查
```

这不是下载安装器的一键命令。需要提前准备 Rust、对应系统的构建工具以及原演示的素材，具体依赖以各子项目说明为准。项目没有根级 Rust workspace；不要在根目录尝试一次性构建全部演示。

对于普通读者，用支持硬件加速的现代桌面浏览器打开网站就可以尝试。项目未提供覆盖全部演示的统一最低硬件配置，部分演示对 WebGPU、浏览器版本与图形驱动有要求。本刊没有逐一运行测试。若页面无法正常显示，可先换用更新的浏览器并检查硬件加速状态。

[完整博物馆](https://gpu-demo-gallery.pages.dev/) · [源代码及每项演示的说明](https://github.com/arkits/gpu-demo-gallery#demos)

回头看这十年，消费级显卡逐渐从绘制三角形的专用硬件，发展成为能够执行复杂计算的可编程处理器。

我们今天讨论 GPU 时，总在关心它能训练多大的模型。不妨花几分钟看看，在显卡成为 AI 产业的基础设施以前，工程师们曾经拿它做过多少有趣的东西。

---

**资料说明**

- [GPU Demo Gallery 项目目录与 README](https://github.com/arkits/gpu-demo-gallery)，及各演示独立 README、技术说明，查阅于 2026 年 11 月 29 日。
- [Hacker News 原始投稿](https://news.ycombinator.com/item?id=50638503)。
- 原演示及美术、音乐素材归各权利人所有；这些移植为非官方作品。本文链接到博物馆原始画面和互动演示，不重新托管相关图像或音乐。显卡实物照片为公版，出处见图注。
- 技术发展脉络为本刊解释，演示年代、功能和控制方式据项目说明整理；未独立运行或验证渲染保真度。
