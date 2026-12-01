"""First v2 proof: one chair in a grove, with matching finished line weights."""
from pathlib import Path
from copy import deepcopy
from xml.etree import ElementTree as ET

P=Path(__file__).resolve().parent
NS='http://www.w3.org/2000/svg'
INK='http://www.inkscape.org/namespaces/inkscape'
ET.register_namespace('',NS); ET.register_namespace('inkscape',INK)
old=ET.parse(P.parent/'review-01/02-createjunior-grove.svg').getroot()
defs=deepcopy(old.find('{'+NS+'}defs'))
chair=deepcopy(next(e for e in old.iter() if e.get('id')=='junior-chair'))
# At the scene's actual scales: .96 × .55 = .48 × 1.1 = .528.
chair.set('style','stroke:#80847e;stroke-width:.96;stroke-linecap:round;stroke-linejoin:round;fill:none')
chair.set('id','junior-chair-v2')
faces={'#dedfd5':'#f0f1ed','#d2d5cb':'#e9ece4','#f1f0e5':'#fff','#e0e2d6':'#f0f2ec','#e7e8dd':'#f1f3ed','#f7f7ed':'#fff','#f8f7ed':'#fff','#dfe2d5':'#edf0e7'}
for el in chair.iter():
    if el.get('fill') in faces:el.set('fill',faces[el.get('fill')])
    if el.get('stroke') in ('#c6cbbe','#c6ccbe'):el.set('stroke','#b1b5ad')
defs.append(chair)
root=ET.Element('{'+NS+'}svg',{'width':'1440','height':'960','viewBox':'14 29 243 161','role':'img','aria-labelledby':'scene-title'})
ET.SubElement(root,'{'+NS+'}title',{'id':'scene-title'}).text='CreateJunior · 一把椅子，被树林围绕'
ET.SubElement(root,'{'+NS+'}desc').text='A single semi-axonometric chair in a clearing, enclosed by a grove. Chair and canopy outlines both have an effective scene stroke width of 0.528.'
root.append(defs)
scene=ET.SubElement(root,'{'+NS+'}g',{'id':'createjunior-grove-v2','{'+INK+'}groupmode':'layer','{'+INK+'}label':'CreateJunior · 树林围合与椅子'})
# Back and side trees establish a clearing; the front row is open at centre.
back=[(74,58),(117,49),(159,53),(200,68),(43,93),(219,100)]
front=[(57,130),(90,148),(171,150),(205,135)]
def tree(x,y,layer):
    ET.SubElement(scene,'{'+NS+'}use',{'href':'#canopy','transform':f'translate({x} {y}) scale(1.1)','data-role':'tree','data-depth':layer})
for x,y in sorted(back,key=lambda p:p[1]):tree(x,y,'back')
ET.SubElement(scene,'{'+NS+'}use',{'href':'#junior-chair-v2','transform':'translate(130 110) scale(.55)','data-role':'project-chair'})
for x,y in sorted(front,key=lambda p:p[1]):tree(x,y,'front')
# Short sparse strokes suggest a clearing without drawing a boundary around it.
ET.SubElement(scene,'{'+NS+'}path',{'d':'M108 133l2 1m-9-5l2 1m52-2l2-1m-37 22l2 1m19-1l2-1','stroke':'#cbd1c2','stroke-width':'.25','fill':'none'})
ET.ElementTree(root).write(P/'02-createjunior-grove-v2.svg',encoding='unicode',xml_declaration=False)
# A clean symbol source is also saved for reassembly after approval.
ET.ElementTree(chair).write(P/'chair-symbol-v2.svgpart',encoding='unicode')
print('One chair, ten tree groups. Both main outlines have a finished width of 0.528 scene units.')
