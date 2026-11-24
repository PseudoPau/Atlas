# Atlas 接续说明

更新：2026-11-24。以下路径均相对本文件所在的 Git 仓库根目录。方向、范围与验收以 [PLAN](PLAN.md) 为准；本文只记当前状态。

## 当前状态

版本 v11.24.8。首页只保留四扇门、地面、Cube 和一圈虚线领地；连续弧墙、长椅、展物已删除。四扇门按项目媒介分别建造：木构（CreateJunior）、钢框 + 亚克力（Spatial Canvas）、镀锌货架（aicad）、砖基座 + 漆钢（SiteScout）。

已发布四个项目：CreateJunior、Spatial Canvas、aicad、SiteScout。R2R、LogiGraph、miniST 从首页与目录下架，数据保留在 `content/projects.json`（`visibility: hidden`，可恢复）。Graybox 也不占门，但保留入口：场地右下方有一潭黑水（直径约 3.4 米），站在岸边停 0.4 秒会掉入 Graybox 展览，返回时回到岸边。

建筑空间设计板块待接入：素材在另一台机器上，等打包传入；素材未到前不编造内容。

## 关键决定

门是唯一物件，也是唯一入口；门数 = 发布项目数 + 1（建筑板块）。门的构造由项目媒介决定，不靠手绘轮廓。Cube 是访客，采用留白充足的场地；目录允许直接阅读。项目保留自身形态，正文由各项目维护。

完整决策记录见 [docs/DECISIONS.md](docs/DECISIONS.md)（2026-11-24 D-012）。

## 必要文件

- `PLAN.md`：项目计划书（定位、范围、里程碑、验收）。
- `index.html`、`styles.css`：页面骨架与排版。
- `app.js`、`world.js`：导航、场景与门的建造；`cube-life.js`：身体反馈与粒子。
- `content/projects.json`、`project-view.js`：项目登记、正文与展示交互。
- `serve.py`：本地预览（禁用缓存）；`README.md`：启动与接入。
- `graybox/`：展览快照及来源说明；`assets/`、`vendor/`：截图与三维依赖。
- `tests/preview.cjs`：导航、返回、深链、移动端验收。
- `docs/DECISIONS.md`：决策记录；`docs/PROJECTS.md`：项目事实依据；`docs/CUBE.md`：Cube 规则。

## Git 与迁移

分支 `main`；远端 `https://github.com/PseudoPau/Atlas.git`。代码、静态资源与文档一并纳入版本管理。打包整个项目目录并保留 `.git/`；`test-output/`、服务日志不必迁移。接续时用 `git status --short` 核对本地修改。

## 验证与环境

`tests/preview.cjs` 十项通过：数据驱动的门、移动与加减速、跳跃翻转、总览、目录与返回、远门导航、返回冷却、深链与真实截图、Graybox 快照阅读与返回、390 宽布局与触屏移动。浏览器为 Chromium 无头，不代表真实手机与其他浏览器。

新机需支持 WebGL 的浏览器与 Python：在仓库根运行 `python3 serve.py`，打开 `http://127.0.0.1:4173/`。无需构建。重跑测试另需 Node、Playwright，并设置 `PLAYWRIGHT_MODULE`、`BROWSER_EXECUTABLE`。

未验证：真人视觉验收、真实手机、Safari、公开部署路径。

## 下一步

近期清单见 [docs/TODO.md](docs/TODO.md)。按 [PLAN](PLAN.md) 的 M1：修正 CreateJunior（01，现读成条案）与 SiteScout（04，招牌不可见）两扇门，补第五扇建筑石门；然后等建筑素材进入 M2。构图（门偏右上、左侧空）与“每扇门可辨识”的人工验收一并处理。
