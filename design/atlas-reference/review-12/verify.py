"""Verify the serialized vector, native-scale fidelity and closed white cells."""
from pathlib import Path
from xml.etree import ElementTree as E
from collections import deque
import json
import re
import math
import numpy as np
from PIL import Image

P=Path(__file__).resolve().parent
N='http://www.w3.org/2000/svg'

def geometric_ink(path_data,w,h):
    """Scan the actual exported L/Q paths at original pixel centres, with no
    raster antialiasing. This checks vector connectivity independently of PNG
    renderer sampling and does not confuse tonal edges with physical gaps.
    """
    rows=[[] for _ in range(h)]
    boundary=np.zeros((h,w),dtype=bool)
    centres=np.arange(w)+.5
    def segment(p,c,q=None):
        low=min(p[1],c[1],q[1] if q else c[1]);high=max(p[1],c[1],q[1] if q else c[1])
        if high-low<1e-10:
            row=round(p[1]-.5)
            if 0<=row<h and abs(row+.5-p[1])<.00003:
                # The source's strict '< threshold' convention treats samples
                # exactly on the contour as outside, including horizontal edges.
                boundary[row]|=(centres>=min(p[0],c[0])-.00003)&(centres<=max(p[0],c[0])+.00003)
            return
        for y in range(max(0,math.ceil(low-.5-1e-8)),min(h-1,math.floor(high-.5+1e-8))+1):
            yy=y+.5
            if q is None:
                if not min(p[1],c[1])<=yy<max(p[1],c[1]):continue
                t=(yy-p[1])/(c[1]-p[1]);rows[y].append(p[0]+t*(c[0]-p[0]))
            else:
                a=p[1]-2*c[1]+q[1];b=2*(c[1]-p[1]);cc=p[1]-yy
                if abs(a)<1e-10:roots=[-cc/b] if abs(b)>1e-10 else []
                else:
                    disc=b*b-4*a*cc
                    roots=[] if disc<=1e-12 else [(-b-math.sqrt(disc))/(2*a),(-b+math.sqrt(disc))/(2*a)]
                for t in roots:
                    if t< -1e-8 or t>1+1e-8:continue
                    derivative=2*a*t+b
                    if t<=1e-8 and derivative<0:continue
                    if t>=1-1e-8 and derivative>0:continue
                    t=max(0,min(1,t));u=1-t
                    rows[y].append(u*u*p[0]+2*u*t*c[0]+t*t*q[0])
    current=start=None
    for command,values in re.findall(r'([MLQZ])([^MLQZ]*)',path_data):
        v=[float(s) for s in values.split()]
        if command=='M':current=start=(v[0],v[1])
        elif command=='L':
            dest=(v[0],v[1]);segment(current,dest);current=dest
        elif command=='Q':
            control=(v[0],v[1]);dest=(v[2],v[3]);segment(current,control,dest);current=dest
        elif command=='Z':segment(current,start);current=start
    mask=np.zeros((h,w),dtype=bool);xx=np.arange(w)+.5
    for y,hits in enumerate(rows):
        hits.sort()
        for a,b in zip(hits[::2],hits[1::2]):mask[y]|=(xx>a+.00003)&(xx<b-.00003)
    return mask&~boundary

def enclosed_cells(image,box,threshold=238):
    a=image[box[1]:box[3],box[0]:box[2]]>=threshold
    h,w=a.shape;seen=np.zeros_like(a,dtype=bool);regions=[]
    for yy,xx in zip(*np.nonzero(a)):
        if seen[yy,xx]:continue
        pending=deque([(int(xx),int(yy))]);seen[yy,xx]=True;size=0;edge=False
        while pending:
            x,y=pending.popleft();size+=1
            edge|=x==0 or y==0 or x==w-1 or y==h-1
            for nx,ny in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
                if 0<=nx<w and 0<=ny<h and a[ny,nx] and not seen[ny,nx]:
                    seen[ny,nx]=True;pending.append((nx,ny))
        if not edge and size>=5:regions.append(size)
    return sorted(regions,reverse=True)

def main():
    root=E.parse(P/'original-faithful.svg').getroot()
    source=np.asarray(Image.open(P/'source.png').convert('L')).astype(float)
    rendered=np.asarray(Image.open(P/'native-render.png').convert('L')).astype(float)
    paths=root.findall(f'.//{{{N}}}path')
    commands=''.join(p.get('d','') for p in paths)
    original_ink=source<210;output_ink=rendered<210
    pad=np.pad(original_ink,1)
    nearby=np.logical_or.reduce([pad[dy:dy+source.shape[0],dx:dx+source.shape[1]] for dy in range(3) for dx in range(3)])
    outside=int((output_ink&~nearby).sum())
    topology={}
    exported=root.find(f'{{{N}}}g[@id="tone-238"]/{"{"+N+"}"}path')
    analytic=geometric_ink(exported.get('d'),source.shape[1],source.shape[0])
    analytic_gray=np.where(analytic,0,255)
    for name,box in {
        'oval_sports_field':(275,247,420,332),
        'west_grid_court':(18,448,98,518),
        'east_building':(649,343,731,414),
        'glasshouse':(635,507,714,588),
    }.items():
        old=enclosed_cells(source,box);new=enclosed_cells(analytic_gray,box)
        topology[name]={'reference_closed_cells':len(old),'vector_closed_cells':len(new),'all_closed_cell_areas_match':old==new,'reference_largest_cells':old[:5],'vector_largest_cells':new[:5]}
    checks={
        'source_dimensions':list(reversed(source.shape)),
        'viewbox_matches_reference':root.get('viewBox')==f'0 0 {source.shape[1]} {source.shape[0]}',
        'no_raster_images':not root.findall(f'.//{{{N}}}image'),
        'no_fonts_or_emoji':not root.findall(f'.//{{{N}}}text'),
        'all_compound_paths_closed':all(p.get('d','').endswith('Z') for p in paths),
        'subpath_count':commands.count('M'),
        'closed_subpath_count':commands.count('Z'),
        'all_subpaths_closed':commands.count('M')==commands.count('Z'),
        'mean_absolute_gray_error':round(float(np.abs(source-rendered).mean()),4),
        'mean_absolute_ink_gray_error':round(float(np.abs(source-rendered)[source<250].mean()),4),
        'dark_pixels_outside_reference_1px_neighbourhood':outside,
        'dark_pixel_coverage':round(float(output_ink.sum()/original_ink.sum()),5),
        'geometric_threshold':238,
        'geometric_pixel_classification_differences':int((analytic!=(source<238)).sum()),
        'illustrator_copy_identical':(P/'original-faithful.svg').read_bytes()==(P/'original-faithful-illustrator.svg').read_bytes(),
        'closed_region_comparison':topology,
    }
    assert all(checks[k] for k in ['viewbox_matches_reference','no_raster_images','no_fonts_or_emoji','all_compound_paths_closed','all_subpaths_closed','illustrator_copy_identical'])
    assert outside<max(10,original_ink.sum()*.005)
    assert all(v['all_closed_cell_areas_match'] for v in topology.values())
    (P/'verification.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(checks,ensure_ascii=False,indent=2))

if __name__=='__main__':main()
