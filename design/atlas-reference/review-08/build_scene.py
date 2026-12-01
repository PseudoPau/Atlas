"""Existing Twemoji assets + white fields with black architectural linework."""
from pathlib import Path
from copy import deepcopy
from xml.etree import ElementTree as E
import json

P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg'
I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N)
E.register_namespace('inkscape',I)
def el(tag, attrs, parent):
    return E.SubElement(parent,'{'+N+'}'+tag,{k:str(v) for k,v in attrs.items()})
root=E.Element('{'+N+'}svg',{'width':'1485','height':'1170','viewBox':'105 55 495 390','role':'img','aria-labelledby':'title desc'})
el('title',{'id':'title'},root).text='Atlas · 彩虹气球与田垄'
el('desc',{'id':'desc'},root).text='Existing truck, triangular flag and balloon emoji vectors; only the balloon body is recoloured with a rainbow. Two white fields have black rows and connected seedlings. No ground pattern or coloured ground fill.'
el('metadata',{},root).text='Twemoji graphics by Twitter, Inc. and contributors, CC BY 4.0. Sources: https://github.com/jdecked/twemoji/tree/main/assets/svg ; U+1F69A, U+1F6A9 and U+1F388. Balloon body recoloured; all original emoji path geometry preserved.'
defs=el('defs',{},root)
gradient=el('linearGradient',{'id':'rainbow-balloon-paint','x1':'10%','y1':'50%','x2':'90%','y2':'50%'},defs)
for offset,colour in [('0%','#ef565c'),('18%','#fb923c'),('35%','#f5d951'),('52%','#62bf79'),('69%','#55b8df'),('85%','#7381d9'),('100%','#b176ce')]:
    el('stop',{'offset':offset,'stop-color':colour},gradient)
def layer(id,label):
    g=el('g',{'id':id,'{'+I+'}groupmode':'layer','{'+I+'}label':label},root)
    el('title',{},g).text=label
    return g

previous=E.parse(P.parent/'review-07/01-field-balloon-group.svg').getroot()
field=deepcopy(previous.find(f'{{{N}}}g[@id="cultivated-fields"]'))
root.append(field)
for element in field.iter():
    if element.get('stroke') not in (None,'none'):
        element.set('stroke','#151515')
    if element.get('fill') not in (None,'none'):
        element.set('fill','#ffffff')

grass=deepcopy(previous.find(f'{{{N}}}g[@id="grass-clumps"]'))
# Keep a few grounded accents around the fields, without implying a ground mat.
for child in list(grass):
    if child.tag==f'{{{N}}}g' and child.get('id') not in ['grass-clump-1','grass-clump-2','grass-clump-4','grass-clump-5','grass-clump-9','grass-clump-10']:
        grass.remove(child)
for element in grass.iter():
    if element.get('stroke') not in (None,'none'):
        element.set('stroke','#151515')
root.append(grass)

def emoji(id,label,filename,transform,rainbow=False):
    group=layer(id,label)
    placed=el('g',{'id':id+'-original-paths','transform':transform},group)
    source=E.parse(P/filename).getroot()
    for index,child in enumerate(source):
        c=deepcopy(child)
        if rainbow and index==2:
            c.set('fill','url(#rainbow-balloon-paint)')
        placed.append(c)
    return placed,source

truck,truck_source=emoji('truck-emoji','03 · 卡车 emoji 🚚','truck-emoji-source.svg','translate(347 302) scale(1.8)')
flag,flag_source=emoji('flag-emoji','04 · 旗帜 emoji 🚩','flag-emoji-source.svg','translate(407 281) scale(1.7)')
balloon,balloon_source=emoji('balloon-emoji','05 · 彩虹涂装气球 emoji 🎈','balloon-emoji-source.svg','translate(335 60) scale(8.2)',True)

for filename in ['01-rainbow-balloon-field.svg','01-rainbow-balloon-field-illustrator.svg']:
    E.ElementTree(root).write(P/filename,encoding='unicode')

def same_geometry(result,source):
    return len(result)==len(source) and all(a.tag==b.tag and all(a.get(k)==b.get(k) for k in ['d','cx','cy','r']) for a,b in zip(result,source))
def identical_asset(result,source):
    return len(result)==len(source) and all(E.tostring(a)==E.tostring(b) for a,b in zip(result,source))
check={
    'vector_only':not any(e.tag.split('}')[-1] in ['image','text','filter','script','use'] for e in root.iter()),
    'no_ground_background':root.find(f'.//*[@id="shared-ground"]') is None,
    'fields_white_and_black':all(e.get('fill') in (None,'none','#ffffff') and e.get('stroke') in (None,'none','#151515') for e in field.iter()),
    'truck_original_asset':identical_asset(truck,truck_source),
    'flag_original_asset':identical_asset(flag,flag_source),
    'balloon_original_geometry':same_geometry(balloon,balloon_source),
    'balloon_rainbow_stops':len(gradient),
    'connected_crop_plants':len(field.findall('.//*[@data-role="crop-plant"]')),
    'illustrator_copy_identical':(P/'01-rainbow-balloon-field.svg').read_bytes()==(P/'01-rainbow-balloon-field-illustrator.svg').read_bytes(),
}
assert all(check[k] for k in ['vector_only','no_ground_background','fields_white_and_black','truck_original_asset','flag_original_asset','balloon_original_geometry','illustrator_copy_identical'])
(P/'verification.json').write_text(json.dumps(check,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(check,ensure_ascii=False))
