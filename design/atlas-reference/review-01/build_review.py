"""Standalone scene proofs. Does not modify the riverside or the live homepage."""
from pathlib import Path
from copy import deepcopy
from xml.etree import ElementTree as ET
import re

HERE=Path(__file__).resolve().parent
BASE=HERE.parent/'atlas-home-base.svg'
NS='http://www.w3.org/2000/svg'
ET.register_namespace('',NS)
ET.register_namespace('inkscape','http://www.inkscape.org/namespaces/inkscape')
root=ET.parse(BASE).getroot()
defs=ET.tostring(root.find('{'+NS+'}defs'),encoding='unicode')
groups={x.get('id'):ET.tostring(x,encoding='unicode') for x in root.findall('{'+NS+'}g')}

CHAIR='''<g id="junior-chair" style="stroke:#62695f;stroke-width:.9;stroke-linecap:round;stroke-linejoin:round;fill:none">
<!-- Back legs are visible through the open back. -->
<path d="M1-22L7-19L9 25Q6 28 3 25Z" fill="#dedfd5"/>
<path d="M29-6L35-3L34 42Q31 45 28 42Z" fill="#d2d5cb"/>
<!-- Front legs have deliberately generous, rounded proportions. -->
<path d="M-28-1L-21 2L-20 35Q-23 39-27 35Z" fill="#f1f0e5"/>
<path d="M0 14L8 16L8 49Q4 54 0 50Z" fill="#e0e2d6"/>
<!-- Rear uprights continue into a rounded, slightly overlarge backrest. -->
<path d="M0-18L-2-53Q-2-60 4-58L35-41Q39-38 38-32L36 1L30-2L31-34L5-48L7-15Z" fill="#e7e8dd"/>
<path d="M1-52Q0-57 6-54L31-40Q35-37 34-32L33-18Q32-13 27-16L6-28Q2-30 2-35Z" fill="#f7f7ed"/>
<path d="M6-49L29-36M7-32L28-20" stroke="#c6cbbe" stroke-width=".45"/>
<!-- One continuous seat, with soft corners and a shallow visible edge. -->
<path d="M-28 0Q-32-3-27-6L-1-20Q2-22 6-20L35-4Q40-1 35 3L8 19Q4 21 0 18Z" fill="#f8f7ed"/>
<path d="M-29-1L0 15Q4 18 8 16L37 0L36 6L8 23Q4 25 0 22L-29 6Z" fill="#dfe2d5"/>
<path d="M-23-4L1-17Q3-18 6-16L29-3M-20 2L1 14" stroke="#c6ccbe" stroke-width=".45"/>
</g>'''
EXTRA='''<style>
.proposal-line{fill:none;stroke:#72796e;stroke-width:.7;stroke-linecap:round;stroke-linejoin:round}
.proposal-faint{fill:none;stroke:#bfc5b8;stroke-width:.45;stroke-linecap:round;stroke-linejoin:round}
.proof-label{font-family:"PingFang SC","Noto Sans CJK SC",sans-serif;fill:#626b5c;stroke:none;font-size:10px}
</style>'''

def asset(name,title,view,body,extra_defs=''):
    svg=f'<svg xmlns="{NS}" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="1440" height="960" viewBox="{view}" role="img" aria-labelledby="asset-title"><title id="asset-title">{title}</title>{defs}{EXTRA}{extra_defs}{body}</svg>'
    (HERE/(name+'.svg')).write_text(svg)
    return name

def frame(title,view,ids,extra=''):
    return asset(title,title,view,''.join(groups[i] for i in ids)+extra)

frame('01-north-field-balloon','423 79 240 132',['field-textures','hot-air-balloon'])
# 02: the existing tree language, paired with one cartoon semi-axonometric chair.
body='''<g id="createjunior-grove">
<use href="#canopy" transform="translate(76 139) scale(1.4)"/>
<use href="#canopy" transform="translate(125 141) scale(1.4)"/>
<use href="#canopy" transform="translate(171 143) scale(1.18)"/>
<use href="#junior-chair" transform="translate(235 133) scale(1.02)"/>
</g>'''
asset('02-createjunior-grove','CreateJunior · 树林与半轴测椅子','29 52 274 150',body,CHAIR)

# 03A: a single oval body. All browser windows, branches and annotations are
# embedded in the same surface; none floats outside the object.
body='''<g id="spatial-canvas-courtyard" transform="translate(171 113) rotate(16)" style="stroke:#757c70;stroke-width:.7;fill:none">
<path d="M-119 0V9C-119 38-96 50-69 50H69C96 50 119 38 119 9V0" fill="#e9ece2"/>
<rect x="-119" y="-43" width="238" height="86" rx="43" fill="#fff"/>
<rect x="-113" y="-37" width="226" height="74" rx="37" fill="none" stroke="#bfc7b6" stroke-width=".5"/>
<!-- The current route is one main stem with a secondary exploration branch. -->
<path d="M-91 7H-55Q-49 7-49 1V-9Q-49-18-39-18H-1Q10-18 10-8V10Q10 17 20 17H82" class="proposal-line" stroke-width="1.2"/>
<path d="M-29-18V13Q-29 26-16 26H19Q29 26 29 13V-16Q29-27 40-27H64Q75-27 75-17V17" class="proposal-line"/>
<!-- Browser pages are recessed stamps on a shared base. -->
<g transform="translate(-91 7)" style="stroke:#757c70;stroke-width:.65;fill:none"><rect x="-10" y="-12" width="20" height="24" rx="2" fill="#fff"/><path d="M-10-6H10M-6-9h1M-3-9h1M0-9h1M-5-1h10M-5 3h7M-5 7h9"/></g>
<g transform="translate(-29 -18)" style="stroke:#757c70;stroke-width:.65;fill:none"><rect x="-13" y="-12" width="26" height="23" rx="2" fill="#f3f5ee"/><path d="M-13-6H13M-8-9h1M-5-9h1M-2-9h1M-8-1H7M-8 3H3M-8 7H6"/></g>
<g transform="translate(-16 26)" style="stroke:#b9c0b1;stroke-width:.55;fill:none"><rect x="-10" y="-11" width="20" height="21" rx="2" fill="#fff" stroke-dasharray="1.7 1.7"/><path d="M-10-5H10M-5-1H5M-5 3H2"/></g>
<g transform="translate(51 -27)" style="stroke:#757c70;stroke-width:.65;fill:none"><rect x="-11" y="-11" width="22" height="22" rx="2" fill="#fff"/><path d="M-11-5H11M-6-8h1M-3-8h1M0-8h1M-6 0H6M-6 4H3"/></g>
<g transform="translate(82 17)" style="stroke:#656e5d;stroke-width:.8;fill:none"><rect x="-12" y="-13" width="24" height="25" rx="2" fill="#fff"/><path d="M-12-6H12M-7-9h1M-4-9h1M-1-9h1M-7-1H6M-7 3H3M-7 7H7"/></g>
<!-- A note belongs to a specific page, not to an unrelated decoration. -->
<path d="M-7-31H6V-20H-7ZM-4-28H3M-4-25H1M-7-22L-14-18" fill="#f1efdf" stroke="#999e88" stroke-width=".5"/>
<circle cx="10" cy="0" r="1.5" fill="#67735b" stroke="none"/>
<path d="M-109 17Q-100 35-79 36M-62 47V52M-15 47V52M32 47V52M78 47V52" class="proposal-faint"/>
</g>'''
asset('03a-spatial-canvas-courtyard','Spatial Canvas · 整体路径场','32 29 279 166',body)

# 03B: an alternative, physically continuous folded path book.
body='''<g id="spatial-canvas-foldbook" transform="translate(164 120)" style="stroke:#757c70;stroke-width:.75;fill:none">
<path d="M-118 13L-67-28L-13-9L38-42L101-10L111 20L59 63L5 45L-45 75L-109 42Z" fill="#eef0e7" stroke="#c0c7b7" stroke-width=".55"/>
<!-- All panels share edges: a single accordion sheet. -->
<path d="M-105 10L-65-44L-16-17L26-61L88-27L104 18L61 64L5 35L-40 77L-104 41Z" fill="#fafbf6"/>
<path d="M-65-44L-16-17L5 35L-40 77L-48 21Z" fill="#e7ebe0"/>
<path d="M26-61L88-27L104 18L61 64L43 12Z" fill="#f0f3e9"/>
<path d="M-104 41L-40 77L5 35L61 64L104 18V23L61 69L5 40L-40 82L-104 46Z" fill="#dce2d2"/>
<path d="M-101 23L-66-4L-26 15L11-13L46 6L79-18M-26 15L-13 35L-35 54M11-13L6-30L26-45" fill="none" stroke="#7c8870" stroke-width="1.2"/>
<!-- Browser marks are printed directly onto the continuous folded sheet. -->
<path d="M-91 13L-76-8L-59 1L-73 23ZM-85 6L-68 15M-83 11L-76 15M-29 9L-15 0L1 9L-13 19ZM-23 7L-7 16M16-20L27-33L45-23L34-10ZM21-25L39-15M60 3L74-13L89-5L75 12ZM65-3L81 6" fill="#fff" stroke="#929c88" stroke-width=".65"/>
<path d="M-45 47L-34 34L-19 42L-30 55Z" fill="none" stroke="#b9c0b1" stroke-width=".6" stroke-dasharray="1.7 1.7"/>
<path d="M-60-17L-49-31L-35-23L-46-10Z" fill="#f1efdf" stroke="#a7ac96" stroke-width=".5"/>
</g>'''
asset('03b-spatial-canvas-foldbook','Spatial Canvas · 连续折叠路径册','32 42 274 176',body)

frame('04-aicad-unchanged','322 383 391 215',['west-court','amphitheatre-and-dish','central-grove'])

# 05: existing trees/buildings/garden are byte-for-byte copies. Only three tiny
# coloured houses are appended, outside the existing main building.
def house(x,y,s,roof,wall):
    return f'''<g transform="translate({x} {y}) scale({s})" style="stroke:#818575;stroke-width:.65;fill:none">
<path d="M-10-1L0-7L11-1V12L1 18L-10 12Z" fill="{wall}"/>
<path d="M1 4L11-1V12L1 18Z" fill="#eeeedd"/>
<path d="M-13-3L-2-18L10-12L13 0L1 7Z" fill="{roof}"/>
<path d="M-13-3L-2-9L1 7M-2-18L-2-9L10-12" stroke="#9f9f88" stroke-width=".45"/>
<path d="M-6 11V5L-2 7V13M5 7L8 5V9L5 11Z" fill="#fdfdf7"/>
</g>'''
body=groups['east-building-and-garden']+house(929,458,.8,'#d7a080','#f5ead9')+house(1056,416,.82,'#8dada5','#e7efe6')+house(1018,484,.73,'#dbc687','#f3edd8')
asset('05-sitescout-colour-houses','SiteScout · 原街区与三间彩色小屋','799 347 281 159',body)
frame('06-spark-unchanged','641 466 402 216',['field-textures','glasshouse'])
frame('07-graybox-aircraft','1105 409 85 85',['east-aircraft'])

# Namespace embedded proofs so every board has unique ids and local references.
def embed(name,x,y,w,h,prefix):
    tree=ET.parse(HERE/(name+'.svg')).getroot()
    ids={e.get('id'):prefix+e.get('id') for e in tree.iter() if e.get('id')}
    for e in tree.iter():
        if e.get('id'): e.set('id',ids[e.get('id')])
        for k,v in list(e.attrib.items()):
            if v.startswith('#') and v[1:] in ids:v='#'+ids[v[1:]]
            v=re.sub(r'url\(#([^\)]+)\)',lambda m:'url(#'+ids.get(m[1],m[1])+')',v)
            if k in ('aria-labelledby','aria-describedby'):
                v=' '.join(ids.get(t,t) for t in v.split())
            e.set(k,v)
        if e.tag.endswith('style') and e.text:
            e.text=re.sub(r'url\(#([^\)]+)\)',lambda m:'url(#'+ids.get(m[1],m[1])+')',e.text)
    tree.set('x',str(x));tree.set('y',str(y));tree.set('width',str(w));tree.set('height',str(h))
    return ET.tostring(tree,encoding='unicode')

def text(x,y,value,size=16,color='#535f4d',weight=400):
    return f'<text x="{x}" y="{y}" fill="{color}" stroke="none" font-family="PingFang SC,Helvetica Neue,sans-serif" font-size="{size}" font-weight="{weight}">{value}</text>'

# Left-side source extracts, for the separate decision board.
frame('08a-left-islands','75 45 205 185',['inset-program-islands'])
frame('08b-left-flight','73 260 218 150',['inset-flight-map'])
frame('08c-left-timeline','65 456 225 176',['inset-serpentine'])

left=['<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="610" viewBox="0 0 1500 610"><rect width="1500" height="610" fill="#fff"/>',text(46,51,'左侧三组小图 · 取舍建议',25),text(46,81,'保留左侧的版面平衡，同时让每组图有明确职责。',14,'#8d9586')]
for i,(file,title,status,desc,desc2) in enumerate([
 ('08a-left-islands','上方功能岛','建议保留 → 全部项目','重画成五个项目的缩略物件。','作为主场景的紧凑目录。'),
 ('08b-left-flight','中部飞行图','建议移除 → 留给 About','它与右端 Graybox 飞机重复。','这里留作者名字和简短介绍。'),
 ('08c-left-timeline','下方折返线','建议保留 → CV / 经历','沿线放真实经历与作品阶段。','保留折返轮廓，减少微型景物。')]):
    x=46+i*490
    left.extend([text(x,127,title,18),embed(file,x,150,430,265,f'left{i}-'),text(x,455,status,17),text(x,490,desc,14,'#7c8674'),text(x,516,desc2,14,'#7c8674')])
left.append('</svg>');(HERE/'left-insets-review.svg').write_text(''.join(left))

# Main, eight-item review sheet. Artwork remains isolated, never placed on river.
sheet=['<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1770" viewBox="0 0 1440 1770"><rect width="1440" height="1770" fill="#fff"/>',text(42,53,'ATLAS / 场景视觉确认',26),text(42,84,'元素单独放大展示；这里的大小不代表最终放回河畔的比例。',15,'#929a8b')]
items=[
 ('01','田地与气球','保持原状','01-north-field-balloon','田地、农机、热气球均保留。'),
 ('02','CreateJunior','待确认画风','02-createjunior-grove','保留树林；水塔换成圆润的半轴测椅子。'),
 ('03','Spatial Canvas','整体路径场 · 推荐','03a-spatial-canvas-courtyard','一个完整底盘，容纳来路、分支、关闭页与笔记。'),
 ('04','AI CAD','保持原状','04-aicad-unchanged','网格、倾斜地块、阶梯、装置、树荫座椅全部保留。'),
 ('05','SiteScout','待确认点色','05-sitescout-colour-houses','保留原街区与花园，仅增加三间低饱和彩色小屋。'),
 ('06','Spark','保持原状','06-spark-unchanged','田地、温室、种植筒保留，作为小想法的试验地。'),
 ('07','Graybox','保留飞机','07-graybox-aircraft','用乘飞机离场作为进入 Graybox 的方式。'),
]
for i,(num,title,status,file,desc) in enumerate(items):
    col=i%2;row=i//2;x=42+col*700;y=126+row*400
    sheet.append(f'<line x1="{x}" y1="{y}" x2="{x+653}" y2="{y}" stroke="#e3e7de" stroke-width="1"/>')
    sheet.extend([text(x,y+34,num,16,'#9ca590'),text(x+38,y+34,title,21),text(x+650,y+34,status,13,'#8d9782').replace('stroke="none"','stroke="none" text-anchor="end"'),embed(file,x+15,y+54,620,259,f'proof{i}-'),text(x,y+347,desc,14,'#7d8873')])
x=742;y=1326
sheet.append(f'<line x1="{x}" y1="{y}" x2="{x+653}" y2="{y}" stroke="#e3e7de"/>')
sheet.extend([text(x,y+34,'08',16,'#9ca590'),text(x+38,y+34,'左侧三个小图',21),text(x,y+80,'上方功能岛 → 保留，作为五个项目的总览目录',16),text(x,y+132,'中部飞行图 → 建议移除，留给作者 / About',16),text(x,y+184,'下方折返线 → 保留，作为 CV / 经历路径',16),text(x,y+260,'它们承担辅助导航；与沿河的作品入口保持分工。',14,'#7d8873'),text(x,y+347,'三组原图与取舍说明另有独立确认稿。',14,'#7d8873')])
sheet.extend([text(42,1741,'确认后，再将这些元素放回蜿蜒的河畔。当前河畔底稿与首页保持现状。',14,'#949c8e'),'</svg>'])
(HERE/'scene-confirmation.svg').write_text(''.join(sheet))

# The unresolved Spatial Canvas concept gets a larger side-by-side proof.
sc=['<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="660" viewBox="0 0 1440 660"><rect width="1440" height="660" fill="#fff"/>',text(42,53,'Spatial Canvas · 两种「一个整体」的表达',25),text(42,85,'两版都把页面与来路收在同一物件内。',15,'#909a87')]
for i,(file,title,desc,desc2) in enumerate([
 ('03a-spatial-canvas-courtyard','路径场 · 推荐','保留原运动场的椭圆外形，把内部换成浏览路径。','主干、分支、灰色关闭页与页边笔记，都嵌在同一底盘。'),
 ('03b-spatial-canvas-foldbook','折叠路径册 · 备选','一张连续折叠的纸，承载页面与探索轨迹。','整体性更强，物件感更突出；会改变原来的椭圆轮廓。')]):
    x=42+i*700
    sc.extend([text(x,136,title,20),embed(file,x,165,650,310,f'option{i}-'),text(x,540,desc,15),text(x,574,desc2,14,'#828d77')])
sc.append('</svg>');(HERE/'spatial-canvas-options.svg').write_text(''.join(sc))
print('Created 7 isolated scene proofs, 2 Spatial Canvas options, 3 left-side extracts and 3 review sheets.')
