# Atlas

**在线：<https://pseudopau.github.io/Atlas/>**（GitHub Pages；大陆访问偏慢）

个人作品索引，分两部分：首页是一张可走动的 SVG 地图，项目与信息入口都在图上；`field.html` 保留旧版 Three.js 立体展场。

## 首页：SVG 地图

`index.html` 加载 `assets/atlas-scene.svg`（1500×1120 的场景图，21 个物件），按视口等比铺满，左右空白用同一张草地网格延展。

所有动作都由访客触发，页面不会自己开始播放：

- **方块**：默认静止。点方块或「沿河出发」才开始沿河走；再点或按 Esc 停下。到河尾停住，点「再走一圈」回到起点重新出发。
- **方向键 / WASD**：随时接管移动，松开减速；离河后可点「回到河边」。
- **Space** 跳跃、**F** 翻滚，各执行一次。
- **作品与信息入口**：悬停显示一句话说明；点击后方块跳过去，落地再打开阅读层（同页覆盖层，可返回地图）。靠近作品只提示，按 E 打开。
- **种花**：先点「种花」再点空白草地，每次一朵；不会在河里种；Esc 退出。
- **车站**：点一次发一趟车，沿河开到下一站；C 站会先到路的尽头、再到左上起点、最后到 A 站。
- **游戏物件**：只高亮 + 一次小反馈（池塘涟漪），不跳转。
- **设置**（右上「方块设置」）：跟随方块、移动速度。
- **编辑排布**（右上开关）：作者用。拖动物件（吸附 4 单位、实时显示间距/边距）、拖河道锚点与贝塞尔手柄、调色板填色、画笔涂鸦，导出 JSON 补丁。

排布规则见 `design/LAYOUT.md`，自适应规则见 `design/RESPONSIVE.md`，均可用工具检查。

## 旧版立体展场 `field.html`

Three.js 轴测展场：手绘的门、蜿蜒的河道、草地与种花、纸船、Cube 身体动作。保留作为另一种观感，首页右上导航可进入。项目页面的正文由 `project-view.js` 渲染，两个入口共用同一份数据。

## 本地运行

```bash
python3 serve.py
```

打开 <http://127.0.0.1:4173/>。`serve.py` 关闭浏览器缓存；换端口用 `--port`。没有构建步骤，也没有运行时依赖安装。

Graybox 跳到它自己的站点：线上 <https://pseudopau.github.io/graybox/>；本地另起一个服务在 4320：

```bash
cd ../graybox/graybox-mvp/public/exhibition && python3 -m http.server 4320 --bind 127.0.0.1
```

## 内容数据

`content/projects.json` 是唯一内容源：项目标题、编号、摘要、正文分段、事实与链接都在里面，首页卡片、阅读层、目录共用。新增项目只需加一条记录；若它也要出现在地图上，再到 `assets/atlas-scene.svg` 加一个 `scene-NN` 组（`data-role` / `data-name` / `data-interaction`）。

## 工具与测试

```bash
# 排布检查：标题位置、物件间距、距白场边，0 问题为通过
node tools/layout-check.cjs

# 功能回归
node tests/preview.cjs
node tests/interactions.cjs
node tests/river-motion.cjs
node tests/visual-layout.cjs

# 性能与像素对比（需要 pngjs）
node tests/performance.cjs
```

测试环境变量：`PLAYWRIGHT_MODULE`、`BROWSER_EXECUTABLE`、`PNGJS_MODULE`、`ATLAS_URL`、`GRAYBOX_URL`。默认对照 GitHub Pages 预览地址，本地跑先知会 `ATLAS_URL`。

## 结构

- `index.html`：SVG 地图首页、阅读层、编辑模式。
- `field.html`、`app.js`、`world.js`、`cube-life.js`、`styles.css`：旧版立体展场。
- `project-view.js`：项目正文与展示交互（两个入口共用）。
- `content/projects.json`：唯一的内容数据。
- `assets/`：场景 SVG、项目截图、favicon；`path-cache.js`：河道坐标缓存；`vendor/`：本地 Three.js。
- `design/`：排布与自适应规范；`tools/`：检查工具；`tests/`：回归与性能测试。
- `references/`：设计参考图（非站点内容）。
