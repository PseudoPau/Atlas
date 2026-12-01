"""One-scene revision from the user's composition sketch.
The chair uses the original Twemoji SVG paths, unchanged. Trees remain editable vectors.
"""
from pathlib import Path
from xml.etree import ElementTree as E
import random
import math
from copy import deepcopy
P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg'; I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N);E.register_namespace('inkscape',I)
root=E.Element('{'+N+'}svg',{'width':'1852','height':'1208','viewBox':'0 0 926 604','role':'img','aria-labelledby':'title desc'})
E.SubElement(root,'{'+N+'}title',{'id':'title'}).text='CreateJunior · 木椅与贴近椅脚的树林'
E.SubElement(root,'{'+N+'}desc',{'id':'desc'}).text='Composition follows the user sketch: one large wooden chair, with four irregular, low tree belts close to its feet and sides. The chair is the existing Twemoji SVG for U+1FA91, using the original vector paths and colours without redrawing. Four tree belts use enlarged, heavier architectural line work. All marks are editable vectors; no bitmap or font glyph is embedded.'
# Use the supplied SVG emoji asset directly; never trace a bitmap or redraw it.
emoji_source=E.parse(P/'chair-emoji-source.svg').getroot()
E.SubElement(root,'{'+N+'}metadata').text='Chair graphic: Twemoji, Twitter, Inc. and contributors. CC BY 4.0. https://github.com/jdecked/twemoji/blob/main/assets/svg/1fa91.svg ; original paths and colours unchanged.'

def group(id,label):
 g=E.SubElement(root,'{'+N+'}g',{'id':id,'{'+I+'}groupmode':'layer','{'+I+'}label':label})
 E.SubElement(g,'{'+N+'}title').text=label
 return g

def path(g,d,fill='none',stroke='#8b9087',width='1.1',**attrs):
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
 # Intersect every vertical trunk with the actual quadratic canopy contour.
 # The largest y intersection is the lower silhouette, even on uneven crowns.
 def lower_edge_at(x):
  hits=[]
  starts=[mids[-1]]+mids[:-1]
  for start,control,end in zip(starts,actual,mids):
   qa=start[0]-2*control[0]+end[0]
   qb=2*(control[0]-start[0])
   qc=start[0]-x
   if abs(qa)<1e-10:
    roots=[-qc/qb] if abs(qb)>1e-10 else []
   else:
    disc=qb*qb-4*qa*qc
    roots=[] if disc < -1e-9 else [(-qb+math.sqrt(max(0,disc)))/(2*qa),(-qb-math.sqrt(max(0,disc)))/(2*qa)]
   for t in roots:
    if -1e-9<=t<=1+1e-9:
     t=max(0,min(1,t));u=1-t
     hits.append(u*u*start[1]+2*u*t*control[1]+t*t*end[1])
  if not hits:raise ValueError(f'No canopy intersection at {id}, x={x}')
  return max(hits)
 for j,x in enumerate([-43,-35,-26,-15,-5,6,17,28,39,46]):
  xx=cx+(x+r.uniform(-1.1,1.1))*scale
  old_yy=cy+(18+r.uniform(-.3,1.1))*scale
  height=r.uniform(7,12)*scale
  boundary=lower_edge_at(xx)
  yy=boundary-1.0  # Small, consistent projection into the crown, no gap.
  end_y=old_yy+height
  path(g,f'M{xx:.3f} {yy:.3f}V{end_y:.3f}',width='1.0',
       id=f'{id}-trunk-{j+1}',data_role='tree-trunk',
       data_canopy_edge_y=f'{boundary:.6f}',data_projection='1.0')
 # Small interior branch/crown fragments, as in the reference.
 for x,y in [(-24,9),(13,10)]:
  xx=cx+x*scale; yy=cy+y*scale
  path(g,f'M{xx-3*scale:.2f} {yy+scale:.2f}l{2*scale:.2f} {-2*scale:.2f}l{3*scale:.2f} {scale:.2f}',stroke='#a6ada0',width='.65')
 return g

back=group('back-trees','01 · 后侧低矮树林')
treebelt(back,'left-rear-copse',244,316,98,3)
treebelt(back,'seat-rear-copse',506,276,146,11)
# User-confirmed depth correction: this entire belt sits behind the chair.
treebelt(back,'front-left-copse',265,470,354,29)

# The existing emoji paths retain their exact coordinates and fill colours.
# Only this group transform changes the asset's position and overall size.
chair=group('chair-emoji','02 · 现成矢量椅子 emoji')
chair.set('data-role','project-chair')
chair.set('data-source','https://github.com/jdecked/twemoji/blob/main/assets/svg/1fa91.svg')
material=E.SubElement(chair,'{'+N+'}g',{'id':'original-chair-emoji-paths','transform':'translate(249 94) scale(13)'})
for element in emoji_source:
 material.append(deepcopy(element))

# The right-side copse stays at the side; the large left belt is behind the
# chair, so it cannot incorrectly occlude the chair legs.
front=group('near-trees','03 · 椅侧树林')
treebelt(front,'right-side-copse',725,370,196,19)


E.ElementTree(root).write(P/'02-chair-and-grove-v5.svg',encoding='unicode',xml_declaration=False)
# All emoji and tree paths are direct, editable vector shapes.
(P/'02-chair-and-grove-v5-illustrator.svg').write_text(E.tostring(root,encoding='unicode'))
print('Wrote one existing SVG emoji and four tree belts; all vector; original emoji paths unchanged.')
