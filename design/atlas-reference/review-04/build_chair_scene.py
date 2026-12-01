"""One-scene revision from the user's composition sketch.
The chair is the actual system emoji rendered without redrawing; trees remain editable vectors.
"""
from pathlib import Path
from xml.etree import ElementTree as E
import random
import base64
from PIL import Image,ImageFont,ImageDraw
P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg'; I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N);E.register_namespace('inkscape',I)
root=E.Element('{'+N+'}svg',{'width':'1852','height':'1208','viewBox':'0 0 926 604','role':'img','aria-labelledby':'title desc'})
E.SubElement(root,'{'+N+'}title',{'id':'title'}).text='CreateJunior · 木椅与贴近椅脚的树林'
E.SubElement(root,'{'+N+'}desc',{'id':'desc'}).text='Composition follows the user sketch: one large wooden chair, with four irregular, low tree belts close to its feet and sides. The chair is the actual Apple Color Emoji U+1FA91 raster glyph, embedded as original material. Trees use enlarged, heavier architectural line work. The SVG intentionally contains one bitmap chair and editable vector trees.'
# Render the actual installed Apple Color Emoji glyph at its native maximum
# strike, on a transparent canvas. Do not trace or redraw the chair.
emoji=Image.new('RGBA',(240,240),(0,0,0,0))
font=ImageFont.truetype('/System/Library/Fonts/Apple Color Emoji.ttc',160)
ImageDraw.Draw(emoji).text((30,10),'🪑',font=font,embedded_color=True)
emoji=emoji.crop(emoji.getbbox())
emoji.save(P/'chair-emoji-apple.png')
emoji_data=base64.b64encode((P/'chair-emoji-apple.png').read_bytes()).decode('ascii')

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
 # Different trunk lengths; one line per tree, with sparse secondary strokes.
 for j,x in enumerate([-43,-35,-26,-15,-5,6,17,28,39,46]):
  xx=cx+(x+r.uniform(-1.1,1.1))*scale
  yy=cy+(18+r.uniform(-.3,1.1))*scale
  height=r.uniform(7,12)*scale
  path(g,f'M{xx:.2f} {yy:.2f}v{height:.2f}',width='1.0')
  if j in (1,5,8):path(g,f'M{xx+1.6:.2f} {yy+2:.2f}v{height*.56:.2f}',stroke='#b4b9ae',width='.6')
 # Small interior branch/crown fragments, as in the reference.
 for x,y in [(-24,9),(13,10)]:
  xx=cx+x*scale; yy=cy+y*scale
  path(g,f'M{xx-3*scale:.2f} {yy+scale:.2f}l{2*scale:.2f} {-2*scale:.2f}l{3*scale:.2f} {scale:.2f}',stroke='#a6ada0',width='.65')
 return g

back=group('back-trees','01 · 后侧低矮树林')
treebelt(back,'left-rear-copse',244,316,98,3)
treebelt(back,'seat-rear-copse',506,276,146,11)

# One genuine emoji image is embedded, making Illustrator import independent
# of local font availability. The group contains no drawn chair paths.
chair=group('chair-emoji','02 · 椅子 emoji 原素材')
chair.set('data-role','project-chair')
E.SubElement(chair,'{'+N+'}image',{'id':'original-chair-emoji','x':'270','y':'94','width':'370','height':'470','preserveAspectRatio':'xMidYMid meet','href':'data:image/png;base64,'+emoji_data,'data-source':'Apple Color Emoji U+1FA91'})

# The near copse overlaps the left rear foot; the right copse sits close to
# the far-right side. Neither becomes a circular border around the scene.
front=group('near-trees','03 · 椅脚与两侧的树林')
treebelt(front,'right-side-copse',725,370,196,19)
treebelt(front,'front-left-copse',265,470,354,29)

E.ElementTree(root).write(P/'02-chair-and-grove-v4.svg',encoding='unicode',xml_declaration=False)
# The SVG embeds its emoji asset and gives every tree direct path attributes.
(P/'02-chair-and-grove-v4-illustrator.svg').write_text(E.tostring(root,encoding='unicode'))
print('Wrote one original emoji asset and four enlarged tree belts; no drawn chair geometry.')
