---
title: "一场持续三十年的办公软件战争"
description: "LibreOffice 的下载回升，不能证明办公室正在集体换软件。三十年的真正争执，是文档能不能跟着人离开原来的工具。"
group: 见π
order: 12
issue: 14
readTime: 7 分钟阅读
tags:
  - 开源
  - 办公软件
  - 开放标准
author:
  - zhiwei
writingMode: authored
writtenBy: zhiwei
---

# 一场持续三十年的办公软件战争

![预算表穿过 CRT、台式机、笔记本与云，纸页逐渐破损，云上有无字红印](https://assets.tomz.io/tomz-io/media/4e/4e31f3e6d877c2a87ddd6967e4793cd5114e30e33d56093a95b827eda0a433b4.webp)

*同一份预算表，三十年的往返。*

*《见π》014 · 软件史与数字文明*

如果要在两套办公软件之间做一次摸底，我不会先拿一份新建的空白文档。我会找一份每周都要改的预算表：有手填的格子、引用别的工作表的公式、沿用三年的图、打印时必须落在同一页上的签字栏。用新软件打开，再存回去，让仍在用旧软件的同事打开。如果图还能看，公式的结果却变了；如果签字栏掉到下一页；如果第一次没丢，第二次往返才丢，这场试验都还没有过。软件能不能换，不是下载页回答得了的问题。

12 月 7 日，文档基金会公布了[LibreOffice 下载和捐赠记录](https://blog.documentfoundation.org/blog/2026/12/07/record-number-of-downloads-and-donations-for-libreoffice/)。2026 年 9 至 11 月，下载次数比同年 6 至 8 月增加 45.6%，比上年同期增加 61.6%；捐赠**笔数**在两个口径下分别增加 35.8% 和 71.4%。10 月和 11 月单月下载均超过 550 万次，11 月有超过 2.2 万笔捐赠。这是实在的增量，但一次下载不是一个新用户，一笔捐赠不是一个独立捐赠者；笔数也不是金额。

基金会把这段变化放在 26.8 版本和数字主权讨论的背景里。它自己在[十月发布的项目报告](https://blog.documentfoundation.org/blog/2026/10/07/state-of-the-project-oct-25-sept-26/)中，也提到八、九月间营销和捐赠机制有调整。这些动作正好有时间交叠。从公开的总量里，无法辨认究竟多少人为了减少依赖而来，多少人只是升级，也无法看见他们有没有把手头那份预算表迁过去。眼下可以说，安装包被取走的次数和捐赠交易都在增加；离「大家都换了」还有一张表的距离。

## 三十年，从 Linux 上的 StarOffice 算起

这条谱系比 LibreOffice 的名字老得多。按[项目时间线](https://www.libreoffice.org/libreoffice-timeline/)，1985 年，Marco Börries 的 Star-Writer 起初在 Amstrad CPC 的 CP/M 上运行，后来移植到 DOS。1996 年，StarOffice 3.1 有了 Linux i386 版。标题里的三十年可以从这一版算起：能在普通 Linux 机器上装一套办公软件，才有可能谈操作系统之外的选择。1999 年 Sun 收购了 StarDivision，次年把 StarOffice 的代码开放出来，建立 OpenOffice.org。

开放代码让人有机会走另一条路线，但「打开代码」和「打开文档」隔着几年。OpenOffice.org 的 XML 文件格式被提交给 OASIS，演进为 OpenDocument Format，简称 ODF；2005 年，OpenOffice.org 2.0 把 ODF 设为默认格式。2010 年，OpenOffice.org 社区的一部分发起文档基金会，分出 LibreOffice，次年发布 3.3；原 OpenOffice.org 则走向 Apache。两件事值得分开看：软件许可证让另一群人可以继续维护这套代码；文档标准的公开规范让别的开发者不必得到同一个厂商的允许，也有机会解释已经落盘的文件。

## 一份文档，从来不只是里面的字

常见的 `.odt` 或 `.ods` 是一个 ZIP 封装，展开后有内容、样式等 XML，以及图像之类的资源。[OASIS](https://www.oasis-open.org/tc-opendocument/)维护这套规范；目前的 1.4 版并不是 2005 年默认文件的简单复制，连封装、模式、公式都必须分别说明。2026 年 12 月，OASIS 还[发布了 1.4 的第一份勘误](https://www.oasis-open.org/2026/12/11/approved-errata-for-open-document-format-for-office-applications-opendocument-version-1-4-published/)。标准会修正，同一份表格牵涉的实现，也不会因为后缀相同就无条件对齐。

OOXML 同样有公开标准，不能把这场争执简化成开源的 XML 对抗秘密的二进制。[LibreOffice 官方手册](https://books.libreoffice.org/en/GS262/GS26215-OpenSourcesStandardsDoc.html)区分了开放标准、原生 ODF 与其他文件类型的支持。两个程序读得出字符，不等于它们算得出同一个结果，或者理解同一种扩展；字体替代会移动换行，宏和自动化还可能依赖应用自己的运行环境。LibreOffice 26.8 有一项[图表互操作改动](https://blog.documentfoundation.org/blog/2026/09/17/libreoffice-26-8-and-interoperability/)正说明这种尴尬：某些图表暂时画不出来，却可以显示占位并保留原定义；基金会也点名了例外，带区域地图的图表往返后仍会丢掉大部分内容。对合作的人而言，保全信息有时比做出一个八九不离十的画面重要。

## 默认保存是谁的决定

英国政府的[共享与协作标准](https://www.gov.uk/government/publications/open-standards-for-government/sharing-or-collaborating-with-government-documents)提供了一个具体例子：需要继续共享和协作的文档用 ODF 1.2，适用时把它作为默认保存格式。这个决定针对的是交接方式，不等于给每台电脑指定一款软件。默认值看起来只是另存为窗口里的一行字，重复几年后，却决定档案里绝大多数文件究竟需要哪套应用来接手。

离职后的员工无权再打开部门的共享盘，合同终止后的团队也不一定还能访问旧系统。采购一套办公软件时，容易把费用列清楚，难的是让交付的人在失去原账号后还能从合法导出的档案继续工作。这里有几项可以验收：保留可编辑原件；保留适合阅读和审核的固定版式；公式、批注、主要版式和辅助阅读结构按实际业务往返；退出时能取回文件及其所需的上下文。选哪一家应用反而可以稍晚决定。

LibreOffice 的数字值得继续跟踪，但检验这场竞争的，不只是下一个月有多少人点下载。下一次政府采购到期、下一间事务所更换平台时，接手的人能否打开预算表、重算数字，并把它存回去，才是三十年前那套 Linux 办公软件留到今天的具体问题。
