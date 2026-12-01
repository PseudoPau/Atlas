/** Cache exact native SVG measurements, without approximating the curve.
 * Only fixed sample distances belong here; moving cube/train positions stay native
 * so the cache cannot grow with every frame. Treat returned points as read-only.
 */
export function createPathCache(path){
  let data=path.getAttribute('d'),length;
  const points=new Map();
  function refresh(){
    const next=path.getAttribute('d');
    if(next!==data){data=next;length=undefined;points.clear();}
  }
  return {
    get length(){refresh();return length??(length=path.getTotalLength());},
    pointAt(distance){
      refresh();
      if(!points.has(distance))points.set(distance,path.getPointAtLength(distance));
      return points.get(distance);
    }
  };
}
