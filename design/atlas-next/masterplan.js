const NS='http://www.w3.org/2000/svg';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export async function createMasterplan({projects,onSelect,onReview,cardArt,onInfo,onPlay,playing,marks={flowers:[],fire:false},t:translate}) {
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
  const campScene=svg.querySelector('#scene-11');
  const camp=campScene?.querySelector('#camping');
  const labelScenes=[...scenes,...information.map(entry=>entry.scene),...(camp?[campScene]:[])];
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
  const lifetime=new AbortController();
  const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal:lifetime.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fx=document.createElementNS(NS,'g');fx.classList.add('map-world-marks');svg.insertBefore(fx,traveler);
  const riverSamples=Array.from({length:Math.ceil(total/8)+1},(_,n)=>river.getPointAtLength(Math.min(total,n*8)));
  const rootPoint=(event)=>{const matrix=svg.getScreenCTM();return matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;};
  const canPlant=(p)=>{if(!p||p.x<0||p.x>1500||p.y<0||p.y>1120)return false;const matrix=site.getScreenCTM();if(!matrix)return false;const local=p.matrixTransform(svg.getScreenCTM()).matrixTransform(matrix.inverse());return site.isPointInFill(local)&&!riverSamples.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<14);};
  function flower(p,animate=false){
    const g=document.createElementNS(NS,'g');g.setAttribute('transform',`translate(${p.x} ${p.y})`);g.classList.add('map-flower');
    g.innerHTML='<g class="map-mark-glyph"><path d="M0 1V10 M0 7Q-6 4-6 8 M0 8Q6 5 6 8"/><path d="M0 0C-11-2-7-11 0-5C7-11 11-2 0 0C7 6-7 6 0 0Z"/><circle cx="0" cy="-1" r="1.6" class="map-mark-accent"/></g>';
    if(animate)g.classList.add('map-mark-new');fx.append(g);return g;
  }
  marks.flowers.forEach(p=>flower(p));
  let fire=null,fireLabel=null,fireButton=null;
  if(camp){
    const p=new DOMPoint(148,170).matrixTransform(svg.getCTM().inverse().multiply(camp.getCTM()));
    fire=document.createElementNS(NS,'g');fire.setAttribute('transform',`translate(${p.x} ${p.y})`);fire.classList.add('map-fire');
    fire.innerHTML='<circle class="map-fire-aura" cy="-3" r="16"/><g class="map-fire-flame"><path d="M-7 3Q-11-5-3-14Q-1-5 3-11Q10-4 7 3Z"/><path d="M-3 3Q-4-2 0-7Q5-2 3 3Z" class="map-mark-accent"/></g><path class="map-fire-smoke" d="M0-17Q8-23 1-29Q-4-34 3-39"/>';
    fx.append(fire);
  }
  function syncFire(){fire?.classList.toggle('is-lit',marks.fire);campScene?.classList.toggle('map-lit',marks.fire);[fireLabel,fireButton].forEach(el=>{if(el){el.setAttribute('aria-pressed',String(marks.fire));el.textContent=t(marks.fire?'map.fireOff':'map.fireOn');}});}
  function toggleFire(){marks.fire=!marks.fire;syncFire();$('#map-hint').textContent=t(marks.fire?'map.fireLit':'map.fireOut');invalidate();}
  function clickMark(scene){
    scene.classList.remove('map-clicked');void scene.getBoundingClientRect();scene.classList.add('map-clicked');
    scene.addEventListener('animationend',()=>scene.classList.remove('map-clicked'),{once:true});
  }
  function bindFeedback(scene,controls){
    scene.classList.add('map-interactive');
    const b=scene.getBBox(),hit=document.createElementNS(NS,'rect');
    for(const [k,v] of Object.entries({x:b.x,y:b.y,width:b.width,height:b.height,fill:'transparent',stroke:'none','pointer-events':'all'}))hit.setAttribute(k,v);
    scene.insertBefore(hit,scene.firstChild);
    const set=value=>{scene.classList.toggle('map-hover',value);controls.forEach(el=>el.classList.toggle('map-hover',value));};
    [scene,...controls].forEach(el=>{el.addEventListener('pointerenter',()=>set(true));el.addEventListener('pointerleave',()=>set(false));el.addEventListener('focus',()=>set(true));el.addEventListener('blur',()=>set(false));});
  }
  let active=null,live=playing,visible=false,following=playing,progress=.13;
  let current={x:0,y:0,w:1500,h:1120},target={...current};
  let request,last=performance.now(),drag=null,suppressClick=false;
  const labels=[],chips=[],leaders=[];
  const leaderLayer=document.createElementNS(NS,'svg');
  leaderLayer.classList.add('map-leaders');
  leaderLayer.setAttribute('aria-hidden','true');
  $('#map-labels').append(leaderLayer);
  function stopRide(){following=false;$('#map-ride').setAttribute('aria-pressed','false');}
  const card=$('#map-card'), visit=$('#map-open');
  const cardLeader=document.createElementNS(NS,'path');
  cardLeader.classList.add('field-card-leader');leaderLayer.append(cardLeader);
  const cardAnchor=document.createElementNS(NS,'circle');
  cardAnchor.classList.add('field-card-anchor');cardAnchor.setAttribute('r','3');cardAnchor.setAttribute('visibility','hidden');leaderLayer.append(cardAnchor);
  function setActive(index) {
    active=index;
    scenes.forEach((scene,i)=>scene.classList.toggle('map-active',i===index));
    labels.slice(0,projects.length).forEach((label,i)=>label.setAttribute('aria-pressed',String(i===index)));
    chips.forEach((chip,i)=>chip.setAttribute('aria-pressed',String(i===index)));
    if(index===null){
      card.hidden=true;cardLeader.setAttribute('d','');cardAnchor.setAttribute('visibility','hidden');
    }else{
      const p=projects[index];
      $('#map-card-number').textContent=String(index+1).padStart(2,'0');
      $('#map-card-art').innerHTML=cardArt(p.id);
      $('#map-card-type').textContent=p.type||'';
      $('#map-card-stage').textContent=p.stageLabel||'';
      $('#map-focus-title').textContent=p.title;
      $('#map-focus-summary').textContent=p.subtitle;
      const url=[p.case,...(p.links??[]).map(link=>link.url)].find(value=>/^https:\/\//.test(value??''));
      visit.hidden=!url;
      if(url){visit.href=url;$('#map-card-visit').textContent=p.case?t('work.open'):t('map.cardSource');}else visit.removeAttribute('href');
      card.hidden=false;
      card.style.visibility='hidden';
      card.classList.remove('field-card-arrive');void card.offsetWidth;card.classList.add('field-card-arrive');
    }
    invalidate();
  }
  function clearSelection(restoreFocus=false){
    if(active===null)return;
    const index=active;setActive(null);
    if(restoreFocus)chips[index]?.focus({preventScroll:true});
  }
  function select(index){if(active!==null&&active!==index)clearSelection();}
  function positionCard(rect,box){
    if(active===null)return null;
    if(box.right<0||box.left>rect.width||box.bottom<0||box.top>rect.height){
      card.style.visibility='hidden';cardLeader.setAttribute('d','');cardAnchor.setAttribute('visibility','hidden');return null;
    }
    const w=card.offsetWidth,h=card.offsetHeight,narrow=rect.width<620;
    let x,y;
    if(narrow){x=clamp((box.left+box.right-w)/2,12,rect.width-w-12);y=rect.height-h-12;}
    else{
      const right=box.right+28,left=box.left-w-28;
      x=right+w<rect.width-12?right:left>=12?left:rect.width-w-12;
      y=clamp((box.top+box.bottom-h)/2,16,rect.height-h-16);
    }
    card.style.left=x+'px';card.style.top=y+'px';card.style.visibility='visible';
    const startX=clamp(x+w/2,box.left,box.right),startY=clamp(y+h/2,box.top,box.bottom);
    const endX=narrow?clamp(startX,x+12,x+w-12):x>startX?x:x+w;
    const endY=narrow?y:clamp(startY,y+16,y+h-16);
    const bendX=narrow?startX:(startX+endX)/2,bendY=narrow?(startY+endY)/2:startY;
    cardLeader.setAttribute('d',narrow?`M${startX} ${startY}V${bendY}H${endX}V${endY}`:`M${startX} ${startY}H${bendX}V${endY}H${endX}`);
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
    const scale=Math.min(host.clientWidth/w,host.clientHeight/h)||1;
    const narrow=host.clientWidth<620;
    // Frame the object and its note together, not just the geometry.
    const dx=narrow?0:Math.min(110,host.clientWidth*.13)/scale;
    const dy=narrow?Math.min(90,host.clientHeight*.18)/scale:0;
    target=limit({x:point.x-w/2+dx,y:point.y-h/2+dy,w,h});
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
  if(camp){
    fireLabel=document.createElement('button');fireLabel.className='map-label map-action-label';fireLabel.hidden=true;
    fireLabel.addEventListener('click',toggleFire);$('#map-labels').append(fireLabel);labels.push(fireLabel);
    const leader=document.createElementNS(NS,'path');leaderLayer.append(leader);leaders.push(leader);
    fireButton=document.createElement('button');fireButton.type='button';fireButton.className='map-fire-button';
    fireButton.addEventListener('click',toggleFire);$('#map-ride').before(fireButton);
    campScene.addEventListener('click',()=>{if(!suppressClick)toggleFire();});
    bindFeedback(campScene,[fireLabel,fireButton]);syncFire();
  }
  svg.addEventListener('click',event=>{
    if(suppressClick||event.target.closest('[data-role],.map-traveler'))return;
    const p=rootPoint(event);
    if(!canPlant(p))return;
    if(marks.flowers.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<8))return;
    if(marks.flowers.length>=120){marks.flowers.shift();fx.querySelector('.map-flower')?.remove();}
    const mark={x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10};
    marks.flowers.push(mark);flower(mark,true);$('#map-hint').textContent=t('map.planted');invalidate();
  });
  listen($('#map-card-close'),'click',()=>{clearSelection(true);$('#map-hint').textContent=t('map.free');});
  listen($('#map-review'),'click',()=>{if(active!==null)onReview(active);});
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
    following=!following;if(following)clearSelection();
    $('#map-ride').setAttribute('aria-pressed',String(following));
    $('#map-hint').textContent=following?t('map.following'):t('map.stopped');
    if(following&&!live)onPlay?.();
    invalidate();
  });
  listen(host,'pointerdown',event=>{
    if(event.target.closest('button,.field-card')||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,view:{...current},moved:false};
    suppressClick=false;
  });
  listen(host,'pointermove',event=>{
    if(!drag){if(event.target.closest('.field-card')){delete host.dataset.mapTool;return;}const scene=event.target.closest('[data-role]');host.dataset.mapTool=scene?.classList.contains('map-interactive')||event.target.closest('.map-label')?'target':!scene&&!event.target.closest('.map-traveler')&&canPlant(rootPoint(event))?'plant':'pan';return;}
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
    const cardBounds=active===null?null:positionCard(rect,localBox(scenes[active]));
    if(cardBounds)obstacles.push(cardBounds);
    labelScenes.forEach((scene,i)=>{
      if(i===active&&cardBounds){labels[i].hidden=true;leaders[i].setAttribute('d','');return;}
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
    const ease=reduced.matches?1:.13;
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
  const resizeObserver=new ResizeObserver(invalidate);resizeObserver.observe(host);
  const intersectionObserver=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)invalidate();else if(request!==undefined){cancelAnimationFrame(request);request=undefined;}
  });intersectionObserver.observe(host);
  listen(document,'visibilitychange',()=>{if(!document.hidden&&visible)invalidate();});
  $('#map-ride').setAttribute('aria-pressed',String(following));
  $('#map-hint').textContent=following?t('map.roaming'):t('map.free');
  setActive(null);invalidate();
  return{select,motion(value){live=value;invalidate();},destroy(){clearSelection();lifetime.abort();resizeObserver.disconnect();intersectionObserver.disconnect();if(request!==undefined)cancelAnimationFrame(request);fireButton?.remove();delete host.dataset.mapTool;host.classList.remove('map-dragging');}};
}
