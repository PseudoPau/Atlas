# Atlas Notes

Notes 是 Atlas 的线性阅读入口，与首页的场地探索并列。它沿用 Atlas 的 `content → shared styles → static pages` 方式，不引入框架、运行时数据库或第三方 Markdown 依赖。

## 地址

- 索引：`/notes/`
- 文章：`/notes/<slug>/`
- 索引按日期倒序；文章页提供笔记索引、Atlas 首页、地图和相邻文章入口。`previous`（上一篇）指向更早一篇，`next`（下一篇）指向更新一篇；没有相邻文章时，对应入口不输出。
- 页面全部是提交进仓库的静态 HTML，可直接访问、分享和刷新，兼容 GitHub Pages 的项目子路径。

## 发布新文章

1. 在 `content/notes/` 新建 Markdown 文件，文件名与 `slug` 一致：

```md
---
number: "10"
title: "文章标题"
slug: "10-article-slug"
date: "2027-01-01"
lang: "zh"
projects: []
---

正文……
```

2. 运行 `npm run notes:build`（`npm run build` 等价），生成 `notes/index.html` 和 `notes/<slug>/index.html`。
3. 检查预览后，把 Markdown 和生成的两处 HTML 一起提交。GitHub Pages 直接从 `main` 根目录发布，不需要额外构建服务。

字段约定：

| 字段 | 说明 |
| --- | --- |
| `number` | 文章编号，原样展示（保留前导零） |
| `title` | 标题 |
| `slug` | URL 片段；小写字母、数字和连字符 |
| `date` | 发表日期，`YYYY-MM-DD` |
| `lang` | 正文语言，`zh` 或 `en` |
| `projects` | 可选，Atlas 项目 ID 列表；必须是 `content/projects.json` 中存在的 ID |

`projects` 是文章与项目关联的预留结构。填写后，构建会验证 ID，并在文章 HTML 的 `data-projects` 中保留关系；当前会自动输出「相关项目」链接，指向项目的案例地址（无案例时指向 Atlas 项目索引）。项目详情里的文章入口暂未接入。

## 内容范围

页面渲染只解析文章所需的 Markdown 子集：标题、段落、粗体、斜体、行内代码、链接、图片、无序/有序列表（单层）、引用、围栏代码块和分隔线。原始 HTML 会被转义。文章内容不自动翻译；界面文案继续使用 `design/atlas-next/i18n.js` 的既有语言机制，英文界面下中文文章会标注仅有中文版本。

## 相关文件

- `content/notes/*.md`：唯一的文章源文件。
- `tools/notes-content.mjs`：front matter、Markdown 解析和 HTML 渲染。
- `tools/build-notes.mjs`：页面模板、排序、相邻文章、项目关系和静态输出。
- `design/atlas-next/notes.css`：Notes 专属排版，复用 `concept.css` 的配色、页眉、网格与页脚。
- `design/atlas-next/notes.js`：复用站点的语言、昼夜切换和页眉交互。
- `notes/`：生成结果，不手工修改。
