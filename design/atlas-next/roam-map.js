const NS='http://www.w3.org/2000/svg';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function transition(s,event){
  switch(event.type){
    case 'visit':return {mode:'outbound',running:true};
    case 'return':return {mode:'returning',running:true};
    case 'arrive':return {...s,mode:s.mode==='returning'?'river':'parked'};
    case 'motion':return {...s,running:!!event.value};
    default:return s;
  }
}
function clickIntent(s){return s.mode==='parked'?'return':s.running?'pause':'resume';}

export async function createMasterplan({projects,works=projects,onVisit=()=>{},onSelect,onReview,onInfo,onPlay,onToggleMotion,onPlant,playing,marks={flowers:[],fire:false},t:translate}) {
  const t=typeof translate==='function'?translate:(key,values={})=>key+JSON.stringify(values);
  const $=selector=>document.querySelector(selector);
  const host=$('#map-viewport');
  const response=await fetch(new URL('../../assets/atlas-scene.svg', import.meta.url));
  if(!response.ok)throw new Error('场地底稿载入失败');
  const parsed=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
  if(parsed.querySelector('parsererror'))throw new Error('场地底稿格式错误');
  const svg=document.importNode(parsed.documentElement,true);
  // Work on this page's copy. The long-developed masterplan file is unchanged.
  svg.querySelectorAll('script,foreignObject,text,defs,[fill="url(#grass)"]').forEach(el=>el.remove());
  svg.querySelectorAll('*').forEach(el=>{
    [...el.attributes].filter(attr=>attr.name.startsWith('on')).forEach(attr=>el.removeAttribute(attr.name));
    const stroke=el.getAttribute('stroke');
    if(stroke&&stroke!=='none')el.setAttribute('stroke',stroke==='#ffffff'?'var(--map-paper)':stroke==='#353b3b'?'var(--map-strong)':'var(--map-fine)');
    const fill=el.getAttribute('fill');
    if(fill&&fill!=='none')el.setAttribute('fill',/^(#ffffff|white|#fafbf9|#f8f9f7|#f6f7f4)$/.test(fill)?'var(--map-paper)':/^(#353b3b|#737c77|#626a66)$/.test(fill)?'var(--map-strong)':'var(--map-wash)');
  });
  projects=[...projects,{id:'stage'}];
  const sceneIDs={stage:'scene-18',graybox:'scene-13',createjunior:'scene-08','spatial-canvas':'scene-07',sitescout:'scene-01',aicad:'scene-12',eveneedle:'scene-02',morphogenesis:'scene-16','what-if':'scene-14',spark:'scene-15'};
  // Reuse the southeast production buildings; do not create another icon.
  const warehouse=svg.querySelector('#scene-14');
  if(warehouse){warehouse.dataset.project='What If';warehouse.dataset.name='What If';warehouse.dataset.interaction='Open What If';}
  const sparkScene=svg.querySelector('#scene-15');
  if(sparkScene){sparkScene.dataset.role='project';sparkScene.dataset.project='Spark';}
  // The original standalone map keeps its layout.
  const layout={"11":"362 792 .46","12":"534 680 .43","15":"768 428 .47","16":"864 632 .56","17":"1008 418 .62","18":"760 200 .59","03":"234 388 .56","08":"130 652 .48","02":"488 240 .53","07":"305 648 .54"};
  for(const [id,placement] of Object.entries(layout)){
    const [x,y,k]=placement.split(' ');
    svg.querySelector('#scene-'+id)?.setAttribute('transform','translate('+x+' '+y+') scale('+k+')');
  }
  const gameNodes={};
  const parts={};
  for(const [id,part] of Object.entries({'03':'tower','05':'sports-field','17':'scene-artwork-copy-17','16':'pond','11':'camping'})){
    gameNodes[id]=svg.querySelector('#scene-'+id);
    parts[id]=gameNodes[id]?.querySelector('#'+part);
  }
  const scenes=projects.map(project=>svg.querySelector(`#${sceneIDs[project.id]}`));
  // Selection is semantic, not a blanket inversion of every filled path.
  // Primary solids may reverse; broad terrain, platforms and water stay light.
  // Unlisted groups are context, including figures, trees and vehicles.
  const negativeScopes={
    sitescout:{solid:['#balloon > rect'],soft:['#balloon']},
    eveneedle:{soft:['#eveneedle-art']},
    'spatial-canvas':{solid:['#stage'],soft:['#tiered-seating']},
    createjunior:{solid:['#workbenches'],soft:['#workshop-floor']},
    aicad:{solid:['#dish','#antenna-support'],soft:['#foundation']},
    graybox:{solid:['#tractor-copy-2'],soft:['#quarry-terraces','#mountain-contours']},
    'what-if':{solid:['#production-buildings']},
    spark:{solid:['#radial-ride ellipse[rx="12"]'],soft:['#radial-ride']},
    morphogenesis:{solid:['#waterfowl'],soft:['#pond']}
  };
  // Record these roles before the original SVG IDs are namespaced.
  projects.forEach((project,index)=>{
    const scene=scenes[index],scope=negativeScopes[project.id]??{};
    if(!scene)return;
    scene.dataset.atlasPlace=project.id;
    for(const role of ['soft','solid'])for(const selector of scope[role]??[]){
      for(const node of scene.querySelectorAll(selector))node.dataset.negativeScope=role;
    }
    // SiteScout: leave the entire field on paper; the balloon is the focal point.
    if(project.id==='sitescout'){
      const envelope=scene.querySelector('#balloon > path[fill="var(--map-paper)"]');
      envelope?.style.setProperty('--atlas-negative-fill','32%');
    }
    // Graybox: group the quarry into two broad tonal masses, preserving
    // the nested geometry without making each terrace a separate color.
    if(project.id==='graybox'){
      const tones=[18,18,44,44,44];
      scene.querySelectorAll('#quarry-terraces > polygon').forEach((face,i)=>{
        const tone=tones[i]??44;
        face.style.setProperty('--atlas-negative-fill',tone+'%');
      });
    }
  });
  const en=document.documentElement.lang==='en';
  const tr=(zh,english)=>en?english:zh;
  // Locations follow the drawings. Their collections can overlap.
  const places={
    graybox:['采石场','Quarry','岩层、台阶和一辆推土机。','Rock strata, stepped terraces and a bulldozer.',['graybox','morphogenesis']],
    createjunior:['木工坊','Woodshop','从板材到家具，沿着工作台看一遍装配过程。','Follow the workbenches from cut panels to finished furniture.',['createjunior','aicad']],
    'spatial-canvas':['阶梯剧场','Terraced Theatre','座席沿舞台逐级升高，每一排都有自己的视角。','Each tier offers a different view of the stage.',['graybox','eveneedle']],
    sitescout:['热气球场','Balloon Field','升到街区上空，换个角度看选址。','Survey the neighbourhood from above.',['sitescout']],
    eveneedle:['时间装置','Time Installation','一根垂直的针，贯穿两层圆盘。','A vertical needle runs through two discs.',['eveneedle']],
    aicad:['射电天线','Radio Dish','抛物面朝向天空，微弱的信号在焦点汇聚。','The dish gathers faint signals at its focus.',['eveneedle','spatial-canvas']],
    morphogenesis:['池塘','Pond','树影之间，水鸟在岸边停留。','Waterbirds linger along the wooded bank.',['morphogenesis','snow-walk']],
    'what-if':['厂房','Factory','车间沿场地排开，车辆从厂房之间穿过。','A yard of workshops with lanes for vehicles.',['aicad','createjunior']],
    spark:['游乐场','Fairground','沿着转盘的半径，看看相邻的座位如何一起运动。','Follow the movement of two seats on the roundabout.',['tandem','spark']],
    stage:['露天舞台','Open-air Stage','一座开放的台面，人们从四周聚过来。','People gather around an open platform.',['what-if','journal','studio','guestbook']]
  };
  const stops=projects.map(p=>places[p.id]||[p.title,p.title,p.subtitle,p.subtitle,[p.id]]);
  const placeName=i=>stops[i][en?1:0];

  const campScene=svg.querySelector('#scene-11');
  const camp=campScene?.querySelector('#camping');
  const labelScenes=[...scenes];
  const site=svg.querySelector('#site');
  site.classList.add('atlas-site-boundary');
  site.setAttribute('fill','var(--map-paper)');
  site.setAttribute('stroke','var(--map-fine)');
  const route=svg.querySelector('#river-route');
  const routePaths=[...route.querySelectorAll('path')];
  routePaths[0].setAttribute('stroke','var(--map-route)');
  routePaths[1].setAttribute('stroke','var(--map-paper)');
  routePaths[2].setAttribute('stroke','var(--blue)');
  const river=routePaths[0];
  svg.querySelectorAll('[data-role="wip"],#scene-number-reference').forEach(el=>el.remove());
  for(const el of svg.querySelectorAll('[id]'))el.dataset.originalId=el.id;
  [...svg.querySelectorAll('[id]')].forEach((el,i)=>el.id=`masterplan-art-${i}`);
  svg.id='masterplan-art';
  svg.removeAttribute('role');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.removeAttribute('width');svg.removeAttribute('height');
  $('#masterplan-canvas').append(svg);
  const traveler=document.createElementNS(NS,'g');
  traveler.classList.add('map-traveler');
  traveler.innerHTML=`
    <ellipse class="cube-shadow" cx="0" cy="9" rx="12" ry="4" fill="var(--blue)" opacity=".12"/>

    <g class="cube-pose">
      <path d="M-9-5 0-10 9-5 0 0Z" fill="var(--hot)"/>
      <path d="M-9-5 0 0v11L-9 6Z" fill="var(--hot)"/>
      <path d="M0 0 9-5V6L0 11Z" fill="color-mix(in srgb,var(--hot) 78%,var(--ink))"/>
      <path d="M-9-5 0-10 9-5V6L0 11-9 6Z M-9-5 0 0 9-5 M0 0v11" fill="none" stroke="var(--paper)" stroke-width=".6"/>
      <g class="cube-muscles" fill="none" stroke="var(--hot)" stroke-linecap="round" stroke-linejoin="round"><path d="M-8 2Q-17 8-20 0L-17-9L-13-10 M8 2Q17 8 20 0L17-9L13-10" stroke-width="3.4"/><path d="M-16 1L-12-2 M16 1L12-2" stroke-width="5.5"/><path d="M-23-11l-3-3M23-11l3-3" stroke="var(--blue)" stroke-width=".85"/></g>

    </g>
    <g class="cube-sleep" fill="var(--blue)" font-family="monospace"><text x="12" y="-14" font-size="7">z</text><text x="19" y="-22" font-size="9">z</text></g>
    <g class="cube-sparks" fill="none" stroke="var(--hot)" stroke-width=".8"><path d="M-20-15h5m-2.5-2.5v5 M15-23h5m-2.5-2.5v5 M-22 6h4m-2-2v4 M18 1h4m-2-2v4"/></g>
    <ellipse class="cube-warmth" cx="0" cy="1" rx="15" ry="12" fill="var(--hot)" fill-opacity=".08" stroke="var(--hot)" stroke-width=".55"/>
    <circle class="cube-touch" r="21" fill="transparent" pointer-events="all"/>`;
  svg.removeAttribute('aria-hidden');svg.setAttribute('role','group');svg.setAttribute('aria-label',t('map.label'));
  for(const child of svg.children)child.setAttribute('aria-hidden','true');
  traveler.setAttribute('role','button');traveler.setAttribute('tabindex','0');traveler.setAttribute('aria-label',t('map.cubeControl'));traveler.setAttribute('aria-keyshortcuts','Enter Space Shift+Enter');
  svg.append(traveler);
  const total=river.getTotalLength();
  const lifetime=new AbortController();
  const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal:lifetime.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fx=document.createElementNS(NS,'g');fx.classList.add('map-world-marks');svg.insertBefore(fx,traveler);
  const riverSamples=Array.from({length:Math.ceil(total/8)+1},(_,n)=>river.getPointAtLength(Math.min(total,n*8)));
  const rootPoint=(event)=>{const matrix=svg.getScreenCTM();return matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;};
  const canPlant=(p)=>{if(!p||p.x<0||p.x>1500||p.y<0||p.y>1120)return false;const matrix=site.getScreenCTM();if(!matrix)return false;const local=p.matrixTransform(svg.getScreenCTM()).matrixTransform(matrix.inverse());return site.isPointInFill(local)&&!riverSamples.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<14);};
  // Stable, coordinate-seeded wildflowers: re-rendering or switching languages
  // does not change their size, species, colour or tilt.
  function flower(p,animate=false){
    const g=document.createElementNS(NS,'g');
    g.setAttribute('transform',`translate(${p.x} ${p.y})`);g.classList.add('map-flower');g.dataset.x=p.x;g.dataset.y=p.y;
    const seed=(Math.imul(Math.round(p.x*100),73856093)^Math.imul(Math.round(p.y*100),19349663))>>>0;
    const noise=n=>((Math.imul(seed^(n*2654435761),1597334677)>>>0)%10000)/10000;
    const size=.25+Math.pow(noise(1),1.45)*.29;
    const tilt=(noise(2)-.5)*110;
    const kind=noise(3)<.72?'0':'1';
    g.dataset.species=kind;g.style.setProperty('--flower-opacity',String(.68+noise(4)*.22));
    // Same geometry and centre as the planting cursor; no stems or leaves.
    g.innerHTML=`<g transform="rotate(${tilt.toFixed(1)}) scale(${size.toFixed(3)})"><g class="map-mark-glyph"><g transform="translate(-14 -14)"><path class="flower-petal" d="M14 11 C8 8 8 3.5 12 3.5 Q16 3.5 16 10 C20 4 25 7 23 11 Q22 14 18 14 C25 15 25 21 21 22 Q17 23 14 17 C12 24 6 23 5 19 Q4 15 10 14 C3 13 4 7 8 7 Q11 7 14 11Z"/><circle class="flower-heart" cx="14" cy="14" r="1.7"/></g></g></g>`;
    if(animate)g.classList.add('map-mark-new');fx.append(g);return g;
  }
  marks.flowers.forEach(p=>flower(p));
  let fire=null,firePoint=null;
  if(camp){
    const p=new DOMPoint(148,170).matrixTransform(svg.getCTM().inverse().multiply(camp.getCTM()));firePoint=p;
    fire=document.createElementNS(NS,'g');fire.setAttribute('transform',`translate(${p.x} ${p.y})`);fire.classList.add('map-fire');
    fire.innerHTML='<circle class="map-fire-aura" cy="-3" r="16"/><g class="map-fire-flame"><path d="M-7 3Q-11-5-3-14Q-1-5 3-11Q10-4 7 3Z"/><path d="M-3 3Q-4-2 0-7Q5-2 3 3Z" class="map-mark-accent"/></g><path class="map-fire-smoke" d="M0-17Q8-23 1-29Q-4-34 3-39"/>';
    fire.innerHTML='<g class="fire-off-symbol" fill="none"><path d="M-8 3L8 9M-8 9L8 3" stroke-width="1.4"/><path d="M-4 0Q-7-5 0-11Q-1-5 3-6Q7-2 4 0" stroke-width=".85" stroke-dasharray="1.5 2"/></g>'+fire.innerHTML+'<circle class="fire-touch" cy="0" r="16" fill="transparent" stroke="none" pointer-events="all"/>';
    fire.setAttribute('role','button');fire.setAttribute('tabindex','0');
    svg.insertBefore(fire,traveler);
  }
  function syncFire(){if(!fire)return;fire.classList.toggle('is-lit',marks.fire);fire.setAttribute('aria-pressed',String(marks.fire));fire.setAttribute('aria-label',t(marks.fire?'map.fireOff':'map.fireOn'));}
  function toggleFire(){stopRide(true);marks.fire=!marks.fire;play['国家公园']?.();syncFire();if(campScene)approachScene(campScene);invalidate();}
  function clickMark(scene){
    if(reduced.matches||scene.classList.contains('map-active'))return;
    scene.classList.remove('map-clicked');void scene.getBoundingClientRect();scene.classList.add('map-clicked');
    const done=event=>{if(event.target!==scene||!['atlas-object-ack','atlas-negative-ack'].includes(event.animationName))return;scene.classList.remove('map-clicked');scene.removeEventListener('animationend',done);};
    scene.addEventListener('animationend',done,{signal:lifetime.signal});
  }
  const indicatedScenes=new Set();
  function bindFeedback(scene,controls){
    scene.classList.add('map-interactive');
    const b=scene.getBBox(),hit=document.createElementNS(NS,'rect');
    for(const [k,v] of Object.entries({x:b.x,y:b.y,width:b.width,height:b.height,fill:'transparent',stroke:'none','pointer-events':'all'}))hit.setAttribute(k,v);
    hit.classList.add('map-hit-area');hit.setAttribute('aria-hidden','true');hit.setAttribute('focusable','false');
    scene.insertBefore(hit,scene.firstChild);
    // Retain original alpha and the line hierarchy. Never create a filled
    // area from an open path, a decorative outline, or a transparent hit area.
    const inherited=(shape,key)=>{for(let p=shape;p&&p!==svg;p=p.parentElement){if(p.hasAttribute(key))return p.getAttribute(key);}return null;};
    for(const shape of [...scene.querySelectorAll('path,line,polyline,polygon,rect,circle,ellipse,use')]){
      if(shape===hit||shape.closest('[data-layer]'))continue;
      const scope=shape.closest('[data-negative-scope]')?.dataset.negativeScope;
      if(!scope)continue;
      const style=getComputedStyle(shape),width=parseFloat(style.strokeWidth),alpha=parseFloat(style.fillOpacity);
      const hasStroke=style.stroke!=='none'&&Number.isFinite(width)&&width>0&&parseFloat(style.strokeOpacity)>0;
      const fillRole=inherited(shape,'fill');
      const hasFill=!['line','polyline'].includes(shape.localName)&&Boolean(fillRole)&&fillRole!=='none'&&fillRole!=='transparent'&&style.fill!=='none'&&alpha>0;
      // Closed or explicitly filled artwork only. The source already defines
      // its actual face, so we never close a contour or add a background.
      const dark=fillRole==='var(--map-strong)';
      const solid=scope==='solid'&&hasFill&&alpha>=.7;
      const soft=hasFill&&!dark&&!solid;
      if(soft)shape.classList.add('map-negative-soft');
      if(solid)shape.classList.add(dark?'map-negative-dark':'map-negative-face',...(fillRole==='var(--map-wash)'?['map-negative-shaded']:[]));
      if(hasStroke){
        shape.style.setProperty('--atlas-emphasis-width',String(width));
        shape.classList.add('map-negative-emphasis');
        if(scope==='solid'){
          const lightFace=solid&&!dark;
          shape.classList.add(lightFace?'map-negative-face-edge':'map-negative-line');
          const casing=shape.cloneNode(false);
          casing.removeAttribute('id');casing.removeAttribute('class');casing.removeAttribute('style');
          casing.classList.add('map-negative-casing',lightFace?'map-negative-casing-blue':'map-negative-casing-paper');
          casing.setAttribute('aria-hidden','true');casing.setAttribute('pointer-events','none');
          casing.style.setProperty('--atlas-casing-width',String(Number((width*1.95).toFixed(3))));
          casing.style.setProperty('--atlas-casing-dash',style.strokeDasharray);
          shape.parentNode.insertBefore(casing,shape);
        }
      }else if(solid&&dark)shape.classList.add('map-negative-dark-dot');
    }
    let leaveTimer;
    const hovered=new Set(),focused=new Set();
    const sync=()=>{labelLayoutDirty=true;const value=hovered.size>0||focused.size>0;if(value)indicatedScenes.add(scene);else indicatedScenes.delete(scene);scene.classList.toggle('map-hover',value);controls.forEach(el=>el.classList.toggle('map-hover',value));invalidate();};
    [scene,...controls].forEach(el=>{
      listen(el,'pointerenter',()=>{clearTimeout(leaveTimer);hovered.add(el);sync();});
      listen(el,'pointerleave',()=>{hovered.delete(el);clearTimeout(leaveTimer);leaveTimer=setTimeout(()=>{if(!lifetime.signal.aborted)sync()},140);});
      listen(el,'focus',()=>{if(el.matches(':focus-visible'))focused.add(el);sync();});
      listen(el,'blur',()=>{focused.delete(el);sync();});
    });
  }
  let preview=false,pinned=null,openTimer,closeTimer,hoverIndex=null;
  let resumeRide=false,restSeconds=0;
  const fieldCover=document.documentElement.classList.contains("cover-field");
  let fieldIntro=fieldCover&&!document.documentElement.classList.contains('cover-stone')?2.8:0;
  let active=null,visible=false,following=playing&&(!document.documentElement.classList.contains("cover-study")||fieldCover),progress=.13;
  let cube={mode:'river',running:playing};
  let cubePoint=river.getPointAtLength(progress*total),journey=null;
  let nearbyScene=null,phase=0,show=null,showTime=0,press=null,holdTimer=null;
  let wakeClock=0,wakes=[];
  const pose=traveler.querySelector('.cube-pose'),shadow=traveler.querySelector('.cube-shadow');
  const wakeLayer=document.createElementNS(NS,'g');wakeLayer.classList.add('cube-wakes');wakeLayer.setAttribute('aria-hidden','true');svg.insertBefore(wakeLayer,traveler);fx.setAttribute('aria-hidden','true');

  const flowerElements=()=>fx.querySelectorAll('.map-flower');
  const hint=key=>{$('#map-hint').textContent=t(key);};
  function nearestRiver(point){let best=0,dist=Infinity;for(let k=0;k<riverSamples.length;k++){const p=riverSamples[k],d=Math.hypot(p.x-point.x,p.y-point.y);if(d<dist){dist=d;best=k;}}return Math.min(total,best*8);}
  function playShow(kind){if(show==='flex'&&kind!=='flex')return;show=kind;showTime=0;invalidate();}
  function resetShow(){show=null;showTime=0;}
  function ensureRunning(){if(!cube.running)onPlay?.();}
  function approachScene(scene){
    const b=scene.getBBox(),matrix=svg.getCTM().inverse().multiply(scene.getCTM());
    const p=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(matrix);
    const corners=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix));
    const left=Math.min(...corners.map(q=>q.x)),right=Math.max(...corners.map(q=>q.x)),top=Math.min(...corners.map(q=>q.y)),bottom=Math.max(...corners.map(q=>q.y));
    let candidates=[{x:left-13,y:p.y},{x:right+13,y:p.y},{x:p.x,y:top-13},{x:p.x,y:bottom+13}];
    if(scene===campScene&&firePoint)candidates=[{x:firePoint.x-23,y:firePoint.y+7},{x:firePoint.x+23,y:firePoint.y+7}];
    candidates.sort((a,b)=>Math.hypot(a.x-cubePoint.x,a.y-cubePoint.y)-Math.hypot(b.x-cubePoint.x,b.y-cubePoint.y));
    restSeconds=0;
    const wasRunning=cube.running;
    cube=transition(cube,{type:'visit'});cube.running=wasRunning;resetShow();journey={dest:candidates[0],scene};invalidate();
  }
  function rejoinRiver(){const length=nearestRiver(cubePoint);progress=length/total;ensureRunning();cube=transition(cube,{type:'return'});resetShow();journey={dest:river.getPointAtLength(length),scene:null};invalidate();}
  function toggleCube(){
    const intent=clickIntent(cube);resetShow();
    if(intent==='return'){rejoinRiver();hint('map.cubeReturn');}
    else {onToggleMotion?.();hint(intent==='pause'?'map.cubePause':'map.cubeSail');}
    invalidate();
  }
  function endPress(){clearTimeout(holdTimer);holdTimer=null;const p=press;press=null;invalidate();return p;}
  listen(traveler,'pointerdown',e=>{
    if(e.button!==0||press)return;e.stopPropagation();press={id:e.pointerId,x:e.clientX,y:e.clientY,long:false,cancelled:false};
    traveler.setPointerCapture(e.pointerId);
    holdTimer=setTimeout(()=>{if(press&&!press.cancelled){press.long=true;playShow('flex');}},600);
    invalidate();
  });
  listen(traveler,'pointermove',e=>{if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8){press.cancelled=true;clearTimeout(holdTimer);}});
  listen(traveler,'pointerup',e=>{if(press?.id!==e.pointerId)return;e.stopPropagation();const p=endPress();if(!p.long&&!p.cancelled)toggleCube();});
  listen(traveler,'pointercancel',e=>{if(press?.id===e.pointerId)endPress();});
  listen(traveler,'lostpointercapture',e=>{if(press?.id===e.pointerId)endPress();});
  listen(traveler,'click',e=>{e.stopPropagation();e.preventDefault();if(e.detail===0&&!press)toggleCube();});
  listen(traveler,'keydown',e=>{if(e.repeat||!['Enter',' '].includes(e.key))return;e.preventDefault();e.stopPropagation();if(e.shiftKey)playShow('flex');else toggleCube();});
  listen(traveler,'contextmenu',e=>e.preventDefault());
  listen(traveler,'pointerenter',()=>{traveler.classList.add('cube-hover');if(show==='sleep')resetShow();invalidate();});
  listen(traveler,'pointerleave',()=>{traveler.classList.remove('cube-hover');invalidate();});
  function wake(){
    const el=document.createElementNS(NS,'ellipse');el.setAttribute('cx',cubePoint.x);el.setAttribute('cy',cubePoint.y+6);el.setAttribute('fill','none');el.setAttribute('stroke','var(--blue)');el.setAttribute('stroke-width','.65');wakeLayer.append(el);wakes.push({el,age:0});
    if(wakes.length>6)wakes.shift().el.remove();
  }
  function tickCube(dt,elapsed){
    const advancing=cube.running&&!press&&show!=='flex'&&visible&&!document.hidden;
    if(advancing&&journey){
      const {dest,scene}=journey,dx=dest.x-cubePoint.x,dy=dest.y-cubePoint.y,d=Math.hypot(dx,dy),step=reduced.matches?d:dt*240;
      if(d<=step+.1){cubePoint={x:dest.x,y:dest.y};journey=null;cube=transition(cube,{type:'arrive'});if(scene){restSeconds=0;clickMark(scene);playShow('celebrate');hint('map.cubeArrived');}
        else if(resumeRide){resumeRide=false;following=true;$('#map-ride').setAttribute('aria-pressed','true');hint('map.following');}}
      else cubePoint={x:cubePoint.x+dx/d*step,y:cubePoint.y+dy/d*step};
    }else if(advancing&&cube.mode==='river'){progress=(progress+dt/75)%1;cubePoint=river.getPointAtLength(progress*total);}
    const moving=advancing&&cube.mode!=='parked',water=cube.mode==='river';
    if(cube.mode==='parked' && advancing && !drag && !preview && !card.matches(':hover,:focus-within') &&
       !document.querySelector('dialog[open],.place-directory[open]')){
      restSeconds+=Math.min(.25,elapsed);
      if(restSeconds>=15){clearSelection();rejoinRiver();hint('map.cubeReturn');}
      else if(restSeconds>=10&&!show)playShow('sleep');
    }
    if(show&&show!=='sleep'&&visible){showTime+=dt;if(showTime> (show==='flex'?1.6:.65))resetShow();}
    phase+=dt;
    let lift=0,tilt=0,sx=1,sy=1;
    if(!reduced.matches){
      if(show==='flex'){const q=Math.sin(Math.PI*Math.min(1,showTime/1.6));sx=1+.13*q;sy=1-.07*q;}
      else if(show==='celebrate'){const q=Math.min(1,showTime/.65);lift=-12*Math.sin(Math.PI*q);sy=1-.14*Math.max(0,(q-.82)/.18);}
      else if(show==='sleep'){tilt=9;sy=.83;}
      else if(moving&&!water){const q=(phase*2.6)%1;lift=-6*Math.sin(Math.PI*q);tilt=(q-.5)*45;sy=1-.12*Math.max(0,(q-.84)/.16);}
      else if(moving&&water){lift=-2-1.8*Math.sin(phase*4);tilt=3*Math.sin(phase*3);}
      else if(cube.running){sy=1+.035*Math.sin(phase*3);lift=-.7*Math.sin(phase*3);}
      if(traveler.classList.contains('cube-hover')&&!show&&!moving)tilt+=6;
    }
    pose.setAttribute('transform',`translate(0 ${lift}) rotate(${tilt}) scale(${sx} ${sy})`);
    shadow.setAttribute('rx',String(12+lift*.3));
    traveler.dataset.behavior=cube.mode;traveler.dataset.motion=cube.running?'playing':'paused';traveler.dataset.show=show||'none';
    traveler.classList.toggle('cube-water',water);traveler.classList.toggle('cube-moving',moving);traveler.classList.toggle('cube-parked',cube.mode==='parked');
    traveler.classList.toggle('cube-warm',!!(marks.fire&&firePoint&&Math.hypot(firePoint.x-cubePoint.x,firePoint.y-cubePoint.y)<42));
    traveler.setAttribute('transform',`translate(${cubePoint.x} ${cubePoint.y})`);
    if(moving&&water&&!reduced.matches){wakeClock+=dt;if(wakeClock>=.4){wakeClock=0;wake();}}
    for(const w of wakes){w.age+=dt;w.el.setAttribute('rx',String(5+w.age*14));w.el.setAttribute('ry',String(2+w.age*5));w.el.setAttribute('opacity',String(Math.max(0,.5*(1-w.age/1.5))));}
    wakes=wakes.filter(w=>{if(w.age>=1.5){w.el.remove();return false;}return true;});
    for(const el of flowerElements()){const p=el.dataset;el.classList.toggle('cube-near-flower',Math.hypot(Number(p.x)-cubePoint.x,Number(p.y)-cubePoint.y)<36);}
    let closest=null,best=50;for(const item of sceneCenters){const d=Math.hypot(item.x-cubePoint.x,item.y-cubePoint.y);if(d<best){best=d;closest=item.scene;}}
    if(closest!==nearbyScene){nearbyScene?.classList.remove('cube-near-scene');closest?.classList.add('cube-near-scene');nearbyScene=closest;}
  }
  let current={x:0,y:0,w:1500,h:1120},target={...current};
  let request,last=performance.now(),drag=null,suppressClick=false;
  const labels=[],chips=[],leaders=[];
  const leaderLayer=document.createElementNS(NS,'svg');
  leaderLayer.classList.add('map-leaders');
  leaderLayer.setAttribute('aria-hidden','true');
  $('#map-labels').append(leaderLayer);
  function stopRide(visit=false){resumeRide=visit&&(following||resumeRide);fieldIntro=0;following=false;$('#map-ride').setAttribute('aria-pressed','false');}
  const card=$('#map-card');
  const cardLeader=document.createElementNS(NS,'path');
  cardLeader.classList.add('field-card-leader');leaderLayer.append(cardLeader);
  const cardAnchor=document.createElementNS(NS,'circle');
  cardAnchor.classList.add('field-card-anchor');cardAnchor.setAttribute('r','3');cardAnchor.setAttribute('visibility','hidden');leaderLayer.append(cardAnchor);
  let labelLayoutDirty=true;
  function cancelTimers(){
    clearTimeout(openTimer);clearTimeout(closeTimer);hoverIndex=null;
  }
  function interact(){
    restSeconds=0;
    if(show==='sleep')resetShow();
  }
  listen(host,'pointerdown',interact);
  listen(host,'pointercancel',leavePreview);
  listen(host,'keydown',interact);
  listen(card,'pointerenter',()=>{cancelTimers();interact();});
  listen(card,'focusin',()=>{cancelTimers();interact();});
  function leavePreview(){
    cancelTimers();
    if(preview)closeTimer=setTimeout(()=>{
      if(preview&&!card.matches(':hover,:focus-within'))setActive(pinned);
    },300);
  }
  listen(card,'pointerleave',leavePreview);
  listen(card,'focusout',leavePreview);
  function bindPreview(scene,index){
    listen(scene,'pointermove',e=>{
      if(e.pointerType==='touch'||e.buttons||drag||hoverIndex===index||card.matches(':focus-within'))return;
      cancelTimers();hoverIndex=index;
      if(index===active)return;
      openTimer=setTimeout(()=>{
        if(!drag&&hoverIndex===index&&scene.matches(':hover'))setActive(index,true);
      },200);
    });
    listen(scene,'pointerleave',leavePreview);
    listen(scene,'pointerdown',cancelTimers);
  }
  function setActive(index,transient=false) {
    cancelTimers();preview=transient;
    if(!preview)pinned=index;
    labelLayoutDirty=true;
    active=index;
    scenes.forEach((scene,i)=>{scene.classList.toggle('map-active',i===index);if(i===index)scene.classList.remove('map-clicked');});
    labels.slice(0,projects.length).forEach((label,i)=>label.setAttribute('aria-pressed',String(i===index)));
    chips.forEach((chip,i)=>chip.setAttribute('aria-pressed',String(i===index)));
    if(index===null){
      card.hidden=true;cardLeader.setAttribute('d','');cardAnchor.setAttribute('visibility','hidden');
    }else{
      const stop=stops[index];
      $('#map-card-number').textContent='';
      $('#map-card-type').textContent=en?stop[0]:stop[1].toUpperCase();
      $('#map-focus-title').textContent=placeName(index);
      $('#map-focus-summary').textContent=stop[en?3:2];
      const actions=card.querySelector('.field-card-actions');
      actions.replaceChildren();
      for(const id of stop[4]){
        const work=works.find(w=>w.id===id);
        const url=work&&[work.case,...(work.links||[]).map(l=>l.url)].find(u=>/^https:\/\//.test(u));
        const link=document.createElement(url||id==='journal'?'a':'button');
        link.textContent=(work?(id==='snow-walk'?'Snow Walk':work.title):id==='journal'?tr('文章','Journal'):id==='studio'?tr('工作室','Studio'):tr('来访记录','Guestbook'));
        if(url){link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.onclick=()=>onVisit(works.indexOf(work));}
        else if(id==='journal')link.href='#journal';
        else link.onclick=()=>work?onReview(works.indexOf(work)):onInfo(id);
        actions.append(link);
      }
      card.hidden=false;
      card.style.visibility='hidden';
      card.classList.remove('field-card-arrive');void card.offsetWidth;card.classList.add('field-card-arrive');
    }
    invalidate();
  }
  function clearSelection(restoreFocus=false){
    cancelTimers();
    if(active===null)return;
    const index=active;setActive(null);
    if(restoreFocus)($('#masterplan summary')||chips[index])?.focus({preventScroll:true});
  }
  function select(index){if(active!==null&&active!==index)clearSelection();}
  function positionCard(rect,box,obstacles,notes){
    if(active===null)return null;
    if(box.right<0||box.left>rect.width||box.bottom<0||box.top>rect.height){
      card.style.visibility='hidden';cardLeader.setAttribute('d','');cardAnchor.setAttribute('visibility','hidden');return null;
    }
    const w=card.offsetWidth,h=card.offsetHeight;
    const cx=(box.left+box.right)/2,cy=(box.top+box.bottom)/2;
    const candidates=[];
    const area=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    const xs=[box.right+14,box.left-w-14,cx-w/2,8,rect.width-w-8];
    const ys=[cy-h/2,box.top-h-14,box.bottom+14,8,rect.height-h-8];
    for(const rawX of xs)for(const rawY of ys){
      const x=clamp(rawX,8,Math.max(8,rect.width-w-8)),y=clamp(rawY,8,Math.max(8,rect.height-h-8));
      const b={left:x,right:x+w,top:y,bottom:y+h};
      if(notes.some(n=>area(b,n)>0))continue;
      const own=area(b,box),cover=obstacles.reduce((sum,o)=>sum+area(b,o),0);
      candidates.push({x,y,score:own*80+cover*8+Math.hypot(cx-x-w/2,cy-y-h/2)});
    }
    candidates.sort((a,b)=>a.score-b.score);
    if(!candidates.length){card.style.visibility='hidden';cardLeader.setAttribute('d','');cardAnchor.setAttribute('visibility','hidden');return null;}
    const {x,y}=candidates[0];
    card.style.left=x+'px';card.style.top=y+'px';card.style.visibility='visible';
    const startX=clamp(x+w/2,box.left,box.right),startY=clamp(y+h/2,box.top,box.bottom);
    const endX=clamp(startX,x,x+w),endY=clamp(startY,y,y+h);
    const bendX=(startX+endX)/2;
    cardLeader.setAttribute('d',`M${startX} ${startY}H${bendX}V${endY}H${endX}`);
    cardAnchor.setAttribute('cx',startX);cardAnchor.setAttribute('cy',startY);cardAnchor.setAttribute('visibility','visible');
    return{left:x-6,right:x+w+6,top:y-6,bottom:y+h+6};
  }
  function limit(view) {
    view.w=clamp(view.w,360,1500);view.h=view.w*1120/1500;
    view.x=clamp(view.x,-100,1600-view.w);view.y=clamp(view.y,-80,1200-view.h);
    return view;
  }
  function framePlace(scene){
    const b=scene.getBBox();
    // getCTM includes the current viewBox transform. Convert through the root.
    const localToRoot=svg.getCTM().inverse().multiply(scene.getCTM());
    const point=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(localToRoot);
    const w=clamp(Math.max(b.width*Math.hypot(localToRoot.a,localToRoot.b)*3.1,b.height*Math.hypot(localToRoot.c,localToRoot.d)*4.1),520,920),h=w*1120/1500;
    target=limit({x:point.x-w/2,y:point.y-h/2,w,h});
  }
  function focus(index) {
    if(active===index&&!preview){clearSelection();$('#map-hint').textContent=t('map.free');return;}
    stopRide(true);setActive(index);if(projects[index].id!=='stage')onSelect(index);clickMark(scenes[index]);
    const scene=scenes[index];framePlace(scene);
    approachScene(scene);
    $('#map-hint').textContent=t('map.focus',{title:placeName(index)});
    invalidate();
  }
  scenes.forEach((scene,index)=>{
    scene.classList.add('map-piece');
    scene.addEventListener('click',e=>{
      if(suppressClick)return;
      if(scene===gameNodes['16'])activatePlay('16',e);
      else focus(index);
    });
    const label=document.createElement('button');
    label.className='map-label';label.textContent=placeName(index)+(scene===gameNodes['16']?tr(' · 作品',' · Works'):'');
    label.hidden=true;
    label.setAttribute('aria-label',t('map.focusLabel',{title:placeName(index)}));
    label.addEventListener('click',()=>focus(index));
    $('#map-labels').append(label);labels.push(label);
    const leader=document.createElementNS(NS,'path');
    leaderLayer.append(leader);leaders.push(leader);
    const chip=document.createElement('button');
    chip.textContent=placeName(index);
    chip.addEventListener('click',()=>{
      focus(index);
      const directory=chip.closest('details');
      if(directory){directory.open=false;directory.querySelector('summary').focus({preventScroll:true});
        if(active!==null)host.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});}
    });
    $('#map-projects').append(chip);chips.push(chip);
    bindFeedback(scene,[label,chip]);bindPreview(scene,index);
  });
  const studio=document.createElement('button');
  studio.textContent=tr('工作室','Studio');
  studio.addEventListener('click',()=>onInfo('studio'));
  $('#map-information').append(studio);
  const play=mountPlay(svg,parts,traveler,en,lifetime.signal,()=>visible&&cube.running);
  const activities=[
    ['03','水塔','加水','Fill the water tower'],
    ['05','足球场','射门','Kick the ball'],
    ['17','网球场','击球','Play a rally'],
    ['11','国家公园','切换篝火','Toggle the campfire'],
    ['16','公共池塘','点水面泛起涟漪','Tap for ripples']
  ];
  function activatePlay(id,event,locate=false){
    if(suppressClick)return;
    const [,name,action,english]=activities.find(a=>a[0]===id);
    const scene=gameNodes[id];
    stopRide(true);clearSelection();
    if(locate)framePlace(scene);
    if(id==='11')toggleFire();
    else {play[name]?.(event?rootPoint(event):null);approachScene(scene);}
    $('#map-hint').textContent=tr(name+' · '+action,english);
    invalidate();
  }
  for(const [id,name,action,english] of activities){
    const scene=gameNodes[id];
    if(!scene)continue;
    const chip=document.createElement('button');
    chip.textContent=tr(name+' · '+action,english);
    chip.addEventListener('click',()=>{
      const dir=chip.closest('details');
      if(dir){dir.open=false;dir.querySelector('summary').focus({preventScroll:true})}
      host.scrollIntoView({block:'center',behavior:'instant'});
      activatePlay(id,null,true);
    });
    $('#map-information').append(chip);
    if(id==='16')continue;
    const label=document.createElement('button');
    label.className='map-label';label.hidden=true;
    label.textContent=chip.textContent;
    label.addEventListener('click',()=>activatePlay(id,null));
    $('#map-labels').append(label);labels.push(label);labelScenes.push(scene);
    const leader=document.createElementNS(NS,'path');leaderLayer.append(leader);leaders.push(leader);
    scene.classList.add('map-piece');
    const summaries={
      '03':['给水塔加水，看看水位变化。','Fill the tower and watch the water rise.'],
      '05':['在球场上射门，看看能否进球。','Take a shot at goal.'],
      '17':['击球，开始一轮网球对打。','Hit the ball to start a rally.'],
      '11':['点亮或熄灭营地的篝火。','Light or extinguish the campfire.']
    };
    stops.push([name,english,summaries[id][0],summaries[id][1],[]]);
    bindPreview(scene,labelScenes.length-1);
    bindFeedback(scene,[label,chip]);
    listen(scene,'click',e=>activatePlay(id,e));
  }
  if(fire){
    fire.querySelectorAll('.map-fire-flame,.map-fire-aura,.map-fire-smoke').forEach(el=>el.remove());
    if(marks.fire)play['国家公园']?.();
    listen(fire,'click',event=>{event.stopPropagation();if(!suppressClick)toggleFire();});
    listen(fire,'keydown',event=>{if(!event.repeat&&['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();toggleFire();}});
    syncFire();
  }
  svg.addEventListener('click',event=>{
    if(suppressClick||event.target.closest('[data-role],.map-traveler,.map-fire'))return;
    const p=rootPoint(event);
    if(!canPlant(p))return;
    if(marks.flowers.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<4))return;
    if(marks.flowers.length>=120){marks.flowers.shift();fx.querySelector('.map-flower')?.remove();}
    const mark={x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10};
    marks.flowers.push(mark);flower(mark,true);onPlant?.();$('#map-hint').textContent=t('map.planted');invalidate();
  });
  listen($('#map-card-close'),'click',()=>{clearSelection(true);$('#map-hint').textContent=t('map.free');});
  
  listen(document,'keydown',event=>{
    if(event.key==='Escape'&&active!==null&&!$('#project-dialog').open){clearSelection(card.contains(document.activeElement));$('#map-hint').textContent=t('map.free');}
  });
  const setView=(w,cx=current.x+current.w/2,cy=current.y+current.h/2)=>{
    stopRide();const h=w*1120/1500;target=limit({x:cx-w/2,y:cy-h/2,w,h});invalidate();
  };
  listen($('#map-plus'),'click',()=>setView(current.w*.72));
  listen($('#map-minus'),'click',()=>setView(current.w/ .72));
  listen($('#map-reset'),'click',()=>{
    stopRide();clearSelection();target={x:0,y:0,w:1500,h:1120};
    $('#map-hint').textContent=t('map.free');invalidate();
  });
  listen($('#map-ride'),'click',()=>{
    resumeRide=false;fieldIntro=0;following=!following;if(following){clearSelection();if(cube.mode!=='river')rejoinRiver();}
    $('#map-ride').setAttribute('aria-pressed',String(following));
    $('#map-hint').textContent=following?t('map.following'):t('map.stopped');
    if(following&&!cube.running)onPlay?.();
    invalidate();
  });
  listen(host,'pointerdown',event=>{
    if(event.target.closest('button,.field-card,.map-traveler,.map-fire')||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,view:{...current},moved:false};
    suppressClick=false;
  });
  listen(host,'pointermove',event=>{
    if(!drag){if(event.target.closest('.field-card')){delete host.dataset.mapTool;return;}const scene=event.target.closest('[data-role]');host.dataset.mapTool=scene?.classList.contains('map-interactive')||event.target.closest('.map-label,.map-traveler,.map-fire')?'target':!scene&&!event.target.closest('.map-traveler,.map-fire')&&canPlant(rootPoint(event))?'plant':'pan';return;}
    if(event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    if(!drag.moved&&preview)setActive(pinned);drag.moved=true;suppressClick=true;stopRide();host.classList.add('map-dragging');
    host.setPointerCapture(event.pointerId);
    const scale=Math.min(host.clientWidth/current.w,host.clientHeight/current.h);
    target=limit({...drag.view,x:drag.view.x-dx/scale,y:drag.view.y-dy/scale});
    current={...target};invalidate();
  });
  const release=event=>{
    if(!drag||event.pointerId!==drag.id)return;
    if(host.hasPointerCapture(event.pointerId))host.releasePointerCapture(event.pointerId);
    drag=null;host.classList.remove('map-dragging');
    if(suppressClick)requestAnimationFrame(()=>{suppressClick=false;});
  };
  listen(host,'pointerup',release);listen(host,'pointercancel',release);
  listen(host,'pointerleave',()=>{if(!drag)delete host.dataset.mapTool;});
  const artwork=[...svg.querySelectorAll('[data-role]'),traveler];
  const sceneCenters=artwork.filter(el=>el!==traveler).map(scene=>{const b=scene.getBBox(),p=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(svg.getCTM().inverse().multiply(scene.getCTM()));return{scene,x:p.x,y:p.y};});
  const priorSlots=new Map();
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  // Freeze artwork geometry in map coordinates before any local animations.
  const anchors=new Map();
  function captureAnchors(){
    const root=svg.getScreenCTM();
    if(!root || !root.a || !root.d || !host.clientWidth)return;
    for(const el of new Set([...artwork.slice(0,-1),...labelScenes])){
      const b=el.getBoundingClientRect();
      anchors.set(el,[(b.left-root.e)/root.a,(b.right-root.e)/root.a,(b.top-root.f)/root.d,(b.bottom-root.f)/root.d]);
    }
  }
  captureAnchors();
  let previousView='';
  function updateLabels() {
    const view=svg.getAttribute('viewBox');
    if(!labelLayoutDirty && previousView===view)return;
    if(!anchors.size)captureAnchors();
    const m=svg.getScreenCTM();
    if(!anchors.size||!m||!host.clientWidth)return;
    previousView=view;labelLayoutDirty=false;
    const rect=host.getBoundingClientRect();
    const placed=[],candidates=[];
    const localBox=element=>{
      const [l,r,t,b]=anchors.get(element);
      const x=m.e-rect.left,y=m.f-rect.top;
      return {left:x+l*m.a-9,right:x+r*m.a+9,top:y+t*m.d-9,bottom:y+b*m.d+9};
    };
    const obstacles=artwork.slice(0,-1).map(localBox);
    const notes=Array.from(document.querySelectorAll('.atlas-cover :is(.hero-title-block,.atlas-signature,.atlas-threads)'),el=>{
      const b=el.getBoundingClientRect();
      return {left:b.left-rect.left-12,right:b.right-rect.left+12,top:b.top-rect.top-12,bottom:b.bottom-rect.top+12};
    }).filter(n=>n.bottom>0&&n.top<rect.height);
    const cardBounds=active===null?null:positionCard(rect,localBox(labelScenes[active]),obstacles,notes);
    if(cardBounds)obstacles.push(cardBounds);
    const indicated=Array.from(indicatedScenes).pop();
    labelScenes.forEach((scene,i)=>{
      if(scene!==indicated || (i===active&&cardBounds)){labels[i].hidden=true;leaders[i].setAttribute('d','');return;}
      const box=localBox(scene);
      const x=(box.left+box.right)/2,y=box.top;
      labels[i].hidden=box.right<8||box.left>rect.width-8||box.bottom<55||box.top>rect.height-8;
      if(labels[i].hidden){leaders[i].setAttribute('d','');return;}
      const w=labels[i].offsetWidth,h=labels[i].offsetHeight;
      candidates.push({i,anchorX:x,anchorY:y,w,h,box});
    });
    // Reserve the artwork itself, not just neighbouring text. If the viewport
    // is too crowded, the permanent navigation below remains available.
    const priority=i=>labelScenes[i].classList.contains('map-hover')?0:1;
    candidates.sort((a,b)=>priority(a.i)-priority(b.i)||a.i-b.i);
    candidates.forEach(candidate=>{
      const {i,w,h,anchorX,anchorY,box}=candidate;
      const positions=[];
      // Object edges and nearby open rows provide stable attachment points.
      const xs=[anchorX,box.left-w/2-4,box.right+w/2+4];
      const ys=[anchorY-4,box.bottom+h+4];
      ys.push(anchorY-h-12,box.bottom+2*h+16);
      for(const rawX of xs)for(const rawY of ys){
        const x=clamp(Math.round(rawX/8)*8,w/2+12,rect.width-w/2-12);
        const y=clamp(Math.round(rawY/8)*8,58+h,rect.height-12);
        const bounds={left:x-w/2-4,right:x+w/2+4,top:y-h-4,bottom:y+4};
        const slot=xs.indexOf(rawX)*ys.length+ys.indexOf(rawY);
        if(notes.some(n=>overlaps(bounds,n)))continue;
        const blocked=[...obstacles,...placed].some(other=>overlaps(bounds,other));
        if(!blocked||priority(i)===0)positions.push({x,y,bounds,slot,score:Math.hypot(x-anchorX,y-anchorY)+(blocked?150:0)-(priorSlots.get(i)===slot?90:0)});
      }
      positions.sort((a,b)=>a.score-b.score);
      const position=positions[0];
      labels[i].hidden=!position;
      if(!position){leaders[i].setAttribute('d','');return;}
      const {x,y,bounds}=position;
      priorSlots.set(i,position.slot);placed.push(bounds);
      labels[i].style.left=`${x}px`;
      labels[i].style.top=`${y}px`;
      const endX=clamp(x,box.left,box.right),endY=y>box.bottom?box.bottom:box.top;
      const startY=y>box.bottom?y-h:y;
      leaders[i].setAttribute('d',Math.hypot(x-endX,startY-endY)>12?`M${x} ${startY}L${endX} ${endY}`:'');
    });
  }
  // Map coordinates stay fixed as the camera moves.
  const atlasGrid=document.createElementNS(NS,'g'),stepSize=60,litCells=new Map();
  atlasGrid.setAttribute('pointer-events','none');atlasGrid.setAttribute('aria-hidden','true');
  const lines=document.createElementNS(NS,'path');
  let linePath='';
  for(let x=-600;x<=2100;x+=stepSize)linePath+='M'+x+' -600v2400';
  for(let y=-600;y<=1800;y+=stepSize)linePath+='M-600 '+y+'h2700';
  lines.setAttribute('d',linePath);lines.setAttribute('class','atlas-coordinates');atlasGrid.append(lines);
  svg.prepend(atlasGrid);
  let previousCell='',lastAction=-Infinity;
  const history=new Map();
  function lightGrid(now){
    const x=Math.floor(cubePoint.x/stepSize),y=Math.floor(cubePoint.y/stepSize),id=x+','+y;
    if(previousCell===id)return;
    previousCell=id;
    const currentCells=new Set();
    for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
      const key=(x+dx)+','+(y+dy);currentCells.add(key);
      let cell=litCells.get(key);
      if(!cell){
        const el=document.createElementNS(NS,'rect');
        for(const [k,v] of Object.entries({x:(x+dx)*stepSize,y:(y+dy)*stepSize,width:stepSize,height:stepSize}))el.setAttribute(k,v);
        atlasGrid.insertBefore(el,lines);cell={el,timer:0};litCells.set(key,cell);
      }
      clearTimeout(cell.timer);cell.timer=0;
      cell.el.setAttribute('class',dx||dy?'grid-neighbor':'grid-core');
    }
    for(const [key,cell] of litCells)if(!currentCells.has(key)&&!cell.timer){
      cell.timer=setTimeout(()=>{cell.el.remove();litCells.delete(key)},1500);
    }
    if(reduced.matches||!following||preview||active!==null||now-lastAction<2000||cube.mode!=='river')return;
    const games={'03':'水塔','05':'足球场','17':'网球场','16':'公共池塘'};
    const near=sceneCenters.map(({scene,x,y})=>({scene,d:Math.hypot(x-cubePoint.x,y-cubePoint.y)})).filter(o=>o.d<145).sort((a,b)=>a.d-b.d);
    for(const {scene} of near){
      const key=(scene.dataset.originalId||'').replace('scene-','');
      if(now-(history.get(scene)??-Infinity)<15000)continue;
      const part=scene.querySelector('[data-original-id=balloon],[data-original-id=dish],[data-original-id=stage],.map-fire-flame');
      if(games[key]&&play[games[key]])play[games[key]](null);
      else if(part){
        const prop=part.dataset.originalId==='balloon'?{translate:['0 0','0 -10px','0 0']}:part.dataset.originalId==='dish'?{rotate:['0deg','-10deg','0deg']}:{opacity:[1,.32,1]};
        part.style.transformBox='fill-box';part.style.transformOrigin='center bottom';part.animate(prop,{duration:1250,easing:'ease-in-out'});
      }else continue;
      history.set(scene,now);lastAction=now;break;
    }
  }
  function frame(now) {
    request=undefined;
    const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(elapsed,.05);last=now;
    tickCube(dt,elapsed);lightGrid(now);
    host.classList.toggle('cube-motion-paused',!cube.running);
    if(fieldIntro>0&&visible&&cube.running)fieldIntro=Math.max(0,fieldIntro-dt);
    if(following&&fieldIntro<=0&&!preview&&hoverIndex===null){const w=fieldCover?940:host.closest(".atlas-cover") ? 810 : 660;target=limit({x:cubePoint.x-w/2,y:cubePoint.y-w*1120/3000,w,h:w*1120/1500});}
    const ease=reduced.matches?1:.13;
    let unsettled=false;
    for(const key of ['x','y','w','h']){
      const delta=target[key]-current[key];
      if(Math.abs(delta)>.04){current[key]+=delta*ease;unsettled=true;}else current[key]=target[key];
    }
    svg.setAttribute('viewBox',`${current.x} ${current.y} ${current.w} ${current.h}`);
    updateLabels();
    if(visible&&!document.hidden&&(cube.running||press||(show&&show!=='sleep')||wakes.length||unsettled))request=requestAnimationFrame(frame);
  }
  function invalidate(){if(request===undefined){last=performance.now();request=requestAnimationFrame(frame);}}
  const relayout=()=>{if(!lifetime.signal.aborted){labelLayoutDirty=true;invalidate();}};
  const resizeObserver=new ResizeObserver(relayout);resizeObserver.observe(host);resizeObserver.observe(card);
  document.fonts?.ready.then(relayout);
  const intersectionObserver=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)invalidate();else if(request!==undefined){cancelAnimationFrame(request);request=undefined;}
  });intersectionObserver.observe(host);
  listen(document,'visibilitychange',()=>{if(!document.hidden&&visible)invalidate();});
  $('#map-ride').setAttribute('aria-pressed',String(following));
  $('#map-hint').textContent=following?t('map.roaming'):t('map.free');
  setActive(null);invalidate();
  return{select,motion(value){cube=transition(cube,{type:'motion',value});if(!value){restSeconds=0;resetShow();}invalidate();},destroy(){clearTimeout(holdTimer);clearSelection();lifetime.abort();resizeObserver.disconnect();intersectionObserver.disconnect();if(request!==undefined)cancelAnimationFrame(request);delete host.dataset.mapTool;host.classList.remove('map-dragging');}};
}

// Original Atlas play scenes, scoped to a single mounted map.
function mountPlay(svg,parts,traveler,en,signal,isVisible){
  const requestAnimationFrame=callback=>window.requestAnimationFrame(t=>{if(!signal.aborted)callback(t)});
function localPoint(el,svgPt){
  const svg=el.ownerSVGElement;
  const m=svg.getScreenCTM()?.inverse().multiply(el.getScreenCTM());
  if(!m||!svgPt)return null;
  return new DOMPoint(svgPt.x,svgPt.y).matrixTransform(m.inverse());
}
function toRoot(svg,el,lx,ly){
  const m=svg.getScreenCTM()?.inverse().multiply(el.getScreenCTM());
  if(!m)return {x:lx,y:ly};
  const q=new DOMPoint(lx,ly).matrixTransform(m);
  return {x:q.x,y:q.y};
}

const playCtrl={};
function initPlayScenes(svg){

  const fxParent=document.createElementNS(NS,'g');
  fxParent.setAttribute('aria-hidden','true');fxParent.classList.add('atlas-play-fx');fxParent.setAttribute('pointer-events','none');
  const fxSibling=traveler;
  if(fxSibling&&fxSibling.parentNode)fxSibling.parentNode.insertBefore(fxParent,fxSibling);else svg.appendChild(fxParent);

  // 1) 水塔 (scene-03): 1:1 root-scale water gauge + top inflow stream & splash + 加水 progression
  const tower=parts['03'];
  if(tower){
    const gTower=document.createElementNS(NS,'g');fxParent.appendChild(gTower);
    const tl=toRoot(svg,tower,205.5,66),tr=toRoot(svg,tower,266.5,82);
    const pTop=toRoot(svg,tower,236,88),pBot=toRoot(svg,tower,236,186);
    const topPos=toRoot(svg,tower,236,64),badgePos=toRoot(svg,tower,236,44);
    const tankWpx=Math.max(24,tr.x-tl.x),tankHpx=Math.max(10,tr.y-tl.y);
    const pipeX=pTop.x-4.5,pipeTopY=pTop.y,pipeHmax=Math.max(36,pBot.y-pTop.y);

    const tankFrame=document.createElementNS(NS,'rect');
    tankFrame.setAttribute('x',tl.x.toFixed(1));tankFrame.setAttribute('y',tl.y.toFixed(1));
    tankFrame.setAttribute('width',tankWpx.toFixed(1));tankFrame.setAttribute('height',tankHpx.toFixed(1));
    tankFrame.setAttribute('rx','2');tankFrame.setAttribute('fill','#e6f1f3');tankFrame.setAttribute('stroke','#3c8d99');tankFrame.setAttribute('stroke-width','1.4');tankFrame.setAttribute('opacity','.58');
    const tankW=document.createElementNS(NS,'rect');
    tankW.setAttribute('x',(tl.x+1.5).toFixed(1));tankW.setAttribute('y',(tl.y+1).toFixed(1));
    tankW.setAttribute('width',(tankWpx-3).toFixed(1));tankW.setAttribute('height',(tankHpx-2).toFixed(1));
    tankW.setAttribute('rx','1.5');tankW.setAttribute('fill','#4b99a5');tankW.setAttribute('opacity','.82');

    const pipeBg=document.createElementNS(NS,'rect');
    pipeBg.setAttribute('x',pipeX.toFixed(1));pipeBg.setAttribute('y',pipeTopY.toFixed(1));
    pipeBg.setAttribute('width','9');pipeBg.setAttribute('height',pipeHmax.toFixed(1));
    pipeBg.setAttribute('rx','3');pipeBg.setAttribute('fill','#e6f1f3');pipeBg.setAttribute('stroke','#3c8d99');pipeBg.setAttribute('stroke-width','1.2');pipeBg.setAttribute('opacity','.58');
    const pipeW=document.createElementNS(NS,'rect');
    pipeW.setAttribute('x',(pipeX+1.2).toFixed(1));pipeW.setAttribute('y',(pipeTopY+1).toFixed(1));
    pipeW.setAttribute('width','6.6');pipeW.setAttribute('height',(pipeHmax-2).toFixed(1));
    pipeW.setAttribute('rx','2');pipeW.setAttribute('fill','#4b99a5');pipeW.setAttribute('opacity','.92');

    const inflow=document.createElementNS(NS,'line');
    inflow.setAttribute('x1',topPos.x.toFixed(1));inflow.setAttribute('y1',(topPos.y-30).toFixed(1));
    inflow.setAttribute('x2',topPos.x.toFixed(1));inflow.setAttribute('y2',(topPos.y+6).toFixed(1));
    inflow.setAttribute('stroke','#4b99a5');inflow.setAttribute('stroke-width','4');inflow.setAttribute('stroke-linecap','round');
    inflow.setAttribute('stroke-dasharray','6 5');inflow.setAttribute('opacity','0');

    const splashA=document.createElementNS(NS,'ellipse'),splashB=document.createElementNS(NS,'ellipse');
    for(const sp of [splashA,splashB]){
      sp.setAttribute('cx',topPos.x.toFixed(1));sp.setAttribute('cy',topPos.y.toFixed(1));
      sp.setAttribute('rx','10');sp.setAttribute('ry','3.5');sp.setAttribute('fill','none');
      sp.setAttribute('stroke','#3c8d99');sp.setAttribute('stroke-width','2');sp.setAttribute('opacity','0');
    }

    const levelTag=document.createElementNS(NS,'g');levelTag.setAttribute('opacity','0');
    levelTag.innerHTML=`<rect x="${(badgePos.x-54).toFixed(1)}" y="${(badgePos.y-24).toFixed(1)}" width="108" height="28" rx="14" fill="#353b3b" stroke="#fbf7ed" stroke-width="1.2"/>`
      +`<text x="${badgePos.x.toFixed(1)}" y="${(badgePos.y-5.5).toFixed(1)}" text-anchor="middle" font-size="13.5" font-weight="600" fill="#fbf7ed" font-family="PingFang SC, Microsoft YaHei, ui-monospace, monospace">加水 22%</text>`;
    const levelTxt=levelTag.querySelector('text');

    gTower.append(tankFrame,tankW,pipeBg,pipeW,inflow,splashA,splashB,levelTag);
    let level=0.22,anim=0,hideTagTimer=0;
    const renderLevel=(lv,filling)=>{
      const th=Math.max(2,(tankHpx-2)*lv),ty=tl.y+(tankHpx-1)-th;
      tankW.setAttribute('y',ty.toFixed(1));tankW.setAttribute('height',th.toFixed(1));
      const ph=Math.max(4,(pipeHmax-2)*lv),py=pipeTopY+(pipeHmax-1)-ph;
      pipeW.setAttribute('y',py.toFixed(1));pipeW.setAttribute('height',ph.toFixed(1));
      const pct=Math.round(lv*100);
      levelTxt.textContent=en?(pct+'%'):pct>=100?'已注满 100%':(filling?'加水 ':'水位 ')+pct+'%';
    };
    renderLevel(level,false);
    playCtrl['水塔']=()=>{
      if(level>=0.99)level=0.22;
      const start=level,target=Math.min(1,Number((start+0.28).toFixed(2))),t0=performance.now(),dur=900;
      const myAnim=++anim;
      levelTag.setAttribute('opacity','1');
      clearTimeout(hideTagTimer);
      
      const tick=t=>{
        if(anim!==myAnim)return;
        const k=Math.min(1,Math.max(0,(t-t0)/dur)),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
        level=start+(target-start)*e;renderLevel(level,k<1);
        if(k<1){
          inflow.setAttribute('opacity','.9');
          inflow.setAttribute('stroke-dashoffset',(-t*.06).toFixed(1));
          const p1=(t%420)/420,p2=((t+210)%420)/420;
          splashA.setAttribute('rx',(10+p1*26).toFixed(1));splashA.setAttribute('ry',(3.5+p1*9).toFixed(1));
          splashA.setAttribute('opacity',(.9*(1-p1)).toFixed(2));
          splashB.setAttribute('rx',(10+p2*26).toFixed(1));splashB.setAttribute('ry',(3.5+p2*9).toFixed(1));
          splashB.setAttribute('opacity',(.9*(1-p2)).toFixed(2));
        }else{
          inflow.setAttribute('opacity','0');splashA.setAttribute('opacity','0');splashB.setAttribute('opacity','0');
        }
        if(k<1)requestAnimationFrame(tick);
        else{
          renderLevel(target,false);
          hideTagTimer=setTimeout(()=>levelTag.setAttribute('opacity','0'),1400);
        }
      };
      requestAnimationFrame(tick);
    };
  }

  // 2) 足球场 (scene-05): 1:1 root-scale ball, arc trail, goal burst & crisp GOAL! stamp
  const field=parts['05'];
  if(field){
    const gField=document.createElementNS(NS,'g');fxParent.appendChild(gField);
    const center=toRoot(svg,field,0,0);
    const gL1=toRoot(svg,field,-106,-11),gL2=toRoot(svg,field,-97,11);
    const gR1=toRoot(svg,field,97,-11),gR2=toRoot(svg,field,106,11);

    const goalL=document.createElementNS(NS,'rect');
    goalL.setAttribute('x',Math.min(gL1.x,gL2.x).toFixed(1));goalL.setAttribute('y',Math.min(gL1.y,gL2.y).toFixed(1));
    goalL.setAttribute('width',Math.max(8,Math.abs(gL2.x-gL1.x)).toFixed(1));goalL.setAttribute('height',Math.max(18,Math.abs(gL2.y-gL1.y)).toFixed(1));
    goalL.setAttribute('rx','2');goalL.setAttribute('fill','#d96b38');goalL.setAttribute('opacity','0');

    const goalR=document.createElementNS(NS,'rect');
    goalR.setAttribute('x',Math.min(gR1.x,gR2.x).toFixed(1));goalR.setAttribute('y',Math.min(gR1.y,gR2.y).toFixed(1));
    goalR.setAttribute('width',Math.max(8,Math.abs(gR2.x-gR1.x)).toFixed(1));goalR.setAttribute('height',Math.max(18,Math.abs(gR2.y-gR1.y)).toFixed(1));
    goalR.setAttribute('rx','2');goalR.setAttribute('fill','#d96b38');goalR.setAttribute('opacity','0');

    const kickTrail=document.createElementNS(NS,'path');
    kickTrail.setAttribute('fill','none');kickTrail.setAttribute('stroke','#a96944');kickTrail.setAttribute('stroke-width','2.2');
    kickTrail.setAttribute('stroke-dasharray','4 3');kickTrail.setAttribute('opacity','0');

    const burst=document.createElementNS(NS,'circle');
    burst.setAttribute('fill','none');burst.setAttribute('stroke','#d96b38');burst.setAttribute('stroke-width','2.4');burst.setAttribute('opacity','0');

    const ball=document.createElementNS(NS,'g');
    ball.setAttribute('transform',`translate(${center.x.toFixed(1)} ${center.y.toFixed(1)})`);
    ball.innerHTML='<ellipse id="sbShadow" cx="0" cy="4.2" rx="6.2" ry="2.5" fill="#353b3b" opacity=".24"/>'
      +'<g id="sbBody"><circle r="6.6" fill="#ffffff" stroke="#353b3b" stroke-width="1.6"/>'
      +'<polygon points="0,-2.6 2.5,-0.8 1.5,2.1 -1.5,2.1 -2.5,-0.8" fill="#353b3b"/></g>';

    const callout=document.createElementNS(NS,'g');callout.setAttribute('opacity','0');
    callout.innerHTML='<rect x="-42" y="-15" width="84" height="28" rx="14" fill="#a96944" stroke="#fbf7ed" stroke-width="1.2"/>'
      +'<text x="0" y="4.5" text-anchor="middle" font-size="15" font-weight="700" letter-spacing="1.6" fill="#fbf7ed" font-family="Georgia,serif">GOAL!</text>';

    gField.append(goalL,goalR,kickTrail,burst,ball,callout);
    const sbBody=ball.querySelector('#sbBody'),sbShadow=ball.querySelector('#sbShadow');
    let kickAnim=0,altSide=1;
    playCtrl['足球场']=pt=>{
      const lp=pt?localPoint(field,pt):null;
      const side=lp?(lp.x>=0?1:-1):(altSide*=-1);
      const localTx=side>0?101:-101,localTy=(Math.random()-.5)*12;
      const localCx=localTx*.48,localCy=localTy*.45+(Math.random()-.5)*30;
      const target=toRoot(svg,field,localTx,localTy),ctrl=toRoot(svg,field,localCx,localCy);
      kickTrail.setAttribute('d',`M${center.x.toFixed(1)} ${center.y.toFixed(1)} Q${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${target.x.toFixed(1)} ${target.y.toFixed(1)}`);
      const myAnim=++kickAnim,t0=performance.now(),flyDur=620,holdDur=820,retDur=480;
      
      let scored=false;
      const tick=t=>{
        if(kickAnim!==myAnim)return;
        const e=Math.max(0,t-t0);
        if(e<=flyDur){
          const u=e/flyDur,k=1-Math.pow(1-u,2);
          const bx=(1-k)*(1-k)*center.x+2*(1-k)*k*ctrl.x+k*k*target.x;
          const by=(1-k)*(1-k)*center.y+2*(1-k)*k*ctrl.y+k*k*target.y;
          const lift=Math.sin(u*Math.PI)*20;
          ball.setAttribute('transform',`translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
          sbBody.setAttribute('transform',`translate(0 ${(-lift).toFixed(1)}) scale(${(1+lift*.022).toFixed(2)})`);
          sbShadow.setAttribute('opacity',(.24-lift*.008).toFixed(2));
          kickTrail.setAttribute('opacity',(.72*u).toFixed(2));
        }else if(e<=flyDur+holdDur){
          if(!scored){
            scored=true;
            burst.setAttribute('cx',target.x.toFixed(1));burst.setAttribute('cy',target.y.toFixed(1));
          }
          const h=(e-flyDur)/holdDur;
          kickTrail.setAttribute('opacity',(.65*(1-h)).toFixed(2));
          burst.setAttribute('r',(6+h*38).toFixed(1));burst.setAttribute('opacity',(.9*(1-h)).toFixed(2));
          (side>0?goalR:goalL).setAttribute('opacity',(.78*(1-h*.7)).toFixed(2));
          const cxPop=(center.x*0.3+target.x*0.7);
          callout.setAttribute('transform',`translate(${cxPop.toFixed(1)} ${(target.y-18-h*20).toFixed(1)}) scale(${(1+Math.sin(Math.min(1,h*2)*Math.PI)*.08).toFixed(2)})`);
          callout.setAttribute('opacity',Math.min(1,(1-h)*1.35).toFixed(2));
        }else if(e<=flyDur+holdDur+retDur){
          const r=(e-flyDur-holdDur)/retDur,ease=r<.5?2*r*r:1-Math.pow(-2*r+2,2)/2;
          const bx=target.x+(center.x-target.x)*ease,by=target.y+(center.y-target.y)*ease;
          ball.setAttribute('transform',`translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
          sbBody.setAttribute('transform','translate(0 0) scale(1)');sbShadow.setAttribute('opacity','.24');
          callout.setAttribute('opacity','0');burst.setAttribute('opacity','0');kickTrail.setAttribute('opacity','0');
          goalL.setAttribute('opacity','0');goalR.setAttribute('opacity','0');
        }else{
          ball.setAttribute('transform',`translate(${center.x.toFixed(1)} ${center.y.toFixed(1)})`);
          sbBody.setAttribute('transform','translate(0 0) scale(1)');
          goalL.setAttribute('opacity','0');goalR.setAttribute('opacity','0');callout.setAttribute('opacity','0');
          burst.setAttribute('opacity','0');kickTrail.setAttribute('opacity','0');
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
  }

  // 3) 网球场 (scene-17): 1:1 root-scale glowing ball + live arc trace + bold chalk bounce rings
  const tennisArt=parts['17'];
  if(tennisArt){
    const gTennis=document.createElementNS(NS,'g');fxParent.appendChild(gTennis);
    const marks=document.createElementNS(NS,'g');
    const arcTrace=document.createElementNS(NS,'path');
    arcTrace.setAttribute('fill','none');arcTrace.setAttribute('stroke','#a96944');arcTrace.setAttribute('stroke-width','1.8');arcTrace.setAttribute('opacity','0');
    const restPt=toRoot(svg,tennisArt,92,108);
    const tball=document.createElementNS(NS,'g');tball.setAttribute('transform',`translate(${restPt.x.toFixed(1)} ${restPt.y.toFixed(1)})`);
    tball.innerHTML='<ellipse id="tbShadow" cx="0" cy="3.8" rx="4.8" ry="2" fill="#353b3b" opacity=".24"/>'
      +'<circle id="tbDot" r="5.4" fill="#d8e359" stroke="#353b3b" stroke-width="1.4"/>';
    gTennis.append(marks,arcTrace,tball);
    const tbDot=tball.querySelector('#tbDot');
    let rallyAnim=0,courtIdx=0;
    const bounceMark=p=>{
      const c=document.createElementNS(NS,'circle');
      c.setAttribute('cx',p.x.toFixed(1));c.setAttribute('cy',p.y.toFixed(1));c.setAttribute('r','4');
      c.setAttribute('fill','none');c.setAttribute('stroke','#a96944');c.setAttribute('stroke-width','2.2');
      const d=document.createElementNS(NS,'circle');
      d.setAttribute('cx',p.x.toFixed(1));d.setAttribute('cy',p.y.toFixed(1));d.setAttribute('r','3.2');d.setAttribute('fill','#d96b38');
      marks.append(c,d);
      const t0=performance.now();
      const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/560));c.setAttribute('r',(4+k*18).toFixed(1));c.setAttribute('opacity',(.9*(1-k)).toFixed(2));d.setAttribute('opacity',(.85*(1-k)).toFixed(2));if(k<1)requestAnimationFrame(f);else{c.remove();d.remove();}};
      requestAnimationFrame(f);
    };
    playCtrl['网球场']=pt=>{
      const lp=pt?localPoint(tennisArt,pt):null;
      const useSecond=lp?lp.x>=136:(courtIdx++%2===1);
      const cx=useSecond?180:92;
      const pts=[[cx-12,114],[cx+13,63],[cx-10,112],[cx+11,65],[cx-14,113],[cx+8,62],[cx,108]].map(([x,y])=>toRoot(svg,tennisArt,x,y));
      const shotDur=370,myAnim=++rallyAnim;
      let lastLeg=-1;
      
      const t0=performance.now();
      const tick=t=>{
        if(rallyAnim!==myAnim)return;
        const elapsed=Math.max(0,t-t0),leg=Math.floor(elapsed/shotDur);
        if(leg>=pts.length-1){
          const end=pts[pts.length-1];
          tball.setAttribute('transform',`translate(${end.x.toFixed(1)} ${end.y.toFixed(1)})`);
          tbDot.setAttribute('transform','translate(0 0) scale(1)');
          arcTrace.setAttribute('opacity','0');
          return;
        }
        if(leg!==lastLeg){
          lastLeg=leg;
          if(leg>0){bounceMark(pts[leg]);}
          const pA=pts[leg],pB=pts[leg+1],mx=(pA.x+pB.x)/2,my=Math.min(pA.y,pB.y)-16;
          arcTrace.setAttribute('d',`M${pA.x.toFixed(1)} ${pA.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${pB.x.toFixed(1)} ${pB.y.toFixed(1)}`);
        }
        const u=(elapsed%shotDur)/shotDur;
        const x=pts[leg].x+(pts[leg+1].x-pts[leg].x)*u;
        const y=pts[leg].y+(pts[leg+1].y-pts[leg].y)*u;
        const arc=Math.sin(u*Math.PI)*16;
        arcTrace.setAttribute('opacity',(.55*Math.sin(u*Math.PI)).toFixed(2));
        tball.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        tbDot.setAttribute('transform',`translate(0 ${(-arc).toFixed(1)}) scale(${(1+arc*.022).toFixed(2)})`);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
  }

  // 4) 公共池塘 (scene-16): 1:1 root-scale vivid koi + wide bold concentric ripples + splash droplets
  const pond=parts['16'];
  if(pond){
    const gPond=document.createElementNS(NS,'g');fxParent.appendChild(gPond);
    const rippleLayer=document.createElementNS(NS,'g');rippleLayer.setAttribute('id','pondRipples');
    const fishLayer=document.createElementNS(NS,'g');fishLayer.setAttribute('id','pondFish');
    gPond.append(rippleLayer,fishLayer);
    const pMin=toRoot(svg,pond,54,102),pMax=toRoot(svg,pond,266,170);
    const minX=Math.min(pMin.x,pMax.x),maxX=Math.max(pMin.x,pMax.x);
    const minY=Math.min(pMin.y,pMax.y),maxY=Math.max(pMin.y,pMax.y);
    const fishColors=['#b65e37','#3c8d99','#353b3b','#cf7f4c','#2e6d77'];
    const fishes=Array.from({length:5},(_,i)=>{
      const g=document.createElementNS(NS,'g');
      g.innerHTML=`<path d="M-9,0 Q-2,-4.4 8,0 Q-2,4.4 -9,0Z M-9,0 L-14,-4 L-12.5,0 L-14,4Z" fill="${fishColors[i]}" stroke="#fbf7ed" stroke-width=".6" opacity=".94"/>`;
      fishLayer.appendChild(g);
      const cx=minX+(maxX-minX)*((i+1)/6),cy=minY+(maxY-minY)*(.35+(i%2)*.32);
      return {
        el:g,phase:i*1.3,cx,cy,rx:14+(i%3)*5,ry:6+(i%2)*4,
        x:cx,y:cy,vx:0,vy:0,scaredUntil:0,ang:0
      };
    });
    let lastFt=0;
    const swim=t=>{
      if(!document.hidden&&(isVisible()||!lastFt)){
        const dt=Math.min(.05,lastFt?(t-lastFt)/1000:.016);lastFt=t;
        for(const f of fishes){
          const homeX=f.cx+Math.cos(t*.00065+f.phase)*f.rx;
          const homeY=f.cy+Math.sin(t*.0009+f.phase*1.3)*f.ry;
          const scared=t<f.scaredUntil;
          if(!scared){
            f.vx+=(homeX-f.x)*2.6*dt;f.vy+=(homeY-f.y)*2.6*dt;
            f.vx*=Math.pow(.08,dt);f.vy*=Math.pow(.08,dt);
          }else{
            f.vx*=Math.pow(.35,dt);f.vy*=Math.pow(.35,dt);
          }
          f.x=Math.max(minX+6,Math.min(maxX-6,f.x+f.vx*dt));
          f.y=Math.max(minY+6,Math.min(maxY-6,f.y+f.vy*dt));
          const sp=Math.hypot(f.vx,f.vy);
          if(sp>1.2)f.ang=Math.atan2(f.vy,f.vx)*180/Math.PI;
          const wag=Math.sin(t*(scared?.032:.009)+f.phase)*(scared?13:5);
          f.el.setAttribute('transform',`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${(f.ang+wag).toFixed(1)})`);
        }
      }else lastFt=t;
      requestAnimationFrame(swim);
    };
    requestAnimationFrame(swim);
    playCtrl['公共池塘']=pt=>{
      const fallback=toRoot(svg,pond,160,137);
      const px=pt?Math.max(minX+4,Math.min(maxX-4,pt.x)):fallback.x;
      const py=pt?Math.max(minY+4,Math.min(maxY-4,pt.y)):fallback.y;
      
      for(let i=0;i<5;i++){
        const c=document.createElementNS(NS,'circle');
        c.setAttribute('cx',px.toFixed(1));c.setAttribute('cy',py.toFixed(1));c.setAttribute('r','4');
        c.setAttribute('fill','none');c.setAttribute('stroke',i%2?'#3c8d99':'#6fa2aa');
        c.setAttribute('stroke-width',i===0?'2.4':'1.8');
        rippleLayer.appendChild(c);
        const t0=performance.now()+i*105;
        const grow=t=>{const k=Math.min(1,(t-t0)/1100);if(k<0){requestAnimationFrame(grow);return;}
          c.setAttribute('r',(4+k*(46+i*6)).toFixed(1));c.setAttribute('opacity',(.9*(1-k)).toFixed(2));
          if(k<1)requestAnimationFrame(grow);else c.remove();};
        requestAnimationFrame(grow);
      }
      for(let j=0;j<6;j++){
        const a=j/6*Math.PI*2,drop=document.createElementNS(NS,'circle');
        drop.setAttribute('r','2.4');drop.setAttribute('fill','#3c8d99');rippleLayer.appendChild(drop);
        const t0=performance.now();
        const fly=t=>{const k=Math.min(1,Math.max(0,(t-t0)/420));
          drop.setAttribute('cx',(px+Math.cos(a)*(4+k*20)).toFixed(1));
          drop.setAttribute('cy',(py+Math.sin(a)*(4+k*14)-Math.sin(k*Math.PI)*12).toFixed(1));
          drop.setAttribute('opacity',(.9*(1-k)).toFixed(2));if(k<1)requestAnimationFrame(fly);else drop.remove();};
        requestAnimationFrame(fly);
      }
      const now=performance.now();
      for(const f of fishes){
        const dx=f.x-px,dy=f.y-py,d=Math.hypot(dx,dy)||1;
        if(d<110){
          const boost=115+Math.max(0,80-d)*.9;
          f.vx=dx/d*boost;f.vy=dy/d*boost;f.scaredUntil=now+1200;
        }
      }
    };
  }

  // 5) 国家公园 (scene-11): 1:1 root-scale campfire aura, dancing flames + drifting smoke puffs
  const camp=parts['11'];
  if(camp){
    const gCamp=document.createElementNS(NS,'g');fxParent.appendChild(gCamp);
    const firePos=toRoot(svg,camp,148,170);
    const halo=document.createElementNS(NS,'circle');
    halo.setAttribute('cx',firePos.x.toFixed(1));halo.setAttribute('cy',(firePos.y-4).toFixed(1));halo.setAttribute('r','34');
    halo.setAttribute('fill','#f4bf6e');halo.setAttribute('opacity','0');
    const flameOuter=document.createElementNS(NS,'path');
    flameOuter.setAttribute('d','M-10,4 Q-14,-8 -4,-19 Q-2,-7 4,-16 Q13,-6 9,4 Z');
    flameOuter.setAttribute('fill','#e37e3c');flameOuter.setAttribute('stroke','#a96944');flameOuter.setAttribute('stroke-width','1.2');
    const flameInner=document.createElementNS(NS,'path');
    flameInner.setAttribute('d','M-5,4 Q-6,-4 0,-11 Q5,-4 4,4 Z');
    flameInner.setAttribute('fill','#f8d16e');
    const fire=document.createElementNS(NS,'g');
    fire.setAttribute('transform',`translate(${firePos.x.toFixed(1)} ${firePos.y.toFixed(1)})`);
    fire.setAttribute('opacity','0');
    fire.append(flameOuter,flameInner);
    gCamp.append(halo,fire);
    let lit=false,smokeTimer=0,fireRaf=0;
    const smokePuff=()=>{
      const s=document.createElementNS(NS,'circle');
      s.setAttribute('cx',firePos.x.toFixed(1));s.setAttribute('cy',(firePos.y-18).toFixed(1));s.setAttribute('r','3');
      s.setAttribute('fill','none');s.setAttribute('stroke','#8f9589');s.setAttribute('stroke-width','1.5');
      gCamp.appendChild(s);
      const t0=performance.now(),drift=(Math.random()-.5)*12;
      const rise=t=>{const k=Math.min(1,Math.max(0,(t-t0)/1200));
        s.setAttribute('cx',(firePos.x+drift*k).toFixed(1));s.setAttribute('cy',(firePos.y-18-k*36).toFixed(1));
        s.setAttribute('r',(3+k*11).toFixed(1));s.setAttribute('opacity',(.6*(1-k)).toFixed(2));
        if(k<1)requestAnimationFrame(rise);else s.remove();};
      requestAnimationFrame(rise);
    };
    const dance=t=>{
      if(!lit){fireRaf=0;return;}
      if(!isVisible()){fireRaf=requestAnimationFrame(dance);return;}
      const sy=1+Math.sin(t*.014)*.12,sk=Math.cos(t*.019)*4;
      fire.setAttribute('transform',`translate(${firePos.x.toFixed(1)} ${firePos.y.toFixed(1)}) skewX(${sk.toFixed(1)}) scale(1 ${sy.toFixed(2)})`);
      halo.setAttribute('r',(32+Math.sin(t*.01)*4).toFixed(1));
      if(t-smokeTimer>650){smokeTimer=t;smokePuff();}
      fireRaf=requestAnimationFrame(dance);
    };
    playCtrl['国家公园']=()=>{
      lit=!lit;
      fire.setAttribute('opacity',lit?'.95':'0');
      halo.setAttribute('opacity',lit?'.3':'0');
      
      if(lit){smokeTimer=0;if(!fireRaf)fireRaf=requestAnimationFrame(dance);}
      else{smokePuff();}
    };
  }
}
  initPlayScenes(svg);
  return playCtrl;
}
