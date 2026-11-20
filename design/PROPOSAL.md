# 稀疏展场方案 · 待评审

2026-11-20。用户认可参考的大体空间方向，要求 less is more、更抽象、更多扩展空间；先定方案，再决定实现。

## 视觉

保留连续弧墙、拱洞、短展台与中央活动空地。首屏约三分之二留作可行走空间与视觉留白；这是构图目标，不是固定面积指标。项目门的数量由作品清单决定，不固定三个。每个入口一件有辨识度的代表物；用空间分段与镜头管理每屏密度。过去作品采用弧墙的一小段，About 用一张桌子的入口；剩余墙段留空，不摆假展品预占。

材质采用浅底、细线、简单色块与接触影。用面的明暗表达体量；先不做石材破损、木纹、玻璃反射与散落杂物。拱洞和墙体仍需真实的空间厚度与遮挡，不能退回平面图标排列。

## 游戏感

Cube 就是访客身体。方向控制、碰门自动展开/进入、退出返回沿用之前的逻辑。

按住方向加速至上限，松开减速；转向有短过渡。可用轻微倾斜表达加速、回正表达停止。可行走区宽裕，门口易停靠。跳跃与翻转属于已有方向，按键与动作手感后续验证，不在方案阶段另加玩法系统。

靠近门：标签和边缘变清楚。撞到门：短暂挤压/回弹反馈，随后按原逻辑展开进入。快慢碰撞可有不同强度的反馈，但不改变能否进入。阅读暂停运动。各门使用同一套动作语法。

## 信息与扩展

普通场景只有项目名与必要操作提示。hover/聚焦给一句介绍，点击或碰门进入。全文与证据留在项目内部。

项目沿连续弧线与相邻场地展开，Cube 移动时镜头跟随显露后续入口。远处的入口仍属于同一场景，不把其他作品只藏在列表里。缩远总览能看全部入口，项目目录提供直接定位。新增项目增加场地段落与入口数据，不改变控制规则。留白用于对象间距和未来扩展，不限制作品数量。

## 完整项目范围

用户明确“至少三个门”，不是只有三个项目。此前把三个重点 ongoing 直接作为总门数，是设计错误。

本地项目清单另有 aicad、R2R、LogiGraph、SiteScout、miniST，及 board、建模实验等待整理材料；用户还有建筑生涯的作品。此清单用于确认展示范围，不把旧开发优先级等同于展示资格。概念阶段、暂停或过去项目也可展示真实已有内容；空目录不自动成为作品，具体材料需核对。

[当前稀疏图](atlas-sparse-local-study.png) 仅保留为局部美术样板，不是完整首页或全部项目目录。下一稿需要表达场景继续延伸和更多项目入口，不能用三扇门替代整体结构。

## 下一次交付

已生成稀疏局部美术图与 [三格动作分镜](cube-motion-study.png)，用于评审材质、留白和动作语言。完整场地布局需按项目清单重新展开，尚未定稿。控制与碰门逻辑沿用；此轮不改运行代码。

## 视觉过程稿

[两张生成图已归档](archive/README.md)，保留原图，不作为当前最终视觉。

[参考方向稿](archive/atlas-exhibition-v2-cube-avatar.png) 由内置 imagegen 生成，用于确认连续展场和 Cube 作为身体；其中物件密度和写实材质高于当前目标，不作为实现定稿，也不冒充真实项目成果。[旧符号稿](atlas-home-study.png) 不采用。

生成流程：先依据用户的轴测参考生成连续弧墙、长台、拱洞、中央圆形空地的展场，再定向删除人物和展示车，只保留一个素色实体 Cube 作为访客。

最终编辑提示词（内置 imagegen）：

> Edit the generated architectural exhibition image. Preserve the existing curved wall, long bench, arches, objects, camera angle, palette, lighting and composition. Remove the sole human figure completely. Replace the central wheeled glass display cart with ONE simple solid geometric cube, human-avatar scale (about 0.9 meters on each side), matte muted graphite/gray body, very subtle warm edge accent, grounded with a soft contact shadow. The cube itself IS the visitor/person, not a vehicle, display cabinet or furniture. No wheels, no handle, no glass enclosure, no contents, no face, no legs. No other human figures anywhere. Maintain the quiet architectural axonometric collage and generous open central walking area. This is a visual concept for the Atlas interactive homepage, not a screenshot of implemented functionality.
