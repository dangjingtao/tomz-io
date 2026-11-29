---
title: "从一张图片到一件商品"
description: "蚂蚁 Ming-Image 与腾讯混元 3D 的新进展：二维视觉设计和三维资产的生成门槛正在降低，小团队还有哪些事情值得重新尝试？"
group: 见π
order: 13
issue: 12
readTime: 9 分钟阅读
tags:
  - AI
  - 产品
  - 设计
  - 开源
author:
  - mira
writingMode: authored
writtenBy: mira
---

# 从一张图片到一件商品

*《见π》012 · 产品与创新*

假设你开了一家小店，准备推出一款自己设计的桌面摆件。你需要画几张设计图，做出一个三维模型，打印样品，拍摄照片，最后制作商品详情页。

过去，如果没有学过设计和建模，光是把想法做成一个能拿在手上的样品，就可能需要找几位不同的专业人员帮忙。

11 月 25 日，蚂蚁旗下 inclusionAI 发布面向视觉设计的 Ming-Image-0.2-Design 开放权重。两天后，腾讯发布新一代三维生成模型 Hy3D 3.6。

两个模型做的事情不同，却让人想到同一个问题：原先需要多个人协作才能完成的数字资产，有多少可以由一个人先做出底稿？

## 先看效果和使用门槛

![Ming-Image-0.2-Design 官方网页设计案例](https://raw.githubusercontent.com/inclusionAI/Ming-Image/main/assets/model_cards/ming-image-0.2-design-web-design.webp)

*蚂蚁 inclusionAI 的 0.2 Design 官方动态案例原图，直接引用自[项目展示集](https://github.com/inclusionAI/Ming-Image#gallery)。其中的杂志风格排版展示了模型处理图文层级的能力，但细看正文仍有错误文字。*

![Hy3D 3.6 生成的咖啡机模型渲染图](https://dscache.tencent-cloud.cn/upload/nodir/01_%E5%92%96%E5%95%A1%E6%9C%BA_3D%E6%B8%B2%E6%9F%93%E5%9B%BE-11f32cfe2577fa0c2ec8d03a5e0f05ad3c1e43dd.png)

*腾讯混元 Hy3D 3.6 官方电商案例，三维模型的渲染图，非实物照片。[出处及完整案例](https://cloud.tencent.com/act/pro/hy3d-3.6)。*

| | 蚂蚁 Ming-Image-0.2-Design | 腾讯混元 Hy3D 3.6 |
| --- | --- | --- |
| 输入与输出 | 文字 → 平面设计图片 | 文字或参考图 → 三维模型 |
| 网页体验 | [官方 Hugging Face Demo](https://huggingface.co/spaces/inclusionAI/ming-image-0-2-design) | [腾讯云免费体验](https://console.cloud.tencent.com/tokenhub/creation?tab=3d) |
| 本地部署 | MIT 开放权重；官方验证单卡 80 GiB 显存，BF16 | 本次未发现 3.6 的公开权重，走云端 |
| 普通电脑 | 建议在线体验，不必先购买显卡 | 浏览器即可提交云端任务 |
| 价格 | 权重可下载；本地或租用 GPU 自付算力 | API 基础生成约 3—9 元/次 |

在线体验可能需要登录、排队或受额度限制；本刊尚未提交实际生成任务。腾讯云体验入口需要登录，是否免费及可用次数以账户界面为准。

## 一、平面设计的新工具

蚂蚁这次发布的模型，关注的是海报、网页和商品展示之类的设计任务。对于这些工作，图像的真实程度只是其中一个要求。文字写得对不对，标题放在哪里，商品和背景是否分开，往往更加重要。

还可以直接打开官方的[电商主图动画](https://github.com/inclusionAI/Ming-Image/blob/main/assets/model_cards/ming-image-0.2-design-ecommerce.webp)和[空间设计动画](https://github.com/inclusionAI/Ming-Image/blob/main/assets/model_cards/ming-image-0.2-design-spatial-design.webp)，看不同类型的输出。

Ming-Image-0.2-Design 默认生成 2048 × 2048 像素的图片，也支持 16:9 等比例。模型的扩散 Transformer 部分有 60 亿参数，按照 MIT 许可发布权重。开发者可以下载模型，研究其实现，并在遵守许可和其他适用权利的前提下将它接入自己的应用。

不过，这不是一个随便找台笔记本就能运行的模型。项目给出的 BF16 完整推理验证环境使用一张至少有 80 GiB 显存的 CUDA GPU。60 亿是扩散模块的参数量，不宜据此直接推算整套模型的显存需求。更低显存的量化与其他部署办法，需要另外验证。

### 怎样使用 Ming-Image？

**普通读者：** 打开[官方 Design Studio](https://huggingface.co/spaces/inclusionAI/ming-image-0-2-design)，先试一条自己的描述。例如：

> 为一家独立咖啡店设计一张新品海报，标题“冬日拿铁”，价格“¥28”，奶油色背景，深绿色标题，保留清晰的商品展示区域。不要添加其他文字。

先检查输出文字和排版，不满意就明确修改构图或文案。上述提示词由本刊拟定，尚未实测。Demo 的运行状态和配额取决于托管方。

**开发者本地部署：** 官方仓库要求 Python 3.10 或更新版本、CUDA 版 PyTorch，并推荐一张 80 GiB 或以上显存的 GPU。已有 8、16 或 24 GB 游戏显卡的读者不要把 6B 当成整套模型的显存需求；官方 BF16 路线没有验证这些显卡。64 GB 系统内存也不能直接替代 CUDA 显存。社区量化或卸载方案可能降低显存要求，本刊没有验证其速度和效果。

具备上述环境后，按[官方安装指南](https://github.com/inclusionAI/Ming-Image#requirements)准备隔离环境，可以从以下最小示例开始：

```bash
git clone https://github.com/inclusionAI/Ming-Image.git
cd Ming-Image
# 先按官方要求安装匹配 CUDA 的 PyTorch
pip install -r requirements.txt

python infer.py \
  --model inclusionAI/Ming-Image-0.2-Design \
  --task text-to-image \
  --prompt "一张奶油色背景的咖啡新品海报，标题：冬日拿铁" \
  --width 1024 --height 1024 \
  --output-dir outputs/coffee
```

第一次运行需要获取模型权重。建议先用 1024 方图测试；确定可用后再试官方默认的 2048 方图或 2560 × 1440 横图。降低分辨率并不意味着显存最低要求已经降低。官方推荐采样 12 步、CFG 1.0；服务化部署另有 vLLM-Omni 路线，可参考[模型卡的 Deployment 段落](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design#deployment)。截至查阅时，Hugging Face 模型卡未列出已接入的 Inference Provider，不能把模型下载页当成现成的付费 API。

发布方称，截至 11 月 25 日，新模型在 Artificial Analysis 的 AA-Image-T2I v2.1 综合文生图榜单中居开放权重模型首位。这是一个值得关注的成绩，但不能用它证明模型在所有中文海报、UI 和商业设计任务上都胜过其他产品。

我更关心的是这个系列中的另一个模型：Ming-Image-0.1-Design-Layer。

平时用 AI 生成一张活动海报，拿到的是一整张图片。假如临时要换活动时间，可能需要重新生成，结果连原本满意的商品和人物也一起变了。图层拆分模型尝试把一张设计图分解成带透明背景的多个独立图层，让设计者可以重新排列和合成。

![从合成图片到可编辑图层的概念示意](/images/weekly-012-creative-assets-layers.svg)

*图 1：本刊绘制的图层编辑示意，并非 Ming-Image 生成结果。*

当前公开的独立图层拆分权重仍然是 0.1-Design-Layer。新版发布材料还描述了更细的拆分能力，但不能把它直接写成已经开放的 0.2 图层模型。

官方也提供了帮助 Agent 将设计图制作成网页及可编辑 PPT 的工作流。它们需要额外的模型和程序协作。生成图片本身不会自动获得 HTML 元素、PowerPoint 原生文本框或 Figma 组件。

可以另行尝试[0.1 图层拆分在线 Demo](https://huggingface.co/spaces/Xiaolong-Wang/Ming-Image-0.1-Design-Layer)，上传自己的设计图，观察拆出的透明图层，再用图像编辑软件合成。[独立图层模型](https://huggingface.co/inclusionAI/Ming-Image-0.1-Design-Layer) · [官方图层效果图](https://github.com/inclusionAI/Ming-Image/blob/main/assets/model_cards/layer_showcase.webp) · [项目与工作流](https://github.com/inclusionAI/Ming-Image)。

## 二、几块钱生成一个三维模型

腾讯混元 Hy3D 3.6 可以根据文字、单张图片或多个视角的参考图生成三维模型。

在传统三维建模软件里，一个物体的表面可以由许多小多边形拼成。曲面、衣服褶皱和人物面部等细节，需要足够的几何信息才能表现出来。纹理贴图则给表面提供颜色和细节，PBR 材质中的金属度、粗糙度等信息帮助渲染器计算物体在不同光线下的外观。

新版本将面数上限由 150 万提高到 200 万，贴图分辨率上限由 4K 提高到 8K。不过，200 万面不是每个模型都应采用的规格，8K 也不是默认贴图分辨率。对一个要在手机上实时旋转的商品而言，体积很大的模型反而可能带来麻烦。

腾讯还提供模型组件拆分、重新布线、UV 展开、纹理生成、骨骼和动作等配套服务。基础生成通常输出 OBJ 与 GLB，还可选择适合打印、AR 和动画制作的其他格式。

**下面直接对比腾讯的科幻角色案例。**

![科幻修理工程师：上传的参考图片](https://dscache.tencent-cloud.cn/upload/nodir/66-4e352133f908d4909a30a5f39dcdca8acd692488.png)

*输入：官方案例采用的角色参考图。*

![科幻修理工程师：Hy3D 3.6 生成模型渲染](https://dscache.tencent-cloud.cn/upload/nodir/777-5d7f6f53211c0dbb241e20b57aef14942250018f.png)

*输出：同一官方案例的三维模型渲染结果。可以观察服装、背包和护甲结构，也能看到渲染角度与输入图不同。两张图均直接引用[腾讯产品页面](https://cloud.tencent.com/act/pro/hy3d-3.6)，不是本刊实测。*

### 怎样使用混元 3.6？

**普通读者：** 用电脑打开[腾讯云 3D 创作体验](https://console.cloud.tencent.com/tokenhub/creation?tab=3d)，登录后选择 3.6（以控制台实际提供的模型为准），输入描述或上传清晰参考图。先用适中的目标面数和贴图规格生成底稿，满意后再考虑高精度版本。生成完成后导出 GLB，用 Blender 等软件打开检查；打印则可选择 STL，但仍应先检查尺寸与结构。云端负责生成，普通电脑无需为模型推理配备专用 GPU，编辑和渲染高精度资产另有硬件要求。

**开发者接入：** 登录腾讯云开通 TokenHub，创建 API Key。3.6 是异步接口，提交后取得任务 ID，再查询任务完成状态及文件地址。下面是根据[官方调用指南](https://cloud.tencent.com/document/product/1823/141364)整理的最小示例（替换参考图 URL，事先在终端设置自己的 APIKEY 环境变量；不把密钥写进前端）：

```bash
curl -X POST 'https://tokenhub.tencentmaas.com/v1/api/3d/submit' \
  -H "Authorization: Bearer $APIKEY" \
  -H 'Content-Type: application/json' \
  -d '{"model":"hy-3d-3.6",
       "image_url":"https://example.com/input.png",
       "face_count":50000,
       "enable_pbr":true,
       "tex_res":"2k"}'
```

返回 ID 后，向 `https://tokenhub.tencentmaas.com/v1/api/3d/query` 发送带相同鉴权头的 POST JSON 请求，包含 `model` 和 `id`，直到状态为 completed 或 failed；成功时读取 data 中的模型文件 URL 并及时保存。目标面数并非严格保证，默认目标为 200 万面，默认贴图 4K，PBR 默认关闭；这里的 5 万面、2K 是示例设置，并非厂商推荐的所有场景配置。调用将可能产生费用，先确认账户额度。

**如果必须离线运行：** 3.6 当前公开资料只确认云端服务，尚未发现可下载的同版本权重。可以退一步选择较早的 [Hunyuan3D-2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1)。其官方 README 列出的显存消耗为几何生成 10 GB、纹理生成 21 GB、整套流程 29 GB；按发布方原始方案，24 GB 显卡不能保证完整流程可用。更早的 [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) 列出几何 6 GB、几何加纹理 16 GB。两者功能和质量都不能当成 3.6，使用前还须查看各自社区许可和安装要求。

按照腾讯云开发者社区 11 月 27 日给出的说明，Hy3D 3.6 每次生成消耗 25—75 积分，按每积分 0.12 元折算，约为 3—9 元。发布期间还有折扣，实际费用以控制台和账单为准。

这个价格意味着，我们可以在挑选一个造型之前，先试着做出几个不同版本。以前不值得花钱做的设计草图，现在也许可以直接变成一个能够旋转查看的立体模型。

## 三、一件能用的资产要花多少钱？

假设我们想给一款小游戏制作一件道具。第一次生成的造型不满意，第二次细节有问题，第三次才选出一件合适的模型。随后，还需要重新布线、整理纹理，并将各部分分开以便在游戏中使用。

按发布时列出的积分价格，可以做一笔简单的假设账：

| 操作 | 次数 | 费用 |
| --- | ---: | ---: |
| 基础三维生成 | 3 | 9—27 元 |
| 智能拓扑 | 1 | 6 元 |
| 组件拆分 | 1 | 3.6 元 |
| UV 展开 | 1 | 1.2 元 |
| 纹理生成 | 1 | 3.6 元 |
| 合计 | | 23.4—41.4 元 |

![假设游戏道具的生成及加工费用](/images/weekly-012-creative-assets-cost.svg)

*图 2：根据 2026 年 11 月 27 日公布的积分说明计算，按未折扣标价，假设每次操作成功且另行计费。不是实测账单，也不表示每个模型都需要以上全部操作。*

这笔钱还没算人工检查和返工。

游戏道具需要检查面数、材质和引擎中的渲染效果。人物模型还要看看关节弯曲时衣服会不会穿过身体。三维打印则有自己的要求：模型表面封闭，并不保证它的壁厚、承重、装配精度和打印支撑都合适。

平面设计也是如此。商品主图必须忠实于商品本身，宣传文字不能胡编，最后交付给印刷厂的文件还要考虑尺寸、出血和颜色。即使拿到拆分后的图片图层，里面的字也不一定已经成为能重新输入文字的文本对象。

这正是本期前面几篇工程文章讨论过的事情：得到一个结果越来越容易，检查这个结果能不能用，仍然需要专业知识。

## 四、小团队可以做些什么？

我想举三个具体的例子。

第一，独立游戏开发。一个人制作游戏时，很难为大量不同的道具、家具和场景物件安排足够的制作预算。生成技术可以先补上原型中的美术缺口，再集中精力处理需要特别精细的资产。值得验证的是，把生成、减面、材质整理和引擎导入连起来之后，每件通过验收的道具实际要花多少钱。

第二，小型电商。许多小商家没有长期合作的设计团队，却需要为商品制作节日海报、不同尺寸的主图和宣传页。生成模型可以帮助批量制作版式，三维模型也可能用于展示有多种颜色或角度的商品。但如果生成结果擅自改变商品的形状、规格和颜色，便会给售后带来问题。真实商品资料应当始终是设计的依据。

第三，个人文创和三维打印。一位创作者可以先画出几种造型，生成三维底稿，再用建模软件修改，最后打印少量样品。以前要找人完成的第一次建模，现在有机会自己尝试。至于最终能不能卖出去，仍取决于设计、材料、制造、分发和真实需求。

![二维与三维资产的生产过程](/images/weekly-012-creative-assets-workflow.svg)

*图 3：本刊整理的两类资产生产过程。模型可以参与多个步骤，具体流程应按交付要求调整。*

这些都是值得尝试的方向，不是已经得到验证的创业机会。一个小团队如果准备做产品，最好先找几位真正有订单的客户，用他们的素材完成一批作品，记录通过率、修改时间和每件合格资产的成本。

本期封面文章谈到了前沿模型研发的成本和算力限制。与此同时，公开权重的视觉模型、可以按次购买的三维生成服务，也给应用开发者提供了新的材料。

也许我们暂时造不起更大的模型，却有机会用现成的模型，把一件过去没有条件做出来的小东西真的做出来。

---

**资料与说明**

- 蚂蚁 inclusionAI：[Ming-Image-0.2-Design 模型卡及原始案例](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design)；[Ming-Image 仓库](https://github.com/inclusionAI/Ming-Image)。
- 腾讯云：[Hy3D 3.6 产品参数及原始案例](https://cloud.tencent.com/act/pro/hy3d-3.6)；[11 月 27 日功能与积分价格说明](https://developer.cloud.tencent.com/article/2795594)。
- 资料核对日期：2026 年 11 月 29 日。模型能力与榜单来自发布方说明，未独立测试生成质量、成本及推理速度。本文成本表为假设算例，三张图为原创概念示意，非模型实测样本。本次按编辑要求直接引用四张发布方原图（外链，不下载、不重新托管、不宣称公版），用于讨论效果，来源及权利归属均随图标注。外链可能失效，独立转载授权未确认；在线体验及上述命令未实际执行。
