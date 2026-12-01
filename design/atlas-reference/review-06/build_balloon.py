"""A clean SVG stylization of the user's supplied multicolour balloon reference.
No raster embedding, filters, font glyphs or external resources are used.
"""
from pathlib import Path
from xml.etree import ElementTree as E
from copy import deepcopy
P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg';I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N);E.register_namespace('inkscape',I)
root=E.Element('{'+N+'}svg',{'width':'1260','height':'1320','viewBox':'0 0 420 440','role':'img','aria-labelledby':'title desc'})
E.SubElement(root,'{'+N+'}title',{'id':'title'}).text='Atlas · 彩色分瓣热气球'
E.SubElement(root,'{'+N+'}desc',{'id':'desc'}).text='Vector stylization of the user-supplied balloon: six shared-edge gores in yellow, pale pink, coral and mint, a coherent collar, four connected suspension cords, and a woven basket.'
defs=E.SubElement(root,'{'+N+'}defs')

def elem(tag,attrs,parent=root):return E.SubElement(parent,'{'+N+'}'+tag,{k.replace('_','-'):str(v) for k,v in attrs.items()})
def path(d,fill='none',stroke='none',sw=.6,parent=root,**other):
 return elem('path',dict(d=d,fill=fill,stroke=stroke,stroke_width=sw,stroke_linecap='round',stroke_linejoin='round',**other),parent)
def group(id,label):
 g=elem('g',{'id':id,'{'+I+'}groupmode':'layer','{'+I+'}label':label})
 elem('title',{},g).text=label
 return g

def mix(color,t):
 rgb=[int(color[i:i+2],16) for i in (1,3,5)]
 return '#'+''.join(f'{round(v+(255-v)*t):02x}' for v in rgb)
def shade(color,t):
 rgb=[int(color[i:i+2],16) for i in (1,3,5)]
 return '#'+''.join(f'{round(v*(1-t)):02x}' for v in rgb)
def paint(id,color):
 g=elem('linearGradient',{'id':id,'x1':'0','y1':'0','x2':'1','y2':'0'},defs)
 for at,c in [('0%',shade(color,.065)),('44%',mix(color,.08)),('100%',shade(color,.025))]:
  elem('stop',{'offset':at,'stop-color':c},g)
 return 'url(#'+id+')'

# Boundaries are shared exactly by adjacent gores; no independent loose lines.
fractions=[-1,-.82,-.46,0,.46,.82,1]
top=[(140,70),(162,53),(185,45),(210,43),(235,45),(258,53),(280,70)]
boundaries=[]
for f,p in zip(fractions,top):
 x=210+f*119
 boundaries.append([p,(x,p[1]+26),(x,111),(x,160),(x,226),(210+f*52,286),(210+f*30,315)])
def forward(b):
 return f'C{b[1][0]} {b[1][1]} {b[2][0]} {b[2][1]} {b[3][0]} {b[3][1]}C{b[4][0]} {b[4][1]} {b[5][0]} {b[5][1]} {b[6][0]} {b[6][1]}'
def reverse(b):
 return f'C{b[5][0]} {b[5][1]} {b[4][0]} {b[4][1]} {b[3][0]} {b[3][1]}C{b[2][0]} {b[2][1]} {b[1][0]} {b[1][1]} {b[0][0]} {b[0][1]}'

# Suspension cords are behind the opaque collar and basket rim.
ropes=group('balloon-suspension','01 · 吊绳')
connections=[(188,332,198,368),(200,334,204,368),(220,334,216,368),(232,332,224,368)]
for i,(x0,y0,x1,y1) in enumerate(connections):
 path(f'M{x0} {y0}L{x1} {y1}',stroke='#888575',sw=.85,parent=ropes,id=f'suspension-cord-{i+1}')

body=group('balloon-envelope','02 · 六瓣彩色气囊')
upper=['#f7db62','#f8d954','#f8d952','#f5d354','#efbf69','#e8a17f']
pinks=['#f3d7df','#f5d4df','#f6d0dd','#f3c7d7','#edbfd1','#dfb5c9']
lower=['#efa28b','#a1cebf','#a1d0bf','#ed9e8c','#96c8bc','#dba1ae']
neck=['#f0c65c','#f4d25c','#f7d65b','#f0c654','#e6b65b','#d99d65']
for i in range(6):
 l,r=boundaries[i:i+2]
 d=f'M{l[0][0]} {l[0][1]}Q{(l[0][0]+r[0][0])/2} {min(l[0][1],r[0][1])-8} {r[0][0]} {r[0][1]}'+forward(r)+f'L{l[6][0]} {l[6][1]}'+reverse(l)+'Z'
 clip=elem('clipPath',{'id':f'balloon-gore-clip-{i}'},defs);path(d,parent=clip,fill='#fff')
 gore=elem('g',{'id':f'balloon-gore-{i+1}','clip-path':f'url(#balloon-gore-clip-{i})'},body)
 path(d,fill=paint(f'balloon-upper-{i}',upper[i]),parent=gore)
 # Scalloped horizontal colour bands follow each inflated panel.
 xl,xr=l[3][0],r[3][0];mid=(xl+xr)/2
 for label,y,dip,color in [('pink',131,42,pinks[i]),('lower',191,40,lower[i]),('neck',286,15,neck[i])]:
  band=f'M0 {y}H{xl}Q{mid} {y+dip} {xr} {y}H420V340H0Z'
  path(band,fill=paint(f'balloon-{label}-{i}',color),parent=gore)
# Subtle single shared seams give structure without doubling outlines.
seams=group('balloon-seams','03 · 分瓣接缝')
for i,b in enumerate(boundaries[1:-1]):
 path(f'M{b[0][0]} {b[0][1]}'+forward(b),stroke='#a59d7d',sw=.55,parent=seams,opacity='.42')

collar=group('balloon-collar','04 · 气囊底口')
path('M175 315Q210 310 245 315V331Q210 337 175 331Z',fill=paint('balloon-collar-fill','#edbb53'),stroke='#bf9a50',sw=.65,parent=collar)
path('M175 315Q210 320 245 315',stroke='#f7db86',sw=1,parent=collar)

basket=group('balloon-basket','05 · 吊篮')
basket_d='M190 368H230L226 386Q210 390 194 386Z'
path(basket_d,fill=paint('balloon-basket-fill','#c89763'),stroke='#a1825d',sw=.7,parent=basket)
clip=elem('clipPath',{'id':'balloon-basket-clip'},defs);path(basket_d,fill='#fff',parent=clip)
weave=elem('g',{'id':'basket-wicker','clip-path':'url(#balloon-basket-clip)'},basket)
for y in (373,377,381,385):path(f'M191 {y}Q210 {y+2.5}229 {y}',stroke='#a77f55',sw=.45,parent=weave)
for x in range(189,233,5):path(f'M{x} 369l5 20',stroke='#ddba88',sw=.4,parent=weave)
path('M190 368Q210 365 230 368L229 371Q210 369 191 371Z',fill='#d9ac76',stroke='#ac885c',sw=.5,parent=basket)

E.ElementTree(root).write(P/'01-hot-air-balloon.svg',encoding='unicode')
(P/'01-hot-air-balloon-illustrator.svg').write_text(E.tostring(root,encoding='unicode'))
# A contextual proof keeps the farmland and promenade as they were.
base=E.parse(P.parent/'atlas-home-base.svg').getroot()
base_defs=deepcopy(base.find('{'+N+'}defs'))
for el in defs:base_defs.append(deepcopy(el))
context=E.Element('{'+N+'}svg',{'width':'1350','height':'800','viewBox':'400 65 270 160','role':'img'})
context.append(base_defs)
for id in ['field-textures','main-promenade']:
 context.append(deepcopy(next(e for e in base if e.get('id')==id)))
placed=E.SubElement(context,'{'+N+'}g',{'id':'new-balloon-in-context','transform':'translate(579 100.4) scale(.2)'})
for el in root:
 if el.tag==f'{{{N}}}g':placed.append(deepcopy(el))
E.ElementTree(context).write(P/'01-balloon-field-context.svg',encoding='unicode')
print('Balloon: 6 shared-edge gores, 4 connected ropes, woven basket; all SVG vector. Context farmland unchanged.')
