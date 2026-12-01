"""Faithful subpixel vectorization of the user's final, unmodified reference.

No rearrangement, replacement objects or inferred architectural geometry.
Every visible ink region is a closed compound contour; tonal layering retains
the original fine strokes, hatching and overlap visibility.
"""
from pathlib import Path
import importlib.util
import inspect
import json
import time
import numpy as np
from PIL import Image

P=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('contour_helpers',P.parent/'trace_reference.py')
trace=importlib.util.module_from_spec(spec)
spec.loader.exec_module(trace)
# Keep even the smallest reference ink islands/holes; dropping them can change
# the connectivity of one-pixel fine lines in the source.
exec(inspect.getsource(trace.contours).replace('area < .14','area < 1e-12'),trace.__dict__)
original_simplify=trace.simplify
trace.simplify=lambda points,tolerance=.00001:original_simplify(points,tolerance)

# Sixteen closely spaced tones preserve both architectural outlines and pale
# field hatching. No erosion, global line thickening or gap-bridging is applied.
THRESHOLDS=[254,250,246,242,238,234,230,224,216,208,200,192,184,
            176,168,160,144,128,112,96,80,64,48,32,16]
BANDS=[(a,round((a+b)/2)) for a,b in zip(THRESHOLDS,THRESHOLDS[1:]+[0])]

def rounded_contour(points):
    # Retain most of each measured edge. A small tangent corner replaces only
    # the last 10% of adjacent segments, preserving narrow connections.
    def f(v):return f'{v:.5f}'.rstrip('0').rstrip('.')
    blend=lambda a,b:(a[0]+.10*(b[0]-a[0]),a[1]+.10*(b[1]-a[1]))
    start=blend(points[0],points[-1])
    out=[f'M{f(start[0])} {f(start[1])}']
    for i,p in enumerate(points):
        enter=blend(p,points[i-1]);leave=blend(p,points[(i+1)%len(points)])
        # Do not round a corner if doing so could change the inclusion of any
        # original pixel centre. This protects very narrow line connections.
        a,b,c=enter,p,leave
        cross=lambda u,v,q:(v[0]-u[0])*(q[1]-u[1])-(v[1]-u[1])*(q[0]-u[0])
        unsafe=False
        for yy in range(int(np.ceil(min(a[1],b[1],c[1])-.5)),int(np.floor(max(a[1],b[1],c[1])-.5))+1):
            for xx in range(int(np.ceil(min(a[0],b[0],c[0])-.5)),int(np.floor(max(a[0],b[0],c[0])-.5))+1):
                q=(xx+.5,yy+.5)
                signs=[cross(a,b,q),cross(b,c,q),cross(c,a,q)]
                if max(signs)>1e-9 and min(signs)<-1e-9:continue
                unsafe=True
        if unsafe:out.append(f'L{f(p[0])} {f(p[1])}')
        else:out.append(f'L{f(enter[0])} {f(enter[1])}Q{f(p[0])} {f(p[1])} {f(leave[0])} {f(leave[1])}')
    return ''.join(out)+'Z'

def main():
    source=Image.open(P/'source.png').convert('RGBA')
    white=Image.new('RGBA',source.size,'white')
    white.alpha_composite(source)
    gray=np.asarray(white.convert('L'))
    w,h=source.size
    layers=[];reports=[];start=time.monotonic()
    for threshold,tone in BANDS:
        rings=list(trace.contours(gray,threshold))
        # A compound path uses even-odd holes, so stroke interiors stay open.
        paths=''.join(rounded_contour(ring) for ring in rings)
        layers.append(f'<g id="tone-{threshold}" data-threshold="{threshold}" fill="#{tone:02x}{tone:02x}{tone:02x}"><path fill-rule="evenodd" d="{paths}"/></g>')
        reports.append({'threshold':threshold,'gray':tone,'closed_contours':len(rings)})
        print(f'{threshold}: {len(rings)} closed contours',flush=True)
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w*4}" height="{h*4}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="title desc">
<title id="title">原图 · 一比一忠实矢量描摹</title>
<desc id="desc">Faithful twenty-five-tone subpixel contour vectorization of the user-supplied {w} by {h} architectural landscape. Original composition, scale, details and visible occlusion are retained. All ink contours close with Z, with even-odd interiors. No embedded bitmap, font, replacement emoji, repositioning or invented structural lines.</desc>
<metadata>Source: user's final reference attachment. Coordinate system: one SVG unit per source pixel. This is an outlined contour vectorization of the supplied raster reference, not recovered architectural CAD.</metadata>
'''+''.join(layers)+'\n</svg>\n'
    for filename in ['original-faithful.svg','original-faithful-illustrator.svg']:
        (P/filename).write_text(svg)
    (P/'trace-report.json').write_text(json.dumps({'source_size':[w,h],'output_size':[w*4,h*4],'bands':reports,'seconds':round(time.monotonic()-start,2),'svg_bytes':len(svg.encode())},indent=2)+'\n')
    print(f'Wrote {len(svg.encode()):,} bytes in {time.monotonic()-start:.1f}s',flush=True)

if __name__=='__main__':main()
