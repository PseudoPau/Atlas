> 历史讨论稿。当前方向以 [OUTLINE.md](OUTLINE.md) 为准；本文中的候选方案、成本估计和功能描述不代表当前实现。

# Atlas 视觉 Tokens

## 这是什么

Token 是 Atlas 的视觉语义词典。它把“什么东西”与“如何画”分开：内容文件说这是一个证据、开放边或 Spark；渲染器再根据 token 决定颜色、线型、材质、动效和布局。

Token 不是项目的装饰配置，也不是把每个页面的字号和颜色抄成表格。它只保留能跨世界复用的视觉语义。

## Token 层级

### 1. 语义 token

内容状态只使用稳定语义：

```json
{
  "state.implemented": "#BFEA86",
  "state.recorded": "#7BD8FF",
  "state.hypothesis": "#B9A6FF",
  "state.toVerify": "#FFAD85",
  "state.locked": "#6D7888"
}
```

这些颜色不是“CreateJunior 的橙色”或“Spatial Canvas 的蓝色”。项目品牌色可以另设，但证据状态在所有世界中保持一致。

### 2. 形态 token

```json
{
  "shape.gate": "入口门",
  "shape.route": "问题路线",
  "shape.anchor": "证据锚点",
  "shape.hinge": "判断转向点",
  "shape.openEdge": "未完成边",
  "shape.artifact": "可查看对象"
}
```

形态 token 比颜色更重要。它们让访客在 Project、Spark、Architecture 之间复用已经学会的阅读语法。

### 3. 世界 token

世界可以有自己的材料和空间语言，但只能改变表达方式，不改变状态含义：

```json
{
  "world.workbench": {"surface":"wood-fiber","route":"joint-line","artifact":"part"},
  "world.pathNetwork": {"surface":"tracing-paper","route":"branch-line","artifact":"node"},
  "world.conditionStack": {"surface":"graybox","route":"layer-line","artifact":"module"},
  "world.sparkField": {"surface":"dark-field","route":"thread","artifact":"fragment"},
  "world.siteGrid": {"surface":"paper-grid","route":"contour","artifact":"volume"},
  "world.timeline": {"surface":"archive-paper","route":"date-line","artifact":"record"}
}
```

世界 token 不应该变成六套完全不同的 UI。访客仍然应该认得门、路线、锚点、对象和返回。

## 状态如何落到视觉

| 状态 | 形态 | 视觉 | 文案语气 |
| --- | --- | --- | --- |
| implemented | 实心锚 | 稳定、明亮 | “已经存在并可体验” |
| recorded | 实线锚 | 清晰、可追溯 | “已有记录支持” |
| hypothesis | 半透明铰链 | 暂定、可转向 | “当前假设” |
| to-verify | 空心锚 / 开放边 | 留白、未闭合 | “仍待验收” |
| locked | 暗门 | 低亮度、不可进入 | “尚未开放” |

不要只用颜色区分状态；同时使用实心 / 空心、实线 / 虚线、开放 / 闭合和明确文字。

## 动效 token

```json
{
  "motion.approach": "门框亮起",
  "motion.threshold": "短暂停驻",
  "motion.expand": "Cube 展开",
  "motion.focus": "对象局部靠近",
  "motion.return": "回到上一个空间"
}
```

动效必须表示状态改变。默认不自动旋转、不自动飞行、不用无限粒子保持“活着”。`prefers-reduced-motion` 时改成淡入、颜色变化或瞬时切换。

## 响应式 token

```json
{
  "viewport.desktop": "可驾驶空间",
  "viewport.tablet": "受限移动 + 面板",
  "viewport.mobile": "入口切换 + 底部阅读器",
  "renderer.fallback": "HTML 快速阅读"
}
```

移动端不只是缩小桌面场景；它使用不同的交互密度，但保留同一内容和状态词典。

## Token 的边界

不把以下内容做成全局 token：

- 某个项目的专属颜色。
- 某一篇文章的特殊排版。
- 临时活动或一次性动画。
- 还没有确定意义的酷效果。

新增 token 前先写清楚它表达的语义，以及它在哪些世界和 fallback 中仍然成立。
