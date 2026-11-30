import * as THREE from './vendor/three.module.js';
import { createCubeLife } from './cube-life.js';

/** A small exhibition landscape. The host owns page navigation; this module owns the body. */
export function createWorld({canvas, projects = [], reducedMotion = false, onNear = () => {}, onEnter = () => {}, onHover = () => {}, onObjectFocus = () => {}, onInteract = () => {}, isInteractionOverlay = () => false, onModeChange = () => {}, onFrame = () => {}, onGateArrive = () => {}, onMark = () => {}, onSound = () => {}, visitor = ''}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(0xefeee7);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xefeee7);
  const camera = new THREE.OrthographicCamera(-20, 20, 14, -14, .1, 180);
  const objects = [], gateMeshes = [], gates = [];
  const pickRoots = [], interactables = new Map();
  function register(group, descriptor) {
    group.userData.interaction = descriptor;
    interactables.set(descriptor.id, {group, descriptor});
    pickRoots.push(group);
  }
  // A road that forks: products on the right branch, meta on the left branch,
  // and the water at the end of the right branch.
  const forkPt=new THREE.Vector3(0,0,0);
  // The river crosses the screen: it enters from the left, forks in the middle,
  // and runs out to the right where its water pools.
  const mainPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-18.5,0,7.2),new THREE.Vector3(-15,0,4.6),new THREE.Vector3(-11.6,0,6.4),new THREE.Vector3(-8.2,0,3.6),new THREE.Vector3(-4.6,0,4.6),new THREE.Vector3(-2.2,0,1.8),forkPt],false,'catmullrom',.5);
  const leftPath=new THREE.CatmullRomCurve3([forkPt.clone(),new THREE.Vector3(-2.4,0,-1.8),new THREE.Vector3(-4.6,0,-1.2),new THREE.Vector3(-7,0,-3.4),new THREE.Vector3(-9.6,0,-5)],false,'catmullrom',.5);
  const rightPath=new THREE.CatmullRomCurve3([forkPt.clone(),new THREE.Vector3(3.2,0,-1.8),new THREE.Vector3(5.6,0,-3.6),new THREE.Vector3(8.2,0,-2.4),new THREE.Vector3(10.6,0,-4.6),new THREE.Vector3(12.6,0,-4.2),new THREE.Vector3(18.5,0,-7.6)],false,'catmullrom',.5);
  const tribPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-8.2,0,3.6),new THREE.Vector3(-9.4,0,-.6),new THREE.Vector3(-8.2,0,-4.4),new THREE.Vector3(-5.6,0,-7.4)],false,'catmullrom',.5);
  const loopPath=new THREE.CatmullRomCurve3([new THREE.Vector3(15,0,-6),new THREE.Vector3(12.5,0,-10.5),new THREE.Vector3(6,0,-13.5),new THREE.Vector3(-2,0,-13),new THREE.Vector3(-8,0,-10.5),new THREE.Vector3(-9.6,0,-5)],false,'catmullrom',.5);
  const allPaths=[mainPath,leftPath,rightPath,tribPath,loopPath];
  const pathBounds={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
  for(const c of allPaths)for(let i=0;i<=40;i++){const p=c.getPointAt(i/40);if(p.x<pathBounds.minX)pathBounds.minX=p.x;if(p.x>pathBounds.maxX)pathBounds.maxX=p.x;if(p.z<pathBounds.minZ)pathBounds.minZ=p.z;if(p.z>pathBounds.maxZ)pathBounds.maxZ=p.z;}
  const pathCenter=new THREE.Vector3((pathBounds.minX+pathBounds.maxX)/2,0,(pathBounds.minZ+pathBounds.maxZ)/2);
  const gateSlots=[.18,.42,.64,.84];
  const palette = {wall:0xeae7dd, edge:0x77766c, warm:0xba7856, cube:0xc98058, sage:0xa9b5a1, pale:0xdadbd0};
  const wallMaterial = new THREE.MeshStandardMaterial({color:palette.wall, roughness:1});
  const paleMaterial = new THREE.MeshStandardMaterial({color:0xe4e1d6, roughness:1});
  const darkMaterial = new THREE.MeshStandardMaterial({color:0x5c685c, roughness:1});
  const rustMaterial = new THREE.MeshStandardMaterial({color:palette.warm, roughness:1});
  // Gate materials: each project is built from its own construction, not from a shape.
  const woodMat=new THREE.MeshStandardMaterial({color:0xc9a882,roughness:.86});
  const woodMat2=new THREE.MeshStandardMaterial({color:0xd8bb95,roughness:.86});
  const steelMat=new THREE.MeshStandardMaterial({color:0x4f554f,roughness:.55,metalness:.35});
  const galvMat=new THREE.MeshStandardMaterial({color:0xb6bab0,roughness:.5,metalness:.28});
  const brickMat=new THREE.MeshStandardMaterial({color:0xb5715a,roughness:.95});
  const paintedMat=new THREE.MeshStandardMaterial({color:0xd9cfc0,roughness:.8});
  const paperMat=new THREE.MeshStandardMaterial({color:0xf7f4ea,roughness:1});
  const brassMat=new THREE.MeshStandardMaterial({color:0xb08d4f,roughness:.4,metalness:.6});
  const acrylicMat=new THREE.MeshStandardMaterial({color:0xdde5df,roughness:.35,transparent:true,opacity:.3,depthWrite:false});
  const orangeMat=new THREE.MeshStandardMaterial({color:0xc98058,roughness:.6});
  const lineMaterial = new THREE.LineBasicMaterial({color:palette.edge, transparent:true, opacity:.46});
  const highlightMaterial = new THREE.MeshBasicMaterial({color:0xc28660, transparent:true, opacity:.12, depthWrite:false});
  const ambient = new THREE.HemisphereLight(0xfffefa, 0xc9c7bf, 2.3); scene.add(ambient);
  const sunlight = new THREE.DirectionalLight(0xfffdf8, 1.35);
  sunlight.position.set(-14,24,16); sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048,2048);
  sunlight.shadow.camera.left = -40; sunlight.shadow.camera.right = 40;
  sunlight.shadow.camera.top = 30; sunlight.shadow.camera.bottom = -30;
  sunlight.shadow.camera.near = 1; sunlight.shadow.camera.far = 90;
  sunlight.shadow.normalBias = .04; sunlight.shadow.bias = -.00015;
  sunlight.shadow.radius = 5; scene.add(sunlight);
  // Green hatched grass everywhere; a white path cut through it.
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshStandardMaterial({color:0xefeee7,roughness:1}));
  grass.rotation.x=-Math.PI/2;grass.position.y=-.01;grass.receiveShadow=true;scene.add(grass);
  register(grass,{id:'grass',kind:'grass',title:'草地',summary:'点一下，种一朵花。',action:'种花'});
  const sitePts=[];
  for(let i=0;i<=72;i++){
    const a=i/72*Math.PI*2;
    const rx=26,rz=20;
    const wob=1+Math.sin(a*2+.7)*.07+Math.sin(a*5+2.1)*.045+Math.sin(a*8+.3)*.02;
    sitePts.push(new THREE.Vector2(Math.cos(a)*rx*wob,Math.sin(a)*rz*wob-2));
  }
  const siteShape=new THREE.Shape(sitePts);
  const sitePlate=new THREE.Mesh(new THREE.ShapeGeometry(siteShape),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,side:THREE.DoubleSide}));
  sitePlate.rotation.x=-Math.PI/2;sitePlate.position.y=.004;sitePlate.receiveShadow=true;scene.add(sitePlate);
  // ShapeGeometry mirrors z once rotated, so draw the outline from the same mirrored points.
  const siteLine=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(sitePts.map(p=>new THREE.Vector3(p.x,.006,-p.y))),new THREE.LineBasicMaterial({color:0xc9c8bb,transparent:true,opacity:.9}));
  scene.add(siteLine);
  const pathGroup=new THREE.Group();scene.add(pathGroup);
  // The path is a river: a soft band of water with flow marks drifting downstream.
  const riverW=0.5;
  const riverMat=new THREE.MeshStandardMaterial({color:0xb6cdd0,roughness:.72,metalness:.03,side:THREE.DoubleSide});
  const flowMat=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.65});
  const flowMarks=[];
  for(const c of allPaths){
    const pos=[];
    for(let i=0;i<140;i++){
      const t0=i/140,t1=(i+1)/140;
      const p0=c.getPointAt(t0),p1=c.getPointAt(t1);
      const a0=c.getTangentAt(t0),a1=c.getTangentAt(t1);
      const n0={x:-a0.z,z:a0.x},n1={x:-a1.z,z:a1.x};
      const w0=riverW,w1=riverW;
      pos.push(p0.x+n0.x*w0,.014,p0.z+n0.z*w0, p0.x-n0.x*w0,.004,p0.z-n0.z*w0, p1.x+n1.x*w1,.004,p1.z+n1.z*w1);
      pos.push(p0.x-n0.x*w0,.014,p0.z-n0.z*w0, p1.x-n1.x*w1,.004,p1.z-n1.z*w1, p1.x+n1.x*w1,.004,p1.z+n1.z*w1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,riverMat);mesh.receiveShadow=true;pathGroup.add(mesh);
    for(let k=0;k<9;k++){
      const mark=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.012,0),new THREE.Vector3(0,.012,0)]),flowMat);
      pathGroup.add(mark);flowMarks.push({curve:c,mark,t:(k/9+Math.random()*.04)%1});
    }
  }
  // A thin path connects each artifact back to its river bank.
  const linkMat=new THREE.LineDashedMaterial({color:0x8b8f83,dashSize:.32,gapSize:.3,transparent:true,opacity:.6});
  function nearestOnRiver(x,z){
    let best=null;
    for(const c of allPaths)for(let i=0;i<=50;i++){const t=i/50;const p=c.getPointAt(t);const d=Math.hypot(x-p.x,z-p.z);if(!best||d<best.d)best={d,p};}
    return best;
  }
  function link(p){
    const near=nearestOnRiver(p.x,p.z); if(!near)return;
    const mid={x:(near.p.x+p.x)/2+(Math.random()-.5)*.3,z:(near.p.z+p.z)/2+(Math.random()-.5)*.3};
    const pts=[new THREE.Vector3(near.p.x,.01,near.p.z),new THREE.Vector3(mid.x,.01,mid.z),new THREE.Vector3(p.x,.01,p.z)];
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),linkMat);line.computeLineDistances();scene.add(line);
  }
  // The whole field sits on a terrain: gaussian hills sampled into contour lines.
  const bumpRand=(()=>{let sd=4242;return()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};})();
  const bumps=[];
  for(let i=0;i<12;i++)bumps.push({x:(bumpRand()-.5)*46,z:(bumpRand()-.5)*28-2,r:4+bumpRand()*7,h:.6+bumpRand()*1.8});
  const hAt=(x,z)=>bumps.reduce((v,b)=>v+b.h*Math.exp(-((x-b.x)*(x-b.x)+(z-b.z)*(z-b.z))/(b.r*b.r)),0)+Math.sin(x*.17)*.1+Math.cos(z*.19)*.09;
  const levels=[.7,1.3,1.9,2.6,3.3];
  const contourPts=[];
  const step=1.9;
  for(let x=-22;x<22;x+=step)for(let z=-15;z<11;z+=step){
    const v=[hAt(x,z),hAt(x+step,z),hAt(x+step,z+step),hAt(x,z+step)];
    const corners=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
    for(const L of levels){
      const cross=[];
      for(let k=0;k<4;k++){const a=v[k],b=v[(k+1)%4];if((a<L)!==(b<L)){const t=(L-a)/(b-a);const p0=corners[k],p1=corners[(k+1)%4];cross.push([p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t]);}}
      if(cross.length===2){contourPts.push(cross[0][0],.012,cross[0][1],cross[1][0],.012,cross[1][1]);}
      else if(cross.length===4){contourPts.push(cross[0][0],.012,cross[0][1],cross[1][0],.012,cross[1][1]);contourPts.push(cross[2][0],.012,cross[2][1],cross[3][0],.012,cross[3][1]);}
    }
  }
  const contourGeo=new THREE.BufferGeometry();contourGeo.setAttribute('position',new THREE.Float32BufferAttribute(contourPts,3));
  scene.add(new THREE.LineSegments(contourGeo,new THREE.LineBasicMaterial({color:0x9aa78c,transparent:true,opacity:.42})));
  // Bridges: a deck across the water and two rails, drawn as loose lines.
  function bridge(curve,t,len=1.7){
    const p=curve.getPointAt(t), tan=curve.getTangentAt(t);
    const g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(tan.x,tan.z);scene.add(g);
    const deckMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95});
    const deck=new THREE.Mesh(new THREE.BoxGeometry(.9,.1,len*2),deckMat);deck.position.y=.22;deck.castShadow=true;deck.receiveShadow=true;g.add(deck);edges(deck,.85);
    for(const sx of [-.42,.42]){
      const rail=new THREE.Mesh(new THREE.BoxGeometry(.07,.42,len*2),deckMat);rail.position.set(sx,.47,0);g.add(rail);edges(rail,.85);
    }
  }
  bridge(mainPath,.55);bridge(rightPath,.3);bridge(tribPath,.5);

  // Axes: faint long lines the drawing is set out on.
  const axisMat=new THREE.LineDashedMaterial({color:0xb7b8a8,dashSize:.55,gapSize:.5,transparent:true,opacity:.55});
  for(const [a,b] of [[[-24,7],[24,-9]],[[-3,-15],[3,14]],[[-16,10],[18,-12]]]){
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0],.008,a[1]),new THREE.Vector3(b[0],.008,b[1])]),axisMat);
    line.computeLineDistances();scene.add(line);
  }

  // Terrain is told apart by patterns, as on a drawn map.
  const patchMat=new THREE.LineBasicMaterial({color:0x8f9a86,transparent:true,opacity:.4});
  function patch(cx,cz,r,kind){
    const pts=[];
    if(kind==='hatch'||kind==='cross'){
      for(const ang of kind==='cross'?[Math.PI/4,-Math.PI/4]:[Math.PI/4]){
        const d={x:Math.cos(ang),z:Math.sin(ang)},n={x:-d.z,z:d.x};
        for(let off=-r;off<=r;off+=.62){
          const half=Math.sqrt(Math.max(0,r*r-off*off));if(half<.15)continue;
          const bx=cx+n.x*off,bz=cz+n.z*off;
          pts.push(bx-d.x*half,.014,bz-d.z*half, bx+d.x*half,.014,bz+d.z*half);
        }
      }
    } else if(kind==='dots'){
      for(let i=0;i<170;i++){const a=Math.random()*Math.PI*2,rr=Math.sqrt(Math.random())*r;const x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;pts.push(x-.05,.014,z, x+.05,.014,z, x,.014,z-.05, x,.014,z+.05);}
    } else {
      for(let i=0;i<120;i++){const a=Math.random()*Math.PI*2,rr=Math.sqrt(Math.random())*r;const x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;const len=.14+Math.random()*.2;pts.push(x,.014,z, x+Math.cos(a)*len,.014,z+Math.sin(a)*len);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    scene.add(new THREE.LineSegments(g,patchMat));
  }
  patch(-13,9.5,6,'hatch');
  patch(13.5,7,6.5,'cross');
  patch(-15,-9,5.5,'dots');
  patch(9,-11.5,6,'dashes');
  patch(17,-1,4.5,'hatch');

  // Scattered marks: the field is a drawing, not a lawn.
  const markMat=new THREE.LineBasicMaterial({color:0x8d9683,transparent:true,opacity:.38});
  const markGroup=new THREE.Group();scene.add(markGroup);
  const markPositions=[];
  for(let i=0;i<160;i++){
    const angle=Math.random()*Math.PI*2, len=.12+Math.random()*.34;
    const x=(Math.random()-.5)*34, z=(Math.random()-.5)*22-2;
    markPositions.push(x,0.012,z, x+Math.cos(angle)*len,0.012,z+Math.sin(angle)*len);
  }
  const markGeo=new THREE.BufferGeometry();markGeo.setAttribute('position',new THREE.Float32BufferAttribute(markPositions,3));
  markGroup.add(new THREE.LineSegments(markGeo,markMat));
  function riverAt(x,z){
    let best=null;
    for(const c of allPaths)for(let i=0;i<=40;i++){const t=i/40;const p=c.getPointAt(t);const d=Math.hypot(x-p.x,z-p.z);if(!best||d<best.d)best={d,curve:c,t};}
    if(!best||best.d>riverW*.9)return null;
    const tan=best.curve.getTangentAt(best.t);
    return {x:tan.x,z:tan.z};
  }
  function edges(mesh, opacity=.42) {
    const mat = lineMaterial.clone(); mat.opacity = opacity;
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 22),mat);
    mesh.add(edge); return mesh;
  }
  function box(parent, w,h,d, x,y,z, material=paleMaterial, outline=true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
    mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true;
    if(outline) edges(mesh); parent.add(mesh); objects.push(mesh); return mesh;
  }
  function pathLine(parent, points, color=palette.edge, opacity=.65) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
    const line = new THREE.Line(geometry,new THREE.LineBasicMaterial({color,transparent:true,opacity})); parent.add(line); return line;
  }
  function representative(parent, visual, n) {
    const group = new THREE.Group(); group.position.set(n%2 ? 1.65 : -1.65,0,1.6); parent.add(group);
    if(visual==='chair') {
      box(group,1.2,.12,1.2,0,.12,0);
      box(group,.7,.11,.7,0,.77,0,rustMaterial);
      for(const x of [-.29,.29]) for(const z of [-.29,.29]) box(group,.07,.63,.07,x,.43,z,rustMaterial);
      box(group,.7,.68,.07,0,1.14,-.29,paleMaterial);
    } else if(visual==='route' || visual==='nodes') {
      box(group,1.35,1.8,.06,0,1.0,0);
      const pts = [[-.43,.74,.04],[-.06,1.1,.04],[.43,1.42,.04]];
      pathLine(group,pts,0x5a7166); pathLine(group,[pts[1],[.36,.66,.04]],0x5a7166);
      [...pts,[.36,.66,.04]].forEach(p=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),darkMaterial);m.position.set(...p);group.add(m)});
    } else if(visual==='frame') {
      const s=.93;
      for(const x of [-s/2,s/2])for(const z of [-s/2,s/2])box(group,.04,1.2,.04,x,.68,z,darkMaterial,false);
      for(const y of [.1,1.26]){for(const x of [-s/2,s/2])box(group,.04,.04,s,x,y,0,darkMaterial,false);for(const z of [-s/2,s/2])box(group,s,.04,.04,0,y,z,darkMaterial,false)}
    } else if(visual==='shelf') {
      for(const x of [-.6,.6])for(const z of [-.28,.28])box(group,.045,1.75,.045,x,.9,z,darkMaterial,false);
      for(const y of [.12,.7,1.27,1.75])box(group,1.3,.055,.65,0,y,0);
      box(group,.36,.35,.42,-.31,.9,.02,rustMaterial);
    } else if(visual==='papers') {
      box(group,1.25,.09,.9,0,.73,0);
      for(const x of [-.5,.5])box(group,.06,.72,.6,x,.36,0);
      for(let i=0;i<3;i++){const m=box(group,.61,.018,.42,-.2+i*.12,.8+i*.022,.01+i*.04);m.rotation.y=i*.09;}
    } else if(visual==='site') {
      box(group,1.4,.08,1.05,0,.1,0);
      box(group,.47,.7,.6,-.26,.49,0);
      box(group,.42,.4,.65,.26,.34,.13,rustMaterial);
    } else {
      for(let i=0;i<3;i++)box(group,.37,.3+i*.22,.45,-.4+i*.4,.15+i*.11,0,i===1?rustMaterial:paleMaterial);
    }
    return group;
  }

  const mulberry32=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

  const gateProjects=projects.filter(p=>p.gate!==false);
  gateProjects.forEach((project,index)=>{
    const seed=mulberry32(37+index*131);
    const t=gateSlots[index]??(0.1+0.8*index/Math.max(1,gateProjects.length-1));
    const pos=rightPath.getPointAt(t), tan=rightPath.getTangentAt(t);
    // Gates are forks beside the road, not on it.
    const side=index%2?1:-1, perp={x:-tan.z,z:tan.x};
    const x=pos.x+perp.x*side*5.2, z=pos.z+perp.z*side*5.2;
    const normal={x:-perp.x*side,z:-perp.z*side};
    const facing=Math.atan2(normal.x,normal.z);
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=facing;scene.add(group);
    // A gate is a loose line drawing: no mass, no material, no perfect arch.
    const tints={createjunior:0xa8804f,'spatial-canvas':0x4f554f,aicad:0x8b9187,sitescout:0xb5715a};
    const tint=tints[project.id]??0x77766c;
    const wire=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
    const formScale=1.65,form=new THREE.Group();form.scale.setScalar(formScale);group.add(form);
    const tintEdges=m=>{for(const c of m.children)if(c.isLineSegments){c.material.color.setHex(tint);c.material.opacity=.95;}return m;};
    const part=(w,h,d,px,py,pz)=>{const m=box(form,w,h,d,px,py,pz,wire);m.castShadow=false;m.receiveShadow=false;return tintEdges(m);};
    const stroke=(a,b,opacity=.7)=>{const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a),new THREE.Vector3(...b)]);form.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:tint,transparent:true,opacity})));};
    let gh=.8,gw=2.4;
    if(project.id==='createjunior'){
      part(.9,.2,.5,-.2,.28,0);part(.62,.16,.4,.3,.58,.1);part(.4,.14,.3,.02,.86,-.04);
      stroke([-.5,.06,0],[.5,.06,0],.4);
      gh=1.05;
    } else if(project.id==='spatial-canvas'){
      for(let k=0;k<3;k++){const m=part(.95,1.25,.05,0,.62,0);m.rotation.y=(k-1)*.3;m.position.x=(k-1)*.12;}
      gh=1.35;
    } else if(project.id==='aicad'){
      part(.09,1.5,.09,-.62,.75,0);part(.09,1.5,.09,.62,.75,0);
      part(1.33,.09,.09,0,1.5,0);part(1.33,.09,.09,0,.35,0);
      stroke([-.8,.05,0],[.8,1.95,0],.45);stroke([.8,.05,0],[-.8,1.95,0],.45);
      gh=1.8;
    } else {
      part(1.6,.16,1.05,0,.18,0);part(.45,.5,.35,-.35,.5,.15);part(.3,.34,.3,.4,.42,-.1);
      for(let k=-1;k<=1;k++)stroke([-.75,.27,k*.32],[.75,.27,k*.32],.35);
      gh=.85;
    }
        const gwS=gw*formScale,ghS=gh*formScale;
    const threshold=new THREE.Mesh(new THREE.PlaneGeometry(gwS,1.6*formScale),highlightMaterial.clone());threshold.rotation.x=-Math.PI/2;threshold.position.set(0,.012,0);group.add(threshold);
    const hit=new THREE.Mesh(new THREE.PlaneGeometry(gwS,ghS+.5),new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}));hit.position.set(0,(ghS+.5)/2,0);group.add(hit);
    gateMeshes.push(hit);
    hit.userData.interaction={id:project.id,kind:'gate',projectId:project.id};pickRoots.push(hit);
    const labelY=ghS+.6;
    const edgeLines=[];form.traverse(o=>{if(o.isLineSegments)edgeLines.push(o);});
    gates.push({id:project.id,project,facing,x,z,normal,group,threshold,hit,labelY,tint,edgeLines});
  });
  // Everything that is not a project still lives in the field as a small artifact,
  // drawn with the same loose line as the gates.
  const infoObjects=[];
  const infoDefs=[
    {route:'cv',title:'CV',summary:'履历与联系方式，直接阅读和下载。',action:'打开 CV',t:.46,side:-1,kind:'board'},
    {route:'spark',title:'Spark',summary:'独立短文与方法笔记。',action:'打开 Spark',t:.70,side:1,kind:'papers'},
    {route:'about',title:'About',summary:'我是谁、怎么工作、能联系谁。',action:'打开 About',t:.94,side:-1,kind:'table'}
  ];
  infoDefs.forEach((def,i)=>{
    const rnd=mulberry32(777+i*53);
    const pos=leftPath.getPointAt(def.t),tan=leftPath.getTangentAt(def.t);
    const px=-tan.z,pz=tan.x;
    const x=pos.x+px*def.side*4.6,z=pos.z+pz*def.side*4.6;
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=Math.atan2(tan.x,tan.z);scene.add(group);
    const wire=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
    const formScale=1.4,form=new THREE.Group();form.scale.setScalar(formScale);group.add(form);
    const solid=(w,h,d,x,y,z)=>{const m=box(form,w,h,d,x,y,z,wire);m.castShadow=false;m.receiveShadow=false;return m;};
    if(def.kind==='papers'){
      for(let k=0;k<3;k++){const m=solid(.74,.05,.52,0,.46+k*.07,0);m.rotation.y=(k-1)*.09;}
    } else if(def.kind==='table'){
      solid(1.2,.08,.62,0,.72,0);
      for(const [lx,lz] of [[-.5,-.24],[.5,-.24],[-.5,.24],[.5,.24]])solid(.07,.7,.07,lx,.35,lz);
    } else {
      solid(.86,1.2,.07,0,.72,0);
      solid(.7,.08,.36,0,.05,0);
    }
    const hitBox=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),wire);
    hitBox.position.y=.8;hitBox.castShadow=false;form.add(hitBox);
    const descriptor={id:'info:'+def.route,kind:'info',route:def.route,title:def.title,summary:def.summary,action:def.action};
    const edgeLines=[];form.traverse(o=>{if(o.isLineSegments)edgeLines.push(o);});
    register(group,descriptor);
    infoObjects.push({group,x,z,descriptor,edgeLines});
  });

  // Grass slows the body down and keeps a pressed trace behind it.
  function onGrass(x,z){
    let best=1e9;
    for(const c of allPaths)for(let i=0;i<=60;i++){const p=c.getPointAt(i/60);const d=Math.hypot(x-p.x,z-p.z);if(d<best)best=d;}
    return best>=riverW*1.02;
  }
  const trample=[];
  const trampleMat=new THREE.MeshBasicMaterial({color:0xa8b794,transparent:true,opacity:.38,depthWrite:false});
  let trampleClock=0,trampleDir=0;
  // One quiet shared bench, away from the thresholds.
  const bench=new THREE.Group();bench.position.set(-5,0,9.5);
  box(bench,2.2,.13,.52,0,.59,0);
  box(bench,.13,.53,.45,-.85,.27,0);box(bench,.13,.53,.45,.85,.27,0);


  const body=new THREE.Group();body.rotation.order='YXZ';scene.add(body);
  const cubeMaterial=new THREE.MeshStandardMaterial({color:palette.cube,roughness:.93});
  // Six actual panels share ground-edge hinges; the lid is attached to the back.
  box(body,.82,.035,.82,0,.028,0,cubeMaterial);
  const face=(parent,x,y,z)=>{
    const panel=new THREE.Group();panel.position.set(x,y,z);parent.add(panel);
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(.82,.82,.025),cubeMaterial);
    mesh.position.y=.41;mesh.castShadow=true;mesh.receiveShadow=true;edges(mesh,.26);panel.add(mesh);return panel;
  };
  const frontFace=face(body,0,.045,.41),backFace=face(body,0,.045,-.41);
  const leftBase=new THREE.Group(),rightBase=new THREE.Group();
  leftBase.position.set(-.41,.045,0);rightBase.position.set(.41,.045,0);
  leftBase.rotation.y=rightBase.rotation.y=Math.PI/2;body.add(leftBase,rightBase);
  const leftFace=face(leftBase,0,0,0),rightFace=face(rightBase,0,0,0);
  const lidFace=face(backFace,0,.82,0);lidFace.rotation.x=Math.PI/2;
  function poseBody(amount){
    frontFace.rotation.x=amount*Math.PI/2;backFace.rotation.x=-amount*Math.PI/2;
    // A side panel has its local X along the world's Z direction.
    leftFace.rotation.x=-amount*Math.PI/2;rightFace.rotation.x=amount*Math.PI/2;
    lidFace.rotation.x=(1-amount)*Math.PI/2;
  }
  poseBody(0);
  // Rotate around the body's centre, while keeping the unfolding hinges at ground level.
  for(const child of body.children)child.position.y-=.43;
  register(body,{id:'cube',kind:'cube',title:'这是你',summary:'轻点一下，翻个跟头。也可以按 F。',action:'翻个跟头'});
  for(const g of gates){link({x:g.x,z:g.z});}
  for(const o of infoObjects){link({x:o.x,z:o.z});}
  // A folded paper boat appears under the cube while it rides the water.
  const boat=new THREE.Group();boat.visible=false;scene.add(boat);
  const boatMat=new THREE.MeshStandardMaterial({color:0xf7f4ea,roughness:.9,side:THREE.DoubleSide});
  const boatShape=new THREE.Shape([new THREE.Vector2(-.46,0),new THREE.Vector2(-.26,-.32),new THREE.Vector2(.26,-.32),new THREE.Vector2(.46,0),new THREE.Vector2(0,.4),new THREE.Vector2(-.46,0)]);
  const hull=new THREE.Mesh(new THREE.ShapeGeometry(boatShape),boatMat);hull.rotation.x=-Math.PI/2;hull.position.y=.03;boat.add(hull);
  edges(hull,.5);
  const sailShape=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(0,.46),new THREE.Vector2(.3,.02),new THREE.Vector2(0,0)]);
  const sail=new THREE.Mesh(new THREE.ShapeGeometry(sailShape),boatMat);sail.position.set(0,.05,.02);boat.add(sail);edges(sail,.5);
  const life=createCubeLife({THREE,scene,reducedMotion});
  const contact=new THREE.Mesh(new THREE.CircleGeometry(.61,32),new THREE.MeshBasicMaterial({color:0x716450,transparent:true,opacity:.105,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.013;scene.add(contact);
  // A dark pool at the edge of the territory. Stand at its rim and it takes you.
  const endPt=rightPath.getPointAt(.985);
  const PIT={x:endPt.x,z:endPt.z,r:2.3};
  const pit=new THREE.Group();scene.add(pit);
  const blobSeed=mulberry32(123);
  const blob2d=[];
  for(let i=0;i<=32;i++){const a=i/32*Math.PI*2;const rr=PIT.r*(0.72+(blobSeed()-.5)*0.42+Math.sin(a*2.7)*0.09);blob2d.push(new THREE.Vector2(PIT.x+Math.cos(a)*rr,-(PIT.z+Math.sin(a)*rr)));}
  const water=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(blob2d)),new THREE.MeshStandardMaterial({color:0xdfe9ea,roughness:.22,metalness:.12,transparent:true,opacity:.94}));
  water.rotation.x=-Math.PI/2;water.position.y=.016;pit.add(water);
  const rimPts=blob2d.map(v=>new THREE.Vector3(v.x,.02,-v.y));
  const rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(rimPts),new THREE.LineBasicMaterial({color:palette.edge,transparent:true,opacity:.75}));
  pit.add(rim);
  // A faint, offset reflection: the surface reads as a mirror, not a lake.
  const ghostCube=new THREE.Mesh(new THREE.BoxGeometry(.72,.72,.72),new THREE.MeshBasicMaterial({color:0x6d7a74,transparent:true,opacity:.13,depthWrite:false}));
  ghostCube.position.set(PIT.x-.55,.12,PIT.z+.45);ghostCube.rotation.y=.4;pit.add(ghostCube);
  register(pit,{id:'pit',kind:'pit',title:'一潭黑水',summary:'走到水上，感叹号之后掉进去。下面通向 Graybox。',action:'掉下去'});
  const gateMarkCanvas=document.createElement('canvas');gateMarkCanvas.width=128;gateMarkCanvas.height=128;
  const gateMarkCtx=gateMarkCanvas.getContext('2d');
  gateMarkCtx.fillStyle='#2f342e';gateMarkCtx.font='bold 96px -apple-system,PingFang SC,sans-serif';
  gateMarkCtx.textAlign='center';gateMarkCtx.textBaseline='middle';gateMarkCtx.fillText('→',64,70);
  const gateMarkTex=new THREE.CanvasTexture(gateMarkCanvas);
  const gateMarkSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:gateMarkTex,transparent:true,depthWrite:false}));
  gateMarkSprite.visible=false;gateMarkSprite.scale.set(.8,.8,1);scene.add(gateMarkSprite);
  const alertCanvas=document.createElement('canvas');alertCanvas.width=128;alertCanvas.height=128;
  const alertCtx=alertCanvas.getContext('2d');
  alertCtx.fillStyle='#2f342e';alertCtx.font='bold 112px -apple-system,PingFang SC,sans-serif';
  alertCtx.textAlign='center';alertCtx.textBaseline='middle';alertCtx.fillText('!',64,70);
  const alertTex=new THREE.CanvasTexture(alertCanvas);
  const pitAlertSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:alertTex,transparent:true,depthWrite:false}));
  pitAlertSprite.visible=false;pitAlertSprite.scale.set(.9,.9,1);scene.add(pitAlertSprite);
  let pitAlert=0,poolIntent=false,dwell=0;

  const c0=mainPath.getPointAt(0.72);const cube={x:c0.x,z:c0.z,vx:0,vz:0};
  let mode='walk',paused=false,disposed=false,inputX=0,inputZ=0,targetId=null,targetPoint=null,resting=false,travelPhase=0,cooldown=1.2,nearId=null,hoverId=null,filter='all';
  let hoveredObject=null,focusedObject=null,focusKey='',lastObjectAction=null,pendingRest=false;
  let stepClock=0,jumpY=0,jumpV=0,flipAngle=0,flipRemaining=0,frameId=0,last=0,width=1,height=1,yaw=0;
  let hasMoved=false,jumpCount=0,flipCount=0;
  let transition=null,transitionId=null,transitionTime=0,unfold=0,transitionYaw=0,pitSink=0,arrivedGate=null,arrivePulse=0,hairlineOpacity=.1;
  const targetCamera=new THREE.Vector3(cube.x,0,cube.z-3.1), look=new THREE.Vector3().copy(targetCamera);
  let currentSpan=13.3,zoom=1;
  const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
  const cameraOffset=new THREE.Vector3(9,18,24);
  const clockPoint=new THREE.Vector3();
  const cameraRight=new THREE.Vector3(),cameraForward=new THREE.Vector3();
  const projectScreen=(x,y,z)=>{clockPoint.set(x,y,z).project(camera);return{x:(clockPoint.x*.5+.5)*width,y:(-.5*clockPoint.y+.5)*height,visible:clockPoint.z>-1&&clockPoint.z<1&&Math.abs(clockPoint.x)<1.08&&Math.abs(clockPoint.y)<1.15};};
  const worldGate=id=>gates.find(g=>g.id===id);
  function resize(){const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);renderer.setSize(width,height,false);}
  window.addEventListener('resize',resize);resize();
  function setMode(next){if(next!=='overview'&&next!=='walk')return;mode=next;onModeChange(mode);}
  function clearMotion(){cube.vx=0;cube.vz=0;inputX=0;inputZ=0;targetId=null;targetPoint=null;pendingRest=false;}
  function resetTransition(){gateMarkSprite.visible=false;transition=null;transitionId=null;transitionTime=0;unfold=0;pitSink=0;pitAlert=0;poolIntent=false;if(pitAlertSprite)pitAlertSprite.visible=false;body.scale.set(1,1,1);body.rotation.y=0;poseBody(0);}
  function setPaused(value){paused=!!value;clearMotion();hoveredObject=null;focusKey='';onObjectFocus(null);if(paused&&transition&&transition!=='entered')resetTransition();if(!paused){resetTransition();cooldown=1.1;const g=nearestGate();if(g&&Math.hypot(cube.x-g.x,cube.z-g.z)<2){cube.x=g.x+g.normal.x*2.25;cube.z=g.z+g.normal.z*2.25;}}}
  function nearestGate(){let closest=null,best=Infinity;for(const g of gates){const d=Math.hypot(cube.x-g.x,cube.z-g.z);if(d<best){best=d;closest=g;}}return closest;}
  function wake(){pendingRest=false;if(resting){resting=false;jumpY=Math.max(jumpY,.67);jumpV=0;life.emit('wake',{x:cube.x,z:cube.z});}}
  function sit(){clearMotion();resting=true;jumpY=jumpV=flipRemaining=flipAngle=0;cube.x=bench.position.x;cube.z=bench.position.z;life.emit('rest',{x:cube.x,z:cube.z});setMode('overview');}
  function goTo(id){const g=worldGate(id);if(!g)return;if(arrivedGate===id){enterGate(id);return;}arrivedGate=null;onGateArrive(null);wake();resetTransition();paused=false;targetPoint=null;targetId=id;travelPhase=0;inputX=inputZ=0;cooldown=.1;hasMoved=true;setMode('walk');}
  function goToPoint(x,z){if(paused||!Number.isFinite(x)||!Number.isFinite(z))return;wake();targetId=null;targetPoint={x,z};inputX=inputZ=0;hasMoved=true;setMode('walk');}
  function focusProject(id){goTo(id);}
  function setInput(x,z){inputX=Number.isFinite(x)?x:0;inputZ=Number.isFinite(z)?z:0;if(inputX||inputZ){if(arrivedGate){arrivedGate=null;onGateArrive(null);}wake();hoveredObject=null;hoverId=null;onHover(null);targetId=null;targetPoint=null;hasMoved=true;if(mode==='overview')setMode('walk');}}
  function enterGate(id){const g=worldGate(id);if(!g)return;onSound('enter');arrivedGate=null;onGateArrive(null);wake();resetTransition();paused=true;clearMotion();jumpY=jumpV=flipRemaining=flipAngle=0;transition='impact';transitionId=id;transitionTime=0;transitionYaw=g.facing;}
  function jump(){if(paused||jumpY>.001)return;wake();onSound('jump');jumpV=4.7;jumpCount++;life.emit('jump',{x:cube.x,z:cube.z});hasMoved=true;}
  function flip(){if(paused||flipRemaining>0)return;wake();flipCount++;flipRemaining=Math.PI*2;if(jumpY<.01)jumpV=4.9;life.emit('roll',{x:cube.x,z:cube.z});hasMoved=true;}
  const objectPosition=new THREE.Vector3();
  function updateObjectFocus(){
    let descriptor=hoveredObject;
    if(!descriptor&&!paused&&!transition){let best=2.15;for(const {group,descriptor:candidate} of interactables.values()){if(!['artifact','bench','info'].includes(candidate.kind))continue;group.getWorldPosition(objectPosition);const d=Math.hypot(cube.x-objectPosition.x,cube.z-objectPosition.z);if(d<best){best=d;descriptor=candidate;}}}
    if(paused||transition)descriptor=null;
    focusedObject=descriptor;const key=(descriptor?.id||'')+':'+resting;
    if(key!==focusKey){focusKey=key;onObjectFocus(descriptor?.kind==='bench'&&resting?{...descriptor,title:'歇一会儿',summary:'移动、跳跃或翻转，即可继续探索。',action:'起身'}:descriptor);}
  }
  function enterPit(){if(paused||transition||resting)return;onSound('splash');pitAlert=0;poolIntent=false;pitAlertSprite.visible=false;paused=true;clearMotion();jumpY=jumpV=flipRemaining=flipAngle=0;transition='pit';transitionId='graybox';transitionTime=0;body.scale.set(1,1,1);}
  function activateObject(id){if(paused||transition)return;const entry=interactables.get(id);if(!entry)return;const object=entry.descriptor;lastObjectAction=id;
    if(object.kind==='artifact'){clearMotion();onInteract(object);}
    else if(object.kind==='bench'){if(resting)wake();else{goToPoint(bench.position.x,bench.position.z);pendingRest=true;}onInteract(object);}
    else if(object.kind==='cube'){flip();onInteract(object);}
    else if(object.kind==='wall'){setMode(mode==='overview'?'walk':'overview');onInteract(object);}
    else if(object.kind==='pit'){enterPit();onInteract(object);}
    else if(object.kind==='info'){entry.group.getWorldPosition(objectPosition);const d=Math.hypot(cube.x-objectPosition.x,cube.z-objectPosition.z);if(d>1.4){goToPoint(objectPosition.x,objectPosition.z);}else{clearMotion();onInteract(object);}}
    updateObjectFocus();
  }
  function activateFocused(){if(arrivedGate){enterGate(arrivedGate);return;}if(focusedObject)activateObject(focusedObject.id);else if(nearId)goTo(nearId);}
  function pick(event){const rect=canvas.getBoundingClientRect();mouse.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(mouse,camera);for(const hit of raycaster.intersectObjects(pickRoots,true)){if(!hit.object.isMesh)continue;let object=hit.object;while(object&&!object.userData.interaction)object=object.parent;if(object)return{descriptor:object.userData.interaction,point:hit.point};}return null;}
  function pointerMove(event){if(paused)return;const hit=pick(event);const descriptor=hit?.descriptor;const id=descriptor?.kind==='gate'?descriptor.projectId:null;if(descriptor?.kind==='gate')hoveredObject=null;else if(descriptor&&descriptor.kind!=='ground'&&descriptor.kind!=='grass')hoveredObject=descriptor;if(id!==hoverId){hoverId=id;onHover(id?worldGate(id).project:null);}canvas.style.cursor=descriptor?'pointer':'default';updateObjectFocus();}
  function pointerLeave(event){if(event?.relatedTarget&&isInteractionOverlay(event.relatedTarget))return;hoverId=null;hoveredObject=null;canvas.style.cursor='default';onHover(null);updateObjectFocus();}
  const flowers=[];
  const flowerColors=[0x7f916f,0xb46a7a,0xd1a24e,0x8f9ec4,0xc1745a];
  const flowerMats=flowerColors.map(c=>new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.9}));
  const paintMats=flowerColors.map(c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.2,depthWrite:false}));
  function plantFlower(point){
    if(flowers.length>400)return;
    const k=Math.floor(Math.random()*flowerColors.length);
    const g=new THREE.Group();g.position.set(point.x,.012,point.z);scene.add(g);
    const blot=new THREE.Mesh(new THREE.CircleGeometry(.38+Math.random()*.16,20),paintMats[k]);
    blot.rotation.x=-Math.PI/2;blot.position.y=-.003;g.add(blot);
    const size=.1+Math.random()*.06;
    for(let j=0;j<3;j++){const a=j/3*Math.PI*2+Math.random()*.3;const pts=[new THREE.Vector3(-Math.cos(a)*size,0,-Math.sin(a)*size),new THREE.Vector3(Math.cos(a)*size,0,Math.sin(a)*size)];g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),flowerMats[k]));}
    flowers.push(g);
    onSound('flower');
    onMark({x:point.x,z:point.z,name:visitor,time:Date.now(),screen:projectScreen(point.x,.3,point.z),color:k});
  }
  function pointerClick(event){if(paused)return;const hit=pick(event);if(!hit)return;const {descriptor,point}=hit;if(descriptor.kind==='gate'){if(arrivedGate===descriptor.projectId)enterGate(descriptor.projectId);else goTo(descriptor.projectId);}else if(descriptor.kind==='grass')plantFlower(point);else if(descriptor.kind==='ground')goToPoint(point.x,point.z);else activateObject(descriptor.id);}
  canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerleave',pointerLeave);canvas.addEventListener('click',pointerClick);
  canvas.addEventListener('dblclick',event=>{if(paused)return;const hit=pick(event);if(!hit)return;const {descriptor,point}=hit;if(descriptor.kind==='grass'||descriptor.kind==='ground'){goToPoint(point.x,point.z);}});
  // Wheel / trackpad zoom: the visitor can lean in on a body or a gate without changing mode.
  const zoomBy=amount=>{zoom=Math.max(.85,Math.min(1.45,zoom*amount));};
  const wheelZoom=event=>{event.preventDefault();zoomBy(Math.exp(event.deltaY*.0009));};
  canvas.addEventListener('wheel',wheelZoom,{passive:false});
  function tick(t){if(disposed)return;frameId=requestAnimationFrame(tick);const prevCubeX=cube.x,prevCubeZ=cube.z;const dt=Math.min(last?(t-last)/1000:1/60,.035);last=t;cooldown=Math.max(0,cooldown-dt);
    if(!paused){
      let desiredX=0,desiredZ=0;
      if(targetId){const g=worldGate(targetId);const offset=travelPhase===0?2.4:.05;const tx=g.x+g.normal.x*offset,tz=g.z+g.normal.z*offset;const distance=Math.hypot(tx-cube.x,tz-cube.z);if(distance<.4&&travelPhase===0)travelPhase=1;const speed=Math.min(6.6,Math.max(1.4,distance*3.4));if(distance>.01){desiredX=(tx-cube.x)/distance*speed;desiredZ=(tz-cube.z)/distance*speed;}}
      else if(targetPoint){const dx=targetPoint.x-cube.x,dz=targetPoint.z-cube.z,distance=Math.hypot(dx,dz);if(distance<.12){targetPoint=null;if(pendingRest)sit();}else{const speed=Math.min(5.6,distance*3);desiredX=dx/distance*speed;desiredZ=dz/distance*speed;}}
      else if(inputX||inputZ){camera.getWorldDirection(cameraForward);cameraForward.y=0;cameraForward.normalize();cameraRight.set(-cameraForward.z,0,cameraForward.x);const len=Math.max(1,Math.hypot(inputX,inputZ));desiredX=(cameraRight.x*inputX-cameraForward.x*inputZ)/len*5.6;desiredZ=(cameraRight.z*inputX-cameraForward.z*inputZ)/len*5.6;}
      if(onGrass(cube.x,cube.z)){desiredX*=.52;desiredZ*=.52;}
      if(!targetId&&!targetPoint&&!arrivedGate){const cur=riverAt(cube.x,cube.z);if(cur&&Math.hypot(cube.x-PIT.x,cube.z-PIT.z)>PIT.r+.5){desiredX+=cur.x*1.05;desiredZ+=cur.z*1.05;}}
      const deltaX=desiredX-cube.vx,deltaZ=desiredZ-cube.vz,deltaLength=Math.hypot(deltaX,deltaZ);const moving=desiredX||desiredZ;const step=(moving?13.5:18)*dt;if(deltaLength<=step){cube.vx=desiredX;cube.vz=desiredZ;}else{cube.vx+=deltaX/deltaLength*step;cube.vz+=deltaZ/deltaLength*step;}
      cube.x+=cube.vx*dt;cube.z+=cube.vz*dt;
      const g=nearestGate();const dist=g?Math.hypot(cube.x-g.x,cube.z-g.z):999;
      if(g&&dist<.96&&cooldown===0&&hasMoved&&arrivedGate!==g.id&&(inputX||inputZ||targetId)&&(!targetId||g.id===targetId)){cube.x=g.x+g.normal.x*.3;cube.z=g.z+g.normal.z*.3;clearMotion();cooldown=.6;jumpY=jumpV=flipRemaining=flipAngle=0;arrivedGate=g.id;arrivePulse=1;onSound('arrive');onGateArrive(g.id);}

      const wasAirborne=jumpY>.001;
      if(jumpY>0||jumpV>0){jumpV-=12.5*dt;jumpY=Math.max(0,jumpY+jumpV*dt);if(!jumpY)jumpV=0;}
      if(wasAirborne&&jumpY<.001)onSound('land');
      const grounded=jumpY<.001;
      if(grounded&&Math.hypot(cube.vx,cube.vz)>1.1){stepClock+=dt;const onRiver=!!riverAt(cube.x,cube.z);const gap=onRiver?.42:.34;if(stepClock>gap){stepClock=0;onSound(onGrass(cube.x,cube.z)?'step':'waterstep');}}
      if(flipRemaining>0){const change=Math.min(flipRemaining,dt*7);flipAngle+=change;flipRemaining-=change;if(flipRemaining===0)flipAngle=0;}
    }
    if(!paused&&!transition){
      const pitDist=Math.hypot(cube.x-PIT.x,cube.z-PIT.z);
      if(pitDist<PIT.r-.55){
        if(inputX||inputZ||targetId||targetPoint)poolIntent=true;
        if(poolIntent){clearMotion();hasMoved=true;pitAlert+=dt;}
      } else {poolIntent=false;pitAlert=0;}
      pitAlertSprite.visible=pitAlert>0;
      if(pitAlert>0){
        const pop=1+Math.sin(pitAlert*13)*.09;
        pitAlertSprite.position.set(cube.x,1.82+Math.sin(pitAlert*6)*.05,cube.z);
        pitAlertSprite.scale.set(.9*pop,.9*pop,1);
        if(pitAlert>.7)enterPit();
      }
    } else pitAlertSprite.visible=false;
    if(transition==='pit'){
      transitionTime+=dt;
      const fall=Math.min(1,transitionTime/.7);
      pitSink=-fall*fall*2.4;
      if(fall>=1){transition='entered';cube.x=PIT.x;cube.z=PIT.z+PIT.r+1.1;onEnter('graybox');}
    } else if(transition==='impact'||transition==='unfold'){
      transitionTime+=dt;
      const duration=reducedMotion?0:.32;
      if(transitionTime<.06&&!reducedMotion){
        const compression=Math.sin(transitionTime/.06*Math.PI);
        body.scale.set(1+compression*.07,1-compression*.14,1+compression*.07);
      }else{
        body.scale.set(1,1,1);transition='unfold';
        const progress=reducedMotion?1:Math.min(1,(transitionTime-.06)/.26);
        unfold=progress*progress*(3-2*progress);poseBody(unfold);
      }
      if(reducedMotion||transitionTime>=duration){
        unfold=1;poseBody(1);body.scale.set(1,1,1);transition='entered';
        const destination=transitionId;transitionId=null;
        onEnter(destination);
      }
    }
    const expression=life.update({dt,speed:Math.hypot(cube.vx,cube.vz),vx:cube.vx,vz:cube.vz,x:cube.x,z:cube.z,jumpY,grounded:jumpY<.001,paused:paused||pitAlert>0,transition,flipAngle});
    const speedNow=Math.hypot(cube.vx,cube.vz);
    if(!transition&&speedNow>.35){const targetYaw=Math.atan2(cube.vx,cube.vz);const turn=Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw));yaw+=turn*(reducedMotion?1:Math.min(1,dt*9));}
    const lift=jumpY+Math.max(0,expression.offsetY);
    if(onGrass(cube.x,cube.z)&&Math.hypot(cube.vx,cube.vz)>.7){trampleClock+=dt;if(trampleClock>.1){trampleClock=0;const m=new THREE.Mesh(new THREE.CircleGeometry(.16+Math.random()*.09,12),trampleMat);m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*3.1;m.position.set(cube.x,.008,cube.z);scene.add(m);trample.push(m);if(trample.length>420){const old=trample.shift();scene.remove(old);}}}
    const onWater=!!riverAt(cube.x,cube.z);
    boat.visible=onWater&&!transition&&jumpY<.01;
    if(boat.visible){boat.position.set(cube.x,.02+Math.sin(t*.002)*.01,cube.z);boat.rotation.y=yaw;boat.rotation.z=Math.sin(t*.0018)*.04;}
    body.position.set(cube.x,.43+jumpY+(resting?.67:0)+expression.offsetY+pitSink,cube.z);contact.position.set(cube.x,.014,cube.z);contact.material.opacity=resting?0:.11/(1+lift*1.7);contact.scale.setScalar(1-lift*.24);
    const lean=Math.min(.05,speedNow*.012);
    body.rotation.y=transition?transitionYaw:yaw+expression.rotationY;
    body.rotation.z=transition?0:expression.rotationZ;
    body.rotation.x=transition?0:(reducedMotion?0:lean)+flipAngle+expression.rotationX;
    if(!transition)body.scale.set(expression.scaleX,expression.scaleY,expression.scaleZ);
    if(mode==='overview'){targetCamera.set(pathCenter.x,0,pathCenter.z);}else{targetCamera.set(cube.x*.88,0,cube.z-3.2);}
    const lerp=reducedMotion?1:1-Math.exp(-dt*3.6);look.lerp(targetCamera,lerp);
    const aspect=width/height;const walkSpan=aspect<.85?14.5:12.4;const overviewSpan=Math.max(16,(pathBounds.maxX-pathBounds.minX)*0.55+10);
    const wantedSpan=(mode==='overview'?overviewSpan:walkSpan)*zoom;currentSpan+=(wantedSpan-currentSpan)*lerp;
    camera.left=-currentSpan*aspect;camera.right=currentSpan*aspect;camera.top=currentSpan;camera.bottom=-currentSpan;camera.position.copy(look).add(cameraOffset);camera.lookAt(look);camera.updateProjectionMatrix();
    if(arrivePulse>0)arrivePulse=Math.max(0,arrivePulse-dt*2.2);
    if(arrivedGate){
      const still=Math.abs(cube.x-prevCubeX)<.02&&Math.abs(cube.z-prevCubeZ)<.02;
      if(still){dwell+=dt;gateMarkSprite.visible=true;gateMarkSprite.position.set(cube.x,1.9+Math.sin(dwell*8)*.04,cube.z);if(dwell>.7){dwell=0;gateMarkSprite.visible=false;enterGate(arrivedGate);}}else{dwell=0;gateMarkSprite.visible=false;}
    }else{dwell=0;gateMarkSprite.visible=false;}
    for(const f of flowMarks){f.t+=dt*.05;if(f.t>1)f.t-=1;const p=f.curve.getPointAt(f.t),tn=f.curve.getTangentAt(f.t);const attr=f.mark.geometry.attributes.position;attr.setXYZ(0,p.x-tn.x*.34,.012,p.z-tn.z*.34);attr.setXYZ(1,p.x+tn.x*.34,.012,p.z+tn.z*.34);attr.needsUpdate=true;}
    if(arrivedGate){const ag=worldGate(arrivedGate);if(!ag||Math.hypot(cube.x-ag.x,cube.z-ag.z)>2.2){arrivedGate=null;onGateArrive(null);}}
    const near=nearestGate();const newNear=near&&Math.hypot(cube.x-near.x,cube.z-near.z)<4.5?near.id:null;if(newNear!==nearId){nearId=newNear;onNear(newNear?near.project:null);}
    for(const g of gates){const hot=g.id===nearId||g.id===hoverId||g.id===targetId;const matched=filter==='all'||!filter||g.project.stage===filter;
      g.threshold.material.opacity=hot?hairlineOpacity:.03;
      for(const e of g.edgeLines)e.material.color.setHex(hot?0xb4693f:g.tint);
      if(!matched)g.threshold.material.opacity=.012;}
    for(const info of infoObjects){const hot=focusedObject&&focusedObject.id===info.descriptor.id;
      for(const e of info.edgeLines)e.material.color.setHex(hot?0xb4693f:0x77766c);}
    updateObjectFocus();
    renderer.render(scene,camera);
    onFrame({labels:gates.map(g=>({id:g.id,...projectScreen(g.x,g.labelY,g.z)})),info:infoObjects.map(o=>({id:o.descriptor.id,...projectScreen(o.x,2.35,o.z)})),water:{id:'graybox',...projectScreen(PIT.x,2.4,PIT.z)},cube:projectScreen(cube.x,jumpY+1.5,cube.z)});
  }
  frameId=requestAnimationFrame(tick);
  return {
    setInput,jump,flip,goTo,goToPoint,enterGate,activateObject,activateFocused,focusProject,setMode,setPaused,setZoom:zoomBy,clearObjectHover:()=>pointerLeave(),
    setReducedMotion(value){reducedMotion=!!value;life.setReducedMotion(reducedMotion);},
    setFilter(value){filter=value||'all';},
    getState(){return{cube:{...cube},arrivedGate,flowers:flowers.length,onGrass:onGrass(cube.x,cube.z),trample:trample.length,pit:{x:PIT.x,z:PIT.z,r:PIT.r},yaw,zoom,pitAlert,mode,paused,targetId,targetPoint,resting,nearId,focusedObject:focusedObject?.id||null,lastObjectAction,life:life.getState(),jumpY,flipAngle,jumpCount,flipCount,transition,unfold,gates:gates.map(g=>({id:g.id,x:g.x,z:g.z})),interactables:[...interactables.values()].map(({group,descriptor})=>{group.getWorldPosition(objectPosition);return{...descriptor,x:objectPosition.x,y:objectPosition.y,z:objectPosition.z};}),camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z},ready:true};},
    restore(state){if(state?.cube&&Number.isFinite(state.cube.x)&&Number.isFinite(state.cube.z)){cube.x=state.cube.x;cube.z=state.cube.z;}if(state?.mode)setMode(state.mode);resting=!!state?.resting;life.reset();if(resting)life.emit('rest',{x:cube.x,z:cube.z});jumpY=jumpV=flipRemaining=flipAngle=0;setPaused(false);},
    getScreenPosition(id){const g=worldGate(id);return g?projectScreen(g.x,1.6,g.z+.3):null;},
    getPathScreenPosition(t){const p=rightPath.getPointAt(Math.max(0,Math.min(1,t)));return projectScreen(p.x,.2,p.z);},
    getObjectScreenPosition(id){const entry=interactables.get(id);if(!entry)return null;entry.group.getWorldPosition(objectPosition);const y=entry.descriptor.kind==='wall'?3.7:entry.descriptor.kind==='cube'?0:entry.descriptor.kind==='bench'?.61:.8;return projectScreen(objectPosition.x,objectPosition.y+y,objectPosition.z);},
    dispose(){disposed=true;cancelAnimationFrame(frameId);life.dispose();window.removeEventListener('resize',resize);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerleave',pointerLeave);canvas.removeEventListener('click',pointerClick);canvas.removeEventListener('wheel',wheelZoom);scene.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material){for(const m of Array.isArray(obj.material)?obj.material:[obj.material])m.dispose();}});renderer.dispose();}
  };
}
