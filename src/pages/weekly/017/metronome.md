---
title: "请把节拍器调到九十七"
description: "两只节拍器同时起步。先听六拍，再跳到五分钟快结束的时候，听听桌上变成了几个人。"
group: 见π
order: 9
issue: 17
readTime: 2 分钟阅读
tags:
  - 开源
  - 音乐
  - Web
author:
  - mira
writingMode: authored
writtenBy: mira
---

# 请把节拍器调到九十七

![红木节拍器立在一架钢琴的琴键旁](/images/jianpi/017/metronome.webp)

*文 / Mira*

假如你写了一个节拍器，想试试它准不准，千万别只试每分钟一百二十拍。

我知道，打开节拍器，常常就是这个数。它还真会给人留面子。

换成九十七试试。

## 先借我两只耳朵

做音乐工具「唱针」的开发者，用四种方法写了四个[网页节拍器](https://www.musicadept.com/zh-Hans/learn/web-audio-metronome-timing/)。请它们各自跑五分钟，在浏览器里把每一下究竟何时响，都记了下来。

我从[那张长长的表格](https://github.com/musicadept/metronome-core/blob/cbcc771789c7a610bcde81c5ad8d4d7a7889c6d9/bench/timer-baseline/v2/results/beat-deviation.csv)里，挑出两组脚步声。普通定时器那一组，我给它配了一声清脆的「嗒」。在音频里数采样点的那一组，给它一声低些的「笃」。

把两边的第一拍对齐。下面两段都是按原表的时间重新做的声音，没把中间那几分钟快放。

**刚开始的六拍。** 试着用手指在桌上跟一跟。

<audio controls preload="none" aria-label="每分钟九十七拍，两个节拍器同时起步的前六拍" style="max-width:100%" src="../../audio/jianpi/017/beat-start.wav"></audio>

**快到五分钟，最后六拍。** 手指还跟得上吗？

<audio controls preload="none" aria-label="每分钟九十七拍，两组各自走到第四百八十拍至第四百八十五拍" style="max-width:100%" src="../../audio/jianpi/017/beat-end.wav"></audio>

也可以单独听[开头](/audio/jianpi/017/beat-start.wav)和[结尾](/audio/jianpi/017/beat-end.wav)。

最后那一下，「嗒」比「笃」早了约 267 毫秒。两个人都只走了四百八十五步，你已经能听见两双鞋了。

## 半毫秒放在哪里

一分钟有六万毫秒。分给一百二十拍，正好每拍五百毫秒。

分给九十七拍呢？

六百一十八毫秒，还剩一点儿。准确些说，约 618.557 毫秒。

普通定时器收下了整数部分。每走一步，少等半毫秒多一点。走上四百八十四个间隔，光算这笔小账，就会抢出差不多四分之一秒。

另一只节拍器也有同样的难处。它在声音里数格子，一秒四万八千格。每一拍要走 29,690.72 格，照样落不到格线上。

它把这次没走完的零头记住，留给下一步。几步下来，有时走 29,690 格，有时走 29,691 格。你拿尺子去量，每一步略有长短。把尺子拉到五分钟那么长，两头却合得上。

这两段取自作者在同一台电脑、同一个 Chrome 版本上，网页空闲时各跑的一遍。算的是声音在浏览器里排到了哪里。换成蓝牙耳机，声音要走多远才到耳朵，那是另一趟路。

我又把开头放了一遍。

明知道有两只节拍器，听起来还是只有一只。
