# Atlas · 全场景河畔底稿 / 统一尺度修订

按最新确认完成七组沿河场景，移除原图左侧三组小图。Graybox 使用小飞机，已取消误加的 Beatbox 声音场景。

## 场景与素材

| 场景 | 代表素材 | 线稿组织 |
|---|---|---|
| 上游 | 单色气球、卡车、旗帜 | 紧凑田地组团，白底细线田垄，无地面底纹 |
| CreateJunior | 已确认的木椅 | 低矮树林围绕椅子，左侧树带在椅子后方 |
| Spatial Canvas | 打开的书 | 一个完整椭圆底盘，卡片与分支路径全部收在其中 |
| AI CAD | 办公建筑 | 有机边界与局部网格统一阶梯、网格场地、倾斜板、装置与树荫座椅 |
| SiteScout | 三间同尺寸的花园房屋 | 沿 source 的街区、树带、亭子和花园关系组织 |
| Spark | 嫩芽 | 田地、三联温室、种植筒，保持农业试验场意象 |
| Graybox | 小飞机 | 原动线末端出发，带轻微虚线飞行轨迹 |

除已确认的木椅外，使用用户指定 Figma 库的现成 SVG，保持素材路径和配色。该库没有木椅，故保留此前确认的 Twemoji 木椅。原始 Figma 导出文件保留在 `assets/`，`assets/transparent/` 只去掉导出画框的白色背景，并保留原 SVG 的透明填充继承属性。

## 尺度标准

- 全部 emoji 的**可见包围盒最长边统一为 32 场景单位**，保留纵横比；计算时消除不同素材自带留白的影响。
- 黑白线稿回到 source 的建筑场景语言：主轮廓约 0.38–0.40，结构线 0.25，细节线 0.18，树干 0.30。emoji 本身的描边保持原素材。
- 田垄采用同一苗高（1.7）及接近的行列间距；人物、门窗、座椅和温室杆件按同一张场景图的比例处理。
- 保留原蜿蜒步道的曲线坐标。主预览裁去左侧空白；`atlas-riverside-original-frame.svg` 保留原图完整画幅，便于对位。

## 文件

- `atlas-riverside-complete.svg`：纯矢量整张底稿。
- `atlas-riverside-complete-illustrator.svg`：同内容的 Illustrator 编辑副本。
- `atlas-riverside-complete-preview.png`：整张预览。
- `atlas-riverside-complete-4x.png`：3400 × 2720 高清预览。
- `atlas-riverside-labelled.svg` / `-preview.png`：场景编号与名称标注版。
- `index.html`：合成稿、标注稿、原图切换与放大查看。
- `scenes/`：七个可单独编辑的场景 SVG 和 PNG。
- `verification.json`：素材完整性、统一尺寸、纯矢量和引用关系检查。

已放大检查导入填充、连线、树干接点、建筑遮挡与温室杆件。SVG 不含嵌入位图或字体 emoji。

## 来源与署名

Streamline（Webalys），[用户指定的 Figma 社区素材库](https://www.figma.com/community/file/1068549685698803900/free-vector-emojis-open-source-780-emoji-set)，[Streamline 官网](https://www.streamlinehq.com)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。从用户已打开的副本导出，使用节点：气球 `226:64249`、卡车 `226:84862`、房屋 `226:85024`、嫩芽 `226:165625`、飞机 `226:84632`、书本 `226:65006`、旗帜 `226:105036`、办公建筑 `226:85218`。

木椅：Twitter, Inc. and Twemoji contributors，[Twemoji U+1FA91](https://github.com/jdecked/twemoji/blob/main/assets/svg/1fa91.svg)，CC BY 4.0，许可见 `LICENSE-GRAPHICS.txt`。
