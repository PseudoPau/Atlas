# 迭代清单

更新：2026-11-29 晚。今天的目标是“先全部部署上”，这里是部署之后要逐项打磨的清单。完成一项删一项；每项标了谁做和估时。

## 今天已部署

- **Atlas**：<https://pseudopau.github.io/Atlas/>（GitHub Pages，已验证门、目录、项目页、390 宽）
- **Graybox 展览**：<https://pseudopau.github.io/Atlas/graybox/exhibition/>（随 Atlas 一起部署）
- **Spatial Canvas 落地页**：<https://pseudopau.github.io/spatial-canvas/>（Actions 部署 `site/`）
- **个人主页**：<https://github.com/PseudoPau>（profile README 已建）
- 公开仓库：Atlas、create-junior、spatial-canvas、graybox、aicad、spatial-canvas-releases、PseudoPau

## P0 · 招聘方能不能看到“判断”

1. **Atlas 的 About 页**：我是谁、怎么做东西、能做什么。事实由本人给，AI 起草。约 1 小时。
2. **CV 一页 PDF**：放进仓库，About 页放下载。约 2 小时（本人）。
3. **联系方式**：邮箱 + 可入职时间，放在 About 页脚。10 分钟。
4. **项目案例卡 ×2**：Spatial Canvas、CreateJunior。字段：问题 / 我的角色 / 关键判断 / 取舍 / 结果 / 证据。每张约 1.5 小时。
5. **Spark 第一篇**：观察或方法类，800–1200 字；站内全文 + 小红书分发。约 2 小时（本人）。

## P1 · 证据与仓库第一屏

6. 每个公开仓库的第一屏补齐：标题、一句话、一张截图、状态。每个约 20 分钟。
   - [ ] create-junior：补截图与“怎么跑”
   - [ ] aicad：补截图 + 90 秒录屏（后端无法静态部署）
   - [ ] graybox：README 加在线展览链接
   - [ ] spatial-canvas：README 加落地页与安装链接
   - [ ] spatial-canvas-releases：确认安装说明是最新的
7. **Sitescout**：现在只有 Next.js 默认页，先补 README 和第一个真实页面，再公开。约 3 小时。
8. **归档说明**：LogiGraph、R2R 的 README 首行写“已归档，不再维护”。各 5 分钟。

## P2 · 体验与性能

9. **声音**：落地、碰门、入水、环境底噪；默认静音，可开关。约半天。
10. **入口 10 秒引导**：第一次进来知道怎么动、往哪去。约 2 小时。
11. **手机手感**：触屏移动、站上水面、返回。约 2 小时。
12. **图片压缩**：Spatial Canvas 两张站点截图 300KB；统一转 WebP，目标每张 < 80KB。约 1 小时。
13. **首屏预算**：当前 three.js 压缩后约 180KB（gzip），加上应用约 220KB；目标 < 300KB，保持。

## P3 · 分发

14. **Pin 仓库**：Atlas、create-junior、spatial-canvas、graybox、aicad、spatial-canvas-releases。
15. **个人资料**：Bio、Website（填 Atlas 地址）、头像。10 分钟。
16. **小红书系列**：Spatial Canvas 的 GTM / PMF 研究，写成 3–5 篇，同时喂 Spark。独立课题。
17. **域名与备案**：等出现真实访问需求再启动；预算约 160 元/年。

## P4 · 清理

18. **R2R**：基本是空仓库，建议删除（需要 `delete_repo` 权限，或网页操作）。
19. **token 撤销**：GitHub → Settings → Developer settings → Tokens → 删除 `atlas-cleanup`；本机 `~/.gh_token` 删除。
20. **Stardom**：保持私有；里面有「关于我」和日记。

## 判断

- P0 决定“能不能投”，P1 决定“点进去像不像样”，P2 决定“有没有手感”，P3 只是放大器。
- 时间只有每天 2–3 小时时，先做 P0 的第 1、2、3 项——它们同时决定简历和站点能不能用。
