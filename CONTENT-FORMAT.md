> 历史讨论稿。当前方向以 [OUTLINE.md](OUTLINE.md) 为准；本文中的候选方案、成本估计和功能描述不代表当前实现。

# Atlas 内容源格式

## Markdown 不是笔误，但单独使用不够

Markdown 适合写长文本、草稿、Essay 和版本友好的正文。它不适合独立表达 Atlas 需要的结构：证据状态、来源、媒体、路线节点、跨门关系和开放边。

所以建议使用：

> **Markdown / MDX 正文 + YAML frontmatter + 结构化 registry / relations / media**

也可以先用纯 JSON 验证 schema，等内容稳定后再引入 MDX。不要一开始把所有文字写进一大块 JSON 字符串。

## 推荐目录

```text
content/
  registry.json
  relations.json
  media.json
  createjunior/
    index.md
    route.md
    evidence.yml
  spatial-canvas/
    index.md
    route.md
    evidence.yml
  spark/
    first-fragment.md
  architecture/
    project-001.md
  profile/
    index.md
```

## Markdown 页面

```md
---
id: createjunior
type: project
title: CreateJunior
status: ongoing
updatedAt: 2026-11-18
visualGrammar: workbench
---

## Question

普通用户如何从家具目标走到可制作资料，同时不丢掉取舍？

## Move

把候选、尺寸、部件、连接和版本放进同一条路径。
```

标题适合人读；机器需要的状态、来源和关联放在 frontmatter 或旁边的结构化文件里。

## 证据不要写成普通段落

```yaml
- id: createjunior-e1
  claim: CAFE CHAIR 走查记录了 6 个部件、5 处连接和 11 张 SVG 图纸。
  status: recorded
  sourceRefs: [createjunior-card]
  updatedAt: 2026-11-18
```

这样渲染器可以把它画成锚点、证据抽屉或列表，而不需要从自然语言里猜状态。

## 媒体不要嵌入散文路径

```yaml
- id: chair-svg-pack
  type: diagram
  src: /media/createjunior/chair-pack-overview.svg
  alt: CAFE CHAIR 制作资料包中的图纸总览
  caption: 当前版本的 SVG 图纸总览
  source: createjunior-card
  visibility: public
```

运行数据、私人素材、`.env` 和 `runtime-work` 不进入媒体清单。

## 不同内容使用不同正文范式

### Project

```md
## Question
## Context
## Move
## Artifact
## Outcome
## Open edge
```

Evidence 用独立 YAML / JSON 维护并嵌入对应段落。

### Spark / Essay

```md
## Provocation
## Fragment
## Source
## Connections
## Unresolved question
```

不要求结论，不要求假装成项目案例。

### Architecture

```md
## Brief
## Role
## Site
## Spatial move
## Deliverables
## Current note
```

图纸、剖面、模型和照片用 media manifest 管理。

### Profile / CV

```md
## Position
## Timeline
## Roles
## Selected work
## Capabilities
## Links
```

Profile 必须同时渲染普通 HTML 阅读版和打印版，不依赖 3D。

## 选择 Markdown、JSON 还是 MDX

| 格式 | 适合 | 不适合 |
| --- | --- | --- |
| Markdown | Essay、说明、项目正文、版本审阅 | 证据状态和跨门关系 |
| JSON / YAML | registry、证据、媒体、关系、状态 | 长篇散文和复杂排版 |
| MDX | 需要在正文中嵌入交互对象的稳定内容 | 早期大量探索、没有组件约束的草稿 |

首版建议：JSON/YAML 负责结构，Markdown 负责正文；等交互对象稳定后，再为少量内容引入 MDX。

## 这套范式为什么配得上你的文本

它允许一段文字既保持完整的文学和论证，又能被 Atlas 看见它的结构：这是问题、证据、转向、对象还是开放边。文字不是被拆成表格，而是多了一层可以进入空间的语义标记。
