"""One-scene revision from the user's composition sketch.
The chair is a vector redrawing of the supplied 🪑 cue; all marks remain editable.
"""
from pathlib import Path
from xml.etree import ElementTree as E
import random
P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg'; I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N);E.register_namespace('inkscape',I)
root=E.Element('{'+N+'}svg',{'width':'1852','height':'1208','viewBox':'0 0 926 604','role':'img','aria-labelledby':'title desc'})
E.SubElement(root,'{'+N+'}title',{'id':'title'}).text='CreateJunior · 木椅与贴近椅脚的树林'
E.SubElement(root,'{'+N+'}desc',{'id':'desc'}).text='Composition follows the user sketch: one large wooden chair, with four irregular, low tree belts close to its feet and sides. The chair follows the three-quarter wooden-chair emoji cue; trees follow the thin architectural line drawing. No bitmap or font glyph is embedded.'
defs=E.SubElement(root,'{'+N+'}defs')
for name,stops in [
 ('wood-front',[('#bd936e','0%'),('#b08259','100%')]),
 ('wood-side',[('#aa7b52','0%'),('#8f6444','100%')]),
 ('wood-panel',[('#c4a07c','0%'),('#b48660','100%')]),
 ('wood-seat',[('#c29c77','0%'),('#aa7d56','100%')])]:
 g=E.SubElement(defs,'{'+N+'}linearGradient',{'id':name,'x1':'0','y1':'0','x2':'1','y2':'1'})
 for color,offset in stops:E.SubElement(g,'{'+N+'}stop',{'offset':offset,'stop-color':color})

def group(id,label):
 g=E.SubElement(root,'{'+N+'}g',{'id':id,'{'+I+'}groupmode':'layer','{'+I+'}label':label})
 E.SubElement(g,'{'+N+'}title').text=label
 return g

def path(g,d,fill='none',stroke='#8b9087',width='.6',**attrs):
 a={'d':d,'fill':fill,'stroke':stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}
 a.update({k.replace('_','-'):str(v) for k,v in attrs.items()})
 return E.SubElement(g,'{'+N+'}path',a)

# Four individually drawn belts use a ragged architectural canopy, not a
# repeated round cloud. Each belt and each trunk is a separate editable path.
def treebelt(parent,id,cx,cy,width,seed):
 r=random.Random(seed);g=E.SubElement(parent,'{'+N+'}g',{'id':id,'data-role':'tree-belt'})
 # Two connected crowns and an uneven near-horizontal lower edge.
 scale=width/100
 pts=[(-49,14),(-47,10),(-43,10),(-41,7),(-37,7),(-36,4),(-31,5),(-29,1),(-25,0),(-22,2),(-18,0),(-13,1),(-12,4),(-7,3),(-5,6),(0,4),(3,5),(6,2),(12,1),(17,3),(20,1),(25,3),(26,7),(31,5),(35,7),(34,9),(40,8),(43,11),(48,12),(49,16),(44,18),(37,18),(34,20),(29,19),(23,20),(19,18),(14,20),(9,18),(3,20),(-2,18),(-9,19),(-14,17),(-21,19),(-26,17),(-32,19),(-37,17),(-43,18),(-48,17)]
 actual=[(cx+(x+r.uniform(-.7,.7))*scale,cy+(y+r.uniform(-.6,.6))*scale) for x,y in pts]
 # Short quadratic rounds retain the angular/irregular source character.
 mids=[((a[0]+b[0])/2,(a[1]+b[1])/2) for a,b in zip(actual,actual[1:]+actual[:1])]
 d=f'M{mids[-1][0]:.2f} {mids[-1][1]:.2f}'
 for p,q in zip(actual,mids):d+=f'Q{p[0]:.2f} {p[1]:.2f} {q[0]:.2f} {q[1]:.2f}'
 path(g,d+'Z',fill='#fff')
 # Different trunk lengths; one line per tree, with sparse secondary strokes.
 for j,x in enumerate([-43,-35,-26,-15,-5,6,17,28,39,46]):
  xx=cx+(x+r.uniform(-1.1,1.1))*scale
  yy=cy+(18+r.uniform(-.3,1.1))*scale
  height=r.uniform(7,12)*scale
  path(g,f'M{xx:.2f} {yy:.2f}v{height:.2f}',width='.55')
  if j in (1,5,8):path(g,f'M{xx+1.6:.2f} {yy+2:.2f}v{height*.56:.2f}',stroke='#b4b9ae',width='.35')
 # Small interior branch/crown fragments, as in the reference.
 for x,y in [(-24,9),(13,10)]:
  xx=cx+x*scale; yy=cy+y*scale
  path(g,f'M{xx-3*scale:.2f} {yy+scale:.2f}l{2*scale:.2f} {-2*scale:.2f}l{3*scale:.2f} {scale:.2f}',stroke='#a6ada0',width='.4')
 return g

back=group('back-trees','01 · 后侧低矮树林')
treebelt(back,'left-rear-copse',248,320,68,3)
treebelt(back,'seat-rear-copse',496,279,108,11)

# The wooden chair is deliberately the dominant object, matching the sketch.
chair=group('wooden-chair-emoji','02 · 一把木椅 · 🪑 造型')
chair.set('data-role','project-chair')
# Rear right leg is behind the seat and front legs.
path(chair,'M433 329L452 324L448 473L434 479L427 475Z',fill='url(#wood-side)',stroke='#947657')
path(chair,'M434 341L441 338L438 472L434 475Z',fill='#9c714e',stroke='none',width='0')
# Full-height left rear upright continues into the rear leg.
path(chair,'M278 157L291 153L298 365L291 508L277 514L271 509L280 365Z',fill='url(#wood-side)',stroke='#947657')
path(chair,'M278 157L284 155L288 363L282 510L277 514L271 509L280 365Z',fill='#8e6647',stroke='none',width='0')
# Right rear upright, projecting behind the back panel.
path(chair,'M435 105L449 102L459 330L445 336L440 332Z',fill='url(#wood-front)',stroke='#947657')
path(chair,'M435 105L440 104L448 332L445 336L440 332Z',fill='#936a49',stroke='none',width='0')
# Broad flat backrest, with the slight slope of the emoji perspective.
path(chair,'M291 159L433 115L437 199L295 235Z',fill='url(#wood-panel)',stroke='#947657')
path(chair,'M291 159L297 157L301 228L295 235Z',fill='#a27752',stroke='none',width='0')
# Two very light grain curves, staying within the board.
path(chair,'M305 202Q343 172 374 180T424 162M305 216Q353 193 385 193T426 181',stroke='#ae845d',width='.7',opacity='.55')
# Front-right leg, and its narrow side plane.
path(chair,'M606 367L623 365L622 520L608 526L601 522Z',fill='url(#wood-front)',stroke='#947657')
path(chair,'M606 374L612 373L614 523L608 526L601 522Z',fill='#986b47',stroke='none',width='0')
# Front-left leg.
path(chair,'M453 409L474 405L475 554L459 561L451 556Z',fill='url(#wood-front)',stroke='#947657')
path(chair,'M453 414L459 414L461 559L459 561L451 556Z',fill='#916645',stroke='none',width='0')
# Single seat top, then two shallow apron faces.
path(chair,'M297 355L449 324L624 365L466 408Z',fill='url(#wood-seat)',stroke='#947657')
path(chair,'M297 355L466 408L467 428L296 376Z',fill='url(#wood-side)',stroke='#947657')
path(chair,'M466 408L624 365L624 385L467 428Z',fill='url(#wood-front)',stroke='#947657')
# Restrained wood grain, following the top face perspective.
path(chair,'M324 359Q365 357 400 374T475 389M348 350Q390 345 425 363T526 385M390 342Q429 347 455 357T563 374',stroke='#b88e66',width='.8',opacity='.65')

# The near copse overlaps the left rear foot; the right copse sits close to
# the far-right side. Neither becomes a circular border around the scene.
front=group('near-trees','03 · 椅脚与两侧的树林')
treebelt(front,'right-side-copse',723,372,140,19)
treebelt(front,'front-left-copse',259,472,295,29)

E.ElementTree(root).write(P/'02-chair-and-grove-v3.svg',encoding='unicode',xml_declaration=False)
# Every shape already has direct attributes; same file is Illustrator-ready.
(P/'02-chair-and-grove-v3-illustrator.svg').write_text(E.tostring(root,encoding='unicode'))
print('Wrote one wooden-chair vector, four irregular tree belts, three named groups. No use/image/text or external dependencies.')
