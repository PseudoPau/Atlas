# Atlas

个人作品网站，采用“空间首页 → 各自成立的项目页面”。首页用 Cube 移动、跳跃、翻转与碰门组织浏览；CreateJunior 展示椅子和改动，Spatial Canvas 展示路径并连接试用，Graybox 直达已有作者作品。

11/20 重新核对三个项目后，建议统一入口、身份与返回，项目内部保留自身形态。第一张参考发展为轴测前庭，第二张用于 About 建筑工作桌。Spark 收录独立写作，通过引用关联 Graybox。

**从 [当前提纲](OUTLINE.md) 开始。** 最新视觉与动作方向见 [稀疏展场方案](design/PROPOSAL.md)，当前仅为待评审设计。 [旧构图研究图](design/atlas-home-study.png) 已标为未采用：下一稿直接发展用户参考的连续轴测展场。Cube 就是访客身体，移动需加速与减速；新视觉和动作尚未实施。

## 预览

在本目录运行 `python -m http.server 4173 --bind 127.0.0.1`，打开 http://127.0.0.1:4173/ 。当前纯脚本版本也能直接打开 index.html；后续内容加载以 HTTP 预览为准。

方向键 / WASD 移动；碰到门展开；Escape 收起；底部门按钮自动前往。触屏方向按钮与减弱动效已有实现。

## 当前状态

- 当前是 Canvas 2D 三维投影实验；深色视觉尚未替换成轴测展陈。
- 门和正文仍内嵌于 app.js；content/ 与 tokens/ 是未接入的草案。
- DOM 内容面板已有，独立快速阅读、分享链接、对象交互与资源失败回退待实现。
- 跳跃/翻转操作、独立项目页面、Graybox 接入和 Hover 信息层尚未实现。
- Spark、建筑、关于我和简历尚未接入真实素材。

## 文档

- [统一提纲](OUTLINE.md)：当前方向与实施顺序。
- [项目事实](docs/PROJECTS.md)：本轮核对结果、边界与原生来源。
- [Cube](docs/CUBE.md)：移动、碰门、展开和返回的边界。
- [接入约定](docs/INTEGRATION.md)：现阶段数据接口与扩展验收。
- [内容](docs/CONTENT.md)、[写作](docs/AUTHORING.md)、[视觉](docs/TOKENS.md)：简短约定。
- [决策记录](docs/DECISIONS.md)：方向变化。

根目录的旧研究、架构、成本与每日记录保留历史用途；冲突时以 OUTLINE.md 为准。原项目的最新状态始终以各项目原生记录为准。
