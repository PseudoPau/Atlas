"""Remove only Figma export-frame backgrounds; retain the supplied vector art."""
from pathlib import Path
from xml.etree import ElementTree as E
P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg'
E.register_namespace('',N)
target=P/'assets/transparent'
target.mkdir(exist_ok=True)
for source in (P/'assets').glob('*.svg'):
    root=E.parse(source).getroot()
    view=list(map(float,root.get('viewBox').split()))
    for child in list(root):
        if child.tag==f'{{{N}}}rect' and child.get('fill') in ['white','#fff','#ffffff','#FFFFFF'] and float(child.get('width',0))==view[2] and float(child.get('height',0))==view[3]:
            root.remove(child)
    E.ElementTree(root).write(target/source.name,encoding='unicode')
print('Prepared transparent copies; original Figma exports remain unchanged.')
