# Atlas

个人作品网站：空间首页连接各个项目，Cube 是访客在场景中的身体。当前版本已实现可游玩的三维展场；用户已授权同步远端，视觉与手感仍可继续反馈调整。

接续先读 [HANDOFF.md](HANDOFF.md)，文档分类见 [文档索引](docs/README.md)，后续内容计划见 [TODO](docs/TODO.md)。长期约束见 [AGENTS.md](AGENTS.md)。

## 本地体验

在本目录运行 `python -m http.server 4173 --bind 127.0.0.1`，打开 [本地预览](http://127.0.0.1:4173/)。项目数据通过 HTTP 加载，请使用预览地址。

- 方向键 / WASD：移动，持续按住加速，松开减速。
- Space：跳跃；F：翻转。
- E：与身边对象互动；手机使用「互动」按钮。悬停或靠近对象可查看名称与动作。
- 碰门：Cube 展开并进入项目。点击门也可以自动走过去。
- 点击展物打开对应项目，点击空地走过去，点击弧墙切换总览；长椅可坐下观场，移动时起身；点击 Cube 可翻滚。
- 「总览 / 漫游」：在同一个场景中切换观看距离。
- 「全部项目」：搜索、筛选，选择走到门前或直接阅读。
- 手机提供方向、互动、跳跃与翻转按钮；「减弱动态」可减少运动效果。

## 当前实现

连续弧墙、拱门和少量展物构成首页。当前接入 CreateJunior、Spatial Canvas、Graybox、aicad、R2R、LogiGraph、SiteScout、miniST 共八个入口；门数由项目数据决定。

场景对象已接入点击与靠近互动。Cube 的尾尘、起步伸缩、急停踉跄、撞墙摔倒、落地回弹与休息呼吸随操作触发；碰门仍沿用原有展开与进入流程。摔倒会自行恢复，移动和跳跃始终可用。减弱动态关闭粒子和身体倾转。

普通项目进入各自的阅读页，支持独立地址、刷新和返回。CreateJunior 可切换成品与拆解示意；Spatial Canvas 展示真实界面截图并连接预览安装；Graybox 直接进入其已有的三维作品与八章阅读内容，返回 Atlas 时恢复出发位置。

场景展物和部分项目图是观看方式的示意，并非实际项目产出，页面已有注明。Spark、About、CV 保留入口，独立文章、建筑作品和简历材料尚未选入。Graybox 正文仍由 Graybox 维护，Spark 不复制该正文。

## 内容与实现

- `content/projects.json`：首页、目录和项目页共用的项目数据。新增或隐藏项目先修改这里；`visibility: published` 仅代表在 Atlas 展示。
- `world.js`：三维场景、Cube 控制、门与镜头。
- `cube-life.js`：尾尘与身体反馈，使用有数量上限的粒子池。
- `app.js`：导航、输入、目录、返回位置和内容加载。
- `project-view.js`：项目图文及内容内交互。沿用现有图示类型可直接接入；新的专属交互在这里扩展。
- `styles.css`：页面排版与颜色；场景材质和光照在 `world.js` 中。
- `graybox/exhibition/`：Graybox 公开展览文件的本地预览快照，来源与同步边界见 [说明](graybox/README.md)。
- `vendor/`：本地 Three.js 文件及 MIT 许可证。
- `assets/`：Spatial Canvas 原项目提供的演示截图。

当前为静态网站，不依赖构建步骤。新增项目包括稳定 `id`、标题、简述、状态、图示类型和正文；具有独立体验的项目可使用 `destination`。项目排序跟随数据顺序。

## 验证与记录

`tests/preview.cjs` 使用本机 Playwright 与 Edge 检查三维加载、加减速、跳跃翻转、碰门、目录、项目地址、Graybox 阅读与返回，以及 390px 触屏布局。`tests/objects.cjs` 检查展物点击与 E 键、长椅休息、Cube 翻滚、墙面总览、尾尘、撞墙摔倒与恢复控制、减弱动态、真实空地点击和手机互动按钮。本轮两套检查均已通过。截图和结果保存在已忽略的 `test-output/`；真实手机仍待体验。

[提纲](OUTLINE.md) 和 [稀疏展场方案](design/PROPOSAL.md) 记录设计推演，旧图保留在 `design/archive/`。本 README 描述当前已实现状态；项目内容事实见 [项目核对](docs/PROJECTS.md)，最新产品状态以各项目原生记录为准。

## 换机与打包

同步远端后，克隆最新 `main` 即包含运行所需代码、内容、静态资源及文档。手动打包则带走整个项目目录；保留 `.git/` 可继续使用本地版本历史。测试截图与结果位于被忽略的 `test-output/`，需要验证证据时一起带走。`.preview-server.log`、`.preview-server.err` 不必打包。

新机重新启动预览服务即可体验；本机服务进程和浏览器会话位置不会迁移。重跑测试时另外安装 Node、Playwright 与浏览器，并通过 `PLAYWRIGHT_MODULE`、`BROWSER_EXECUTABLE` 指定新机环境。
