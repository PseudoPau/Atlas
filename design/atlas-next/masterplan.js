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
  const sceneIDs={graybox:'scene-13',createjunior:'scene-08','spatial-canvas':'scene-07',sitescout:'scene-01',aicad:'scene-12',eveneedle:'scene-02',morphogenesis:'scene-16','what-if':'scene-14',spark:'scene-15'};
  // Reuse the southeast production buildings; do not create another icon.
  const warehouse=svg.querySelector('#scene-14');
  if(warehouse){warehouse.dataset.project='What If';warehouse.dataset.name='What If';warehouse.dataset.interaction='Open What If';}
  const sparkScene=svg.querySelector('#scene-15');
  if(sparkScene){sparkScene.dataset.role='project';sparkScene.dataset.project='Spark';}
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
    graybox:['采石场','Quarry','从地形的切面，看一座虚构城市如何成形。','Look through the terrain into an imagined city.',['graybox','morphogenesis']],
    createjunior:['木工坊','Woodshop','从一块板材到一整排货架，看看构件如何拼装。','From a single board to a row of shelves.',['createjunior','aicad']],
    'spatial-canvas':['图书馆','Library','沿着一篇文章的线索，走进另一篇。','Follow a thread from one reading to the next.',['journal','spatial-canvas','spark']],
    sitescout:['热气球站','Balloon Dock','从空中看街区，再挑一处落脚开店。','Survey the streets and pick a spot for a shop.',['sitescout']],
    eveneedle:['观测站','Observatory','换一个观察位置，时间的刻度会变吗？','Does time look different from another viewpoint?',['eveneedle','graybox']],
    aicad:['调度站','Control Room','把货架排进仓库，给人和货物留出通道。','Arrange shelves and leave room for circulation.',['aicad','sitescout']],
    morphogenesis:['水边花园','Water Garden','看形态如何生长，也可以去雪地里散步。','Watch patterns grow or take a walk in the snow.',['morphogenesis','snow-walk']],
    'what-if':['邮局','Post Office','收一件意外的礼物，翻翻这次来访的记录。','Unwrap a surprise or revisit your journey.',['what-if','guestbook']],
    spark:['游乐场','Playground','拖动透镜，或带着同伴一起走。','Move a lens or lead a companion.',['spark','tandem','snow-walk']]
  };
  const stops=projects.map(p=>places[p.id]||[p.title,p.title,p.subtitle,p.subtitle,[p.id]]);
  const placeName=i=>stops[i][en?1:0];
  const information=[
    {id:'studio',title:tr('工作室','Studio'),sceneID:'scene-18'}
  ].map(entry=>({...entry,scene:svg.querySelector(`#${entry.sceneID}`)}));
  const campScene=svg.querySelector('#scene-11');
  const camp=campScene?.querySelector('#camping');
  const labelScenes=[...scenes,...information.map(entry=>entry.scene)];
  const site=svg.querySelector('#site');
  site.setAttribute('fill','var(--map-paper)');
  site.setAttribute('stroke','var(--map-fine)');
  const route=svg.querySelector('#river-route');
  const routePaths=[...route.querySelectorAll('path')];
  routePaths[0].setAttribute('stroke','var(--map-route)');
  routePaths[1].setAttribute('stroke','var(--map-paper)');
  routePaths[2].setAttribute('stroke','var(--blue)');
  const river=routePaths[0];
  svg.querySelectorAll('[data-role="wip"],#scene-number-reference').forEach(el=>el.remove());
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
  function toggleFire(){stopRide();marks.fire=!marks.fire;syncFire();if(campScene)approachScene(campScene);invalidate();}
  function clickMark(scene){
    if(reduced.matches||scene.classList.contains('map-active'))return;
    scene.classList.remove('map-clicked');void scene.getBoundingClientRect();scene.classList.add('map-clicked');
    const done=event=>{if(event.target!==scene||!['atlas-object-ack','atlas-negative-ack'].includes(event.animationName))return;scene.classList.remove('map-clicked');scene.removeEventListener('animationend',done);};
    scene.addEventListener('animationend',done,{signal:lifetime.signal});
  }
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
        shape.style.setProperty('--atlas-emphasis-width',String(Number((width*1.32).toFixed(3))));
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
    const hovered=new Set(),focused=new Set();
    const sync=()=>{const value=hovered.size>0||focused.size>0;scene.classList.toggle('map-hover',value);controls.forEach(el=>el.classList.toggle('map-hover',value));invalidate();};
    [scene,...controls].forEach(el=>{
      listen(el,'pointerenter',()=>{hovered.add(el);sync();});
      listen(el,'pointerleave',()=>{hovered.delete(el);sync();});
      listen(el,'focus',()=>{if(el.matches(':focus-visible'))focused.add(el);sync();});
      listen(el,'blur',()=>{focused.delete(el);sync();});
    });
  }
  let active=null,visible=false,following=playing,progress=.13;
  let cube={mode:'river',running:playing};
  let cubePoint=river.getPointAtLength(progress*total),journey=null;
  let nearbyScene=null,idle=0,phase=0,show=null,showTime=0,press=null,holdTimer=null;
  let wakeClock=0,wakes=[];
  const pose=traveler.querySelector('.cube-pose'),shadow=traveler.querySelector('.cube-shadow');
  const wakeLayer=document.createElementNS(NS,'g');wakeLayer.classList.add('cube-wakes');wakeLayer.setAttribute('aria-hidden','true');svg.insertBefore(wakeLayer,traveler);fx.setAttribute('aria-hidden','true');

  const flowerElements=()=>fx.querySelectorAll('.map-flower');
  const hint=key=>{$('#map-hint').textContent=t(key);};
  function nearestRiver(point){let best=0,dist=Infinity;for(let k=0;k<riverSamples.length;k++){const p=riverSamples[k],d=Math.hypot(p.x-point.x,p.y-point.y);if(d<dist){dist=d;best=k;}}return Math.min(total,best*8);}
  function playShow(kind){if(show==='flex'&&kind!=='flex')return;show=kind;showTime=0;idle=0;invalidate();}
  function resetShow(){show=null;showTime=0;idle=0;}
  function ensureRunning(){if(!cube.running)onPlay?.();}
  function approachScene(scene){
    const b=scene.getBBox(),matrix=svg.getCTM().inverse().multiply(scene.getCTM());
    const p=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(matrix);
    const corners=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix));
    const left=Math.min(...corners.map(q=>q.x)),right=Math.max(...corners.map(q=>q.x)),top=Math.min(...corners.map(q=>q.y)),bottom=Math.max(...corners.map(q=>q.y));
    let candidates=[{x:left-13,y:p.y},{x:right+13,y:p.y},{x:p.x,y:top-13},{x:p.x,y:bottom+13}];
    if(scene===campScene&&firePoint)candidates=[{x:firePoint.x-23,y:firePoint.y+7},{x:firePoint.x+23,y:firePoint.y+7}];
    candidates.sort((a,b)=>Math.hypot(a.x-cubePoint.x,a.y-cubePoint.y)-Math.hypot(b.x-cubePoint.x,b.y-cubePoint.y));
    ensureRunning();cube=transition(cube,{type:'visit'});resetShow();journey={dest:candidates[0],scene};invalidate();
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
  function tickCube(dt){
    const advancing=cube.running&&!press&&show!=='flex'&&visible&&!document.hidden;
    if(advancing&&journey){
      const {dest,scene}=journey,dx=dest.x-cubePoint.x,dy=dest.y-cubePoint.y,d=Math.hypot(dx,dy),step=reduced.matches?d:dt*240;
      if(d<=step+.1){cubePoint={x:dest.x,y:dest.y};journey=null;cube=transition(cube,{type:'arrive'});if(scene){clickMark(scene);playShow('celebrate');hint('map.cubeArrived');}}
      else cubePoint={x:cubePoint.x+dx/d*step,y:cubePoint.y+dy/d*step};
    }else if(advancing&&cube.mode==='river'){progress=(progress+dt/75)%1;cubePoint=river.getPointAtLength(progress*total);}
    const moving=advancing&&cube.mode!=='parked',water=cube.mode==='river';
    if(cube.mode==='parked'&&!show&&!press&&cube.running){idle+=dt;if(idle>=15)playShow('sleep');}else if(cube.mode!=='parked')idle=0;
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
  function stopRide(){following=false;$('#map-ride').setAttribute('aria-pressed','false');}
  const card=$('#map-card');
  const cardLeader=document.createElementNS(NS,'path');
  cardLeader.classList.add('field-card-leader');leaderLayer.append(cardLeader);
  const cardAnchor=document.createElementNS(NS,'circle');
  cardAnchor.classList.add('field-card-anchor');cardAnchor.setAttribute('r','3');cardAnchor.setAttribute('visibility','hidden');leaderLayer.append(cardAnchor);
  function setActive(index) {
    active=index;
    scenes.forEach((scene,i)=>{scene.classList.toggle('map-active',i===index);if(i===index)scene.classList.remove('map-clicked');});
    labels.slice(0,projects.length).forEach((label,i)=>label.setAttribute('aria-pressed',String(i===index)));
    chips.forEach((chip,i)=>chip.setAttribute('aria-pressed',String(i===index)));
    if(index===null){
      card.hidden=true;cardLeader.setAttribute('d','');cardAnchor.setAttribute('visibility','hidden');
    }else{
      const stop=stops[index];
      $('#map-card-number').textContent='';
      $('#map-card-type').textContent=en?'ATLAS':stop[1].toUpperCase();
      $('#map-focus-title').textContent=placeName(index);
      $('#map-focus-summary').textContent=stop[en?3:2];
      const actions=card.querySelector('.field-card-actions');
      actions.replaceChildren();
      for(const id of stop[4]){
        const work=works.find(w=>w.id===id);
        const url=work&&[work.case,...(work.links||[]).map(l=>l.url)].find(u=>/^https:\/\//.test(u));
        const link=document.createElement(url||id==='journal'?'a':'button');
        link.textContent=(work?(id==='snow-walk'?'Snow Walk':work.title):id==='journal'?tr('文章','Journal'):tr('来访记录','Guestbook'))+(url?' ↗':'');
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
    if(active===null)return;
    const index=active;setActive(null);
    if(restoreFocus)($('#masterplan summary')||chips[index])?.focus({preventScroll:true});
  }
  function select(index){if(active!==null&&active!==index)clearSelection();}
  function positionCard(rect,box,obstacles){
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
      const own=area(b,box),cover=obstacles.reduce((sum,o)=>sum+area(b,o),0);
      candidates.push({x,y,score:own*80+cover*8+Math.hypot(cx-x-w/2,cy-y-h/2)});
    }
    candidates.sort((a,b)=>a.score-b.score);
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
  function focus(index) {
    if(active===index){clearSelection();$('#map-hint').textContent=t('map.free');return;}
    stopRide();setActive(index);onSelect(index);clickMark(scenes[index]);
    const scene=scenes[index],b=scene.getBBox();
    // getCTM includes the current viewBox transform. Convert through the root.
    const localToRoot=svg.getCTM().inverse().multiply(scene.getCTM());
    const point=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(localToRoot);
    const w=700,h=w*1120/1500;
    target=limit({x:point.x-w/2,y:point.y-h/2,w,h});
    approachScene(scene);
    $('#map-hint').textContent=t('map.focus',{title:placeName(index)});
    invalidate();
  }
  scenes.forEach((scene,index)=>{
    scene.classList.add('map-piece');
    scene.addEventListener('click',()=>{if(!suppressClick)focus(index);});
    const label=document.createElement('button');
    label.className='map-label';label.textContent=placeName(index);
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
    bindFeedback(scene,[label,chip]);
  });
  information.forEach(entry=>{
    entry.scene.classList.add('map-information-piece');
    const open=()=>{clearSelection();clickMark(entry.scene);onInfo(entry.id);};
    entry.scene.addEventListener('click',()=>{if(!suppressClick)open();});
    const label=document.createElement('button');
    label.className='map-label info-label';
    label.textContent=entry.title;
    label.hidden=true;
    label.setAttribute('aria-label',t('map.openLabel',{title:entry.title}));
    label.addEventListener('click',open);
    $('#map-labels').append(label);labels.push(label);
    const leader=document.createElementNS(NS,'path');
    leaderLayer.append(leader);leaders.push(leader);
    const link=document.createElement('button');
    link.textContent=entry.title;
    link.addEventListener('click',open);
    $('#map-information').append(link);
    bindFeedback(entry.scene,[label,link]);
  });
  if(fire){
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
    following=!following;if(following){clearSelection();if(cube.mode!=='river')rejoinRiver();}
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
    drag.moved=true;suppressClick=true;stopRide();host.classList.add('map-dragging');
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
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  function updateLabels() {
    const rect=host.getBoundingClientRect();
    const placed=[];
    const candidates=[];
    const localBox=element=>{
      const b=element.getBoundingClientRect();
      return{left:b.left-rect.left-9,right:b.right-rect.left+9,top:b.top-rect.top-9,bottom:b.bottom-rect.top+9};
    };
    const obstacles=artwork.map(localBox);
    const walker=obstacles.at(-1);
    const wx=(walker.left+walker.right)/2,wy=(walker.top+walker.bottom)/2;
    const cardBounds=active===null?null:positionCard(rect,localBox(scenes[active]),obstacles);
    if(cardBounds)obstacles.push(cardBounds);
    labelScenes.forEach((scene,i)=>{
      if(i===active&&cardBounds){labels[i].hidden=true;leaders[i].setAttribute('d','');return;}
      const box=localBox(scene);
      const x=(box.left+box.right)/2,y=box.top;
      const distance=Math.hypot(Math.max(0,box.left-wx,wx-box.right),Math.max(0,box.top-wy,wy-box.bottom));
      if(distance>Math.min(180,rect.width*.22)&&!scene.classList.contains('map-hover')&&document.activeElement!==labels[i]){
        labels[i].hidden=true;leaders[i].setAttribute('d','');return;
      }
      labels[i].hidden=box.right<8||box.left>rect.width-8||box.bottom<55||box.top>rect.height-8;
      if(labels[i].hidden){leaders[i].setAttribute('d','');return;}
      const w=labels[i].offsetWidth,h=labels[i].offsetHeight;
      candidates.push({i,anchorX:x,anchorY:y,w,h,box});
    });
    // Reserve the artwork itself, not just neighbouring text. If the viewport
    // is too crowded, the permanent navigation below remains available.
    candidates.sort((a,b)=>(a.i===active?-1:b.i===active?1:a.anchorY-b.anchorY));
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
        if(![...obstacles,...placed].some(other=>overlaps(bounds,other)))positions.push({x,y,bounds,score:Math.hypot(x-anchorX,y-anchorY)});
      }
      positions.sort((a,b)=>a.score-b.score);
      const position=positions[0];
      labels[i].hidden=!position;
      if(!position){leaders[i].setAttribute('d','');return;}
      const {x,y,bounds}=position;
      placed.push(bounds);
      labels[i].style.left=`${x}px`;
      labels[i].style.top=`${y}px`;
      const endX=clamp(x,box.left,box.right),endY=y>box.bottom?box.bottom:box.top;
      const startY=y>box.bottom?y-h:y;
      leaders[i].setAttribute('d',Math.hypot(x-endX,startY-endY)>12?`M${x} ${startY}L${endX} ${endY}`:'');
    });
  }
  function frame(now) {
    request=undefined;
    const dt=Math.min((now-last)/1000,.05);last=now;
    tickCube(dt);
    host.classList.toggle('cube-motion-paused',!cube.running);
    if(following){const w=660;target=limit({x:cubePoint.x-w/2,y:cubePoint.y-w*1120/3000,w,h:w*1120/1500});}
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
  const resizeObserver=new ResizeObserver(invalidate);resizeObserver.observe(host);
  const intersectionObserver=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)invalidate();else if(request!==undefined){cancelAnimationFrame(request);request=undefined;}
  });intersectionObserver.observe(host);
  listen(document,'visibilitychange',()=>{if(!document.hidden&&visible)invalidate();});
  $('#map-ride').setAttribute('aria-pressed',String(following));
  $('#map-hint').textContent=following?t('map.roaming'):t('map.free');
  setActive(null);invalidate();
  return{select,motion(value){cube=transition(cube,{type:'motion',value});if(!value)resetShow();invalidate();},destroy(){clearTimeout(holdTimer);clearSelection();lifetime.abort();resizeObserver.disconnect();intersectionObserver.disconnect();if(request!==undefined)cancelAnimationFrame(request);delete host.dataset.mapTool;host.classList.remove('map-dragging');}};
}
