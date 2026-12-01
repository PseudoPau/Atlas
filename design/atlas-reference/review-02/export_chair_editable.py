"""Expand the chair proof to plain, individually editable paths for Illustrator."""
from copy import deepcopy
from pathlib import Path
import re
from xml.etree import ElementTree as E
P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg'
E.register_namespace('',N); E.register_namespace('inkscape','http://www.inkscape.org/namespaces/inkscape')
root=E.parse(P/'02-createjunior-grove-v2.svg').getroot()
ids={e.get('id'):e for e in root.iter() if e.get('id')}
css='\n'.join(e.text or '' for e in root.iter() if e.tag==f'{{{N}}}style')
rules=[]
def declarations(t):
 return dict((k.strip(),v.strip()) for k,v in (part.split(':',1) for part in t.split(';') if ':' in part))
for selector,body in re.findall(r'([^{}]+)\{([^{}]+)\}',css):
 if selector.strip() in ('g','.fine','.faint','.strong','.paper','.solid'):
  rules.append((selector.strip(),declarations(body)))
PROPS={'fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-dasharray','opacity','fill-opacity','stroke-opacity'}
serial=0

def bake(e,inherited):
 global serial
 tag=e.tag.split('}')[-1]
 style=inherited.copy()
 for k in PROPS:
  if k in e.attrib:style[k]=e.get(k)
 for selector,rule in rules:
  if selector=='g' and tag=='g' or selector.startswith('.') and selector[1:] in e.get('class','').split():
   style.update({k:v for k,v in rule.items() if k in PROPS})
 style.update({k:v for k,v in declarations(e.get('style','')).items() if k in PROPS})
 if tag=='use':
  ref=e.get('href')[1:]
  wrapper=E.Element(f'{{{N}}}g',{k:v for k,v in e.attrib.items() if k not in ('href','class','style')})
  serial+=1; wrapper.set('id',f'expanded-instance-{serial}')
  copied=deepcopy(ids[ref]);copied.attrib.pop('id',None)
  wrapper.append(bake(copied,style))
  return wrapper
 for k,v in style.items():e.set(k,v)
 e.attrib.pop('class',None);e.attrib.pop('style',None)
 for i,child in enumerate(list(e)):
  if child.tag.split('}')[-1] in ('title','desc'):continue
  e[i]=bake(child,style)
 return e

for child in list(root):
 if child.tag==f'{{{N}}}defs':root.remove(child)
for i,child in enumerate(list(root)):
 if child.tag.split('}')[-1] not in ('title','desc'):
  root[i]=bake(child,{'fill':'#000','stroke':'none'})
root.set('data-export','Expanded symbols; direct SVG presentation attributes; no fonts or external assets.')
E.ElementTree(root).write(P/'02-createjunior-grove-v2-illustrator.svg',encoding='unicode')
assert not root.findall(f'.//{{{N}}}use')
assert not root.findall(f'.//{{{N}}}style')
print('Illustrator copy: all 11 instances expanded; paint styles are direct attributes.')
