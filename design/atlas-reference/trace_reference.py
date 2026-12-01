"""Subpixel, multi-tone contour tracing of the supplied reference (Pillow + numpy).

Run with the bundled Python documented in README.md. No bitmap is embedded in SVG.
The cleaned image exists only in memory; source.png is kept untouched.
"""
from pathlib import Path
from collections import defaultdict
import math
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent


def simplify(points, tolerance=.09):
    """Iterative Ramer–Douglas–Peucker, keeping meaningful subpixel corners."""
    keep = {0, len(points) - 1}
    stack = [(0, len(points) - 1)]
    while stack:
        first, last = stack.pop()
        ax, ay = points[first]
        bx, by = points[last]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy)
        best, index = tolerance, None
        for i in range(first + 1, last):
            px, py = points[i]
            dist = abs(dy * px - dx * py + bx * ay - by * ax) / norm if norm else math.hypot(px - ax, py - ay)
            if dist > best:
                best, index = dist, i
        if index is not None:
            keep.add(index)
            stack.extend([(first, index), (index, last)])
    return [points[i] for i in sorted(keep)]


def contours(a, threshold):
    # Marching squares on pixel-center samples. Nodes are shared grid edges,
    # preventing gaps between cells. Threshold interpolation is subpixel precise.
    h, w = a.shape
    mask = a < threshold
    cases = (mask[:-1, :-1].astype(np.uint8) + mask[:-1, 1:] * 2 + mask[1:, 1:] * 4 + mask[1:, :-1] * 8)
    ys, xs = np.nonzero((cases != 0) & (cases != 15))
    positions, graph = {}, defaultdict(list)
    table = {1:[(3,0)],2:[(0,1)],3:[(3,1)],4:[(1,2)],6:[(0,2)],7:[(3,2)],8:[(2,3)],9:[(2,0)],11:[(2,1)],12:[(1,3)],13:[(1,0)],14:[(0,3)]}
    for y, x in zip(ys.tolist(), xs.tolist()):
        code = int(cases[y, x])
        vals = [float(a[y,x]),float(a[y,x+1]),float(a[y+1,x+1]),float(a[y+1,x])]
        ids = [y*w+x, h*w+y*w+x+1, (y+1)*w+x, h*w+y*w+x]
        corners = [(x+.5,y+.5),(x+1.5,y+.5),(x+1.5,y+1.5),(x+.5,y+1.5)]
        if code in (5,10):
            center_inside = sum(vals)/4 < threshold
            pairs = [(0,1),(2,3)] if (code == 5) == center_inside else [(3,0),(1,2)]
        else:
            pairs = table[code]
        for edge_a, edge_b in pairs:
            for edge in (edge_a, edge_b):
                key = ids[edge]
                if key not in positions:
                    j=(edge+1)%4
                    ratio=(threshold-vals[edge])/(vals[j]-vals[edge])
                    p,q=corners[edge],corners[j]
                    positions[key]=(p[0]+ratio*(q[0]-p[0]),p[1]+ratio*(q[1]-p[1]))
            na, nb = ids[edge_a], ids[edge_b]
            graph[na].append(nb)
            graph[nb].append(na)
    visited = set()
    for start in graph:
        if start in visited:
            continue
        prev, current, ring = None, start, []
        while current not in visited:
            visited.add(current)
            ring.append(positions[current])
            neighbors = graph[current]
            nxt = neighbors[0] if neighbors[0] != prev else neighbors[-1]
            prev, current = current, nxt
        if current != start or len(ring)<3:
            continue
        area = abs(sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(ring,ring[1:]+ring[:1])))*.5
        if area < .14:
            continue
        ring.append(ring[0])
        ring = simplify(ring)[:-1]
        if len(ring)>=3:
            yield ring


def smooth_path(p):
    # Quadratic corner rounding; the resulting outline is a continuous curve.
    def f(n):
        return f'{n:.2f}'.rstrip('0').rstrip('.')
    mid = lambda a,b: ((a[0]+b[0])/2,(a[1]+b[1])/2)
    start=mid(p[-1],p[0])
    out=[f'M{f(start[0])} {f(start[1])}']
    for i, point in enumerate(p):
        end=mid(point,p[(i+1)%len(p)])
        out.append(f'Q{f(point[0])} {f(point[1])} {f(end[0])} {f(end[1])}')
    return ''.join(out)+'Z'


def main():
    a=np.asarray(Image.open(ROOT/'source.png').convert('L')).copy()
    # Isolated vertical reproduction marks between the three insets and main
    # drawing are removed, as are the empty top/bottom margins. No scene is moved.
    a[:,291:303]=255
    a[:30,:]=255
    a[683:,:]=255
    layers=[]
    report=[]
    for threshold,gray in [(250,245),(229,216),(190,172),(143,116),(88,49)]:
        rings=list(contours(a,threshold))
        paths=''.join(smooth_path(p) for p in rings)
        layers.append(f'<g id="tone-{threshold}" fill="rgb({gray},{gray},{gray})"><path fill-rule="evenodd" d="{paths}"/></g>')
        report.append((threshold,len(rings)))
    svg='''<svg xmlns="http://www.w3.org/2000/svg" width="5120" height="2880" viewBox="0 0 1280 720" role="img" aria-labelledby="title desc">
<title id="title">Atlas · reference contour vector</title>
<desc id="desc">Faithful five-tone subpixel contour tracing of the supplied 1280 × 720 architectural landscape. All marks are vector paths. Source resolution limits the detail available. The paper background is transparent.</desc>
'''+ '\n'.join(layers)+'\n</svg>\n'
    (ROOT/'atlas-reference-traced.svg').write_text(svg)
    print({'contours_by_threshold':report,'svg_bytes':len(svg.encode())})


if __name__=='__main__':
    main()
