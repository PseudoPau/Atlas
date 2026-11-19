> 历史讨论稿。当前方向以 [OUTLINE.md](OUTLINE.md) 为准；本文中的候选方案、成本估计和功能描述不代表当前实现。

# Atlas 体验系统

## 1. 让交互更有趣

趣味来自理解发生变化，而不是来自积分或装饰动画。

核心循环是：

> 定向 → 驾驶 → 相遇 → 展开 → 选择对象 → 沿关系跳转 → 返回

### 定向

首屏只显示 Cube、几个远近不同的入口和极简控制提示。入口先以材质、光线和体量区分，靠近后才显示短标题。

### 驾驶

WASD、方向键或触摸控制 Cube。移动决定先进入哪个内容世界，不承担分数或任务。

### 相遇

Cube 接近门时，门框亮起、标签出现，Cube 短暂停驻。不要立即弹出长文；用户可以继续驶过，也可以确认进入。

### 展开

门打开成一个短转场，Cube 变成该世界的阅读工具：

- Project：工件和证据轨道。
- Spark：片段星群和连线。
- Architecture：场地网格、平面、剖面和尺度切换。

### 选择对象

点击图、模型、版本、片段或证据锚点，打开简短 HTML 面板。面板只解释当前对象，并提供一条关联。

### 沿关系跳转

点击关联，从一个对象进入另一个世界。访客可以从 Spark 的一个问题跳到 Spatial Canvas 的路径，也可以从 Being 的条件选择跳到 CreateJunior 的采用 / 放弃。

### 返回

Escape、小地图、门列表、面包屑和快速阅读入口始终可用。离开后保留本次会话经过的门和对象，但不做积分或成就。

## 2. 体验怎样更全面

完整体验不是增加更多页面，而是让每一次探索都有四个可见状态：

- **我在哪里**：当前世界、门名、返回入口。
- **我正在看什么**：对象标题、类型和一句解释。
- **凭什么这样说**：来源、证据状态和关联项目。
- **还没有什么**：开放边、待验收项或未决问题。

每个世界都要提供两种入口：

1. 3D 探索：体验位置、靠近、展开和连接。
2. 快速阅读：按主线读完，不必驾驶或碰撞。

移动端不保留自由驾驶，改为横向切换入口、底部确认条、单指拖动对象和快速阅读列表。WebGL 不可用时自动回退到普通目录。

## 3. 如何组织项目内容

Project 的默认主线是：

> Question → Context → Move → Artifact → Evidence → Outcome → Open Edge

这不是七个固定页面，而是七种可以附着在对象上的内容块。主线只显示一条，最多有一到两个分支。

### CreateJunior

- Question：普通用户如何从家具目标走到可制作资料，同时不丢掉取舍？
- Move：把候选、尺寸、部件、连接和版本放进同一条路径。
- Artifact：CAFE CHAIR 候选、Module、SVG、ZIP。
- Evidence：6 个部件、5 处连接、11 张 SVG 图纸等已有记录。
- Outcome：本地设计到制作资料的路径已经可以体验。
- Open edge：完成 R1/R1.1 验收，区分固定 prototype 和真实生成。

### Spatial Canvas

- Question：探索变长后，如何回到分叉和证据？
- Move：问题归属、路径 / 分支、笔记、阶段结论、关闭暂存和恢复。
- Artifact：一条可重走的研究路径。
- Evidence：已实现功能与真实扩展事件待验收的差异。
- Outcome：0.8.2 原型基线已经形成闭环。
- Open edge：完成 C1 隔离浏览器链路。

### Being / Graybox

- Question：如何改变 AI 协作条件而不让模型替人决定？
- Move：材料、局部范围、条件、生成、比较、采用 / 放弃。
- Artifact：候选比较与恢复。
- Evidence：真实 Codex 接入、输入 / 条件 / 假设保存。
- Outcome：当前主实现可运行，结构检查不代替实际体验。
- Open edge：GB1 真实介入与 GB2 场景对照。

### Spark / Essay

Spark 采用另一条主线：

> Provocation → Fragment → Source → Connections → Unresolved Question

它不需要被包装成完整项目，也不强求结果。它的作用是保存正在形成的想法，并连接到真实项目。

### Architecture

Architecture 采用：

> Brief → Site → Space → Detail → Drawing / Model → Current State / Open Issue

建筑内容应围绕尺度和空间对象展开，而不是复用普通项目卡。

## 4. 项目接入接口

内容和 3D 场景分成三层：

```text
Scene registry  → 门、位置、材质、开放状态、visualGrammar
Content files   → 正文、路线、证据、关系、开放边
Media manifest  → 图片、图纸、模型、链接、来源、公开状态
```

推荐文件：

```text
content/
  registry.json
  createjunior.json
  spatial-canvas.json
  being-graybox.json
  spark.json
  architecture.json
  media.json
  relations.json
```

前端先用静态 loader：

```js
loadRegistry()
loadContent(id)
loadMedia(id)
resolveRelation(id)
```

统一交互事件：

```js
enterGate(gateId)
openContent(contentId)
focusBlock(blockId)
followRelation(relationId)
returnOverview()
```

新增项目时：登记一个 gate，写一份 content JSON，登记公开媒体和来源，添加关系，然后运行本地校验。Cube 绘制器不需要修改。

证据必须带来源和状态；媒体必须带 `alt`；引用不存在、正文为空或出现 `.env`、`data/`、`runtime-work/`、私人路径时，构建校验失败。

## 5. 最终呈现出什么样的人

不要在 About 里直接写“我有系统思维”或“我重视证据”。让访客从操作中自己得出判断。

### 人格

- 不自动旋转、不强制路线：尊重访客的选择。
- Spark 可以停在未完成状态：好奇，但不急着下结论。
- 开放的 Architecture 门和待验收状态可见：知道什么时候不能继续宣称完成。

### 能力

- 不同内容世界使用不同空间语法：能把差异组织成系统。
- Project 主线从问题走到工件和证据：能把抽象思考落成可体验对象。
- 关系线跨门连接：能从多个项目中提炼持续问题。
- 3D 与列表共存：能为体验做取舍，而不是牺牲可用性。

### 思考方式

访客最后应该看到一套重复出现的工作动作：

> 提出问题 → 改变条件 → 做出对象 → 查证边界 → 留下开放边

这比一段自我介绍更能呈现作者：一个把问题变成可操作原型、能在不同尺度组织复杂材料、同时对证据边界负责的人。

每种印象都应由一次可见操作和一条事实支撑，而不是由形容词宣告。
