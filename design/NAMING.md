# Atlas 项目名称规范

页面标题、作品目录、地图标签、详情、正文和说明文档采用以下写法。

| 对象 | 统一名称 | 规则 |
| --- | --- | --- |
| 作品集 | Atlas | 首字母大写；品牌字标和图面标识可以使用 ATLAS |
| 作者作品 | Graybox | 英文展示为 Graybox；新版中文展示为「灰度盒（Graybox）」 |
| 家具工具 | CreateJunior | 保留两个词的首字母大写，不加空格 |
| 浏览器工具 | Spatial Canvas | 两个单词首字母大写，中间一个空格 |
| 地图工具 | SiteScout | 两个词的首字母大写，不写 Sitescout 或 Site Scout |
| 参数化工具 | AICAD | AI 与 CAD 均为缩写，连写并全大写 |

信息入口统一为 Spark、CV、About、GitHub、Guestbook。WIP 保持全大写；上线与封存状态使用中文「已上线」「封存」。

URL、仓库名、文件名、ID、路由、存储键和内部兼容别名保持原样。例如 `graybox`、`createjunior`、`spatial-canvas`、`sitescout`、`aicad` 是技术标识符，不作为展示名称。`content/projects.json` 的 `title` 是作品的规范名称；新版中文的 Graybox 别名由 `i18n.js` 映射，保持 ID 与路由不变。

作品展示顺序与当前文案：

| 顺序 | 名称 | 状态 | 分类 | 简介 |
| --- | --- | --- | --- | --- |
| 1 | Graybox | WIP | AI+PCG | 观看、替身、表征与造世界 |
| 2 | CreateJunior | 已上线 | AI+3D编辑器工具 | 还原古董家具并打造成适合自己的尺寸 |
| 3 | Spatial Canvas | 已上线 | AI+浏览器工具 | 从浏览历史中发掘新的线索 |
| 4 | SiteScout | 已上线 | AI+地图工具 | 辅助小白开出第一间实体店 |
| 5 | AICAD | 封存 | AI+参数化工具 | — |
