# Atlas

持续生长的个人作品索引。沿河的 masterplan、作品目录与作者介绍，让读者先理解作品，再进入各自的体验与案例。

[在线访问](https://pseudopau.github.io/Atlas/)

## 最终交付与当前状态

当前首页是 **Living Atlas**：以原有场地为基础的 SVG 漫游、八件作品与独立出版物 Spark 的索引、中文 / English、日夜配色、About，以及通往 Notes 的阅读入口。项目与复盘采用不对称双栏：左侧图形与正文、右侧紧凑索引；桌面悬停预览、点击锁定，窄屏在对应条目下展开。首页不需要 WebGL、模型服务或后端数据库。

Notes 是独立的线性阅读入口：`/notes/` 是按日期倒序的文字索引，`/notes/<slug>/` 是可直接访问和分享的文章页，沿用同一个页眉、页脚、配色和双语机制。文章由 `content/notes/*.md` 生成静态 HTML，支持预留项目关联；没有英文译稿时保留中文正文。

Atlas 维护作品的入口、简介、阶段和边界；产品功能、案例证据与安装说明由各项目自己的仓库维护。作品的“已上线”与“WIP”不能替代真实能力说明。Spark 是独立写作出版物，Graybox 是独立数字艺术作品。

关联阅读：[What If](https://pseudopau.github.io/WhatIF/) · [Morphogenesis 形态发生](https://pseudopau.github.io/Atlas/morphogenesis/) · [Eveneedle 时间装置](https://pseudopau.github.io/Eveneedle/) · [Junior 项目介绍](https://pseudopau.github.io/create-junior/) · [Spark 出版物](https://pseudopau.github.io/Spark/editorial-preview/) · [Graybox 文集目录](https://pseudopau.github.io/Spark/editorial-preview/#contents) · [Sparks 档案](https://pseudopau.github.io/Spark/editorial-preview/#sparks) · [图像与出处](https://github.com/PseudoPau/Spark/blob/main/docs/FIGURE-SOURCES.md)。

| 入口 | 用途 |
| --- | --- |
| `index.html` | 当前首页，场地、作品目录、作者介绍与双入口 |
| `notes/index.html` | Notes 索引 |
| `notes/<slug>/index.html` | 独立文章页，由 Markdown 生成 |
| `map.html` | 保留的完整地图，含行走、种花、车站、飞行与作者排布工具 |
| `field.html` | 保留的 Three.js 立体展场 |
| `design/atlas-next/index.html` | 兼容旧预览地址，保留查询参数和锚点后转到首页 |

首页与完整地图共用作品数据，旧入口仍有明确体验用途。Notes 由独立文章数据生成，可按项目 ID 关联作品。完整地图的方块默认静止，点击方块或“沿河出发”启动，再次点击或 Esc 停下；到终点等待重新出发，阅读返回后保持静止。首页 masterplan 仍默认沿河漫游，可暂停、总览或选择作品；两种入口的交互规则分别维护。

## 本地运行

```bash
npm ci
npm run dev
```

打开 [http://127.0.0.1:3000/](http://127.0.0.1:3000/)。`PORT` 可修改端口。`server.js` 只用于本地静态服务；站点本身可直接静态托管。

## 内容与维护

- [content/projects.json](content/projects.json)：中文作品正文、状态、顺序、链接及 About / CV / Spark 信息。作品按稳定 ID 关联，展示名称遵循[命名规范](design/NAMING.md)。
- [content/notes/](content/notes/)：Notes 文章源文件，Markdown + front matter。发布流程、字段和渲染范围见 [NOTES](design/NOTES.md)。
- [tools/build-notes.mjs](tools/build-notes.mjs)：把文章源文件生成到 `notes/`。生成页需与源文件一起提交；GitHub Pages 直接从 `main` 根目录发布。
- [content/locales/en.json](content/locales/en.json)：英文作品与信息页覆盖，不改 ID、顺序和链接。
- [design/atlas-next/i18n.js](design/atlas-next/i18n.js)：界面文案。默认跟随浏览器，可用 `?lang=zh` / `?lang=en` 指定；手动选择保存在本机。
- [project-view.js](project-view.js)：共享阅读层。`case` 指向独立案例；各入口决定直接阅读或打开案例的方式。
- [design/atlas-next/](design/atlas-next/)：首页样式、地图交互、矢量作品预览与设计说明。
- `assets/`：实际使用的场地、截图与 favicon；`vendor/`：旧展场所需 Three.js 及许可证。

About 联系方式保留邮箱直连。

## 下一步与边界

优先整理每件作品的文本、案例证据和状态，保持中英文一致，让简介明确说明问题、结果及能力限制。当前内容优化尚未完成，不能用页面已上线替代编辑验收。Notes 与项目的双向关联目前只完成了文章侧数据和入口，项目详情内的文章入口待后续接入。

继续维护入口清晰、移动端可读、可暂停动画和 reduced-motion；不为展示增加账号、CMS 或 AI 服务。排布与自适应规则见 [LAYOUT](design/LAYOUT.md)、[RESPONSIVE](design/RESPONSIVE.md)，首页方向见 [DIRECTION](design/atlas-next/DIRECTION.md)。

## 验证

```bash
npm run lint
npm run build
node tools/layout-check.cjs
# 启动本地服务后，按改动范围选择已有浏览器回归
node tests/notes.cjs
node tests/interactions.cjs
node tests/river-motion.cjs
```

浏览器脚本需要 Playwright 与 Chrome / Edge，通过 `PLAYWRIGHT_MODULE`、`BROWSER_EXECUTABLE` 指定本机安装；`ATLAS_URL` 默认指向 3000。`tests/preview.cjs` 涉及旧展场与独立 Graybox 服务，`tests/visual-layout.cjs` 检查旧展场，`tests/performance.cjs` 另需 `PNGJS_MODULE`。截图与运行日志写入忽略的 `test-output/`。

## 清理约定

运行资源、共享数据、旧入口及其回归继续维护。未被站点引用的参考图退出当前目录，来源可在 Git 历史查找；依赖统一使用 `package-lock.json` 与 `npm ci`，不再并列维护 Bun 锁文件。新临时截图、缓存和过程产物不提交到站点。
