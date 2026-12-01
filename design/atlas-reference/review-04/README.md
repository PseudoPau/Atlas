# 第一项 · 使用真实 emoji 素材

本轮用户明确要求：椅子使用 emoji 素材，不要自行绘制；树放大一些、加粗一些。

- 椅子直接使用本机 Apple Color Emoji 的 🪑（U+1FA91），以透明 PNG 嵌入 SVG。没有描摹、重绘或替换成手工路径。
- `chair-emoji-apple.png` 是从实际字体渲染得到的原 emoji 素材，原生尺寸 110 × 157。确认稿中的大尺寸显示用于检查构图；嵌入内容没有伪称为高清矢量。
- 保留四簇树带的位置关系；宽度分别由 68/108/140/295 增至 98/146/196/354。
- 树冠轮廓从 0.6 增至 1.1，树干从 0.55 增至 1.0；树林仍为可编辑矢量。
- 三个具名组分别为后侧树林、emoji 椅子、前侧树林。

文件：`02-chair-and-grove-v4.svg`、`02-chair-and-grove-v4-illustrator.svg`、`02-chair-and-grove-v4.png`。

SVG 有意采用混合素材：一张实际 emoji 图片，加可编辑的树林路径。可以在 Illustrator 中调整椅子的大小和位置、修改树木路径；椅子本身是原始 emoji 图片。

验证：SVG 只有一张 image，其嵌入字节与 emoji PNG 完全相同；椅子组没有绘制路径；有四簇树带；标准版与 Illustrator 副本完全一致。

仍等待用户确认第一项，之后再继续 Spatial Canvas 等剩余项目。
