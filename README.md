# Atlas

**在线：<https://pseudopau.github.io/Atlas/>**

名称统一为 **Atlas、Graybox、CreateJunior、Spatial Canvas、SiteScout、AICAD**；正文与页面标题使用这套写法，品牌字标可保留 **ATLAS**。具体规则、作品顺序与当前文案见 [项目名称规范](design/NAMING.md)。

个人作品索引：首页是新版 Living Atlas，沿河漫游的 masterplan 与作品目录共同呈现工具、物件和空间实践。原地图保留在 `map.html`，`field.html` 保留旧版 Three.js 立体展场。

## 新版 Living Atlas

新版首页位于 [`index.html`](index.html)，访问 <http://127.0.0.1:3000/>。沿河 masterplan 默认随橙色方块漫游，包含作品目录、统一矢量预览、个人介绍与日夜配色。它与原版地图共用场地素材和项目数据。原预览路径 `design/atlas-next/` 会保留查询参数和锚点，自动转到首页。

设计说明见 [DIRECTION.md](design/atlas-next/DIRECTION.md)。该目录保留兼容入口、样式与三个交互模块；截图及形体对照统一放在 `design/atlas-next/previews/`。

## 多语言与联系方式

首页支持中文 / English 两套界面与内容：

- **默认语言**跟随浏览器（`navigator.languages`），也可以用 `?lang=zh` 或 `?lang=en` 强制指定；右上角「EN / 中文」按钮切换，选择保存在 `localStorage`。
- **界面文案**在 [`design/atlas-next/i18n.js`](design/atlas-next/i18n.js)：`messages.zh` 与 `messages.en` 里按 key 对照，`data-i18n` 标记静态节点，动态文案通过 `translate(locale, key, values)` 取用。
- **作品正文与信息页**在 [`content/locales/en.json`](content/locales/en.json)：`projects` 按项目 id 提供 `subtitle / summary / stageLabel / type / description / sections / facts / artifactNote / linkLabels`，`information` 提供 About / CV / Spark。中文仍是 `content/projects.json` 里的唯一来源，英文只覆盖文案，不改 id、链接与顺序。
- **图纸台提示**（靠近、跟随、缩放等）同样走 i18n，切换语言时 masterplan 会按当前语言重建标签与提示。
- 社交账号在 [`content/social.json`](content/social.json)，展示在首页 About「在别处找到我」：Instagram、LinkedIn、Gmail 直接跳转，WeChat 与 Xiaohongshu 提供一键复制。

新增语言时：在 `i18n.js` 的 `messages` 增加一个语言键，在 `content/locales/` 增加同结构的文件，再把 `resolveLocale` 与切换按钮接上即可。

`map.html`（完整地图）目前保持中文界面。

## 原版地图：图纸上的场地 `map.html`

`map.html` 加载 `assets/atlas-scene.svg`（1500×1120，21 个物件），按视口等比铺满，左右空白用同一张草地网格延展。

**开场**：先看到开场气球，点一下结束引导，之后地图才响应操作。右下角是图纸栏（跟随镜头、速度、音量、操作指引、编辑排布、GitHub）。

**移动与镜头**
- 方向键 / WASD 走动，Shift 加速；Space 跳跃、F 翻滚。
- 镜头默认跟随方块；点「跟随」关掉后回到整张图纸，再点重新跟随。
- 点方块开始/暂停沿河漂流；沿河走到尽头会停住，再点「再走一圈」重新出发。

**作品与入口**
- 悬停有链接的物件先出现一句话说明。
- **有完整案例页的作品**（SiteScout、Spatial Canvas、Graybox）点击后在新标签页打开它的案例页。
- **暂时没有案例页的作品**（CreateJunior、AICAD）点击后在页内阅读层打开，返回地图保留位置。
- 信息入口（CV / Spark / About）在页内阅读；Guestbook 与未上线项目只给出说明。

**机场（GitHub）**：点河口机场打开飞行卡片，可「飞往左上开启新冒险」或「召唤开场飞行艇体验」。

**游戏物件**：点车站发一趟车；池塘等小物件只给一次高亮反馈，不跳转。

**编排（作者用）**：图纸栏「编辑排布」→ 进入编辑模式（地址带 `?edit=1`），可拖物件（吸附 4 单位、实时显示间距与边距）、拖河道锚点与贝塞尔手柄、调色板填色、画笔涂鸦，导出 JSON 补丁；「退出编辑」返回普通浏览。

排布规则见 `design/LAYOUT.md`，自适应规则见 `design/RESPONSIVE.md`，都可以用工具检查。

## 旧版立体展场 `field.html`

Three.js 轴测展场：手绘的门、河道、草地种花、纸船与 Cube 身体动作。作为另一种观感保留，首页地图右上导航可进入；项目正文仍由 `project-view.js` 渲染。

## 本地运行

```bash
npm install
npm run dev
```

打开 <http://127.0.0.1:3000/>。`server.js` 是 Express 静态服务，关闭缓存；端口用 `PORT` 环境变量改。

Graybox 的在线展览是独立站点：<https://pseudopau.github.io/graybox/>。

## 内容数据

`content/projects.json` 是唯一内容源：标题、摘要、正文分段、事实与链接都在里面。需要外链案例页时给该项目加 `case` 字段：

```json
{ "id": "spatial-canvas", "case": "https://pseudopau.github.io/spatial-canvas/" }
```

有 `case` 的项目，点地图物件会在新标签页打开该页面；没有的仍在页内阅读。

## 工具与测试

```bash
# 排布检查：标题位置、物件间距、距白场边，0 问题为通过
node tools/layout-check.cjs

# 回归
node tests/preview.cjs        # 地图 + 旧版展场
node tests/interactions.cjs   # 开场、镜头、案例页、阅读层、车站、编辑模式、多宽度
node tests/visual-layout.cjs  # 旧版展场的尺度、桥、缩放、项目进入返回
node tests/river-motion.cjs   # 河道与方块运动
node tests/performance.cjs    # 性能与像素对比（需要 pngjs）
```

环境变量：`PLAYWRIGHT_MODULE`、`BROWSER_EXECUTABLE`、`PNGJS_MODULE`、`ATLAS_URL`（默认 `http://127.0.0.1:3000/`）。

## 结构

- `index.html`：Living Atlas 首页，场地漫游、作品目录与作者介绍。
- `map.html`：原版场地地图、图纸栏、阅读层、编辑模式。
- `server.js`、`package.json`：本地静态服务（Express，默认 3000 端口）。
- `field.html`、`app.js`、`world.js`、`cube-life.js`、`styles.css`：旧版立体展场。
- `project-view.js`：项目正文与展示交互（两个入口共用）。
- `content/projects.json`：唯一的内容数据。
- `assets/`：场景 SVG、项目截图、favicon；`path-cache.js`：河道坐标缓存；`vendor/`：本地 Three.js。
- `design/`：排布与自适应规范；`tools/`：检查工具；`tests/`：回归与性能测试。
- `references/`：设计参考图（非站点内容）。
