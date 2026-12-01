"""All scenes assembled in the reference's 1280 × 720 coordinate system.

Native editable SVG, user-selected Figma emoji assets, no font emoji.
The live Atlas homepage is deliberately separate from this design proof.
"""
from pathlib import Path
from copy import deepcopy
from xml.etree import ElementTree as E
import ast
import json
import math
import random
import re
import shutil

P=Path(__file__).resolve().parent
REF=P.parent
N='http://www.w3.org/2000/svg'
I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N)
E.register_namespace('inkscape',I)
INK='#51574f'
FINE='#899181'
EMOJI_SIZE=32

def element(tag, attrs=None, parent=None):
    e=E.Element('{'+N+'}'+tag,{k.replace('_','-'):str(v) for k,v in (attrs or {}).items()})
    if parent is not None: parent.append(e)
    return e

def path(g,d,fill='none',stroke=INK,width='.6',**attrs):
    return element('path',dict(d=d,fill=fill,stroke=stroke,stroke_width=width,
        stroke_linecap='round',stroke_linejoin='round',**attrs),g)

def line(g,x1,y1,x2,y2,width=.5,stroke=INK,**attrs):
    return path(g,f'M{x1:.3f} {y1:.3f}L{x2:.3f} {y2:.3f}',stroke=stroke,width=width,**attrs)

def rect(g,x,y,w,h,fill='white',stroke=INK,width=.6,rx=0):
    return element('rect',dict(x=x,y=y,width=w,height=h,rx=rx,fill=fill,stroke=stroke,stroke_width=width),g)

def ellipse(g,cx,cy,rx,ry,fill='white',stroke=INK,width=.6):
    return element('ellipse',dict(cx=cx,cy=cy,rx=rx,ry=ry,fill=fill,stroke=stroke,stroke_width=width),g)

def group(id,label,parent=None,**attrs):
    g=element('g',dict(id=id,**attrs),parent)
    g.set('{'+I+'}groupmode','layer')
    g.set('{'+I+'}label',label)
    element('title',parent=g).text=label
    return g

def polygon(g,points,fill='white',stroke=INK,width=.6):
    return path(g,'M'+'L'.join(f'{x:.3f} {y:.3f}' for x,y in points)+'Z',fill,stroke,width)

def namespace(node,prefix):
    ids={e.get('id'):prefix+e.get('id') for e in node.iter() if e.get('id')}
    for e in node.iter():
        if e.get('id'):e.set('id',ids[e.get('id')])
        for key,value in list(e.attrib.items()):
            value=re.sub(r'url\(#([^\)]+)\)',lambda m:'url(#'+ids.get(m[1],m[1])+')',value)
            if key=='href' and value.startswith('#'):value='#'+ids.get(value[1:],value[1:])
            if key in ('aria-labelledby','aria-describedby'):value=' '.join(ids.get(v,v) for v in value.split())
            e.set(key,value)
    return node

def existing_scene(parent,source,transform,prefix):
    source_root=E.parse(source).getroot()
    g=element('g',{'transform':transform},parent)
    for node in source_root:
        if node.tag in [f'{{{N}}}g',f'{{{N}}}defs']:
            g.append(namespace(deepcopy(node),prefix))
    return g

# Figma exports remain in assets; transparent copies remove only the export
# frame's white background. The previously accepted chair is the sole fallback.
shutil.copyfile(REF/'review-09/LICENSE-GRAPHICS.txt',P/'LICENSE-GRAPHICS.txt')
assets={f.stem:E.parse(f).getroot() for f in (P/'assets/transparent').glob('*.svg')}
asset_metrics=json.loads((P/'asset-metrics.json').read_text())
emoji_checks=[]

def emoji(g,name,x,y,size,id=None):
    # Every icon shares the same visible bounding box, regardless of source
    # viewport padding. Keep each native SVG's aspect ratio and vector paths.
    size=EMOJI_SIZE
    m=asset_metrics[name]
    scale=size/max(m['width'],m['height'])
    tx=x+(size-m['width']*scale)/2-m['x']*scale
    ty=y+(size-m['height']*scale)/2-m['y']*scale
    id=id or f'emoji-{name}-{len(emoji_checks)}'
    e=element('g',{'id':id,'transform':f'translate({tx} {ty}) scale({scale})',
        'data-emoji-source':name,'data-size-standard':size,'data-role':'emoji'},g)
    content=element('g',{'fill':assets[name].get('fill','none')},e)
    for node in assets[name]:content.append(deepcopy(node))
    namespace(content,id+'-source-')
    emoji_checks.append((e,name))
    return e

# Reuse the accepted canopy construction, including the solved stem-to-crown
# intersections. Only standard-library function definitions are loaded.
tree_source=ast.parse((REF/'review-05/build_chair_scene.py').read_text())
tree_def=next(n for n in tree_source.body if isinstance(n,ast.FunctionDef) and n.name=='treebelt')
env={'E':E,'N':N,'random':random,'math':math,'path':path}
exec(compile(ast.Module(body=[tree_def],type_ignores=[]),'accepted_canopy','exec'),env)

def grove(parent,id,cx,cy,w,seed,weight=.55):
    g=env['treebelt'](parent,id,cx,cy,w,seed)
    for node in g.iter():
        if node.get('data-role')=='tree-trunk':
            match=re.fullmatch(r'M([\d.-]+) ([\d.-]+)V([\d.-]+)',node.get('d',''))
            projection=min(.6,w/100)
            boundary=float(node.get('data-canopy-edge-y'))
            node.set('d',f'M{match[1]} {boundary-projection:.3f}V{match[3]}')
            node.set('data-projection',str(projection))
        if node.get('stroke') not in (None,'none'):
            node.set('stroke',INK if node.get('data-role')=='tree-trunk' or node.get('fill')=='#fff' else FINE)
            node.set('stroke-width',str(weight if node.get('fill')=='#fff' else weight*.86))
    return g

scenes=[]
def scene(id,label,view):
    g=group(id,label)
    scenes.append((id,label,view,g))
    return g

def crops(g,id,corners,rows,plants):
    cg=element('g',{'id':id,'data-role':'crop-field'},g)
    polygon(cg,corners,fill='white',width=.5)
    a,b,c,d=corners
    def point(u,v):return ((1-u)*(1-v)*a[0]+u*(1-v)*b[0]+u*v*c[0]+(1-u)*v*d[0],(1-u)*(1-v)*a[1]+u*(1-v)*b[1]+u*v*c[1]+(1-u)*v*d[1])
    for j in range(rows):
        v=.13+j*.72/(rows-1)
        line(cg,*point(0,v),*point(1,v),width=.32,stroke=FINE)
        for k in range(plants):
            x,y=point(.06+k*.88/(plants-1),v)
            path(cg,f'M{x:.3f} {y:.3f}v-1.7M{x:.3f} {y-.6:.3f}l-.8-.6M{x:.3f} {y-.6:.3f}l.8-.6',width=.28,stroke=FINE,data_role='crop-plant')
    return cg

# 01. All four emoji now share one size; the group is tightened after scaling.
farm=scene('upstream','01 · 上游田地与单色气球',(430,91,195,106))
crops(farm,'north-rear-field',[(455.94,135.26),(519.12,129.41),(537.06,146.96),(462.96,154.76)],4,14)
crops(farm,'north-near-field',[(445.41,161.39),(498.45,152.81),(519.9,175.82),(466.86,185.18)],5,12)
for x,y in [(444,147),(453,191),(535,185),(520,123)]:
    path(farm,f'M{x} {y}q-1-3-2-4M{x} {y}q1-3 1-5M{x} {y}q1-2 3-3',width=.45)
emoji(farm,'truck',540,145,32,'north-truck')
emoji(farm,'flag',579,145,32,'north-flag')
emoji(farm,'balloon',578,105,32,'north-balloon')

# 02. The original chair emoji is retained; the accepted depth order and tree
# silhouette are preserved, with the copses rearranged around the smaller icon.
chair=scene('createjunior','02 · CreateJunior · 林间木椅',(448,250,132,57))
back=group('junior-back-trees','后侧树林',chair)
grove(back,'junior-far-left',475,261,24,3,.55)
grove(back,'junior-rear',523,261,39,11,.55)
grove(back,'junior-left-belt',486,277,66,29,.55)
emoji(chair,'chair',502,260,32,'junior-chair')
grove(chair,'junior-right-belt',552,277,41,19,.55)

# 03. One physical oval, with browser cards, navigation and one branch contained
# by the shared surface. Connections end at card edges, never pass through them.
canvas=scene('spatial-canvas','03 · Spatial Canvas · 整体路径场',(576,263,177,108))
cg=element('g',{'transform':'translate(664 316) rotate(16)'},canvas)
path(cg,'M-79 0V6C-79 27-62 41-40 41H40C62 41 79 27 79 6V0',fill='#f2f2ee',width=.65)
rect(cg,-79,-35,158,70,rx=35,width=.8)
rect(cg,-74,-30,148,60,fill='none',rx=30,width=.35,stroke='#949b92')
path(cg,'M-52 8V11Q-52 15-48 15H-42M-33 22H-25Q-21 22-21 18V-8Q-21-13-12-13M12-13H25Q29-13 29-8V8Q29 12 33 12H37M0-2V14M8 21H23Q29 21 29 15V8',width=.8,stroke=INK)

def browser(g,x,y,w,h,muted=False):
    rect(g,x-w/2,y-h/2,w,h,fill='#f9faf7' if muted else 'white',width=.55,rx=1.3)
    line(g,x-w/2,y-h/2+4,x+w/2,y-h/2+4,width=.4)
    for dx in [-w/2+3,-w/2+5,-w/2+7]:ellipse(g,x+dx,y-h/2+2,.35,.35,fill=INK,stroke='none')
    line(g,x-w/2+3,y-h/2+8,x+w/2-3,y-h/2+8,width=.45)
    line(g,x-w/2+3,y-h/2+11,x+w/2-5,y-h/2+11,width=.35,stroke=FINE)

browser(cg,-42,22,18,14)
browser(cg,0,-13,24,22)
browser(cg,48,12,22,22)
browser(cg,0,21,16,14,True)
emoji(cg,'book',-68,-24,32,'canvas-page-emoji')
path(cg,'M59 12H66',width=.65,stroke='#526a67')
ellipse(cg,67,12,1.2,1.2,fill='#526a67',stroke='none')
for x in [-41,-14,14,41]:line(cg,x,40,x,44,width=.35,stroke=FINE)

# 04. A compact organic CAD site. A local clipped grid unifies the fan, model
# slab, mesh court, contour sculpture and shaded seating, as in the reference.
cad=scene('ai-cad','04 · AI CAD · 有机生成场',(502,415,187,143))
cad_ground='M524 450C535 430 564 420 590 430C613 420 644 427 660 446C682 465 685 493 664 514C644 530 627 544 601 549C571 558 538 548 521 526C510 508 508 470 524 450Z'
path(cad,cad_ground,fill='white',stroke='#525a51',width=.65)
cd=element('defs',parent=cad)
clip=element('clipPath',{'id':'cad-shared-grid-clip'},cd)
path(clip,cad_ground,fill='white',stroke='none')
grid=element('g',{'clip-path':'url(#cad-shared-grid-clip)','data-role':'local-cad-grid'},cad)
for x in range(510,686,7):line(grid,x,420,x,550,width=.23,stroke='#9da69a',opacity='.5')
for y in range(420,551,7):line(grid,510,y,686,y,width=.23,stroke='#9da69a',opacity='.5')
# The common route lies below the generated objects.
path(cad,'M530 500Q558 493 581 505T628 512M606 441Q607 468 616 489',width=.55,stroke='#a7aea2')
# Fan steps use shared radial boundaries and coherent projected depth.
cx,cy=582,493
def fanpoint(radius,degrees,z=0):
    a=math.radians(degrees)
    return cx+radius*math.cos(a),cy+.68*radius*math.sin(a)+z
for outer,inner in [(55,47),(44,36),(33,25),(22,14)]:
    a,b=fanpoint(outer,201),fanpoint(outer,284)
    c,d=fanpoint(inner,284),fanpoint(inner,201)
    path(cad,f'M{a[0]} {a[1]}A{outer} {outer*.68} 0 0 1 {b[0]} {b[1]}L{b[0]} {b[1]+2.8}A{outer} {outer*.68} 0 0 0 {a[0]} {a[1]+2.8}Z',fill='#eeeeea',width=.45)
    path(cad,f'M{a[0]} {a[1]}A{outer} {outer*.68} 0 0 1 {b[0]} {b[1]}L{c[0]} {c[1]}A{inner} {inner*.68} 0 0 0 {d[0]} {d[1]}Z',fill='white',width=.6)
    for angle in [218,240,262]:
        line(cad,*fanpoint(outer,angle),*fanpoint(inner,angle),width=.3,stroke=FINE)
ellipse(cad,581,491,7,3,fill='white',width=.5)
# A compact tilted program slab.
slab=element('g',{'transform':'translate(628 474) rotate(12)'},cad)
rect(slab,-16,-15,32,30,width=.55)
rect(slab,-12,-11,24,6,fill='#f8f8f5',width=.35)
for x in [-9,0,9]:
    for y in [1,9]:rect(slab,x-2.5,y-2.5,5,5,fill='white',width=.4)
path(slab,'M-16 15V18H16V15',width=.45)
# An actual grid court; its frame and internal grid share the same plane.
court=element('g',{'transform':'translate(548 508) skewX(-15)'},cad)
rect(court,-20,-12,40,24,width=.6)
for x in range(-16,20,4):line(court,x,-9,x,9,width=.28,stroke='#929a8c')
for y in range(-9,12,3):line(court,-16,y,16,y,width=.28,stroke='#929a8c')
rect(court,-15,-8,13,7,width=.4)
# A coherent set of nested, raised contours.
sculpture=element('g',{'transform':'translate(647 504) rotate(-18)'},cad)
ellipse(sculpture,0,0,13,8,fill='white',width=.55)
for j in range(1,8):ellipse(sculpture,-j*.65,-j*.7,13-j*1.15,8-j*.65,fill='white',width=.35)
grove(cad,'cad-shade-copse',585,518,43,88,.5)
for x,y in [(576,533),(592,535)]:
    path(cad,f'M{x-4} {y-2}H{x+4}V{y}H{x-4}ZM{x-3} {y}v3M{x+3} {y}v3',fill='white',width=.5)
emoji(cad,'building',609,429,32,'cad-building-emoji')

# 05. The original garden / street block composition, with deliberately sparse
# coloured houses. All copses use the accepted single-line trunk construction.
site=scene('sitescout','05 · SiteScout · 街区与花园',(805,345,272,157))
roof_grove=grove(site,'site-back-roof-grove',1005,351,77,47,.55)
for trunk in roof_grove.findall('.//*[@data-role="tree-trunk"]'):
    trunk.set('d',trunk.get('d').split('V')[0]+'V378')
grove(site,'site-rear-copse',905,382,107,63,.55)
grove(site,'site-middle-copse',930,409,83,73,.55)
# Main building: one continuous facade, aligned window bays and roof edge.
polygon(site,[(968,378),(1043,378),(1049,374),(974,374)],fill='white',width=.5)
polygon(site,[(1043,378),(1049,374),(1049,432),(1043,436)],fill='white',width=.5)
rect(site,968,378,75,58,fill='white',width=.7)
for x in [974,998,1022]:
    for y in [385,410]:
        rect(site,x,y,15,18,width=.45)
        line(site,x+7.5,y,x+7.5,y+18,width=.38)
        line(site,x,y+6,x+15,y+6,width=.42)
        line(site,x,y+12,x+15,y+12,width=.32,stroke=FINE)
path(site,'M968 436H1043M972 440H1046',width=.4,stroke=FINE)
# A small radial pavilion, with edges that meet its inner and outer rings.
ellipse(site,850,411,25,15,fill='white',width=.65)
path(site,'M825 411V415C825 435 875 435 875 415V411',width=.5)
ellipse(site,850,411,21,11.5,fill='white',width=.4)
for a in range(0,360,30):
    t=math.radians(a)
    line(site,850+5*math.cos(t),411+3*math.sin(t),850+21*math.cos(t),411+11.5*math.sin(t),width=.35)
ellipse(site,850,411,5,3,fill='white',width=.45)
# Garden beds lie along a continuous winding path.
path(site,'M812 457C836 451 846 462 861 470S891 491 912 482',width=2.8,stroke='#c3c8bc')
path(site,'M812 457C836 451 846 462 861 470S891 491 912 482',width=1.8,stroke='white')
for x,y in [(823,454),(838,458),(855,467),(875,478),(897,484)]:
    path(site,f'M{x-5} {y-3}q4-5 8 0q-4 4-8 0Z',fill='white',width=.45)
grove(site,'site-front-copse',996,440,109,95,.55)
grove(site,'site-garden-copse',919,468,49,116,.48)
rect(site,946,466,32,20,fill='white',width=.55)
rect(site,950,469,16,9,fill='white',width=.35)
rect(site,970,469,4,5,fill='white',width=.35)
path(site,'M950 482H961M970 479V483H974V479Z',width=.35)
emoji(site,'house',924,428,32,'site-small-house-west')
emoji(site,'house',1040,407,32,'site-house-east')
emoji(site,'house',1008,472,32,'site-house-front')

# 06. Spark remains an agricultural / greenhouse visual, with one seedling
# emoji. Every roof bar follows its actual roof face; no arbitrary crossings.
spark=scene('spark','06 · Spark · 田地温室与小想法',(693,529,352,151))
crops(spark,'spark-upper-crop',[(706,547),(811,539),(853,582),(729,598)],8,22)
crops(spark,'spark-lower-crop',[(733,612),(855,595),(891,645),(754,665)],9,26)
emoji(spark,'seedling',897,558,32,'spark-idea-seedling')
# A true three-bay greenhouse. World u/v vectors define all glass faces.
A=(949,593);U=(54,27);V=(29,-32)
def iso(u,v,z=0):return A[0]+U[0]*u+V[0]*v,A[1]+U[1]*u+V[1]*v-z
polygon(spark,[iso(0,0),iso(1,0),iso(1,1),iso(0,1)],fill='white',width=.6)
polygon(spark,[iso(1,0),iso(1,1),iso(1,1,23),iso(1,0,23)],fill='#fafcfc',width=.55)
for v in [.33,.66]:line(spark,*iso(1,v),*iso(1,v,23),width=.35)
for z in [8,16]:line(spark,*iso(1,0,z),*iso(1,1,z),width=.35)
for j in reversed(range(3)):
    left,right=j/3,(j+1)/3;mid=(left+right)/2
    polygon(spark,[iso(left,0,23),iso(mid,0,35),iso(mid,1,35),iso(left,1,23)],fill='white',width=.5)
    polygon(spark,[iso(mid,0,35),iso(right,0,23),iso(right,1,23),iso(mid,1,35)],fill='#fafcfc',width=.5)
    for v in [.33,.66]:
        line(spark,*iso(left,v,23),*iso(mid,v,35),width=.33,stroke=FINE)
        line(spark,*iso(mid,v,35),*iso(right,v,23),width=.33,stroke=FINE)
for j in range(3):
    left,right=j/3,(j+1)/3;mid=(left+right)/2
    polygon(spark,[iso(left,0),iso(right,0),iso(right,0,23),iso(mid,0,35),iso(left,0,23)],fill='white',width=.55)
    line(spark,*iso(mid,0),*iso(mid,0,35),width=.35)
    for z in [8,16]:line(spark,*iso(left,0,z),*iso(right,0,z),width=.35)
    # A small door is flush with its own facade plane.
    polygon(spark,[iso(mid-.035,0),iso(mid+.035,0),iso(mid+.035,0,7),iso(mid-.035,0,7)],fill='white',width=.35)
for x,y in [(965,627),(979,634),(993,641)]:
    path(spark,f'M{x-2.5} {y}v13q2.5 3 5 0V{y}',fill='white',width=.45)
    ellipse(spark,x,y,2.5,1.5,fill='white',width=.4)
    path(spark,f'M{x-1} {y+4}v7',width=.3,stroke=FINE)

# 07. The departure endpoint is Graybox, represented solely by the small plane.
plane=scene('graybox','07 · Graybox · 飞机离场',(1106,354,115,138))
path(plane,'M1165 438C1188 410 1202 385 1204 363',width=.45,stroke='#969d97',stroke_dasharray='2 4')
emoji(plane,'airplane',1134,438,32,'graybox-airplane-emoji')
# A small grey box at the boarding point provides a quiet project cue.
polygon(plane,[(1114,478),(1120,475),(1126,478),(1120,481)],fill='white',width=.4)
polygon(plane,[(1114,478),(1120,481),(1120,487),(1114,484)],fill='#dce0df',width=.4)
polygon(plane,[(1120,481),(1126,478),(1126,484),(1120,487)],fill='#eff1ef',width=.4)

# Source-style entourage gives the black/white architecture a shared scale.
def person(g,x,y,scale=1):
    pg=element('g',{'transform':f'translate({x} {y}) scale({scale})','data-role':'architectural-person'},g)
    ellipse(pg,0,-3,.5,.5,fill=INK,stroke='none')
    path(pg,'M0-2.2V-.4M0-.4L-.7 1M0-.4L.7 1M-.8-1.2H.8',width=.35)
for g,points in [(farm,[(526,179),(564,186)]),(cad,[(520,525),(609,532),(605,488),(565,494)]),(site,[(839,462),(864,476),(991,483),(1051,460),(989,449)]),(spark,[(901,638),(940,620)])]:
    for x,y in points:person(g,x,y,.8)

# Shared line hierarchy, expressed in the original reference's coordinates.
# Emoji artwork is excluded from restyling: its paths/fills remain original.
def standardize_linework(node):
    if node.get('data-role')=='emoji':return
    if node.get('stroke') not in (None,'none'):
        old=float(node.get('stroke-width','.5'))
        if node.get('data-role')=='tree-trunk':
            width=.30
        elif node.get('fill')=='#fff':
            width=.40
        elif old>1.2:
            width=old*.6
        elif old<=.32:
            width=.18
        elif old<=.5:
            width=.25
        else:
            width=.38
        node.set('stroke-width',str(width))
        if node.get('stroke')!='white':node.set('stroke',INK if width>=.30 else FINE)
    if node.get('fill') not in (None,'none','white','#fff',INK):node.set('fill','white')
    for child in node:standardize_linework(child)
for _,_,_,g in scenes:standardize_linework(g)

# The user's latest decision removes all three left-side insets entirely.

# Original promenade geometry, restyled explicitly so all SVG viewers and
# Illustrator see identical lines without relying on CSS inheritance.
base=E.parse(REF/'atlas-home-base.svg').getroot()
prom=group('original-promenade','00 · 原图蜿蜒步道')
source_prom=base.find(f'{{{N}}}g[@id="main-promenade"]')
for index,node in enumerate(source_prom):
    if node.tag!=f'{{{N}}}path' or node.get('class')=='faint':continue
    c=deepcopy(node);cls=c.attrib.pop('class','')
    c.set('fill','none');c.set('stroke-linecap','round');c.set('stroke-linejoin','round')
    if c.get('stroke-width')=='5.5':c.set('stroke','#596058');c.set('stroke-width','5.1')
    elif c.get('stroke-width')=='4.45':c.set('stroke','white');c.set('stroke-width','4.1')
    else:c.set('stroke','#9ca396' if cls=='fine' else '#7b8476');c.set('stroke-width','.23' if cls=='fine' else '.3')
    prom.append(c)
bridges=group('walkway-bridges','11 · 原位桥面与接缝')
for x,y,w,h,a in [(607,230,37,6,20),(625,249,37,6,20),(491,474,14,29,0),(876,510,37,5,0),(876,521,37,5,0)]:
    bg=element('g',{'transform':f'rotate({a} {x} {y})'},bridges)
    rect(bg,x,y,w,h,fill='white',width=.3)
    if h>w:
        for yy in range(int(y)+2,int(y+h),2):line(bg,x,yy,x+w,yy,width=.23)
    else:
        for xx in range(int(x)+2,int(x+w),2):line(bg,xx,y,xx,y+h,width=.23)

def document(title,view='0 0 1280 720',width=5120,height=2880):
    root=element('svg',{'width':width,'height':height,'viewBox':view,'role':'img','aria-labelledby':'document-title document-desc'})
    element('title',{'id':'document-title'},root).text=title
    element('desc',{'id':'document-desc'},root).text='Editable vector landscape on the original winding promenade. Emoji artwork: Streamline, exported from the user-selected Figma library, CC BY 4.0; the accepted chair is Twemoji, CC BY 4.0. All emoji use a shared 32-unit visual size. Black/white architecture follows the source linework hierarchy. No raster or font emoji.'
    element('metadata',parent=root).text='Streamline: https://www.streamlinehq.com ; https://www.figma.com/community/file/1068549685698803900 ; chair: Twitter, Inc. and Twemoji contributors. Source exports and attribution records are included. Left insets removed. The departure scene is Graybox. Design proof only.'
    return root

def save(root,name):E.ElementTree(root).write(P/name,encoding='unicode')

complete=document('Atlas · 河畔全场景拼合稿','390 20 850 680',3400,2720)
# Scene order matters: the walkway sits above ground plots but below objects at
# its edges. All grouped scenes have clear separation from the retained route.
complete.append(deepcopy(prom))
for _,_,_,g in scenes:complete.append(deepcopy(g))
complete.append(deepcopy(bridges))
save(complete,'atlas-riverside-complete.svg')
save(complete,'atlas-riverside-complete-illustrator.svg')
original_frame=deepcopy(complete)
original_frame.set('viewBox','0 0 1280 720')
original_frame.set('width','5120')
original_frame.set('height','2880')
save(original_frame,'atlas-riverside-original-frame.svg')

for id,label,view,g in scenes:
    aspect=view[2]/view[3]
    single=document(label,' '.join(map(str,view)),1600,round(1600/aspect))
    single.append(deepcopy(g))
    save(single,'scenes/'+id+'.svg')

labelled=deepcopy(complete)
labels=group('review-labels','12 · 仅供核对的场景标注',labelled)
for x,y,number,label in [
    (438,114,'01','UPSTREAM'),(448,319,'02','CREATEJUNIOR'),(616,378,'03','SPATIAL CANVAS'),
    (539,593,'04','AI CAD'),(893,336,'05','SITESCOUT'),(759,692,'06','SPARK'),
    (1116,406,'07','GRAYBOX')]:
    t=element('text',{'x':x,'y':y,'fill':'#6a7765','font-family':'Helvetica Neue,Arial,sans-serif','font-size':'7.7','letter-spacing':'1.2'},labels)
    t.text=f'{number}  /  {label}'
save(labelled,'atlas-riverside-labelled.svg')

# Independent asset integrity checks + vector/reference integrity checks.
def artwork_signature(node):
    # IDs are intentionally namespaced per placement. Geometry, fills and
    # stroke values remain identical to the source transparent copy.
    attrs={k:v for k,v in node.attrib.items() if k!='id'}
    attrs={k:re.sub(r'url\(#[^)]+\)','url(#LOCAL)',v) for k,v in attrs.items()}
    return (node.tag,attrs,[artwork_signature(c) for c in node])

checks={
    'scene_count':len(scenes),
    'all_emoji_original_paths_and_colours':all([artwork_signature(c) for c in g[0]]==[artwork_signature(c) for c in assets[name]] for g,name in emoji_checks),
    'all_emoji_use_same_visual_size':all(g.get('data-size-standard')==str(EMOJI_SIZE) for g,name in emoji_checks),
    'emoji_visual_size':EMOJI_SIZE,
    'graybox_airplane_only_no_beatbox':complete.find('.//*[@id="graybox-airplane-emoji"]') is not None and complete.find('.//*[@id="beatbox"]') is None,
    'no_embedded_raster':not any(e.tag==f'{{{N}}}image' for e in complete.iter()),
    'no_font_emoji_or_artwork_text':not any(e.tag==f'{{{N}}}text' for e in complete.iter()),
    'no_external_references':not any(k.split('}')[-1]=='href' and not v.startswith('#') for e in complete.iter() for k,v in e.attrib.items()),
    'main_route_geometry_preserved':complete.find('.//*[@id="original-promenade"]')[1].get('d')==source_prom[1].get('d'),
    'middle_flight_inset_removed':complete.find('.//*[@id="inset-flight-map"]') is None,
    'all_left_insets_removed':all(complete.find('.//*[@id="'+id+'"]') is None for id in ['project-islands','landscape-story','inset-flight-map']),
    'single_trunk_canopies':sum(e.get('data-role')=='tree-trunk' for e in complete.iter()),
}
ids=[e.get('id') for e in complete.iter() if e.get('id')]
checks['unique_ids']=len(ids)==len(set(ids))
refs=[]
for node in complete.iter():
    for v in node.attrib.values():refs.extend(re.findall(r'url\(#([^\)]+)\)',v))
checks['all_local_references_resolve']=all(r in set(ids) for r in refs)
assert all(checks[k] for k in ['all_emoji_original_paths_and_colours','all_emoji_use_same_visual_size','graybox_airplane_only_no_beatbox','no_embedded_raster','no_font_emoji_or_artwork_text','no_external_references','main_route_geometry_preserved','middle_flight_inset_removed','all_left_insets_removed','unique_ids','all_local_references_resolve'])
(P/'verification.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(checks,ensure_ascii=False))
