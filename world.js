import * as THREE from './vendor/three.module.js';
import { createCubeLife } from './cube-life.js';

/** A small exhibition landscape. The host owns page navigation; this module owns the body. */
export function createWorld({canvas, projects = [], reducedMotion = false, onNear = () => {}, onEnter = () => {}, onHover = () => {}, onObjectFocus = () => {}, onInteract = () => {}, isInteractionOverlay = () => false, onModeChange = () => {}, onFrame = () => {}, onGateArrive = () => {}, onMark = () => {}, onSound = () => {}, visitor = ''}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(0xf1f1e9);
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f1e9);
  const camera = new THREE.OrthographicCamera(-20, 20, 14, -14, .1, 180);
  const objects = [], gateMeshes = [], gates = [];
  const pickRoots = [], interactables = new Map();
  function register(group, descriptor) {
    group.userData.interaction = descriptor;
    interactables.set(descriptor.id, {group, descriptor});
    pickRoots.push(group);
  }
  // A calm river that forks once: meta sits on the left branch, the works
  // on the right branch, and the water closes the right branch.
  const makeRiver=points=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],0,p[1])),false,'centripetal');
  const forkPt=new THREE.Vector3(0,0,0);
  // Reference course: it drops from the back-left, turns once, then winds across and out.
  const mainPath=makeRiver([[-13,-18],[-13,-11],[-12.6,-5],[-10,-1.6],[-4,.2],[3,-.8],[10,.8],[18,-.4],[27,.6],[37,-.4],[46,.4]]);
  const leftPath=makeRiver([[-10,-1.6],[-9.6,-3.2],[-8.8,-4.6]]);
  const allPaths=[mainPath,leftPath];
  const onBranch=(c,t,side)=>{const p=c.getPointAt(t),tan=c.getTangentAt(t),nx=-tan.z,nz=tan.x;return{x:p.x+nx*side*4.4,z:p.z+nz*side*4.4,angle:Math.atan2(tan.x,tan.z)};};
  const layoutRand=(()=>{let sd=9731;return()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};})();
  const turned=o=>({...o,angle:o.angle+(layoutRand()-.5)*1.15});
  const artifactLayout={
    createjunior:turned(onBranch(mainPath,.30,1)),
    'spatial-canvas':turned(onBranch(mainPath,.37,-1)),
    aicad:turned(onBranch(mainPath,.56,1)),
    sitescout:turned(onBranch(mainPath,.64,-1))
  };
  const pavilionAt={x:-8.6,z:-4.6};
  const infoLayout={
    cv:{x:pavilionAt.x-1.25,z:pavilionAt.z-.55,angle:0},
    spark:{x:pavilionAt.x+1.25,z:pavilionAt.z-.55,angle:0},
    about:{x:pavilionAt.x,z:pavilionAt.z+.85,angle:0}
  };
  const mulberry32=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const clearings=[...Object.values(artifactLayout).map(p=>({...p,r:4.4})),
    ...Object.values(infoLayout).map(p=>({...p,r:2.5})),{x:26,z:-3.5,r:4.2}];
  const pathCenter=new THREE.Vector3(-2,0,-1);
  const palette = {wall:0xeae7dd, edge:0x40443d, warm:0xba7856, cube:0xc98058, sage:0xa9b5a1, pale:0xdadbd0};
  const paleMaterial = new THREE.MeshBasicMaterial({color:0xe4e1d6});
  const darkMaterial = new THREE.MeshBasicMaterial({color:0x787f71});
  const rustMaterial = new THREE.MeshBasicMaterial({color:palette.warm});
  const lineMaterial = new THREE.LineBasicMaterial({color:palette.edge, transparent:true, opacity:.46});
  const highlightMaterial = new THREE.MeshBasicMaterial({color:0xc28660, transparent:true, opacity:.12, depthWrite:false});
  // An uncoated drawing-paper field, with local terrain studies.
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshBasicMaterial({color:0xf1f1e9}));
  grass.rotation.x=-Math.PI/2;grass.position.y=-.01;grass.receiveShadow=true;scene.add(grass);
  register(grass,{id:'grass',kind:'grass',title:'草地',summary:'点一下，种一朵花。',action:'种花'});
  // A white sheet the whole drawing sits on, with a hand-drawn outline.
  const sitePts=[];
  for(let i=0;i<=80;i++){const a=i/80*Math.PI*2;const wob=1+Math.sin(a*2+.7)*.07+Math.sin(a*5+2.1)*.045+Math.sin(a*8+.3)*.02;sitePts.push(new THREE.Vector2(Math.cos(a)*23*wob,Math.sin(a)*14*wob-1));}
  const sitePlate=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(sitePts)),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
  sitePlate.rotation.x=-Math.PI/2;sitePlate.position.y=.006;sitePlate.receiveShadow=true;scene.add(sitePlate);
  scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(sitePts.map(p=>new THREE.Vector3(p.x,.008,-p.y))),new THREE.LineBasicMaterial({color:0x9a9a8e,transparent:true,opacity:.65})));
  const pathGroup=new THREE.Group();scene.add(pathGroup);
  // River banks are continuous filled silhouettes, rather than equal-width roads.
  const riverMat=new THREE.MeshBasicMaterial({color:0xb9c6d1,side:THREE.DoubleSide});
  const bankMat=new THREE.MeshBasicMaterial({color:0xf6f6ee,side:THREE.DoubleSide});
  const flowMat=new THREE.LineBasicMaterial({color:0xf4faf6,transparent:true,opacity:.3});
  const flowMarks=[];
  const riverCourse=mainPath;
  function riverWidth(c,t){
    const base=.3;
    return base*(1+.045*Math.sin(t*Math.PI*2-.4));
  }
  function riverPoint(c,t,offset=0,y=.052){
    const u=c.closed?((t%1)+1)%1:THREE.MathUtils.clamp(t,0,1),p=c.getPointAt(u),v=c.getTangentAt(u);
    return new THREE.Vector3(p.x-v.z*offset,y,p.z+v.x*offset);
  }
  function riverShape(c,padding=0){
    const sides=[1,-1].map(side=>Array.from({length:241},(_,i)=>{
      const t=i/240,p=riverPoint(c,t,side*(riverWidth(c,t)+padding+.012*Math.sin(t*Math.PI*6+side*.8)));
      return new THREE.Vector2(p.x,-p.z);
    }));
    return new THREE.Shape([...sides[0],...sides[1].reverse()]);
  }
  // The thread is one thin hand-drawn ink line, with a faint second pass.
  const threadInk=new THREE.LineBasicMaterial({color:0x3c4138,transparent:true,opacity:.9});
  const threadFaint=new THREE.LineBasicMaterial({color:0x3c4138,transparent:true,opacity:.25});
  for(const c of allPaths){
    const jr=mulberry32(97+Math.round(c.getLength()));
    const a=[],b=[];
    for(let i=0;i<=300;i++){const t=i/300,p=c.getPointAt(t),j=()=>(jr()-.5)*.045;a.push(new THREE.Vector3(p.x+j(),.05,p.z+j()));b.push(new THREE.Vector3(p.x+.05+j(),.048,p.z-.03+j()));}
    pathGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(a),threadInk));
    pathGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(b),threadFaint));
  }
  // Reuse sampled bank segments for terrain masking and body queries. Avoid
  // constructing millions of curve vectors while drawing the extended field.
  const riverSamples=allPaths.map(curve=>({curve,points:Array.from({length:361},(_,i)=>curve.getPointAt(i/360))}));
  const bankCells=new Map(),segments=[];
  for(const sample of riverSamples)for(let i=0;i<360;i++){
    const a=sample.points[i],b=sample.points[i+1],dx=b.x-a.x,dz=b.z-a.z;
    const segment={x:a.x,z:a.z,dx,dz,inverse:1/(dx*dx+dz*dz||1),curve:sample.curve,t:i/360,width:riverWidth(sample.curve,(i+.5)/360)+.65};
    segments.push(segment);
    for(let x=Math.floor((Math.min(a.x,b.x)-segment.width)/4);x<=Math.floor((Math.max(a.x,b.x)+segment.width)/4);x++){
      for(let z=Math.floor((Math.min(a.z,b.z)-segment.width)/4);z<=Math.floor((Math.max(a.z,b.z)+segment.width)/4);z++){
        const key=x+':'+z;if(!bankCells.has(key))bankCells.set(key,[]);bankCells.get(key).push(segment);
      }
    }
  }
  function nearestOnRiver(x,z){
    let d2=Infinity,best=null,bestU=0;
    for(const s of segments){
      const u=THREE.MathUtils.clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inverse,0,1);
      const dd=(x-s.x-s.dx*u)**2+(z-s.z-s.dz*u)**2;
      if(dd<d2){d2=dd;best=s;bestU=u;}
    }
    return best?{d:Math.sqrt(d2),p:{x:best.x+best.dx*bestU,z:best.z+best.dz*bestU},curve:best.curve,t:best.t+bestU/360}:null;
  }
  function isClearing(x,z,padding=0){
    return clearings.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+padding);
  }
  function quietGround(x,z){
    if(isClearing(x,z))return false;
    const nearby=bankCells.get(Math.floor(x/4)+':'+Math.floor(z/4))||[];
    return !nearby.some(s=>{
      const u=THREE.MathUtils.clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inverse,0,1);
      return (x-s.x-s.dx*u)**2+(z-s.z-s.dz*u)**2<s.width*s.width;
    });
  }
  const linkMat=new THREE.LineDashedMaterial({color:0x9c9e8f,dashSize:.17,gapSize:.3,transparent:true,opacity:.48});
  function link(p){
    const near=nearestOnRiver(p.x,p.z);if(!near)return;
    const dx=p.x-near.p.x,dz=p.z-near.p.z,d=Math.hypot(dx,dz);
    const start=riverWidth(near.curve,near.t)+.5,end=Math.max(start,d-2.4);
    const pts=[start,end].map(v=>new THREE.Vector3(near.p.x+dx/d*v,.047,near.p.z+dz/d*v));
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),linkMat);line.computeLineDistances();scene.add(line);
  }
  // The whole field sits on a terrain: gaussian hills sampled into contour lines.
  const bumpRand=(()=>{let sd=4242;return()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};})();
  const bumps=[];
  for(let i=0;i<36;i++)bumps.push({x:(bumpRand()-.5)*134,z:(bumpRand()-.5)*108,r:7+bumpRand()*12,h:.6+bumpRand()*1.8});
  const hAt=(x,z)=>bumps.reduce((v,b)=>v+b.h*Math.exp(-((x-b.x)*(x-b.x)+(z-b.z)*(z-b.z))/(b.r*b.r)),0)+Math.sin(x*.17)*.1+Math.cos(z*.19)*.09;
  const levels=[];
  const contourPts=[];
  const step=1.25;
  for(let x=-46;x<46;x+=step)for(let z=-30;z<30;z+=step){
    const v=[hAt(x,z),hAt(x+step,z),hAt(x+step,z+step),hAt(x,z+step)];
    const corners=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
    for(const L of levels){
      const cross=[];
      for(let k=0;k<4;k++){const a=v[k],b=v[(k+1)%4];if((a<L)!==(b<L)){const t=(L-a)/(b-a);const p0=corners[k],p1=corners[(k+1)%4];cross.push([p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t]);}}
      if(cross.length&&!quietGround(x+step/2,z+step/2))continue;
      if(cross.length===2){contourPts.push(cross[0][0],.012,cross[0][1],cross[1][0],.012,cross[1][1]);}
      else if(cross.length===4){contourPts.push(cross[0][0],.012,cross[0][1],cross[1][0],.012,cross[1][1]);contourPts.push(cross[2][0],.012,cross[2][1],cross[3][0],.012,cross[3][1]);}
    }
  }
  const contourGeo=new THREE.BufferGeometry();contourGeo.setAttribute('position',new THREE.Float32BufferAttribute(contourPts,3));
  scene.add(new THREE.LineSegments(contourGeo,new THREE.LineBasicMaterial({color:0x9aa78c,transparent:true,opacity:.17})));

  // Terrain is told apart by patterns inside irregular hand-drawn areas.
  const patchMat=new THREE.LineBasicMaterial({color:0x8b9682,transparent:true,opacity:.4});
  function polyPath(cx,cz,rx,rz,seed,verts=11){
    const rnd=mulberry32(seed),pts=[];
    for(let i=0;i<verts;i++){const a=i/verts*Math.PI*2,k=.7+rnd()*.55;pts.push(new THREE.Vector3(cx+Math.cos(a)*rx*k,0,cz+Math.sin(a)*rz*k));}
    const curve=new THREE.CatmullRomCurve3(pts,true,'catmullrom',.5),out=[];
    for(let i=0;i<140;i++){const p=curve.getPointAt(i/140);out.push([p.x,p.z]);}
    return out;
  }
  function inPoly(x,z,poly){
    let c=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const xi=poly[i][0],zi=poly[i][1],xj=poly[j][0],zj=poly[j][1];
      if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c;
    }
    return c;
  }
  function patchPoly(poly,kind){
    let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
    for(const [x,z] of poly){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
    const pts=[];
    const ok=(x,z,xx,zz)=>inPoly(x,z,poly)&&inPoly(xx,zz,poly)&&quietGround(x,z)&&quietGround(xx,zz);
    if(kind==='hatch'||kind==='cross'){
      for(const ang of (kind==='cross'?[.72,-.72]:[.72])){
        const dx=Math.cos(ang),dz=Math.sin(ang),nx=-dz,nz=dx;
        for(let off=-34;off<=34;off+=.55){
          for(let s=-34;s<=34;s+=.22){
            const x=off*nx+s*dx,z=off*nz+s*dz,x2=x+dx*.22,z2=z+dz*.22;
            if(ok(x,z,x2,z2))pts.push(x,.017,z,x2,.017,z2);
          }
        }
      }
    } else if(kind==='dots'){
      for(let i=0;i<420;i++){
        const x=minX+Math.random()*(maxX-minX),z=minZ+Math.random()*(maxZ-minZ);
        if(!inPoly(x,z,poly)||!quietGround(x,z))continue;
        pts.push(x-.05,.017,z,x+.05,.017,z,x,.017,z-.05,x,.017,z+.05);
      }
    } else {
      for(let i=0;i<300;i++){
        const x=minX+Math.random()*(maxX-minX),z=minZ+Math.random()*(maxZ-minZ);
        if(!inPoly(x,z,poly)||!quietGround(x,z))continue;
        const a=Math.random()*Math.PI*1.7;
        pts.push(x,.017,z,x+Math.cos(a)*.15,.017,z+Math.sin(a)*.15);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    scene.add(new THREE.LineSegments(g,patchMat));
  }
  patchPoly(polyPath(-13,-11,13,9,11),'dots');
  patchPoly(polyPath(11,-10,15,10,12),'hatch');
  patchPoly(polyPath(28,9,11,8,13),'cross');
  patchPoly(polyPath(-25,7,9,7,14),'dashes');
  // Decks span the local normal of the stream, with their feet on dry land.
  const bridges=[];
  function bridge(curve,t){
    const p=curve.getPointAt(t),tan=curve.getTangentAt(t),span=riverWidth(curve,t)*2+1.6;
    const angle=Math.atan2(tan.x,tan.z)+Math.PI/2;
    const g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=angle;scene.add(g);
    const deckMat=new THREE.MeshBasicMaterial({color:0xece8d9});
    box(g,1.2,.16,span,0,.35,0,deckMat);
    for(const side of [-1,1]){
      box(g,.065,.065,span,side*.55,.98,0,darkMaterial,false);
      for(const z of [-span/2+.12,0,span/2-.12])box(g,.065,.62,.065,side*.55,.66,z,darkMaterial,false);
      box(g,1.34,.23,.42,0,.115,side*(span/2+.1),paleMaterial);
    }
    for(let z=-span/2+.2;z<span/2;z+=.38)pathLine(g,[[-.55,.436,z],[.55,.436,z]],0x9c9d8d,.45);
    const nearby=curve.getPointAt(Math.min(1,t+1.35/curve.getLength()));
    bridges.push({x:p.x,z:p.z,angle,span,deckY:.43,waterPoint:{x:nearby.x,z:nearby.z}});
  }
  function bridgeAt(x,z){
    return bridges.find(b=>{
      const dx=x-b.x,dz=z-b.z;
      const across=Math.cos(b.angle)*dx-Math.sin(b.angle)*dz;
      const along=Math.sin(b.angle)*dx+Math.cos(b.angle)*dz;
      return Math.abs(across)<.67&&Math.abs(along)<b.span/2+.35;
    });
  }
  function riverAt(x,z){
    if(bridgeAt(x,z))return null;
    const best=nearestOnRiver(x,z);
    if(!best||best.d>riverWidth(best.curve,best.t)*.92)return null;
    const tan=best.curve.getTangentAt(best.t);
    return {x:tan.x,z:tan.z};
  }

  function edges(mesh,opacity=.62){
    const source=new THREE.EdgesGeometry(mesh.geometry,22),p=source.attributes.position,pts=[];
    for(let i=0;i<p.count;i+=2){
      const a=new THREE.Vector3().fromBufferAttribute(p,i),b=new THREE.Vector3().fromBufferAttribute(p,i+1);
      const length=a.distanceTo(b),steps=Math.max(2,Math.ceil(length/.35));
      const point=t=>{
        const v=a.clone().lerp(b,t),wiggle=Math.sin(t*Math.PI)*Math.min(.009,length*.025);
        v.x+=Math.sin(i*2.7+t*11)*wiggle;v.y+=Math.sin(i*.9+t*9)*wiggle;v.z+=Math.cos(i*1.7+t*13)*wiggle;return v;
      };
      for(let j=0;j<steps;j++){const a=point(j/steps),b=point((j+1)/steps);pts.push(a.x,a.y,a.z,b.x,b.y,b.z);}
    }
    source.dispose();
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    const mat=lineMaterial.clone();mat.opacity=opacity;mesh.add(new THREE.LineSegments(geometry,mat));return mesh;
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
  const objectAnimations=[];
  const inkMat=new THREE.MeshBasicMaterial({color:0x41483e});
  const canvasMat=new THREE.MeshBasicMaterial({color:0xd0ded5,side:THREE.DoubleSide});
  const clayMat=new THREE.MeshBasicMaterial({color:0xead8cd});
  const creamMat=new THREE.MeshBasicMaterial({color:0xf8f5eb});
  function rod(parent,a,b,r,mat){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.86,dir.length(),10),mat);
    m.position.copy(start).add(end).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  // Collage uses paper faces, dark section cuts and oxidised connector details.
  const paperMat=new THREE.MeshBasicMaterial({color:0xfaf9f0,side:THREE.DoubleSide});
  const graphiteMat=new THREE.MeshBasicMaterial({color:0x30342f,side:THREE.DoubleSide});
  const oxideMat=new THREE.MeshBasicMaterial({color:0xa46549,side:THREE.DoubleSide});
  const stoneMat=new THREE.MeshBasicMaterial({color:0xc7cbc1,side:THREE.DoubleSide});
  const tracingMat=new THREE.MeshBasicMaterial({color:0xe2d6bc,side:THREE.DoubleSide,transparent:true,opacity:.56,depthWrite:false});
  function sheet(parent,points,material){
    const vertices=points.map(p=>new THREE.Vector3(...p));
    const triangles=THREE.ShapeUtils.triangulateShape(points.map(p=>new THREE.Vector2(p[0],p[1])),[]);
    const geometry=new THREE.BufferGeometry().setFromPoints(vertices);geometry.setIndex(triangles.flat());
    const mesh=new THREE.Mesh(geometry,material);parent.add(mesh);
    pathLine(parent,[...points,points[0]],0x42463d,.75);return mesh;
  }
  function draftLine(parent,points,color=0x65695e,opacity=.3){
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p))),new THREE.LineDashedMaterial({color,transparent:true,opacity,dashSize:.10,gapSize:.09}));
    line.computeLineDistances();parent.add(line);return line;
  }
  function dimension(parent,a,b){
    pathLine(parent,[a,b],0x806a51,.48);
    for(const p of [a,b])pathLine(parent,[[p[0]-.08,p[1],p[2]-.14],[p[0]+.08,p[1],p[2]+.14]],0x806a51,.6);
    for(const p of [a,b])draftLine(parent,[[p[0],p[1],p[2]-.55],[p[0],p[1],p[2]+.2]],0x77796c,.28);
  }
  function draftingBox(parent,w,h,d,x=0){
    for(const z of [-d/2,d/2])draftLine(parent,[[x-w/2,0,z],[x-w/2,h,z],[x+w/2,h,z],[x+w/2,0,z]],0x686d60,.32);
    for(const side of [-1,1])draftLine(parent,[[x+side*w/2,h,-d/2],[x+side*w/2,h,d/2]],0x686d60,.32);
  }
    const gateProjects=projects.filter(p=>p.gate!==false);
  gateProjects.forEach((project,index)=>{
    const layout=artifactLayout[project.id]||{x:-9+index*10,z:10,angle:0};
    const {x,z}=layout,normal={x:Math.sin(layout.angle),z:Math.cos(layout.angle)},facing=layout.angle;
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=facing;scene.add(group);
    const formScale=1.14,form=new THREE.Group();form.scale.setScalar(formScale);group.add(form);
    // The original hand-drawn gate: one loose arch line per work.
    const tint=0x3c4138;
    const seed=mulberry32(37+index*131);
    let gh=2.55+seed()*.95,gw=2.0+seed()*.75,depth=.5;
    const shoulder=.64+seed()*.08,tiltZ=(seed()-.5)*.1,tiltX=(seed()-.5)*.05;
    const ink=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.92});
    const ghost=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.26});
    const art=new THREE.Group();art.rotation.z=tiltZ;art.rotation.x=tiltX;form.add(art);
    const outline=[];const jitter=.035;
    for(let i=0;i<=7;i++){const t=i/7;outline.push(new THREE.Vector3(-gw/2+(seed()-.5)*jitter,gh*shoulder*t,.5));}
    for(let i=1;i<=18;i++){const t=-1+2*i/18;outline.push(new THREE.Vector3(t*gw/2+(seed()-.5)*jitter,gh*shoulder+Math.sqrt(Math.max(0,1-t*t))*(gh-gh*shoulder),.5));}
    for(let i=1;i<=7;i++){const t=1-i/7;outline.push(new THREE.Vector3(gw/2+(seed()-.5)*jitter,gh*shoulder*t,.5));}
    const curve=new THREE.CatmullRomCurve3(outline,false,'catmullrom',.3);
    art.add(new THREE.Mesh(new THREE.TubeGeometry(curve,170,.02,5,false),ink));
    art.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline.map(v=>new THREE.Vector3(v.x+.03,v.y+.02,v.z)),false,'catmullrom',.3),120,.012,4,false),ghost));
    const baseLine=new THREE.Mesh(new THREE.PlaneGeometry(gw+.34,.035),ghost);baseLine.rotation.x=-Math.PI/2;baseLine.position.set(0,.014,.5);form.add(baseLine);
    // A small site plan on the ground inside the circle, like the reference's plots.
    const ps=mulberry32(500+index*71);
    const plan=new THREE.Group();plan.rotation.x=-Math.PI/2;plan.rotation.z=(ps()-.5)*.5;plan.position.y=.028;form.add(plan);
    const plotW=gw*1.05,plotH=gw*.8,plotPts=[];
    for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,j=()=>(ps()-.5)*.05;plotPts.push([Math.cos(a)*plotW/2+j(),Math.sin(a)*plotH/2+j(),0]);}
    pathLine(plan,[...plotPts,plotPts[0]],0x3c4138,.5);
    for(let k=0;k<2;k++){
      const bw=.3+ps()*.34,bh=.22+ps()*.26,bx=(-.28+k*.52)*plotW,by=(ps()-.5)*plotH*.45;
      pathLine(plan,[[bx,by+bh/2,0],[bx+bw,by+bh/2,0],[bx+bw,by-bh/2,0],[bx,by-bh/2,0],[bx,by+bh/2,0]],0x3c4138,.62);
      pathLine(plan,[[bx+bw*.55,by+bh/2,0],[bx+bw*.55,by-bh/2,0]],0x3c4138,.35);
    }
    for(let k=0;k<7;k++){const hx0=-plotW*.46+k*.075,hy0=-plotH*.42;pathLine(plan,[[hx0,hy0,0],[hx0+.07,hy0+.18,0]],0x3c4138,.3);}
    for(let k=0;k<3;k++){const tx=(ps()-.5)*plotW*.75,ty=(ps()-.5)*plotH*.7,r=.05+ps()*.04,c=[];for(let i=0;i<=14;i++){const a=i/14*Math.PI*2;c.push([tx+Math.cos(a)*r,ty+Math.sin(a)*r,0]);}pathLine(plan,c,0x3c4138,.45);}

    // A few contour arcs lap around the circle, like a map.
    const car=mulberry32(1200+index*53);
    for(const [scale,alpha] of [[1.5,.45],[1.85,.3]]){
      const arcPts=[];
      for(let i=0;i<=44;i++){const a=Math.PI*.12+i/44*Math.PI*1.3,j=()=>(car()-.5)*.12;arcPts.push(new THREE.Vector3(Math.cos(a)*gw*.92*scale*1.25+j(),.018,Math.sin(a)*gw*.92*scale*.86+j()));}
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts),new THREE.LineBasicMaterial({color:0x9aa78c,transparent:true,opacity:alpha})));
    }
    // Every gate sits in its own drawn circle.
    const cr=mulberry32(900+index*37);
    const ringPts=[];
    for(let i=0;i<=56;i++){const a=i/56*Math.PI*2;const r=gw*.92, j=()=>(cr()-.5)*.09;ringPts.push(new THREE.Vector3(Math.cos(a)*r*1.25+j(),.021,Math.sin(a)*r*.86+j()));}
    const ringCurve=new THREE.CatmullRomCurve3(ringPts,true,'catmullrom',.5);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(ringCurve,140,.02,5,true),new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.8})));

    // A subtle ground shadow seats each specimen without a common icon tile.
    const contact=new THREE.Mesh(new THREE.CircleGeometry(gw*.59,48),new THREE.MeshBasicMaterial({color:0x6d705e,transparent:true,opacity:.025,depthWrite:false}));
    contact.rotation.x=-Math.PI/2;contact.position.y=.019;contact.scale.y=.66;group.add(contact);
    const wire=new THREE.MeshBasicMaterial({visible:false});
    const hit=new THREE.Mesh(new THREE.BoxGeometry(gw*formScale,gh*formScale,depth*formScale),wire);hit.position.y=gh*formScale/2;group.add(hit);
    const descriptor={id:project.id,kind:'gate',projectId:project.id};
    group.userData.interaction=descriptor;pickRoots.push(group);gateMeshes.push(hit);
    const threshold=new THREE.Mesh(new THREE.PlaneGeometry(gw*formScale,depth*formScale),highlightMaterial.clone());
    threshold.rotation.x=-Math.PI/2;threshold.position.y=.018;threshold.visible=false;group.add(threshold);
    const edgeLines=[];form.traverse(o=>{if(o.isLineSegments)edgeLines.push(o);});
    gates.push({id:project.id,project,facing,x,z,normal,group,form,threshold,hit,labelY:gh,labelZ:depth*formScale/2+1,tint:0x686f5d,edgeLines,approach:depth*formScale/2+1.2});
  });
  // Secondary objects occupy smaller, separate clearings.
  const infoObjects=[];
  const infoDefs=[
    {route:'cv',title:'CV',summary:'履历与联系方式，直接阅读和下载。',action:'打开 CV',kind:'board'},
    {route:'spark',title:'Spark',summary:'独立短文与方法笔记。',action:'打开 Spark',kind:'papers'},
    {route:'about',title:'About',summary:'我是谁、怎么工作、能联系谁。',action:'打开 About',kind:'table'}
  ];
  // About, CV and Spark share a small quiet zone: a drawn loop, a sandpit and a slide.
  const zone=new THREE.Group();zone.position.set(pavilionAt.x,0,pavilionAt.z);scene.add(zone);
  const zr=mulberry32(551);
  const ringPts=[];
  for(let i=0;i<=72;i++){const a=i/72*Math.PI*2;const r=4.5+Math.sin(a*3+.4)*.3+(zr()-.5)*.14;ringPts.push(new THREE.Vector3(Math.cos(a)*r*1.02,.022,Math.sin(a)*r*.8));}
  zone.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPts,true,'catmullrom',.5),160,.022,5,true),new THREE.MeshBasicMaterial({color:0xa96944,transparent:true,opacity:.9})));
  // sandpit with stippled sand
  const sandPts=[];
  for(let i=0;i<=44;i++){const a=i/44*Math.PI*2;const r=3.5+Math.sin(a*2.3+.7)*.3+(zr()-.5)*.14;sandPts.push(new THREE.Vector2(Math.cos(a)*r*1.15,Math.sin(a)*r*.85));}
  const sand=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(sandPts)),new THREE.MeshBasicMaterial({color:0xe9e0c6}));
  sand.rotation.x=-Math.PI/2;sand.position.set(0,.028,.4);zone.add(sand);
  const sandDots=[];
  for(let i=0;i<320;i++){const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*3.2;const x=Math.cos(a)*r*1.1,z=Math.sin(a)*r*.8+.2;sandDots.push(x-.05,.034,z,x+.05,.034,z,x,.034,z-.05,x,.034,z+.05);}
  const sd=new THREE.BufferGeometry();sd.setAttribute('position',new THREE.Float32BufferAttribute(sandDots,3));
  zone.add(new THREE.LineSegments(sd,new THREE.LineBasicMaterial({color:0xa08d6a,transparent:true,opacity:.5})));
  infoDefs.forEach(def=>{
    const {x,z}=infoLayout[def.route];
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=-.2;scene.add(group);
    const formScale=1.4,form=new THREE.Group();form.scale.setScalar(formScale);group.add(form);
    // Each quiet entry is a small clickable tag: a card on a post.
    box(form,.92,.64,.05,0,.62,0,creamMat);
    box(form,.05,.34,.05,0,.2,0,graphiteMat);
    box(form,.46,.05,.02,0,.62,.04,oxideMat);
    const hitBox=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),new THREE.MeshBasicMaterial({visible:false}));
    hitBox.position.y=.8;hitBox.castShadow=false;form.add(hitBox);
    const descriptor={id:'info:'+def.route,kind:'info',route:def.route,title:def.title,summary:def.summary,action:def.action};
    const edgeLines=[];form.traverse(o=>{if(o.isLineSegments)edgeLines.push(o);});
    register(group,descriptor);
    infoObjects.push({group,x,z,descriptor,edgeLines});
  });

  // Grass slows the body down and keeps a pressed trace behind it.
  function onGrass(x,z){return !bridgeAt(x,z)&&!riverAt(x,z);}
  const trample=[];
  const trampleMat=new THREE.MeshBasicMaterial({color:0x8c917e,transparent:true,opacity:.14,depthWrite:false});
  let trampleClock=0,trampleDir=0;
  // One quiet shared bench, away from the thresholds.
  const bench=new THREE.Group();bench.position.set(-5,0,9.5);
  box(bench,2.2,.13,.52,0,.59,0);
  box(bench,.13,.53,.45,-.85,.27,0);box(bench,.13,.53,.45,.85,.27,0);


  const body=new THREE.Group();body.rotation.order='YXZ';scene.add(body);
  const cubeMaterial=new THREE.MeshBasicMaterial({color:palette.cube});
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
  const boatMat=new THREE.MeshBasicMaterial({color:0xf7f4ea,side:THREE.DoubleSide});
  const boatShape=new THREE.Shape([new THREE.Vector2(-.46,0),new THREE.Vector2(-.26,-.32),new THREE.Vector2(.26,-.32),new THREE.Vector2(.46,0),new THREE.Vector2(0,.4),new THREE.Vector2(-.46,0)]);
  const hull=new THREE.Mesh(new THREE.ShapeGeometry(boatShape),boatMat);hull.rotation.x=-Math.PI/2;hull.position.y=.03;boat.add(hull);
  edges(hull,.5);
  const sailShape=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(0,.46),new THREE.Vector2(.3,.02),new THREE.Vector2(0,0)]);
  const sail=new THREE.Mesh(new THREE.ShapeGeometry(sailShape),boatMat);sail.position.set(0,.05,.02);boat.add(sail);edges(sail,.5);
  const life=createCubeLife({THREE,scene,reducedMotion});
  const contact=new THREE.Mesh(new THREE.CircleGeometry(.61,32),new THREE.MeshBasicMaterial({color:0x716450,transparent:true,opacity:.105,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.013;scene.add(contact);
  // A dark pool at the edge of the territory. Stand at its rim and it takes you.
  const PIT={x:16,z:12,r:1.7};
  const pit=new THREE.Group();scene.add(pit);
  const poolPts=[];
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2,r=PIT.r*(1+.09*Math.sin(a*3+.5)+.06*Math.sin(a*2));
    poolPts.push(new THREE.Vector3(PIT.x+Math.cos(a)*r,0,PIT.z+Math.sin(a)*r*.84));
  }
  const poolCurve=new THREE.CatmullRomCurve3(poolPts,true,'centripetal');
  const blob2d=poolCurve.getPoints(120).map(p=>new THREE.Vector2(p.x,-p.z));
  const water=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(blob2d)),new THREE.MeshBasicMaterial({color:0xdfe9ea}));
  water.rotation.x=-Math.PI/2;water.position.y=.062;pit.add(water);
  const rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(blob2d.map(v=>new THREE.Vector3(v.x,.068,-v.y))),new THREE.LineBasicMaterial({color:0x8d9a98,transparent:true,opacity:.7}));pit.add(rim);
  const reflection=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.2),new THREE.MeshBasicMaterial({color:0xc8d4c1,transparent:true,opacity:.24,depthWrite:false}));
  reflection.rotation.set(-Math.PI/2,0,.3);reflection.position.set(PIT.x-.2,.07,PIT.z+.2);pit.add(reflection);
  const poolRipples=[];
  for(let i=0;i<3;i++){
    const m=new THREE.Mesh(new THREE.RingGeometry(.96,1,64),new THREE.MeshBasicMaterial({color:0xd8e1cd,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide}));
    m.rotation.x=-Math.PI/2;m.position.set(PIT.x,.074,PIT.z);pit.add(m);poolRipples.push(m);
  }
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

  const c0=mainPath.getPointAt(.49);const cube={x:c0.x,z:c0.z,vx:0,vz:0};
  let mode='overview',paused=false,disposed=false,inputX=0,inputZ=0,targetId=null,targetPoint=null,resting=false,travelPhase=0,cooldown=1.2,nearId=null,hoverId=null,filter='all';
  let hoveredObject=null,focusedObject=null,focusKey='',lastObjectAction=null,pendingRest=false;
  let stepClock=0,jumpY=0,jumpV=0,flipAngle=0,flipRemaining=0,frameId=0,last=0,width=1,height=1,yaw=0;
  let hasMoved=false,jumpCount=0,flipCount=0;
  let transition=null,transitionId=null,transitionTime=0,unfold=0,transitionYaw=0,pitSink=0,arrivedGate=null,arrivePulse=0,hairlineOpacity=.1;
  const targetCamera=pathCenter.clone(), look=new THREE.Vector3().copy(targetCamera);
  let currentSpan=17.2,zoom=1;
  const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
  const cameraOffset=new THREE.Vector3(6,24,30);
  const clockPoint=new THREE.Vector3();
  const cameraRight=new THREE.Vector3(),cameraForward=new THREE.Vector3();
  const projectScreen=(x,y,z)=>{clockPoint.set(x,y,z).project(camera);return{x:(clockPoint.x*.5+.5)*width,y:(-.5*clockPoint.y+.5)*height,visible:clockPoint.z>-1&&clockPoint.z<1&&Math.abs(clockPoint.x)<1.08&&Math.abs(clockPoint.y)<1.15};};
  const labelPosition=(x,y,z)=>{const p=projectScreen(x,y,z);p.y-=10;return p;};
  const worldGate=id=>gates.find(g=>g.id===id);
  function resize(){const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);renderer.setSize(width,height,false);}
  window.addEventListener('resize',resize);resize();
  function setMode(next){if(next!=='overview'&&next!=='walk')return;mode=next;onModeChange(mode);}
  function clearMotion(){cube.vx=0;cube.vz=0;inputX=0;inputZ=0;targetId=null;targetPoint=null;pendingRest=false;}
  function resetTransition(){gateMarkSprite.visible=false;transition=null;transitionId=null;transitionTime=0;unfold=0;pitSink=0;pitAlert=0;poolIntent=false;if(pitAlertSprite)pitAlertSprite.visible=false;body.scale.set(1,1,1);body.rotation.y=0;poseBody(0);}
  function setPaused(value){paused=!!value;clearMotion();hoveredObject=null;focusKey='';onObjectFocus(null);if(paused&&transition&&transition!=='entered')resetTransition();if(!paused){resetTransition();cooldown=1.1;const g=nearestGate();if(g&&Math.hypot(cube.x-g.x,cube.z-g.z)<g.approach+.7){cube.x=g.x+g.normal.x*(g.approach+.9);cube.z=g.z+g.normal.z*(g.approach+.9);}}}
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
  function pointerClick(event){if(paused)return;const hit=pick(event);if(!hit)return;const {descriptor,point}=hit;if(descriptor.kind==='gate'){onSound('enter');onEnter(descriptor.projectId);}else if(descriptor.kind==='grass')plantFlower(point);else if(descriptor.kind==='ground')goToPoint(point.x,point.z);else activateObject(descriptor.id);}
  canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerleave',pointerLeave);canvas.addEventListener('click',pointerClick);
  canvas.addEventListener('dblclick',event=>{if(paused)return;const hit=pick(event);if(!hit)return;const {descriptor,point}=hit;if(descriptor.kind==='grass'||descriptor.kind==='ground'){goToPoint(point.x,point.z);}});
  // Wheel / trackpad zoom: the visitor can lean in on a body or a gate without changing mode.
  const ZOOM_LIMITS={min:.72,max:1.28};
  const zoomBy=amount=>{if(!Number.isFinite(amount)||amount<=0)return;zoom=THREE.MathUtils.clamp(zoom*amount,ZOOM_LIMITS.min,ZOOM_LIMITS.max);};
  const wheelZoom=event=>{event.preventDefault();zoomBy(Math.exp(THREE.MathUtils.clamp(event.deltaY,-120,120)*(event.ctrlKey?.006:.0018)));};
  const wheelSurface=canvas.closest('#home')||canvas;
  wheelSurface.addEventListener('wheel',wheelZoom,{passive:false});
  let gestureScale=1;
  const gestureStart=event=>{event.preventDefault();gestureScale=1;};
  const gestureChange=event=>{event.preventDefault();if(Number.isFinite(event.scale)&&event.scale>0){zoomBy(gestureScale/event.scale);gestureScale=event.scale;}};
  const gestureEnd=()=>{gestureScale=1;};
  wheelSurface.addEventListener('gesturestart',gestureStart,{passive:false});
  wheelSurface.addEventListener('gesturechange',gestureChange,{passive:false});
  wheelSurface.addEventListener('gestureend',gestureEnd);
  function tick(t){if(disposed)return;frameId=requestAnimationFrame(tick);const prevCubeX=cube.x,prevCubeZ=cube.z;const dt=Math.min(last?(t-last)/1000:1/60,.035);last=t;cooldown=Math.max(0,cooldown-dt);
    if(!paused){
      let desiredX=0,desiredZ=0;
      if(targetId){const g=worldGate(targetId);const offset=g.approach+(travelPhase===0?.6:0);const tx=g.x+g.normal.x*offset,tz=g.z+g.normal.z*offset;const distance=Math.hypot(tx-cube.x,tz-cube.z);if(distance<.4&&travelPhase===0)travelPhase=1;const speed=Math.min(6.6,Math.max(1.4,distance*3.4));if(distance>.01){desiredX=(tx-cube.x)/distance*speed;desiredZ=(tz-cube.z)/distance*speed;}}
      else if(targetPoint){const dx=targetPoint.x-cube.x,dz=targetPoint.z-cube.z,distance=Math.hypot(dx,dz);if(distance<.12){targetPoint=null;if(pendingRest)sit();}else{const speed=Math.min(5.6,distance*3);desiredX=dx/distance*speed;desiredZ=dz/distance*speed;}}
      else if(inputX||inputZ){camera.getWorldDirection(cameraForward);cameraForward.y=0;cameraForward.normalize();cameraRight.set(-cameraForward.z,0,cameraForward.x);const len=Math.max(1,Math.hypot(inputX,inputZ));desiredX=(cameraRight.x*inputX-cameraForward.x*inputZ)/len*5.6;desiredZ=(cameraRight.z*inputX-cameraForward.z*inputZ)/len*5.6;}
      if(onGrass(cube.x,cube.z)){desiredX*=.52;desiredZ*=.52;}
      if(!targetId&&!targetPoint&&!arrivedGate){const cur=riverAt(cube.x,cube.z);if(cur&&Math.hypot(cube.x-PIT.x,cube.z-PIT.z)>PIT.r+.5){desiredX+=cur.x*1.05;desiredZ+=cur.z*1.05;}}
      const deltaX=desiredX-cube.vx,deltaZ=desiredZ-cube.vz,deltaLength=Math.hypot(deltaX,deltaZ);const moving=desiredX||desiredZ;const step=(moving?13.5:18)*dt;if(deltaLength<=step){cube.vx=desiredX;cube.vz=desiredZ;}else{cube.vx+=deltaX/deltaLength*step;cube.vz+=deltaZ/deltaLength*step;}
      cube.x+=cube.vx*dt;cube.z+=cube.vz*dt;
      const g=nearestGate();const dist=g?Math.hypot(cube.x-(g.x+g.normal.x*g.approach),cube.z-(g.z+g.normal.z*g.approach)):999;
      if(g&&dist<.96&&cooldown===0&&hasMoved&&arrivedGate!==g.id&&(inputX||inputZ||targetId)&&(!targetId||g.id===targetId)){cube.x=g.x+g.normal.x*g.approach;cube.z=g.z+g.normal.z*g.approach;clearMotion();cooldown=.6;jumpY=jumpV=flipRemaining=flipAngle=0;arrivedGate=g.id;arrivePulse=1;onSound('arrive');onGateArrive(g.id);}

      const wasAirborne=jumpY>.001;
      if(jumpY>0||jumpV>0){jumpV-=12.5*dt;jumpY=Math.max(0,jumpY+jumpV*dt);if(!jumpY)jumpV=0;}
      if(wasAirborne&&jumpY<.001)onSound('land');
      const grounded=jumpY<.001;
      if(grounded&&Math.hypot(cube.vx,cube.vz)>1.1){stepClock+=dt;const onRiver=!!riverAt(cube.x,cube.z);const gap=onRiver?.42:.34;if(stepClock>gap){stepClock=0;onSound(riverAt(cube.x,cube.z)?'waterstep':'step');}}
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
    const deckHeight=bridgeAt(cube.x,cube.z)?.deckY||0;
    boat.visible=onWater&&!transition&&jumpY<.01;
    if(boat.visible){boat.position.set(cube.x,.02+Math.sin(t*.002)*.01,cube.z);boat.rotation.y=yaw;boat.rotation.z=Math.sin(t*.0018)*.04;}
    body.position.set(cube.x,.43+deckHeight+jumpY+(resting?.67:0)+expression.offsetY+pitSink,cube.z);contact.position.set(cube.x,deckHeight+.046,cube.z);contact.material.opacity=resting?0:.11/(1+lift*1.7);contact.scale.setScalar(1-lift*.24);
    const lean=Math.min(.05,speedNow*.012);
    body.rotation.y=transition?transitionYaw:yaw+expression.rotationY;
    body.rotation.z=transition?0:expression.rotationZ;
    body.rotation.x=transition?0:(reducedMotion?0:lean)+flipAngle+expression.rotationX;
    if(!transition)body.scale.set(expression.scaleX,expression.scaleY,expression.scaleZ);
    if(mode==='overview'){targetCamera.set(pathCenter.x,0,pathCenter.z);}else{targetCamera.set(cube.x*.88,0,cube.z-3.2);}
    const lerp=reducedMotion?1:1-Math.exp(-dt*3.6);look.lerp(targetCamera,lerp);
    const aspect=width/height;const walkSpan=aspect<.85?13:10.8;const overviewSpan=Math.max(14.8,(width<900?24:width<1200?29:33)/aspect);
    const wantedSpan=THREE.MathUtils.clamp((mode==='overview'?overviewSpan:walkSpan)*zoom,9,Math.max(24,47/aspect));currentSpan+=(wantedSpan-currentSpan)*lerp;
    camera.left=-currentSpan*aspect;camera.right=currentSpan*aspect;camera.top=currentSpan;camera.bottom=-currentSpan;camera.position.copy(look).add(cameraOffset);camera.lookAt(look);camera.updateProjectionMatrix();
    if(arrivePulse>0)arrivePulse=Math.max(0,arrivePulse-dt*2.2);
    if(arrivedGate){
      const still=Math.abs(cube.x-prevCubeX)<.02&&Math.abs(cube.z-prevCubeZ)<.02;
      if(still){dwell+=dt;gateMarkSprite.visible=true;gateMarkSprite.position.set(cube.x,1.9+Math.sin(dwell*8)*.04,cube.z);if(dwell>.7){dwell=0;gateMarkSprite.visible=false;enterGate(arrivedGate);}}else{dwell=0;gateMarkSprite.visible=false;}
    }else{dwell=0;gateMarkSprite.visible=false;}
    for(const f of flowMarks){
      if(!reducedMotion)f.t=(f.t+dt*.5/f.curve.getLength())%1;
      const attr=f.mark.geometry.attributes.position;
      for(let i=0;i<8;i++){
        const u=THREE.MathUtils.clamp(f.t+(i/7-.5)*f.length/f.curve.getLength(),0,1);
        const p=riverPoint(f.curve,u,riverWidth(f.curve,u)*f.lane);
        attr.setXYZ(i,p.x,p.y,p.z);
      }
      attr.needsUpdate=true;f.mark.geometry.computeBoundingSphere();
    }
    for(let i=0;i<poolRipples.length;i++){
      const phase=reducedMotion?(i+.5)/3:(t*.00012+i/3)%1;
      poolRipples[i].scale.setScalar(.5+phase*1.75);
      poolRipples[i].material.opacity=Math.sin(phase*Math.PI)*.14;
    }
    for(const a of objectAnimations)a.update(reducedMotion?0:t*.001,a.id===hoverId||a.id===nearId);
    if(arrivedGate){const ag=worldGate(arrivedGate);if(!ag||Math.hypot(cube.x-ag.x,cube.z-ag.z)>ag.approach+1){arrivedGate=null;onGateArrive(null);}}
    const near=nearestGate();const newNear=near&&Math.hypot(cube.x-near.x,cube.z-near.z)<4.5?near.id:null;if(newNear!==nearId){nearId=newNear;onNear(newNear?near.project:null);}
    for(const g of gates){const hot=g.id===nearId||g.id===hoverId||g.id===targetId;const matched=filter==='all'||!filter||g.project.stage===filter;
      g.threshold.material.opacity=hot?hairlineOpacity:.03;
      for(const e of g.edgeLines){e.material.color.setHex(hot?0x252b25:palette.edge);e.material.opacity=hot?1:.86;}
      if(!matched)g.threshold.material.opacity=.012;}
    for(const info of infoObjects){const hot=focusedObject&&focusedObject.id===info.descriptor.id;
      for(const e of info.edgeLines)e.material.color.setHex(hot?0xb4693f:0x77766c);}
    updateObjectFocus();
    renderer.render(scene,camera);
    onFrame({labels:gates.map(g=>({id:g.id,...labelPosition(g.x+Math.sin(g.facing)*g.labelZ,g.labelY,g.z+Math.cos(g.facing)*g.labelZ)})),info:infoObjects.map(o=>({id:o.descriptor.id,...labelPosition(o.x,1.35,o.z+.6)})),water:{id:'graybox',...labelPosition(PIT.x,.1,PIT.z+PIT.r+1.3)},cube:projectScreen(cube.x,jumpY+1.5,cube.z)});
  }
  setMode(mode);
  frameId=requestAnimationFrame(tick);
  return {
    setInput,jump,flip,goTo,goToPoint,enterGate,activateObject,activateFocused,focusProject,setMode,setPaused,setZoom:zoomBy,clearObjectHover:()=>pointerLeave(),
    setReducedMotion(value){reducedMotion=!!value;life.setReducedMotion(reducedMotion);},
    setFilter(value){filter=value||'all';},
    getState(){return{cube:{...cube},arrivedGate,flowers:flowers.length,onGrass:onGrass(cube.x,cube.z),trample:trample.length,pit:{x:PIT.x,z:PIT.z,r:PIT.r},yaw,zoom,zoomLimits:{...ZOOM_LIMITS},onBridge:!!bridgeAt(cube.x,cube.z),onWater:!!riverAt(cube.x,cube.z),bodyY:body.position.y,river:{branches:allPaths.length,loops:2,length:allPaths.reduce((n,c)=>n+c.getLength(),0)},pitAlert,mode,paused,targetId,targetPoint,resting,nearId,focusedObject:focusedObject?.id||null,lastObjectAction,life:life.getState(),jumpY,flipAngle,jumpCount,flipCount,transition,unfold,bridges:bridges.map(b=>({...b})),gates:gates.map(g=>{const bounds=new THREE.Box3().setFromObject(g.form);const projected=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])projected.push(projectScreen(x,y,z));return{id:g.id,x:g.x,z:g.z,approach:g.approach,normal:g.normal,screen:{left:Math.min(...projected.map(p=>p.x)),right:Math.max(...projected.map(p=>p.x)),top:Math.min(...projected.map(p=>p.y)),bottom:Math.max(...projected.map(p=>p.y))}};}),interactables:[...interactables.values()].map(({group,descriptor})=>{group.getWorldPosition(objectPosition);return{...descriptor,x:objectPosition.x,y:objectPosition.y,z:objectPosition.z};}),camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z},ready:true};},
    restore(state){if(state?.cube&&Number.isFinite(state.cube.x)&&Number.isFinite(state.cube.z)){cube.x=state.cube.x;cube.z=state.cube.z;}if(state?.mode)setMode(state.mode);resting=!!state?.resting;life.reset();if(resting)life.emit('rest',{x:cube.x,z:cube.z});jumpY=jumpV=flipRemaining=flipAngle=0;setPaused(false);},
    getScreenPosition(id){const g=worldGate(id);return g?projectScreen(g.x,g.hit.position.y,g.z):null;},
    getPathScreenPosition(t){const p=mainPath.getPointAt(Math.max(0,Math.min(1,t)));return projectScreen(p.x,.2,p.z);},
    getObjectScreenPosition(id){const entry=interactables.get(id);if(!entry)return null;entry.group.getWorldPosition(objectPosition);const y=entry.descriptor.kind==='wall'?3.7:entry.descriptor.kind==='cube'?0:entry.descriptor.kind==='bench'?.61:.8;return projectScreen(objectPosition.x,objectPosition.y+y,objectPosition.z);},
    dispose(){disposed=true;cancelAnimationFrame(frameId);life.dispose();window.removeEventListener('resize',resize);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerleave',pointerLeave);canvas.removeEventListener('click',pointerClick);wheelSurface.removeEventListener('wheel',wheelZoom);wheelSurface.removeEventListener('gesturestart',gestureStart);wheelSurface.removeEventListener('gesturechange',gestureChange);wheelSurface.removeEventListener('gestureend',gestureEnd);scene.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material){for(const m of Array.isArray(obj.material)?obj.material:[obj.material])m.dispose();}});renderer.dispose();}
  };
}
