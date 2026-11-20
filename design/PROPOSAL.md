# 稀疏展场方案 · 待评审

2026-11-20。用户认可参考的大体空间方向，要求 less is more、更抽象、更多扩展空间；先定方案，再决定实现。

## 视觉

保留连续弧墙、拱洞、短展台与中央活动空地。首屏约三分之二留作可行走空间与视觉留白；这是构图目标，不是固定面积指标。首批只有三个项目入口，每个入口一件有辨识度的代表物。过去作品采用弧墙的一小段，About 用一张桌子的入口；剩余墙段留空，不摆假展品预占。

材质采用浅底、细线、简单色块与接触影。用面的明暗表达体量；先不做石材破损、木纹、玻璃反射与散落杂物。拱洞和墙体仍需真实的空间厚度与遮挡，不能退回平面图标排列。

## 游戏感

Cube 就是访客身体。方向控制、碰门自动展开/进入、退出返回沿用之前的逻辑。

按住方向加速至上限，松开减速；转向有短过渡。可用轻微倾斜表达加速、回正表达停止。可行走区宽裕，门口易停靠。跳跃与翻转属于已有方向，按键与动作手感后续验证，不在方案阶段另加玩法系统。

靠近门：标签和边缘变清楚。撞到门：短暂挤压/回弹反馈，随后按原逻辑展开进入。快慢碰撞可有不同强度的反馈，但不改变能否进入。阅读暂停运动。三个门使用同一套动作语法。

## 信息与扩展

普通场景只有项目名与必要操作提示。hover/聚焦给一句介绍，点击或碰门进入。全文与证据留在项目内部。

新增项目在弧线上增加一个段落；先增加真实内容，再延长场地。保留少量远处空墙，不放未开放门填满页面。未来数量超出首屏时由完整项目目录承接。

## 下一次交付

先做一张稀疏、抽象的首页定稿与少量动作分镜，确认整体比例和运动语言；用户再决定实现范围。此轮不改运行代码。

## 视觉过程稿

[参考方向稿](atlas-exhibition-reference-v2.png) 由内置 imagegen 生成，用于确认连续展场和 Cube 作为身体；其中物件密度和写实材质高于当前目标，不作为实现定稿，也不冒充真实项目成果。[旧符号稿](atlas-home-study.png) 不采用。

生成流程：先依据用户的轴测参考生成连续弧墙、长台、拱洞、中央圆形空地的展场，再定向删除人物和展示车，只保留一个素色实体 Cube 作为访客。

最终编辑提示词（内置 imagegen）：

> Edit the generated architectural exhibition image. Preserve the existing curved wall, long bench, arches, objects, camera angle, palette, lighting and composition. Remove the sole human figure completely. Replace the central wheeled glass display cart with ONE simple solid geometric cube, human-avatar scale (about 0.9 meters on each side), matte muted graphite/gray body, very subtle warm edge accent, grounded with a soft contact shadow. The cube itself IS the visitor/person, not a vehicle, display cabinet or furniture. No wheels, no handle, no glass enclosure, no contents, no face, no legs. No other human figures anywhere. Maintain the quiet architectural axonometric collage and generous open central walking area. This is a visual concept for the Atlas interactive homepage, not a screenshot of implemented functionality.
