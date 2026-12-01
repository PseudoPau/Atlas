# 第一项 · 一套现成矢量 emoji 方案

用户选择只做一套。此版本使用现成的 Twemoji 椅子 SVG，保持上一版放大、加粗后的四簇树林和构图。

- 椅子的原始路径、颜色和坐标全部保留，只对整个素材作等比缩放与平移。
- 椅子与树林全部是矢量，没有 bitmap、emoji 字体或外链依赖。
- 后侧树林、椅子、前侧树林分别编组，Illustrator 可以直接打开编辑。
- 校验了嵌入椅子与源 SVG 的逐路径属性一致，确认没有重画、描摹或改色。

主文件：`02-chair-and-grove-v5-illustrator.svg`。
预览：`02-chair-and-grove-v5.png`。
原 emoji 素材：`chair-emoji-source.svg`。

## 素材署名

椅子图形来自 Twemoji，Twitter, Inc. 及贡献者。

来源：https://github.com/jdecked/twemoji/blob/main/assets/svg/1fa91.svg

许可：Creative Commons Attribution 4.0 International（CC BY 4.0），全文见 `LICENSE-GRAPHICS.txt`。

此确认稿只改变素材的放置位置和整体尺寸；原图形路径及填色保持不变。树林是本项目的矢量图形。

当前仍为第一项的独立确认稿，尚未合回完整河畔。之后继续按用户要求逐项检查 Spatial Canvas、AI CAD 方格、功能岛、中部飞行图删除及下方景观演变序列。

## 树干连接修正

用户在截图中指出树干与树冠之间有空隙，以及部分树干有重复的并行细线。本次已原位修正当前 SVG：

- 每根树干与树冠实际的二次曲线下缘求交，在交点上方 1 个场景单位起笔，微微伸入树冠。
- 每根树干只保留一条连续直线，删除 12 条额外的并行细线。
- 四簇树林共 40 根树干全部核对；对导出后的曲线独立采样检查，伸入量在 0.98–1.02 的容差范围内，无脱离树冠的间隙。
- 椅子 emoji 的原素材路径和颜色保持一致。

`tree-trunks-detail.png` / `.svg` 为前景树丛连接处的放大检查图；`trunk-verification.json` 记录每根树干的校验结果。

## 透视层次修正

用户确认椅子案例后，进一步指出靠近椅脚的大片树丛应位于椅子后面。已将该树丛移入后侧树林组，椅子遮住与其重叠的部分；emoji 素材和树干几何保持一致。独立预览与树干局部预览均已同步更新。
