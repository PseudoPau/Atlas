"""Restore the unmodified single-colour Twemoji balloon; keep the scene layout."""
from pathlib import Path
from copy import deepcopy
from xml.etree import ElementTree as E
import json
import shutil

P=Path(__file__).resolve().parent
SOURCE=P.parent/'review-08'
N='http://www.w3.org/2000/svg'
I='http://www.inkscape.org/namespaces/inkscape'
E.register_namespace('',N)
E.register_namespace('inkscape',I)
root=E.parse(SOURCE/'01-rainbow-balloon-field.svg').getroot()
root.find(f'{{{N}}}title').text='Atlas · 单色气球与田垄'
root.find(f'{{{N}}}desc').text='Unmodified Twemoji truck, triangular flag and red balloon vectors; white fields with black rows, connected seedlings and grass accents. No ground texture.'
root.find(f'{{{N}}}metadata').text='Twemoji graphics by Twitter, Inc. and contributors, CC BY 4.0. Sources: https://github.com/jdecked/twemoji/tree/main/assets/svg ; U+1F69A, U+1F6A9 and U+1F388. Original emoji paths and colours preserved.'
root.remove(root.find(f'{{{N}}}defs'))
group=root.find('.//*[@id="balloon-emoji"]')
group.set('{'+I+'}label','05 · 原版单色气球 emoji 🎈')
group.find(f'{{{N}}}title').text='05 · 原版单色气球 emoji 🎈'
placed=group.find('.//*[@id="balloon-emoji-original-paths"]')
for child in list(placed):
    placed.remove(child)
balloon=E.parse(SOURCE/'balloon-emoji-source.svg').getroot()
for child in balloon:
    placed.append(deepcopy(child))
for name in ['01-single-colour-balloon-field.svg','01-single-colour-balloon-field-illustrator.svg']:
    E.ElementTree(root).write(P/name,encoding='unicode')
for name in ['balloon-emoji-source.svg','truck-emoji-source.svg','flag-emoji-source.svg','LICENSE-GRAPHICS.txt']:
    shutil.copyfile(SOURCE/name,P/name)
checks={}
for label in ['balloon','truck','flag']:
    current=root.find('.//*[@id="'+label+'-emoji-original-paths"]')
    original=E.parse(P/(label+'-emoji-source.svg')).getroot()
    checks[label+'_unchanged']=len(current)==len(original) and all(E.tostring(a)==E.tostring(b) for a,b in zip(current,original))
checks['no_gradients']=not any(e.tag.split('}')[-1] in ['linearGradient','radialGradient'] for e in root.iter())
assert all(checks.values())
(P/'verification.json').write_text(json.dumps(checks,indent=2)+'\n')
print(checks)
