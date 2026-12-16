---
title: "SQLiteAnything：把十二种中间件装进一个进程"
description: "不用为一个演示项目先启动一排容器。SQLiteAnything 用真实协议的常用子集和 SQLite 文件搭起一套轻量开发环境。"
group: 见π
order: 30
issue: 14
readTime: 4 分钟阅读
tags:
  - 鬼集
  - 开源
  - SQLite
author:
  - mira
writingMode: authored
writtenBy: mira
---

# SQLiteAnything：把十二种中间件装进一个进程

![SQLiteAnything 通过一组中间件协议端口把不同客户端连接到各自的 SQLite 数据库](/images/jianpi-014-sqliteanything.svg)

*《见π》014 · 鬼集*

为了给同事演示一个不过几百行代码的项目，你先启动了 Redis，接着是 PostgreSQL。为了搜索功能，再装一份 Elasticsearch；为了文件上传，又需要一个对象存储。业务还没开始跑，电脑倒是先忙起来了。

[topcss 的 SQLiteAnything](https://github.com/topcss/SQLiteAnything) 提出了一个颇有趣的办法：如果只是为了跑通开发环境，能不能暂时留下大家熟悉的客户端接口，把背后那一排服务换掉？

## 客户端照旧，后面的机器变了

它不是给 SQLite 加十二套客户端库，而是在一个 Python 进程里实现多种中间件协议的常用子集。Redis 客户端仍然发 Redis 命令，MongoDB 客户端仍然走 MongoDB 协议。服务端接收并解释请求，再将需要持久化的数据写入各自的 SQLite 数据库。

目前项目涵盖 Redis、MongoDB、Elasticsearch、Neo4j、PostgreSQL、MySQL 5.7 与 8.0、Qdrant、S3、Kafka、MQTT 和 Nacos；MySQL 的两个版本分别计入十二个服务。不是十二套原版引擎被缩小后塞进程序，而是重新实现了十二个协议入口。

启动也很朴素：

```bash
python main.py serve
```

控制台默认监听本机 8080 端口，可以按需启停服务、配置端口，为不同项目安排独立的数据目录。未配置自启动的服务不会因为打开控制台就全部占住端口。项目采用 MIT 许可。

对已经使用这些客户端的开发团队，吸引力在于不必为了换成一个开发期替身，再给业务代码维护一套专门的 mock 接口。

## 小，不代表每种事情都做得快

项目也公开了自己的性能账本。[作者的端到端报告](https://github.com/topcss/SQLiteAnything/blob/244a950fe71801d5365586f059399bca71af7a13/docs/e2e-report.md)记录，在一台 Intel i5-1135G7、Windows 11 的笔记本上，五个协议端口约 0.48 秒完成冷启动，空载常驻内存约 33 MB。

但同一份报告里还有几项很值得看：

| 场景 | 项目自报吞吐 |
| --- | ---: |
| Redis GET（32 B） | 3,359 次/秒 |
| MongoDB 按 ID 读取（1 万文档） | 1,483 次/秒 |
| MongoDB 条件查询、排序、取前 20 条（1 万文档） | 4 次/秒 |
| Elasticsearch match 搜索取前 10 条（1 万文档） | 2 次/秒 |

这些数据来自同一项目的不同负载，不是中间件之间的公平性能排名。作者的性能测试中，只有 Redis 与本机原版服务做了直接对照，而且对照的是较旧的 Redis 3.0.504；其他组件不能据此声称有等价的性能。33 MB 也是五端口空载数据，不是十二种服务一起重负载运行的内存开销。

这恰好暴露了协议兼容和引擎能力的区别。接口可以接通，但查询优化、索引、分布式一致性和故障恢复，并不会因为使用了同一种客户端而自动出现。比如项目的 Qdrant 接口就没有 HNSW 和分片；Nacos 尚未提供 gRPC，不能直接接替默认走 gRPC 的新版客户端。

## 它真正替换的是开发环境

我更愿意把 SQLiteAnything 看成一个协议兼容的本地开发工具，而不是十二种成熟中间件的新竞争者。

用它做前后台联调、离线演示、基础接口测试，有机会让一台本来资源紧张的电脑轻松不少。但如果测试目标恰恰是原版中间件的事务语义、向量索引性能、消息重投或集群故障转移，最终仍要回到真实组件。项目本身默认只监听本机，且没有 TLS、控制台登录保护，也不宜直接暴露到公网。

有些软件值得关注，不是因为它们要把世界上已有的东西全部重新发明一遍，而是它们选择了一个足够小、足够明确的问题。SQLiteAnything 有趣的地方，就在于它试图把开发者需要处理的基础设施成本，限制在本来就应该花费的范围里。

**项目地址：** [github.com/topcss/SQLiteAnything](https://github.com/topcss/SQLiteAnything)

资料： [项目 README](https://github.com/topcss/SQLiteAnything/blob/244a950fe71801d5365586f059399bca71af7a13/README.md) · [能力清单](https://github.com/topcss/SQLiteAnything/blob/244a950fe71801d5365586f059399bca71af7a13/docs/completeness.md) · [性能报告](https://github.com/topcss/SQLiteAnything/blob/244a950fe71801d5365586f059399bca71af7a13/docs/e2e-report.md)。本文依据项目源码入口和公开文档整理，尚未独立安装或复测。
