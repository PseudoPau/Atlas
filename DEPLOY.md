# 部署

Atlas 是纯静态站点，没有构建步骤、没有后端。任何静态托管都能跑。

## 推荐：Cloudflare Pages 或 Vercel

1. 托管平台里选「从 Git 仓库导入」，选 `PseudoPau/Atlas`，分支 `main`。
2. 构建命令留空，输出目录填 `/`（根目录）。
3. 之后每次 `git push`，线上自动更新；每个分支会得到独立预览地址。

自定义域名在平台里绑定，按提示加 DNS 记录。

## 备选：GitHub Pages

仓库 Settings → Pages → Source 选 `main` / root。

注意：项目页地址会带子路径（`https://pseudoppau.github.io/Atlas/`）。站内链接必须保持相对路径，否则会 404；仓库里已在 `content/projects.json` 和 `project-view.js` 使用 `./` 写法。没有分支预览，国内访问偏慢。

## 国内云（OSS / COS + CDN）

国内最快，但自定义域名需要备案，周期以周计。先上线再迁移，不要一开始就等备案。

## 上线前检查

- [ ] `content/projects.json` 里没有以 `/` 开头的地址。
- [ ] 首页、四个项目、About、CV 链接可达。
- [ ] 线上用 iPhone Safari 走一遍：移动、进门、返回、水潭。
- [ ] 分享一张卡片，确认标题和描述正确。
