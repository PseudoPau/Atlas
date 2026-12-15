const NS='http://www.w3.org/2000/svg';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export async function createMasterplan({projects,onSelect,onOpen,onInfo,onPlay,playing,t:translate}) {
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
    if(stroke&&stroke!=='none')el.setAttribute('stroke',stroke==='#ffffff'?'var(--paper)':stroke==='#353b3b'?'var(--map-strong)':'var(--map-fine)');
    const fill=el.getAttribute('fill');
    if(fill&&fill!=='none')el.setAttribute('fill',/^(#ffffff|white|#fafbf9|#f8f9f7|#f6f7f4)$/.test(fill)?'var(--paper)':/^(#353b3b|#737c77|#626a66)$/.test(fill)?'var(--map-strong)':'var(--map-wash)');
  });
  const sceneIDs={graybox:'scene-13',createjunior:'scene-08','spatial-canvas':'scene-07',sitescout:'scene-01',aicad:'scene-12',eveneedle:'scene-02',morphogenesis:'scene-16','what-if':'scene-what-if'};
  if(projects.some(project=>project.id==='what-if')){
    const scene=document.createElementNS(NS,'g');
    scene.id='scene-what-if';
    scene.setAttribute('transform','translate(1350 455)');
    scene.setAttribute('data-role','project');
    scene.setAttribute('fill','var(--paper)');
    scene.setAttribute('stroke','var(--map-strong)');
    scene.setAttribute('stroke-width','1.1');
    scene.innerHTML='<path d="M-48 -27H48V27H-48Z M-48 -27L0 5 48 -27 M-48 27L-16 -6 M48 27L16 -6"/><path d="M0 -8V-43 M0 -43Q-15 -54 -27 -45 M0 -43Q15 -54 27 -45" fill="none"/><circle cx="-27" cy="-45" r="4"/><circle cx="27" cy="-45" r="4"/>';
    svg.append(scene);
  }
  const scenes=projects.map(project=>svg.querySelector(`#${sceneIDs[project.id]}`));
  const information=[
    {id:'spark',title:'Spark',sceneID:'scene-15'},
    {id:'cv',title:'CV',sceneID:'scene-09'},
    {id:'about',title:'About',sceneID:'scene-18'},
    {id:'github',title:'GitHub',sceneID:'scene-20'},
    {id:'guestbook',title:'Guestbook',sceneID:'scene-23'}
  ].map(entry=>({...entry,scene:svg.querySelector(`#${entry.sceneID}`)}));
  const labelScenes=[...scenes,...information.map(entry=>entry.scene)];
  const site=svg.querySelector('#site');
  site.setAttribute('fill','var(--paper)');
  site.setAttribute('stroke','var(--map-fine)');
  const route=svg.querySelector('#river-route');
  const routePaths=[...route.querySelectorAll('path')];
  routePaths[0].setAttribute('stroke','var(--map-route)');
  routePaths[1].setAttribute('stroke','var(--paper)');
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
  traveler.innerHTML='<ellipse cx="0" cy="8" rx="12" ry="4" fill="var(--blue)" opacity=".1"/><path d="M-9-5 0-10 9-5 0 0Z" fill="var(--hot)"/><path d="M-9-5 0 0v11L-9 6Z" fill="var(--hot)"/><path d="M0 0 9-5V6L0 11Z" fill="var(--hot)"/><path d="M-9-5 0-10 9-5V6L0 11-9 6Z M-9-5 0 0 9-5 M0 0v11" fill="none" stroke="var(--paper)" stroke-width=".6"/>';
  svg.append(traveler);
  const total=river.getTotalLength();
  let active=0,live=playing,visible=false,following=playing,progress=.13;
  let current={x:0,y:0,w:1500,h:1120},target={...current};
  let request,last=performance.now(),drag=null,suppressClick=false;
  const labels=[],chips=[],leaders=[];
  const leaderLayer=document.createElementNS(NS,'svg');
  leaderLayer.classList.add('map-leaders');
  leaderLayer.setAttribute('aria-hidden','true');
  $('#map-labels').append(leaderLayer);
  function stopRide(){following=false;$('#map-ride').setAttribute('aria-pressed','false');}
  function select(index) {
    active=index;
    $('#map-open').textContent=projects[index].id==='morphogenesis'?t('work.open')+' ↗':t('map.read');
    $('#map-focus-title').textContent=projects[index].title;
    $('#map-focus-summary').textContent=projects[index].subtitle;
    scenes.forEach((scene,i)=>scene.classList.toggle('map-active',i===index));
    labels.slice(0,projects.length).forEach((label,i)=>label.setAttribute('aria-pressed',String(i===index)));
    chips.forEach((chip,i)=>chip.setAttribute('aria-pressed',String(i===index)));
    invalidate();
  }
  function limit(view) {
    view.w=clamp(view.w,360,1500);view.h=view.w*1120/1500;
    view.x=clamp(view.x,-100,1600-view.w);view.y=clamp(view.y,-80,1200-view.h);
    return view;
  }
  function focus(index) {
    stopRide();onSelect(index);
    const scene=scenes[index],b=scene.getBBox();
    // getCTM includes the current viewBox transform. Convert through the root.
    const localToRoot=svg.getCTM().inverse().multiply(scene.getCTM());
    const point=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(localToRoot);
    const w=700,h=w*1120/1500;
    target=limit({x:point.x-w/2,y:point.y-h/2,w,h});
    $('#map-hint').textContent=t('map.focus',{title:projects[index].title});
    invalidate();
  }
  scenes.forEach((scene,index)=>{
    scene.classList.add('map-piece');
    scene.addEventListener('click',()=>{if(!suppressClick)focus(index);});
    const label=document.createElement('button');
    label.className='map-label';label.textContent=projects[index].title;
    label.hidden=true;
    label.setAttribute('aria-label',t('map.focusLabel',{title:projects[index].title}));
    label.addEventListener('click',()=>focus(index));
    $('#map-labels').append(label);labels.push(label);
    const leader=document.createElementNS(NS,'path');
    leaderLayer.append(leader);leaders.push(leader);
    const chip=document.createElement('button');
    chip.textContent=projects[index].title;
    chip.addEventListener('click',()=>focus(index));
    $('#map-projects').append(chip);chips.push(chip);
  });
  information.forEach(entry=>{
    entry.scene.classList.add('map-information-piece');
    entry.scene.addEventListener('click',()=>{if(!suppressClick)onInfo(entry.id);});
    const label=document.createElement('button');
    label.className='map-label info-label';
    label.textContent=entry.title;
    label.hidden=true;
    label.setAttribute('aria-label',t('map.openLabel',{title:entry.title}));
    label.addEventListener('click',()=>onInfo(entry.id));
    $('#map-labels').append(label);labels.push(label);
    const leader=document.createElementNS(NS,'path');
    leaderLayer.append(leader);leaders.push(leader);
    const link=document.createElement('button');
    link.textContent=entry.title;
    link.addEventListener('click',()=>onInfo(entry.id));
    $('#map-information').append(link);
  });
  $('#map-open').addEventListener('click',()=>onOpen(active));
  const setView=(w,cx=current.x+current.w/2,cy=current.y+current.h/2)=>{
    stopRide();const h=w*1120/1500;target=limit({x:cx-w/2,y:cy-h/2,w,h});invalidate();
  };
  $('#map-plus').addEventListener('click',()=>setView(current.w*.72));
  $('#map-minus').addEventListener('click',()=>setView(current.w/ .72));
  $('#map-reset').addEventListener('click',()=>{
    stopRide();target={x:0,y:0,w:1500,h:1120};
    $('#map-hint').textContent=t('map.free');invalidate();
  });
  $('#map-ride').addEventListener('click',()=>{
    following=!following;
    $('#map-ride').setAttribute('aria-pressed',String(following));
    $('#map-hint').textContent=following?t('map.following'):t('map.stopped');
    if(following&&!live)onPlay?.();
    invalidate();
  });
  host.addEventListener('pointerdown',event=>{
    if(event.target.closest('button')||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,view:{...current},moved:false};
    suppressClick=false;
  });
  host.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    drag.moved=true;suppressClick=true;stopRide();
    host.setPointerCapture(event.pointerId);
    const scale=Math.min(host.clientWidth/current.w,host.clientHeight/current.h);
    target=limit({...drag.view,x:drag.view.x-dx/scale,y:drag.view.y-dy/scale});
    current={...target};invalidate();
  });
  const release=event=>{
    if(!drag||event.pointerId!==drag.id)return;
    if(host.hasPointerCapture(event.pointerId))host.releasePointerCapture(event.pointerId);
    drag=null;
  };
  host.addEventListener('pointerup',release);host.addEventListener('pointercancel',release);
  const artwork=[...svg.querySelectorAll('[data-role]'),traveler];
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
    labelScenes.forEach((scene,i)=>{
      const box=localBox(scene);
      const x=(box.left+box.right)/2,y=box.top;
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
      for(let step=-5;step<=5;step++)ys.push(anchorY+step*(h+12));
      for(const rawX of xs)for(const rawY of ys){
        const x=clamp(rawX,w/2+12,rect.width-w/2-12);
        const y=clamp(rawY,58+h,rect.height-12);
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
    if(live&&visible&&!document.hidden)progress=(progress+dt/75)%1;
    const point=river.getPointAtLength(progress*total);
    traveler.setAttribute('transform',`translate(${point.x} ${point.y})`);
    if(following){const w=660;target=limit({x:point.x-w/2,y:point.y-w*1120/3000,w,h:w*1120/1500});}
    const ease=live ? .13 : 1;
    let unsettled=false;
    for(const key of ['x','y','w','h']){
      const delta=target[key]-current[key];
      if(Math.abs(delta)>.04){current[key]+=delta*ease;unsettled=true;}else current[key]=target[key];
    }
    svg.setAttribute('viewBox',`${current.x} ${current.y} ${current.w} ${current.h}`);
    updateLabels();
    if(visible&&!document.hidden&&(live||unsettled))request=requestAnimationFrame(frame);
  }
  function invalidate(){if(request===undefined){last=performance.now();request=requestAnimationFrame(frame);}}
  new ResizeObserver(invalidate).observe(host);
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)invalidate();else if(request!==undefined){cancelAnimationFrame(request);request=undefined;}
  }).observe(host);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible)invalidate();});
  $('#map-ride').setAttribute('aria-pressed',String(following));
  $('#map-hint').textContent=following?t('map.roaming'):t('map.free');
  select(0);invalidate();
  return{select,motion(value){live=value;invalidate();}};
}
