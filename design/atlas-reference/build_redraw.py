"""Editable geometric reconstruction, in the reference's 1280 × 720 coordinates.
Uses only Python's standard library. Every scene has an independent named group.
"""
from pathlib import Path
import math
import random

ROOT=Path(__file__).resolve().parent
R=random.Random(27)
out=[]

def emit(s): out.append(s)
def path(d,cls='',**attrs):
    extra=' '.join(f'{k.replace("_","-")}="{v}"' for k,v in attrs.items())
    emit(f'<path d="{d}"'+(f' class="{cls}"' if cls else '')+' '+extra+'/>')
def line(x1,y1,x2,y2,cls='fine'):
    path(f'M{x1:.2f} {y1:.2f}L{x2:.2f} {y2:.2f}',cls)
def rect(x,y,w,h,cls='',**a):
    if 'fill' in a:
        # Inline presentation wins over the line classes' default fill:none.
        a['style']='fill:'+a.pop('fill')
    emit(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" class="{cls}" '+ ' '.join(f'{k.replace("_","-")}="{v}"' for k,v in a.items())+'/>')
def ellipse(x,y,rx,ry,cls=''):
    emit(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" class="{cls}"/>')
def use(name,x,y,scale=1,rotation=0):
    emit(f'<use href="#{name}" transform="translate({x} {y}) rotate({rotation}) scale({scale})"/>')
def group(name,label): emit(f'<g id="{name}" inkscape:groupmode="layer" inkscape:label="{label}"><title>{label}</title>')
def end(): emit('</g>')

def person(x,y,s=1): use('person',x,y,s)
def bench(x,y,s=1,angle=0): use('bench',x,y,s,angle)
def tree(x,y,s=1): use('tree',x,y,s)
def cloud(x,y,s=1): use('canopy',x,y,s)

def cubic(p,t):
    q=1-t
    return (q*q*q*p[0][0]+3*q*q*t*p[1][0]+3*q*t*t*p[2][0]+t*t*t*p[3][0],q*q*q*p[0][1]+3*q*q*t*p[1][1]+3*q*t*t*p[2][1]+t*t*t*p[3][1])
def resample(segs,spacing):
    pts=[]
    for seg in segs:
        pts.extend(cubic(seg,t/180) for t in range(180))
    pts.append(segs[-1][-1])
    result=[]; accumulated=0; target=spacing/2
    for a,b in zip(pts,pts[1:]):
        dx,dy=b[0]-a[0],b[1]-a[1]; dist=math.hypot(dx,dy)
        while dist and accumulated+dist>=target:
            t=(target-accumulated)/dist
            result.append((a[0]+dx*t,a[1]+dy*t,dx/dist,dy/dist))
            target+=spacing
        accumulated+=dist
    return result

emit('''<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="5120" height="2880" viewBox="0 0 1280 720" role="img" aria-labelledby="title desc">
<title id="title">Atlas · architectural landscape / editable reconstruction</title>
<desc id="desc">An editable vector reconstruction of the supplied architectural landscape: six program islands, a flight diagram, a serpentine section, and a winding elevated promenade linking a balloon, courts, an amphitheatre, a grove, a building, fields and a greenhouse. Geometry is reconstructed from a low resolution reference, not recovered original CAD. Transparent background.</desc>
<defs>
<style>
  :root { --ink:#80847e; --fine:#b1b5ad; --dark:#414740; --paper:#fff; }
  g { stroke:#80847e; stroke-width:.48; fill:none; stroke-linecap:round; stroke-linejoin:round; }
  .fine { stroke:#b1b5ad; stroke-width:.28; fill:none; }
  .faint { stroke:#d1d4cc; stroke-width:.25; fill:none; }
  .strong { stroke:#414740; stroke-width:.65; fill:none; }
  .paper { fill:#fff; }
  .solid { fill:#414740; stroke:#414740; stroke-width:.25; }
  .field { stroke:none; fill:url(#crop-rows); }
  .mesh { stroke:none; fill:url(#field-grid); }
</style>
<pattern id="crop-rows" width="5.6" height="5.8" patternUnits="userSpaceOnUse"><path d="M.8 1.1v2.2M2.5 1.1v2.2M4.2 1.1v2.2" fill="none" stroke="#b7bbb2" stroke-width=".26"/></pattern>
<pattern id="field-grid" width="6.8" height="6.8" patternUnits="userSpaceOnUse" patternTransform="rotate(-3)"><path d="M0 0H6.8M0 0V6.8M3.4 1.2v4.3" fill="none" stroke="#c1c5bb" stroke-width=".26"/></pattern>
<pattern id="crosshatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><path d="M0 0V4M0 0H4" fill="none" stroke="#a8ada2" stroke-width=".27"/></pattern>
<pattern id="dense-hatch" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><rect width="2.6" height="2.6" fill="#687061" stroke="none"/><path d="M0 0H2.6M0 0V2.6" stroke="#d9ddd3" stroke-width=".25"/></pattern>
<clipPath id="north-field-clip"><path d="M434 102Q448 88 472 95Q490 90 516 97Q544 88 580 98L610 151L595 183L538 199L477 181L438 157Z"/></clipPath>
<g id="person"><circle cx="0" cy="-3.5" r=".65" class="solid"/><path d="M-.5-2.5L-.8 0H.9L.5-2.5ZM-.35 0l-.5 1.8M.35 0l.5 1.8" class="solid"/></g>
<g id="walker"><circle cx="0" cy="-3.3" r=".6" class="solid"/><path d="M0-2.5L-.3-.6M-.3-.7L-1.3 1M-.3-.7L1.1.9M0-2l-1.4.8M0-2l1.3 1.2" class="strong"/></g>
<g id="bench"><path d="M-4-2H4V0H-4ZM-3 0V2M3 0V2M-3-2V-3M3-2V-3" class="strong"/><path d="M-4-1H4"/></g>
<g id="canopy"><path d="M-17 0C-22 0-21-5-17-5C-18-9-12-11-9-8C-7-13-1-13 2-9C7-12 10-9 11-7C17-9 21-5 17-2C23 2 18 5 13 4L-14 4C-20 6-23 2-17 0Z" class="paper"/><path d="M-15 4v10M-8 4v13M-1 4v11M6 4v15M13 4v10M-13 5v6M8 4v8"/><path d="M-12-2q3-3 6 0M4-3q3-4 7-1" class="fine"/></g>
<g id="tree"><path d="M0-7V3M-2 3H2"/><path d="M-4-6L0-16L4-6ZM-3-11L0-19L3-11Z" class="paper"/><path d="M0-17V-7M-3-7L0-10L3-7" class="fine"/></g>
<g id="shrub"><path d="M-3 0q-3-3 0-4q0-4 3-2q4-2 3 2q4 3 0 4Z" class="paper"/></g>
<g id="chair"><path d="M-2-3H2V0H-2ZM-2 0V3M2 0V3M-2-3V-6H2V-3M-2-4H2"/></g>
<g id="table"><ellipse cx="0" cy="0" rx="3.5" ry="1.6" class="paper"/><path d="M-2.5 1v4M2.5 1v4M0 1v4"/></g>
<g id="tractor"><circle cx="-4" cy="0" r="2.3"/><circle cx="4" cy=".5" r="1.6"/><path d="M-6-2V-5H0V-2H6V0H-2M-2-5V-7H-6V-5M4-2V-5M-9 1h-4M-10 2h-6"/><path d="M-4-1V-5M-6-4H0" class="fine"/></g>
<g id="plane"><path d="M0-23Q2-28 4-24L4-8L18 3L18 6L4 1L3 15L8 20L8 23L1 20L-6 23L-6 20L-2 15L-2 1L-17 6L-17 3L-2-8L-2-22Z" class="paper"/><path d="M1-22V15M-2-8H4M-2 1H4M-5 20H6" class="fine"/></g>
<g id="little-plane"><path d="M0-8L1-2L7 1V2L1 0L.7 5L3 7V8L0 6L-3 8V7L-.7 5L-1 0L-7 2V1L-1-2Z" class="solid"/></g>
<g id="small-house"><path d="M-4 0V-7L0-10L4-7V0ZM-4-7H4M-1 0V-4H1V0M-3-6h2v1h-2M1-6h2v1H1" class="paper"/></g>
<g id="island-garden"><ellipse cx="0" cy="0" rx="4" ry="3.2"/><path d="M-2-1q1-2 3 0v2h-3Z"/><rect x="-12" y="-5" width="4" height="9"/><path d="M-12-2h4M-12 1h4M-10-5v9" class="fine"/><path d="M4-10h4v4H4ZM8-6h4v5H8ZM5-5v5h3M-2-10v3M-2 8v3M1 8v3M4 7v3"/></g>
<g id="island-meeting"><path d="M-9-4H6V1H-9ZM-7-4V-7M-2-4V-7M3-4V-7M-7 1V4M-2 1V4M3 1V4M-8-2H4"/><path d="M-9 7H7V11H-9ZM-6 7V4M0 7V4M5 7V4"/></g>
<g id="island-desk"><path d="M-8-7H8V-4H-8ZM-6-4V8H-3V-1H4V8H7V-4M-3-1H4M-1-7V-10H3V-7"/></g>
<g id="island-study"><path d="M-10-8h3v8h-3ZM-3-6h9v5h-9ZM-3-4h9M-6 4h12v5H-6ZM-6 6H6M-1 4v5"/></g>
</defs>
''')

# 01 · The six detached program islands in the upper left.
group('inset-program-islands','01 · 六个独立的功能岛 / program islands')
islands=[(118,84,18,23,-19,'study'),(192,84,37,27,-11,'garden'),(249,117,18,23,-20,'desk'),(207,142,23,18,15,'meeting'),(113,158,19,20,-13,'study'),(153,183,24,29,29,'garden')]
for i,(x,y,rx,ry,rot,kind) in enumerate(islands):
    emit(f'<g id="program-island-{i+1}" transform="translate({x} {y}) rotate({rot})">')
    d=f'M{-rx*.97} 0C{-rx*1.07} {-ry*.72} {-rx*.4} {-ry*1.12} {rx*.22} {-ry*.95}C{rx*1.05} {-ry*.9} {rx*1.1} {-ry*.16} {rx*.88} {ry*.38}C{rx*.55} {ry*1.06} {-rx*.2} {ry*1.16} {-rx*.72} {ry*.69}Q{-rx} {ry*.37} {-rx*.97} 0Z'
    path(d,'paper')
    for a in range(0,360,35):
        ar=math.radians(a); xx=math.cos(ar)*rx*.92; yy=math.sin(ar)*ry*.93
        line(xx,yy,xx*.94,yy*.94)
    use('island-'+kind,0,0,.86 if kind!='garden' else 1.1)
    if i==0:
        path('M-5-12l-4 17M0-11L-4 7M5-9L1 7','strong')
    end()
end()

# 02 · Same islands miniaturized along a flight trajectory.
group('inset-flight-map','02 · 功能岛之间的飞行轨迹 / flight map')
path('M82 370C111 324 133 329 166 359S218 395 237 371C253 350 242 321 255 295Q265 280 276 276','fine')
for x,y,rx,ry,rot,kind in [(115,317,9,12,10,'study'),(179,326,22,14,-12,'garden'),(111,362,13,12,0,'study'),(136,379,14,17,30,'garden'),(188,361,13,11,0,'meeting'),(221,359,12,13,-6,'desk')]:
    emit(f'<g transform="translate({x} {y}) rotate({rot})">')
    ellipse(0,0,rx,ry,'paper');use('island-'+kind,0,0,.48);end()
use('little-plane',276,275,1.05,45)
ellipse(164,362,1.2,2,'solid');ellipse(237,371,1,2,'solid')
end()

# 03 · Serpentine section / an independent miniature landscape.
group('inset-serpentine','03 · 折返的线性景观剖面 / serpentine section')
section='M81 484H246C282 484 282 533 247 533H100C66 533 65 567 100 567H246C283 567 283 613 246 613H81'
path(section,stroke='#868a81',stroke_width='5.4');path(section,stroke='#fff',stroke_width='4.2')
path('M81 490H248M96 539H247M98 574H249M82 619H246','fine')
# Tiny landscape silhouettes change orientation at each return.
for i,(a,b,y,flip) in enumerate([(84,244,480,1),(98,244,538,-1),(98,246,564,1),(89,245,617,-1)]):
    for n in range(18):
        x=R.uniform(a,b)
        if n%5==0:
            use('small-house',round(x,2),y,R.uniform(.3,.5)*flip)
        elif n%3==0:
            use('tree',round(x,2),y,R.uniform(.27,.53)*flip)
        else:
            use('shrub',round(x,2),y,R.uniform(.3,.8)*flip)
        if n%6==0:person(x+4,y,flip*.52)
for x in (85,89):
    line(x,463,x,487,'strong');line(x-5,470,x+5,470);line(x-4,475,x+4,475)
for x,y in [(270,505),(270,519),(81,555),(268,594),(264,605)]:ellipse(x,y,2.2,2.4,'paper')
# Dense foreground fragments keep the section darker than the aerial scenes.
for a,b,y,flip in [(86,248,481,1),(101,245,537,-1),(89,252,566,1),(86,247,615,-1)]:
    for n in range(55):
        x=R.uniform(a,b);height=R.uniform(.5,2.7)*flip
        line(x,y,x+R.uniform(-1,1),y-height,'strong')
    for x in (a+22,a+67,a+115):
        path(f'M{x} {y}h8v{-2.1*flip}h-8Z','solid')
end()

# 04 · Agricultural textures precede all objects and the promenade.
group('field-textures','04 · 田地、网格与地形底纹 / field textures')
path('M434 102Q448 88 472 95Q490 90 516 97Q544 88 580 98L610 151L595 183L538 199L477 181L438 157Z','field')
path('M434 102Q451 91 469 96Q484 90 504 96Q520 92 539 96Q557 89 580 98','fine')
emit('<g clip-path="url(#north-field-clip)" stroke="#b3b8ac" stroke-width=".28">')
for x,y,angle,w,h in [(469,122,40,10,35),(500,102,31,12,24),(510,158,42,15,20),(562,99,19,11,24),(580,153,59,10,32),(487,148,57,9,27),(558,158,62,11,21)]:
    emit(f'<g transform="translate({x} {y}) rotate({angle})">')
    rect(-w/2,-h/2,w,h,fill='url(#crosshatch)',stroke='none');end()
end()
path('M716 478L812 479L861 526L926 568L873 668L739 672L677 668L672 606L651 552Z','field')
path('M739 524L809 524L870 579L872 668L739 672Z','mesh')
path('M813 479L829 525L924 569L895 624L865 579L814 546Z',fill='url(#crosshatch)',stroke='none',opacity='.62')
path('M651 553Q648 587 666 617L676 668L739 672M739 524L739 672M873 668L926 568','faint')
use('tractor',774,634,.9)
use('tractor',507,142,.9)
line(537,130,537,145);path('M537 130l5 1l-5 2','strong');person(522,143,.72)
end()

# 05 · Main raised walkway. Panel joints and stilt feet follow the curve.
group('main-promenade','05 · S 形高架步道 / main promenade')
segs=[[(421,35),(421,72),(421,110),(421,140)],[(421,140),(420,172),(444,184),(480,197)],[(480,197),(541,219),(642,253),(704,278)],[(704,278),(749,295),(760,325),(753,357)],[(753,357),(748,395),(716,410),(682,407)],[(682,407),(648,409),(621,399),(594,401)],[(594,401),(541,401),(501,435),(496,476)],[(496,476),(488,526),(514,562),(556,571)],[(556,571),(613,584),(637,540),(676,525)],[(676,525),(715,508),(742,511),(780,516)],[(780,516),(838,523),(878,518),(935,518)],[(935,518),(1020,518),(1081,528),(1131,470)]]
d='M421 35'+''.join(f'C{p[1][0]} {p[1][1]} {p[2][0]} {p[2][1]} {p[3][0]} {p[3][1]}' for p in segs)
path(d,stroke='#858980',stroke_width='5.5');path(d,stroke='white',stroke_width='4.45')
# One faint inner line keeps the source's architectural double-line character.
for x,y,tx,ty in resample(segs,8):
    nx,ny=-ty,tx
    line(x-2.4*nx,y-2.4*ny,x+2.4*nx,y+2.4*ny,'fine')
for x,y,tx,ty in resample(segs,22):
    nx,ny=-ty,tx
    sign=1 if ny>-.2 else -1
    x+=nx*2.6*sign;y+=ny*2.6*sign
    line(x,y,x,y+5.8)
path('M505 382Q552 360 616 369M635 431Q641 450 649 466M763 282Q811 321 786 370Q773 392 769 404M640 561Q649 591 665 616','faint',stroke_dasharray='1 2.4')
use('walker',550,369,.9)
end()

# 06 · Hot-air balloon above the north field.
group('hot-air-balloon','06 · 热气球 / hot-air balloon')
path('M617 112C595 112 591 125 598 144C602 156 610 164 614 169H627C633 158 643 147 644 131C646 118 634 112 617 112Z','paper')
path('M616 112C604 115 603 128 607 143L616 169M618 112C612 124 613 152 619 169M621 112C628 124 629 151 622 169M624 113C640 123 638 143 625 169M620 112V169M599 121Q622 109 642 122','fine')
ellipse(621,112,8.5,2.1)
path('M615 169L617 177H625L628 169M616 174H626V180H616ZM619 169V175M624 169V175')
path('M617 177H625','strong')
end()

# 07 · North bridge, water tower, two seating sculptures and sports field.
group('north-architecture','07 · 北桥、水塔、座椅与运动场 / northern objects')
# Bridge sides are dense slatted objects rather than solid black blocks.
for x,y,w,h in [(607,230,37,7),(625,249,38,7)]:
    emit(f'<g transform="rotate(20 {x} {y})">');rect(x,y,w,h,'strong',fill='url(#dense-hatch)');line(x,y+h+2,x+w,y+h+2);end()
for x,y in [(616,265),(632,268),(642,274)]:person(x,y,.7)
# Water tower, its shaft falls behind a long belt of trees.
path('M550 253V288L568 294V253','paper');path('M554 258V287M565 258V291','fine')
path('M545 243V254Q560 267 575 253V243','paper');ellipse(560,243,15,6.2,'paper');path('M548 257Q560 262 572 256')
cloud(483,292,.93);cloud(512,294,.93);cloud(545,295,.85)
# The upper pair of abstract outdoor chairs.
for x,y,rot in [(672,221,17),(716,231,18)]:
    emit(f'<g transform="translate({x} {y}) rotate({rot})">')
    path('M-14 1H15V24H-14ZM-9 1V-20H9V1M-9-20L-6-23H11V-1M-13 24V27H16V24M-5 5V18H4V5','paper')
    ellipse(0,1,8.5,9,'paper');path('M-6 8V18M5 8V18M10-1C22-1 23 14 12 17')
    path('M-10 20H12M-7-17H6','fine');end()
# Oval running track rotated with the diagonal promenade.
emit('<g transform="translate(661 315) rotate(17)">')
for width,height in [(132,58),(126,52),(120,46),(114,40)]:
    rect(-width/2,-height/2,width,height,'paper' if width==132 else '',rx=height/2)
rect(-37,-20,74,40);line(0,-20,0,20);ellipse(0,0,5,5)
rect(-37,-10,11,20);rect(26,-10,11,20);rect(-39,-4,4,8);rect(35,-4,4,8)
for x in (-35,0,35):
    line(x,-29,x,-20,'fine');line(x,20,x,29,'fine')
rect(-71,25,140,6,'',fill='url(#crosshatch)');path('M-71 31H69','fine')
for x,y in [(-25,-12),(17,4),(29,15)]:person(x,y,.7)
end();end()

# 08 · A small grid court west of the amphitheatre.
group('west-court','08 · 西侧网格场地 / west court')
rect(335,478,73,61,'paper');rect(340,482,64,51);rect(344,485,56,43)
for x in range(348,400,4):line(x,485,x,528)
for y in range(489,529,4):line(344,y,400,y)
rect(345,486,26,15,'paper');line(345,502,372,502,'strong')
path('M333 542H411M331 476V542','faint')
# Tilted program slab beside the promenade.
emit('<g transform="translate(454 456) rotate(18)">')
rect(-17,-34,36,69,'paper');rect(-13,-29,28,11);rect(-13,-14,28,42,'fine')
for x in (-9,0,9):
    for y in (-8,3,14,25):
        rect(x-2,y-2,4,4);line(x-3,y-3,x+3,y-3,'strong');line(x+3,y-2,x+3,y+3)
end()
for x,y in [(433,499),(439,505),(422,511),(423,521),(429,516)]:person(x,y,.53)
end()

# 09 · Amphitheatre in concentric, stepped arcs and a satellite dish.
group('amphitheatre-and-dish','09 · 阶梯剧场与碟形装置 / amphitheatre and dish')
cx,cy=590,481
for outer,inner in [(61,53),(50,42),(39,31),(28,20)]:
    def pt(r,a): return (cx+math.cos(math.radians(a))*r,cy+math.sin(math.radians(a))*r)
    a,b=pt(outer,201),pt(outer,274);c,d=pt(inner,274),pt(inner,201)
    path(f'M{a[0]} {a[1]}A{outer} {outer} 0 0 1 {b[0]} {b[1]}L{c[0]} {c[1]}A{inner} {inner} 0 0 0 {d[0]} {d[1]}Z','paper')
    for deg in range(208,273,12):
        p,q=pt(outer,deg),pt(inner,deg);line(*p,*q,'fine')
    for deg in (216,242,266):
        p=pt((outer+inner)/2,deg);person(*p,.65)
path('M576 480L576 473L589 469V476ZM577 474L589 470')
# Satellite dish in elevation, on a small tilted foundation.
emit('<g transform="translate(685 478) rotate(-24)">')
path('M-14 13H13L7 28H-19Z','paper');path('M-5 1L-11 20L2 20L-2 1M-11 20L6 26M-3 8L6 19')
ellipse(0,-6,11.5,27,'paper');path('M-10-19Q9-6-8 9M0-32V20M-9-19L6-4L-7 10M-9-19L4-16L6-4L7 5L-7 10','fine')
path('M-11 0L7-8M-8-3L5-7','strong');end()
# Small dining tables / rectangular stones beside the upper bend.
for x,y in [(674,394),(685,394),(674,403),(687,404),(674,419),(685,419)]:
    rect(x-3,y-1.7,6,3.5,'paper');line(x-2,y-2.5,x+2,y-2.5,'strong');line(x+3,y-1,x+3,y+2,'strong')
for x,y in [(660,389),(700,398),(705,416),(664,425)]:person(x,y,.48)
end()

# 10 · The centre grove, benches and dark west footbridge.
group('central-grove','10 · 中央树荫与休憩点 / central grove')
rect(493,474,13,30,'strong',fill='url(#dense-hatch)');rect(491,474,2,30,'solid');line(490,504,507,504)
for x in (494,499,504):line(x,504,x,512)
cloud(450,568,1.05);cloud(482,564,1.12);cloud(507,572,.87)
cloud(579,517,.8);cloud(606,508,.9);cloud(607,526,.7)
for x,y,s,a in [(562,537,.8,0),(583,536,1,0),(607,541,.8,0),(619,545,.75,-35),(488,523,.7,0)]:bench(x,y,s,a)
for x,y in [(545,541),(556,552),(581,547),(602,542),(616,542),(481,531)]:person(x,y,.65)
for x,y in [(566,527),(586,527),(603,531)]:use('table',x,y,.65)
end()

# 11 · Right-hand architecture and long tree bands.
group('east-building-and-garden','11 · 东侧建筑、树带与花园 / east garden')
# Building is deliberately behind the canopies.
rect(966,379,77,58,'paper')
for x in (969,996,1023):
    for y in (382,415):
        rect(x,y,17,22);line(x+8.5,y,x+8.5,y+22);line(x,y+7,x+17,y+7,'strong');line(x,y+14,x+17,y+14);line(x+2,y+2,x+2,y+5);line(x+12,y+15,x+12,y+20,'strong')
cloud(975,366,.94);cloud(1008,366,1.28);cloud(1031,369,.57)
cloud(880,398,1.02);cloud(913,399,1.05);cloud(936,401,.85)
cloud(885,424,.8);cloud(923,425,1.13);cloud(946,429,.72)
cloud(957,445,.92);cloud(985,442,1.16);cloud(1025,446,1.1);cloud(1036,432,.7)
# Radial pavilion / open fan west of the trees.
emit('<g transform="translate(850 410)">')
path('M-26-3V5C-24 27 24 28 26 5V-3','paper');ellipse(0,0,26,18,'paper');ellipse(0,0,22,14)
for deg in range(0,360,30):
    a=math.radians(deg);line(math.cos(a)*6,math.sin(a)*4,math.cos(a)*22,math.sin(a)*14)
ellipse(0,0,6,4,'paper');path('M-26 5Q0 37 26 5','fine');end()
# Small irregular garden in front of the pavilion.
path('M809 455Q834 449 850 459L877 467L915 475L901 492L873 498L853 488L828 470L809 465Z','paper')
for i in range(35):
    x=811+i*2.85;y=455+(x-820)*.225+R.uniform(-1.5,1.5)
    line(x,y,x,y-R.uniform(1.5,4.5))
for x,y in [(835,463),(846,466),(868,484),(880,482),(858,478)]:
    if x%2:use('shrub',x,y,.57)
    else:person(x,y,.7)
cloud(915,479,.8);cloud(939,477,.73)
# Garden-side low plan building.
rect(946,463,41,25,'paper');rect(951,466,21,11);rect(954,468,14,7);rect(977,465,6,8);rect(977,478,5,5);rect(951,481,13,3)
path('M954 468L957 471L955 474M964 468L967 471L965 475','fine')
for x,y in [(992,463),(997,467),(1002,472),(1006,464),(988,470)]:person(x,y,.72)
# Bridge on the long straight eastern stretch.
for y in (510,521):rect(876,y,37,5,'strong',fill='url(#dense-hatch)')
for x in (881,891,904):line(x,526,x,534)
rect(932,514,24,3,'',fill='url(#crosshatch)')
for x,y in [(879,537),(898,539),(914,536)]:person(x,y,.56)
end()

# 12 · Glasshouse / three planting cylinders, at the bottom right.
group('glasshouse','12 · 玻璃温室与种植筒 / glasshouse')
emit('<g transform="translate(984 578) rotate(29)">')
# Three pitched bays sharing a shallow architectural plinth.
path('M-30-13H30V25H-30Z','paper');path('M-30 25H30V29H-30ZM30-13L34-17V24L30 29M-30-13L-26-17H34','fine')
for x in (-30,-10,10):
    path(f'M{x} 25V-13L{x+10}-28L{x+20}-13V25M{x+10}-28V10M{x}-13L{x+20} 25')
    for y in (-5,5,15):line(x,y,x+20,y)
    for y in (0,10):line(x+10,y-25,x+20,y-10,'fine')
    rect(x+7,20,5,5)
path('M-30 5H30M-30 15H30','fine')
for x in (-17,-4,9):
    path(f'M{x} 44V61Q{x+3} 65 {x+6} 61V44','paper');ellipse(x+3,44,3,2);ellipse(x+3,61,3,2);path(f'M{x+1} 46V58M{x+5} 46V58','fine')
end()
path('M943 577Q935 614 959 636L996 649L1024 610L1039 578','faint',stroke_dasharray='1 2')
end()

# 13 · Plane at the eastern exit, a calm asymmetrical ending.
group('east-aircraft','13 · 东端飞机 / eastern aircraft')
use('plane',1145,451,1.22,43)
end()

emit('</svg>')
(ROOT/'atlas-home-base.svg').write_text('\n'.join(out)+'\n')
print({'elements':len(out),'svg_bytes':(ROOT/'atlas-home-base.svg').stat().st_size})
