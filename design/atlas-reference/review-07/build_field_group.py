"""A single cohesive farmland / balloon group, using explicit vector details.
The balloon geometry and existing emoji vehicle asset are imported unchanged.
"""
from pathlib import Path
from copy import deepcopy
from xml.etree import ElementTree as E
import math
P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg';I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N);E.register_namespace('inkscape',I)
r=E.Element('{'+N+'}svg',{'width':'1650','height':'1200','viewBox':'78 60 550 400','role':'img','aria-labelledby':'title desc'})
E.SubElement(r,'{'+N+'}title',{'id':'title'}).text='Atlas · 田地与热气球组团'
E.SubElement(r,'{'+N+'}desc',{'id':'desc'}).text='A compact single ground patch holds two planted fields, grass, a farm vehicle, a flag, an access lane and a balloon launch marker. The coloured balloon hovers immediately over the shared clearing. Rows, stems, flags and access edges are explicitly connected.'
balloon=E.parse(P.parent/'review-06/01-hot-air-balloon.svg').getroot()
r.append(deepcopy(balloon.find('{'+N+'}defs')))
E.SubElement(r,'{'+N+'}metadata').text='Farm vehicle emoji: Twemoji, Twitter, Inc. and contributors, CC BY 4.0. https://github.com/jdecked/twemoji/blob/main/assets/svg/1f69c.svg ; original vector paths and fills unchanged. Balloon stylized from the user-supplied reference.'

def elem(tag,attrs,parent=r):return E.SubElement(parent,'{'+N+'}'+tag,{k.replace('_','-'):str(v) for k,v in attrs.items()})
def path(d,parent,fill='none',stroke='#8c9683',sw=.75,**attrs):
 return elem('path',dict(d=d,fill=fill,stroke=stroke,stroke_width=sw,stroke_linecap='round',stroke_linejoin='round',**attrs),parent)
def group(id,label,parent=r):
 g=elem('g',{'id':id,'{'+I+'}groupmode':'layer','{'+I+'}label':label},parent)
 elem('title',{},g).text=label
 return g

ground=group('shared-ground','01 · 连续地块与草地')
path('M112 302C142 273 182 257 225 265C272 253 316 266 363 262C419 244 477 258 522 280C562 300 590 330 578 365C564 405 497 432 438 440C383 456 321 443 271 435C218 445 150 420 121 387C96 359 93 326 112 302Z',ground,fill='#fcfcf8',stroke='#b8c1ad',sw=.85)
path('M369 280C417 264 467 268 509 291C545 309 565 343 548 377C533 403 483 423 443 426C404 432 378 418 351 405L378 377L399 346Z',ground,fill='#f5f8ef',stroke='none')

fields=group('cultivated-fields','02 · 两块有序田垄')
# Bilinear field coordinates, with a small quadratic bow shared by plants and
# row paths. Every crop stem starts exactly on its own curved row.
def field(id,corners,rows,plants):
 g=elem('g',{'id':id,'data-role':'crop-field'},fields)
 def point(u,v):
  a,b,c,d=corners
  x=(1-u)*(1-v)*a[0]+u*(1-v)*b[0]+u*v*c[0]+(1-u)*v*d[0]
  y=(1-u)*(1-v)*a[1]+u*(1-v)*b[1]+u*v*c[1]+(1-u)*v*d[1]-12*u*(1-u)*math.sin(math.pi*v)
  return x,y
 path('M'+'L'.join(f'{x} {y}' for x,y in corners)+'Z',g,fill='#fafbf5',stroke='#bdc6b2',sw=.65)
 for j in range(rows):
  v=.12+j*.74/(rows-1)
  a,b=point(0,v),point(1,v)
  mid=((a[0]+b[0])/2,(a[1]+b[1])/2-6*math.sin(math.pi*v))
  path(f'M{a[0]:.3f} {a[1]:.3f}Q{mid[0]:.3f} {mid[1]:.3f} {b[0]:.3f} {b[1]:.3f}',g,stroke='#c6cfba',sw=.55,data_role='crop-row')
  for k in range(plants):
   u=.07+k*.86/(plants-1);x,y=point(u,v)
   h=2.8+(.35 if (j+k)%3==0 else 0)
   # Leaves join the same stem at one shared point, without floating marks.
   d=f'M{x:.3f} {y:.3f}v{-h:.3f}M{x:.3f} {y-1.1:.3f}q-1.4-.7-1.8-1.6M{x:.3f} {y-1.1:.3f}q1.4-.7 1.8-1.6'
   path(d,g,stroke='#98a78b',sw=.5,data_role='crop-plant',data_row=j+1)
 return g
field('rear-field',[(151,289),(313,274),(359,319),(169,339)],6,12)
field('near-field',[(124,356),(260,334),(315,393),(179,417)],6,10)

access=group('access-and-launch-clearing','03 · 作业道与起飞空地')
# Two access edges meet the two endpoints of the launch marker exactly.
x0=526-42*math.cos(math.radians(30)); y0=350-17*.5;y1=350+17*.5
upper=f'M372 353C403 346 445 343 {x0:.6f} {y0:.6f}'
lower=f'M376 366C411 360 452 360 {x0:.6f} {y1:.6f}'
path(upper+f'L{x0:.6f} {y1:.6f}C452 360 411 360 376 366Z',access,fill='#fff',stroke='none')
path(upper,access,stroke='#b2bda5',sw=.75,id='access-upper')
path(lower,access,stroke='#b2bda5',sw=.75,id='access-lower')
path(f'M{x0:.6f} {y1:.6f}A42 17 0 1 0 {x0:.6f} {y0:.6f}',access,stroke='#b2bda5',sw=.75,id='launch-marker')
# A few small marks within the clearing show one intentional landing place.
for x,y in [(517,354),(532,352),(523,360)]:
 path(f'M{x} {y}h2.5',access,stroke='#cad1c0',sw=.55)

# Grass clumps grow from explicit shared root points on the same ground patch.
grass=group('grass-clumps','04 · 草簇')
for i,(x,y,s) in enumerate([(126,326,.8),(174,281,.65),(264,264,.65),(337,278,.8),(370,411,.85),(436,427,.9),(555,387,.75),(570,329,.75),(240,428,.7),(132,380,.75)]):
 g=elem('g',{'id':f'grass-clump-{i+1}','transform':f'translate({x} {y}) scale({s})','data-role':'grass-clump'},grass)
 path('M0 0Q-1-5-5-8M0 0Q2-6 2-11M0 0Q3-4 6-5',g,stroke='#8f9d83',sw=.9)

flag=group('field-flag','05 · 场地旗帜')
# Pole is one continuous segment, cloth attaches directly at both seam points.
path('M426 341V278',flag,stroke='#87937d',sw=1.1,id='flag-pole')
path('M426 281C434 277 440 286 449 282V300C440 305 434 296 426 300Z',flag,fill='#f0dfac',stroke='#a6a080',sw=.8,id='flag-cloth')
path('M426 282V300',flag,stroke='#87937d',sw=.65)
path('M429 285C435 283 440 289 446 287',flag,stroke='#d7c795',sw=.45)
path('M422 342Q426 344 430 342',flag,stroke='#a7b39a',sw=.65)

vehicle=group('farm-vehicle','06 · 农用作业车')
asset=E.parse(P/'farm-vehicle-emoji-source.svg').getroot()
placed=elem('g',{'id':'original-farm-vehicle','transform':'translate(333 294) scale(1.85)'},vehicle)
for child in asset:placed.append(deepcopy(child))

hero=group('balloon-hero','07 · 热气球')
placed=elem('g',{'id':'cluster-balloon','transform':'translate(372 60) scale(.72)'},hero)
for child in balloon:
 if child.tag==f'{{{N}}}g':placed.append(deepcopy(child))

E.ElementTree(r).write(P/'01-field-balloon-group.svg',encoding='unicode')
(P/'01-field-balloon-group-illustrator.svg').write_text(E.tostring(r,encoding='unicode'))
print('One shared ground patch, two ordered fields, 132 connected plants, 10 grass clumps, a flag and an existing vector farm vehicle. Balloon is over the same clearing.')
