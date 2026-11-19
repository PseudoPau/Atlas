> 历史讨论稿。当前方向以 [OUTLINE.md](OUTLINE.md) 为准；本文中的候选方案、成本估计和功能描述不代表当前实现。

# Atlas 内容架构与 Cube 边界

## 一句话判断

Cube 是 Atlas 的阅读器，不是 CMS，也不是每个内容的固定容器。

它只负责三件事：

1. **定位**：驾驶 Cube，接近某个内容入口。
2. **尺度**：从总览展开到一个内容世界，再进入局部对象。
3. **状态**：表示一个入口是否打开、正在阅读或已经离开。

进入门之后，Project、Spark 和 Architecture 可以使用不同的空间语法，但共享同一份内容数据和返回方式。

## 内容如何接入

新增内容时不改 3D 绘制逻辑，按下面流程登记：

1. 在 `content/registry.json` 登记入口、类型、标题、位置、材质和开放状态。
2. 在 `content/<id>.json` 或 Markdown 中写内容本体。
3. 将图片、图纸、模型和链接登记到 media manifest，记录来源、替代文本和公开状态。
4. 3D 场景只读取入口和对象引用；HTML 阅读器读取正文、证据和关系。
5. 列表视图与 3D 视图读取同一份数据，避免两个入口说出不同事实。

私人 `.env`、项目运行数据、`data/`、`runtime-work/` 和私人研究原件不进入内容 manifest。

## 最小数据模型

```json
{
  "schemaVersion": 1,
  "id": "createjunior",
  "type": "project",
  "title": "CreateJunior",
  "gate": "project-createjunior",
  "status": "ongoing",
  "hook": {
    "question": "普通用户如何从家具目标走到可制作资料，同时不丢掉取舍？",
    "summary": "面向普通用户的家具适己化与制作工作台。"
  },
  "route": [
    {
      "id": "move",
      "kind": "move",
      "title": "把候选、版本、部件和连接放进同一条路径",
      "text": "……",
      "media": [],
      "sources": []
    }
  ],
  "claims": [
    {
      "text": "CAFE CHAIR 走查记录了 6 个部件、5 处连接和 11 张 SVG 图纸。",
      "status": "recorded",
      "sources": ["createjunior-card"]
    }
  ],
  "relations": [],
  "next": {
    "action": "完成 R1/R1.1 验收",
    "dependency": "独立用户与故障恢复检查",
    "acceptance": "区分固定 prototype、真实生成实验和实物结果"
  }
}
```

### Block 类型

- `question`：要弄清或解决的张力。
- `context`：为什么重要、范围和限制。
- `move`：作者改变了什么、做了什么关键取舍。
- `artifact`：可以被查看、旋转、对比或下载的对象。
- `evidence`：支持某个判断的事实，必须带来源和状态。
- `decision`：基于证据发生的选择、转向和牺牲。
- `outcome`：已经形成并可体验的对象或观察到的变化。
- `next`：一个仍未完成的动作、依赖和验收条件。

Evidence 的状态统一使用：

- `implemented`：已经存在并能被体验。
- `recorded`：有原生文档或验证记录支持。
- `hypothesis`：作者当前的研究假设。
- `to-verify`：下一步需要真实检查。

## 三种内容世界的门内模板

### Project

Project 使用一条引导主线，最多一到两个分支：

> Question → Context → Move → Artifact → Evidence → Outcome → Open edge

以 CreateJunior 为例：

- Question：普通用户如何从家具目标走到可制作资料，同时不丢掉取舍？
- Move：候选、尺寸、部件、连接、版本进入同一项目数据。
- Artifact：CAFE CHAIR 候选、Module、SVG、ZIP。
- Evidence：已有走查记录和当前验收边界。
- Outcome：本地路径已经可以体验。
- Open edge：完成 R1/R1.1 验收，区分 prototype 与真实生成。

这里“结果”不应写成完成宣言，而应拆成 **Outcome + Open edge**，避免 ongoing 项目被描述成已经结束。

### Spark / Essay

Spark 不强行写成项目案例，也不要求有结果：

> Provocation → Fragment → Source → Connections → Unresolved question

它可以只有一句观察、一张图、一段问答或一个未完成判断。Spark 的价值是让片段能连接到真实项目，而不是把每个片段包装成完整作品。

### Architecture

Architecture 不适合套 Project 的问题—结果路线，更适合按尺度切换：

> Brief → Site → Space → Detail → Drawing / Model → Current state / Open issue

它的空间对象可以是场地、体块、平面、剖面和细部；文字解释附着在具体空间对象上。

### Profile / CV

简历不应只是另一扇需要驾驶 Cube 才能找到的门。它是访客最可能直接寻找的资料，必须同时提供普通 HTML 页面、打印 / PDF 入口和 Cube 内的轻量档案入口。

推荐结构：

> Position → Timeline → Roles → Selected work → Capabilities → Contact / links

它要回答的是：

- 你做过什么类型的工作。
- 你在每项工作中承担什么角色。
- 哪些能力在不同项目中反复出现。
- 当前作品与过去实践之间有什么连续性。

Cube 中的 Profile 不需要做成完整空间。可以是一张悬浮的档案页、时间轴或“passport”面板；3D 只负责从当前世界打开它。简历正文、日期、机构和职责仍然以可复制的 HTML 为准。

### Architecture Practice / 建筑实践档案

“当建筑师时的产出”不是一扇普通 Project 门，而是一组职业实践档案。它需要额外记录角色和协作范围：

```text
Brief → Role → Site → Spatial move → Deliverables → Evidence → Current note
```

每个建筑案例至少区分：

- 项目名称、时间和阶段。
- 你的角色和负责范围。
- 场地与问题。
- 空间动作或设计判断。
- 图纸、模型、照片、文本或现场记录。
- 合作者、机构或公开来源（如果可以公开）。
- 当前可确认的结果和缺失的资料。

这里的“产出”不只是一张最终图，而是一组可以被查看的对象：平面、剖面、模型、材料、场地关系和过程版本。建筑门内可以使用尺度切换：`site → building → room → detail`。

建筑实践档案与当前 Architecture 门的关系：

- `architecture`：按空间和尺度阅读建筑对象。
- `practice`：按职业时间、角色和项目集合阅读建筑经历。

如果早期建筑案例数量不多，可以先合并为一个入口；数量增加后再拆开。

## Cube 的长期边界

不要把 Cube 的六个面固定成“问题 / 说明 / 结果 / 证据 / 判断 / 下一步”。这会制造人为分类：

- Spark 没有必要填满“结果”面。
- Architecture 的剖面不是 Project 的“证据卡”。
- 新增内容类型会被迫使用不属于它的栏目。

Cube 展开可以保留为“打开档案 / 进入房间”的转场，但门内空间应按内容类型变化：

- Project：工作台、工件轨道、证据锚点。
- Spark：片段星群、光点和连线。
- Architecture：场地网格、平面、剖面和尺度切换。

共用的是靠近、展开、返回、键盘和列表 fallback；不共用几何。

## 扩展规则

远景最多展示五个入口：三个项目、Spark、Architecture。更多项目进入门内后按主题、时间或路线聚类；不继续往远景增加门。

新增类型时，只增加一种 `type` 的内容渲染器和 visual grammar；如果暂时没有专属渲染器，回退到通用 HTML 阅读器，不阻塞内容发布。

每个门至少要提供：

- 当前所在世界和返回入口。
- 一条主线和一个快速阅读入口。
- 对象的来源与状态。
- 还未解决的开放边。

## 当前原型的下一步

现有原型中的门数据已经开始独立于绘制逻辑，但仍写在 `app.js` 中。下一步应把 `gates`、`route`、`evidence` 和 `next` 拆到静态 JSON，再让 Canvas、展开面板和列表共同读取它们。
