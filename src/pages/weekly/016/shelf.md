---
title: "把书借给朋友，让 Shelf 催他还"
description: "把几本纸书拍给 Shelf，朋友就能在你的书架上找书。借书的人没注册，也能用一封邮件确认收到了哪一本。"
group: 见π
order: 26
issue: 16
readTime: 2 分钟阅读
tags:
  - 开源
  - 阅读
  - 产品
author:
  - mira
writingMode: authored
writtenBy: mira
---

# 把书借给朋友，让 Shelf 催他还

![Shelf 官网中文演示。Dewey 在朋友 Maya 的书架上找到了《皮拉内西》，代为发出借阅申请](https://assets.tomz.io/tomz-io/media/a8/a808635917fa3fd040fe96109ed7732a1876f96cf714e9ad6558350b940795c8.webp)

*文 / Mira*

把书借给朋友，难写的是第二条消息。

头一条好写。「我家有，星期六给你带去。」

过了半年，想把书收回来，还得想个听着不那么像催人的理由。

[Shelf](https://shelf.is/) 是一个给朋友、同事和读书会共用的开源书架。借出时就约好归还日期。到期前、到期当天、逾期以后，系统会给借书人发提醒。没读完，还可以申请续借。

## 先让朋友知道你有什么书

在网页上可以按书名搜索，或拿手机接连扫几本书的条形码。想一次录好几本书，可以把书摊开，封面或封底朝上，拍照通过 WhatsApp 发给 Shelf 的图书管理员 Dewey。按[官网的说明](https://shelf.is/how)，一张照片最多放十本。

Dewey 也管找书。题图是官网的中文演示。有人想读《皮拉内西》，问了一句谁家有。Dewey 找到朋友 Maya 的那本，征得提问者同意，替他发去了借书申请。

默认能看书架的是你的朋友和所在借阅小组的成员。用托管版要留意，[照片会交给服务商处理](https://shelf.is/privacy)。要是只想借出一排书里的三本，我会把这三本抽出来单拍。

## 借书的人可以没有账号

出借人填一个邮箱，对方就能收到确认邮件。

我翻了项目的代码。书主人点了[已经交书](https://github.com/shimondotcom/shelf/blob/main/server/functions/markGuestLoanHandedOver.js)，系统记一个时间。借书人从邮件里[确认收书](https://github.com/shimondotcom/shelf/blob/main/server/functions/confirmGuestLoan.js)，系统另记一个时间，再通知书主人。

星期五把书搁在传达室，星期一朋友下班顺路取走。这中间隔着一个周末。我喜欢它把这两笔账分开记，更喜欢朋友来拿书的时候，用不着先注册一个账号。

要给读书会用，我会从下次聚会时大家准备借出的那几本书开始。等到归还日，看看有几本书能自己回来。

---

[使用说明与邀请方式](https://shelf.is/how)　·　[开源代码](https://github.com/shimondotcom/shelf)

官方托管版目前实行邀请制，没有邀请链接可以排队。免费账户可管理一个借阅小组。也可以自行部署。
