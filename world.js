import * as THREE from './vendor/three.module.js';

/** A small exhibition landscape. The host owns page navigation; this module owns the body. */
export function createWorld({canvas, projects = [], reducedMotion = false, onNear = () => {}, onEnter = () => {}, onHover = () => {}, onModeChange = () => {}, onFrame = () => {}}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setClearColor(0xf3f0e8);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3f0e8);
  const camera = new THREE.OrthographicCamera(-20, 20, 14, -14, .1, 180);
  const objects = [], gateMeshes = [], gates = [];
  const radius = Math.max(20, projects.length * 2.7), centerZ = 12;
  const spacing = Math.min(.29, 2.05 / Math.max(1, projects.length - 1));
  const arcStart = -(projects.length - 1) * spacing / 2;
  const palette = {wall:0xeae7dd, edge:0x77766c, warm:0xba7856, cube:0xc98058, sage:0xa9b5a1, pale:0xdadbd0};
  const wallMaterial = new THREE.MeshStandardMaterial({color:palette.wall, roughness:1});
  const paleMaterial = new THREE.MeshStandardMaterial({color:0xe4e1d6, roughness:1});
  const darkMaterial = new THREE.MeshStandardMaterial({color:0x5c685c, roughness:1});
  const rustMaterial = new THREE.MeshStandardMaterial({color:palette.warm, roughness:1});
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
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160,160), new THREE.MeshStandardMaterial({color:0xf3f0e8, roughness:1}));
  ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);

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

  projects.forEach((project,index)=>{
    const angle=arcStart+index*spacing;
    const x=radius*Math.sin(angle), z=centerZ-radius*Math.cos(angle);
    const normal={x:-Math.sin(angle),z:Math.cos(angle)};
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=-angle;scene.add(group);
    const half=radius*spacing/2, height=4.25, archRadius=1.05, spring=2.12;
    const wallVertices=[], wallNormals=[];
    const point=(u,y,d)=>[radius*Math.sin(u/radius),y,d+radius*(1-Math.cos(u/radius))];
    const face=(p,n)=>{for(const i of [0,1,2,0,2,3]){wallVertices.push(...p[i]);wallNormals.push(...n[i]);}};
    const constant=(n)=>[n,n,n,n];
    const surface=(from,to,isArch)=>{
      const steps=Math.max(12,Math.ceil((to-from)*14));
      for(let j=0;j<steps;j++){
        const u=from+(to-from)*j/steps,v=from+(to-from)*(j+1)/steps;
        const low=a=>isArch?spring+Math.sqrt(Math.max(0,archRadius*archRadius-a*a)):0;
        const a=low(u),b=low(v), normal=q=>[-Math.sin(q/radius),0,Math.cos(q/radius)];
        const nu=normal(u),nv=normal(v),neg=n=>n.map(x=>-x);
        face([point(u,a,.23),point(v,b,.23),point(v,height,.23),point(u,height,.23)],[nu,nv,nv,nu]);
        face([point(v,b,0),point(u,a,0),point(u,height,0),point(v,height,0)],[neg(nv),neg(nu),neg(nu),neg(nv)]);
        face([point(u,height,.23),point(v,height,.23),point(v,height,0),point(u,height,0)],constant([0,1,0]));
        const lower=q=>isArch?[-q/archRadius*Math.cos(q/radius),-Math.sqrt(Math.max(0,archRadius*archRadius-q*q))/archRadius,-q/archRadius*Math.sin(q/radius)]:[0,-1,0];
        face([point(v,b,.23),point(u,a,.23),point(u,a,0),point(v,b,0)],[lower(v),lower(u),lower(u),lower(v)]);
      }
    };
    surface(-half,-archRadius,false);surface(-archRadius,archRadius,true);surface(archRadius,half,false);
    for(const [u,top,side] of [[-half,height,-1],[half,height,1],[-archRadius,spring,1],[archRadius,spring,-1]]){
      face([point(u,0,0),point(u,0,.23),point(u,top,.23),point(u,top,0)],constant([side*Math.cos(u/radius),0,side*Math.sin(u/radius)]));
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(wallVertices,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(wallNormals,3));
    const wall=new THREE.Mesh(geometry,wallMaterial);wall.castShadow=true;wall.receiveShadow=true;group.add(wall);
    const topEdge=[];for(let j=0;j<=36;j++)topEdge.push(point(-half+2*half*j/36,height,.23));pathLine(group,topEdge,palette.edge,.35);
    for(const u of [-half,half])pathLine(group,[point(u,0,.23),point(u,height,.23)],palette.edge,.14);
    const revealMat=new THREE.MeshStandardMaterial({color:index===1?palette.sage:0xd8d6ca,roughness:1,side:THREE.DoubleSide});
    // A narrow coloured reveal follows the arch, while its opening remains traversable.
    const archPts=[];archPts.push(new THREE.Vector3(-1.05,.04,.265),new THREE.Vector3(-1.05,spring,.265));
    for(let j=0;j<=32;j++){const t=Math.PI-j/32*Math.PI;archPts.push(new THREE.Vector3(Math.cos(t)*1.05,spring+Math.sin(t)*1.05,.265));}
    archPts.push(new THREE.Vector3(1.05,.04,.265));
    const arch=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts),80,.035,5,false),revealMat);group.add(arch);
    const threshold=new THREE.Mesh(new THREE.PlaneGeometry(2.05,1.5),highlightMaterial.clone());threshold.rotation.x=-Math.PI/2;threshold.position.set(0,.012,.62);group.add(threshold);
    const hit=new THREE.Mesh(new THREE.PlaneGeometry(2.5,4.25),new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}));hit.position.set(0,2.1,.35);hit.userData.id=project.id;group.add(hit);gateMeshes.push(hit);
    representative(group,project.visual,index);
    gates.push({id:project.id,project,angle,x,z,normal,group,threshold,reveal:revealMat,hit,baseReveal:revealMat.color.clone()});
  });
  // One quiet shared bench, away from the thresholds.
  const bench=new THREE.Group();scene.add(bench);bench.position.set(-3,0,centerZ-radius+4.1);
  box(bench,2.2,.13,.52,0,.59,0);
  box(bench,.13,.53,.45,-.85,.27,0);box(bench,.13,.53,.45,.85,.27,0);

  const body=new THREE.Group();scene.add(body);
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
  const contact=new THREE.Mesh(new THREE.CircleGeometry(.61,32),new THREE.MeshBasicMaterial({color:0x716450,transparent:true,opacity:.105,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.013;scene.add(contact);
  const cube={x:0,z:centerZ-radius+7.3,vx:0,vz:0};
  let mode='walk',paused=false,disposed=false,inputX=0,inputZ=0,targetId=null,travelPhase=0,cooldown=1.2,nearId=null,hoverId=null,filter='all';
  let jumpY=0,jumpV=0,flipAngle=0,flipRemaining=0,frameId=0,last=0,width=1,height=1;
  let hasMoved=false,jumpCount=0,flipCount=0;
  let transition=null,transitionId=null,transitionTime=0,unfold=0,transitionYaw=0;
  const targetCamera=new THREE.Vector3(cube.x,0,cube.z-3.1), look=new THREE.Vector3().copy(targetCamera);
  let currentSpan=13.3;
  const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
  const cameraOffset=new THREE.Vector3(9,18,24);
  const clockPoint=new THREE.Vector3();
  const cameraRight=new THREE.Vector3(),cameraForward=new THREE.Vector3();
  const projectScreen=(x,y,z)=>{clockPoint.set(x,y,z).project(camera);return{x:(clockPoint.x*.5+.5)*width,y:(-.5*clockPoint.y+.5)*height,visible:clockPoint.z>-1&&clockPoint.z<1&&Math.abs(clockPoint.x)<1.08&&Math.abs(clockPoint.y)<1.15};};
  const worldGate=id=>gates.find(g=>g.id===id);
  function resize(){const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);renderer.setSize(width,height,false);}
  window.addEventListener('resize',resize);resize();
  function setMode(next){if(next!=='overview'&&next!=='walk')return;mode=next;onModeChange(mode);}
  function clearMotion(){cube.vx=0;cube.vz=0;inputX=0;inputZ=0;targetId=null;}
  function resetTransition(){transition=null;transitionId=null;transitionTime=0;unfold=0;body.scale.set(1,1,1);body.rotation.y=0;poseBody(0);}
  function setPaused(value){paused=!!value;clearMotion();if(paused&&transition&&transition!=='entered')resetTransition();if(!paused){resetTransition();cooldown=1.1;const g=nearestGate();if(g&&Math.hypot(cube.x-g.x,cube.z-g.z)<2){cube.x=g.x+g.normal.x*2.25;cube.z=g.z+g.normal.z*2.25;}}}
  function nearestGate(){let closest=null,best=Infinity;for(const g of gates){const d=Math.hypot(cube.x-g.x,cube.z-g.z);if(d<best){best=d;closest=g;}}return closest;}
  function goTo(id){const g=worldGate(id);if(!g)return;resetTransition();paused=false;targetId=id;travelPhase=0;inputX=inputZ=0;cooldown=.1;hasMoved=true;setMode('walk');}
  function focusProject(id){goTo(id);}
  function setInput(x,z){inputX=Number.isFinite(x)?x:0;inputZ=Number.isFinite(z)?z:0;if(inputX||inputZ){targetId=null;hasMoved=true;if(mode==='overview')setMode('walk');}}
  function jump(){if(paused||jumpY>.001)return;jumpV=4.7;jumpCount++;hasMoved=true;}
  function flip(){if(paused||flipRemaining>0)return;flipCount++;flipRemaining=Math.PI*2;if(jumpY<.01)jumpV=3.7;hasMoved=true;}
  function pointerMove(event){if(paused)return;const rect=canvas.getBoundingClientRect();mouse.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(mouse,camera);const hit=raycaster.intersectObjects(gateMeshes,false)[0];const id=hit?.object.userData.id||null;if(id!==hoverId){hoverId=id;canvas.style.cursor=id?'pointer':'default';onHover(id?worldGate(id).project:null);}}
  function pointerLeave(){hoverId=null;canvas.style.cursor='default';onHover(null);}
  function pointerClick(event){pointerMove(event);if(!paused&&hoverId)goTo(hoverId);}
  canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerleave',pointerLeave);canvas.addEventListener('click',pointerClick);
  function tick(t){if(disposed)return;frameId=requestAnimationFrame(tick);const dt=Math.min(last?(t-last)/1000:1/60,.035);last=t;cooldown=Math.max(0,cooldown-dt);
    if(!paused){
      let desiredX=0,desiredZ=0;
      if(targetId){const g=worldGate(targetId);const offset=travelPhase===0?2.4:.05;const tx=g.x+g.normal.x*offset,tz=g.z+g.normal.z*offset;const distance=Math.hypot(tx-cube.x,tz-cube.z);if(distance<.4&&travelPhase===0)travelPhase=1;const speed=Math.min(5.6,Math.max(1.25,distance*3));if(distance>.01){desiredX=(tx-cube.x)/distance*speed;desiredZ=(tz-cube.z)/distance*speed;}}
      else if(inputX||inputZ){camera.getWorldDirection(cameraForward);cameraForward.y=0;cameraForward.normalize();cameraRight.set(-cameraForward.z,0,cameraForward.x);const len=Math.max(1,Math.hypot(inputX,inputZ));desiredX=(cameraRight.x*inputX-cameraForward.x*inputZ)/len*5.6;desiredZ=(cameraRight.z*inputX-cameraForward.z*inputZ)/len*5.6;}
      const deltaX=desiredX-cube.vx,deltaZ=desiredZ-cube.vz,deltaLength=Math.hypot(deltaX,deltaZ);const moving=desiredX||desiredZ;const step=(moving?13.5:18)*dt;if(deltaLength<=step){cube.vx=desiredX;cube.vz=desiredZ;}else{cube.vx+=deltaX/deltaLength*step;cube.vz+=deltaZ/deltaLength*step;}
      cube.x+=cube.vx*dt;cube.z+=cube.vz*dt;
      const g=nearestGate();const dist=g?Math.hypot(cube.x-g.x,cube.z-g.z):999;
      if(g&&dist<.96&&cooldown===0&&hasMoved){const id=g.id;cube.x=g.x+g.normal.x*.78;cube.z=g.z+g.normal.z*.78;paused=true;clearMotion();cooldown=1.2;jumpY=jumpV=flipRemaining=flipAngle=0;transition='impact';transitionId=id;transitionTime=0;transitionYaw=-g.angle;}
      // Inner face of the curved wall. Door collision is handled before this clamp.
      const radialX=cube.x,radialZ=cube.z-centerZ,r=Math.hypot(radialX,radialZ),limit=radius-.52;
      if(r>limit){cube.x=radialX/r*limit;cube.z=centerZ+radialZ/r*limit;const outward=(cube.vx*radialX+cube.vz*radialZ)/r;if(outward>0){cube.vx-=outward*radialX/r;cube.vz-=outward*radialZ/r;}}
      cube.z=Math.min(cube.z,centerZ+2);
      if(jumpY>0||jumpV>0){jumpV-=12.5*dt;jumpY=Math.max(0,jumpY+jumpV*dt);if(!jumpY)jumpV=0;}
      if(flipRemaining>0){const change=Math.min(flipRemaining,dt*10);flipAngle+=change;flipRemaining-=change;if(flipRemaining===0)flipAngle=0;}
    }
    if(transition==='impact'||transition==='unfold'){
      transitionTime+=dt;
      const duration=reducedMotion?0:.45;
      if(transitionTime<.09&&!reducedMotion){
        const compression=Math.sin(transitionTime/.09*Math.PI);
        body.scale.set(1+compression*.07,1-compression*.14,1+compression*.07);
      }else{
        body.scale.set(1,1,1);transition='unfold';
        const progress=reducedMotion?1:Math.min(1,(transitionTime-.09)/.36);
        unfold=progress*progress*(3-2*progress);poseBody(unfold);
      }
      if(reducedMotion||transitionTime>=duration){
        unfold=1;poseBody(1);body.scale.set(1,1,1);transition='entered';
        const destination=transitionId;transitionId=null;
        onEnter(destination);
      }
    }
    body.position.set(cube.x,jumpY,cube.z);contact.position.set(cube.x,.014,cube.z);contact.material.opacity=.11/(1+jumpY);contact.scale.setScalar(1-jumpY*.13);
    body.rotation.y=transition?transitionYaw:0;
    body.rotation.z=transition||reducedMotion?0:-cube.vx*.02;
    body.rotation.x=transition?0:(reducedMotion?0:cube.vz*.02)+flipAngle;
    if(mode==='overview'){targetCamera.set(0,0,centerZ-radius*.58);}else{targetCamera.set(cube.x*.88,0,cube.z-3.2);}
    const lerp=reducedMotion?1:1-Math.exp(-dt*3.6);look.lerp(targetCamera,lerp);
    const aspect=width/height;const walkSpan=aspect<.85?17.2:13.3;const overviewSpan=Math.max(17,(radius*Math.sin(Math.max(.5,(projects.length)*spacing/2))+4)/Math.max(.5,aspect));
    const wantedSpan=mode==='overview'?overviewSpan:walkSpan;currentSpan+=(wantedSpan-currentSpan)*lerp;
    camera.left=-currentSpan*aspect;camera.right=currentSpan*aspect;camera.top=currentSpan;camera.bottom=-currentSpan;camera.position.copy(look).add(cameraOffset);camera.lookAt(look);camera.updateProjectionMatrix();
    const near=nearestGate();const newNear=near&&Math.hypot(cube.x-near.x,cube.z-near.z)<4.5?near.id:null;if(newNear!==nearId){nearId=newNear;onNear(newNear?near.project:null);}
    for(const g of gates){const hot=g.id===nearId||g.id===hoverId||g.id===targetId;const matched=filter==='all'||!filter||g.project.stage===filter;g.threshold.material.opacity=hot?.19:.035;g.reveal.color.copy(g.baseReveal);if(hot)g.reveal.color.set(0xc99170);if(!matched)g.threshold.material.opacity=.015;}
    renderer.render(scene,camera);
    onFrame({labels:gates.map(g=>({id:g.id,...projectScreen(g.x,4.7,g.z)})),cube:projectScreen(cube.x,jumpY+1.5,cube.z)});
  }
  frameId=requestAnimationFrame(tick);
  return {
    setInput,jump,flip,goTo,focusProject,setMode,setPaused,
    setReducedMotion(value){reducedMotion=!!value;},
    setFilter(value){filter=value||'all';},
    getState(){return{cube:{...cube},mode,paused,targetId,nearId,jumpY,flipAngle,jumpCount,flipCount,transition,unfold,gates:gates.map(g=>({id:g.id,x:g.x,z:g.z})),camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z},ready:true};},
    restore(state){if(state?.cube&&Number.isFinite(state.cube.x)&&Number.isFinite(state.cube.z)){cube.x=state.cube.x;cube.z=state.cube.z;}if(state?.mode)setMode(state.mode);jumpY=jumpV=flipRemaining=flipAngle=0;setPaused(false);},
    getScreenPosition(id){const g=worldGate(id);return g?projectScreen(g.x,1.6,g.z+.3):null;},
    dispose(){disposed=true;cancelAnimationFrame(frameId);window.removeEventListener('resize',resize);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerleave',pointerLeave);canvas.removeEventListener('click',pointerClick);scene.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material){for(const m of Array.isArray(obj.material)?obj.material:[obj.material])m.dispose();}});renderer.dispose();}
  };
}
