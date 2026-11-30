import { createWorld } from './world.js';
import { renderProject, bindProjectView, renderInfo } from './project-view.js';

const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(key){try{return JSON.parse(sessionStorage.getItem(key));}catch{return null;}},set(key,value){try{sessionStorage.setItem(key,JSON.stringify(value));}catch{}}};
let projects=[],allProjects=[],world=null,arrived=null,ready=false,route='',directoryOpen=false,filter='all',hovered=null,near=null,focusedObject=null,cleanup=null,originFocus=null,entering=false;
let reduced=store.get('atlas-motion')??matchMedia('(prefers-reduced-motion: reduce)').matches;
let saved=store.get('atlas-home-v2');
const keys=new Set();
const labels=new Map();
function updateInput(){world?.setInput((keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0));}
function stopInput(){keys.clear();world?.setInput(0,0);}
function saveHome(){if(world){saved=world.getState();store.set('atlas-home-v2',saved);}}
function resume(){if(!route&&!directoryOpen){if(saved)world?.restore(saved);else world?.setPaused(false);}}
const visitor=store.get('atlas-visitor')||(()=>{const a=['游','望','停','拾','渡','听','沿','慢'];const b=['鸫','鹿','鹭','雀','鲟','雁','獾','兔'];const v=a[Math.floor(Math.random()*a.length)]+b[Math.floor(Math.random()*b.length)]+'·'+String(Math.floor(Math.random()*90)+10);store.set('atlas-visitor',v);return v;})();
let markTimer=null;
let muted=!!store.get('atlas-muted'),ac=null;
function audioContext(){if(ac)return ac;try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch{ac=null;}return ac;}
function tone(freq,dur,type='sine',gain=.05,slide=0){const c=audioContext();if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;if(slide)o.frequency.exponentialRampToValueAtTime(slide,c.currentTime+dur);g.gain.value=gain;g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+dur);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+dur+.02);}
function noise(dur,gain=.05,freq=800){const c=audioContext();if(!c)return;const n=Math.max(1,(c.sampleRate*dur)|0),buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);const src=c.createBufferSource();src.buffer=buf;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;const g=c.createGain();g.gain.value=gain;g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+dur);src.connect(f).connect(g).connect(c.destination);src.start();}
const sounds={jump:()=>tone(320,.12,'sine',.05,520),land:()=>noise(.09,.06,500),step:()=>noise(.05,.022,900),waterstep:()=>noise(.08,.03,1500),arrive:()=>tone(620,.08,'triangle',.05,900),enter:()=>{noise(.3,.05,1600);tone(180,.28,'sine',.04,90);},splash:()=>noise(.45,.08,900),flower:()=>tone(880,.07,'sine',.035,1240)};
function playSound(name){if(muted)return;const c=audioContext();if(!c)return;if(c.state==='suspended')c.resume();try{sounds[name]?.();}catch{}}
function soundUI(){const b=$('soundToggle');if(!b)return;b.textContent=muted?'声音关':'声音开';b.setAttribute('aria-pressed',String(!muted));}
function showMark(info){const el=$('markLabel');if(!el||!info||!info.screen||!info.screen.visible)return;const d=new Date(info.time);const hh=String(d.getHours()).padStart(2,'0'),mm=String(d.getMinutes()).padStart(2,'0');el.hidden=false;el.style.left=info.screen.x+'px';el.style.top=info.screen.y+'px';el.style.opacity='1';el.textContent=`${info.name} · ${hh}:${mm}`;clearTimeout(markTimer);markTimer=setTimeout(()=>{el.style.opacity='0';setTimeout(()=>{el.hidden=true;},500);},1800);}
function renderFallback(){const list=$('fallbackList');if(!list)return;if(!list.children.length){const rows=projects.map(p=>`<li><span class="no">${esc(p.number)}</span><a href="#project/${esc(p.id)}">${esc(p.title)}</a><small>${esc(p.type||'')}</small></li>`).join('');const more=[['Spark','#spark','写作'],['About','#about','关于'],['CV','#cv','简历']].map(([t,h,x])=>`<li><span class="no">—</span><a href="${h}">${t}</a><small>${x}</small></li>`).join('');list.innerHTML=rows+more+'<li><span class="no">—</span><a href="https://github.com/PseudoPau" target="_blank" rel="noopener">GitHub</a><small>代码</small></li>';}
  $('fallback').hidden=false;$('world').hidden=true;$('sceneError').hidden=true;document.body.classList.add('fallback-on');}
function showNear(){
  const object=hovered?null:focusedObject,p=hovered||object||near;
  const available=!route&&!directoryOpen;
  if(available&&arrived){
    $('nearCard').hidden=false;
    $('nearNumber').textContent='到达 '+(arrived.number||'');
    $('nearTitle').textContent=arrived.title;
    $('nearSummary').textContent=arrived.summary;
    $('nearGo').dataset.id=arrived.id;$('nearGo').dataset.kind='arrived';
    $('nearGo').textContent='进入 ↗';
    $('nearHint').hidden=true;
    document.querySelector('[data-interact]').disabled=false;
    document.querySelector('[data-interact]').setAttribute('aria-label','进入 '+arrived.title);
    return;
  }
  document.querySelector('[data-interact]').disabled=!available||!focusedObject;
  document.querySelector('[data-interact]').setAttribute('aria-label',focusedObject?`${focusedObject.action}：${focusedObject.title}`:'靠近对象后互动');
  for(const [id,label] of labels)label.classList.toggle('active',available&&id===(object?.projectId||p?.id));
  if(!available||!p){$('nearCard').hidden=true;return;}
  $('nearCard').hidden=false;
  $('nearNumber').textContent=object?({artifact:'展物 / 打开作品',bench:'场地 / 歇一会儿',cube:'CUBE / 玩一下',wall:'场地 / 看看四周',ground:'场地 / 前往',pit:'地面 / 一个洞',info:'场地 / 读一读'}[object.kind]||'场景互动'):p.number+' / '+p.type;
  $('nearTitle').textContent=p.title;$('nearSummary').textContent=p.summary;
  $('nearGo').dataset.id=p.id;$('nearGo').dataset.kind=object?'object':'gate';
  $('nearGo').textContent=object?`${object.action} →`:'前往这扇门 ↗';
  $('nearHint').hidden=!object;
}
// World owns physical interactions; artifact selections use the same project route as the directory.
function interactObject(object){if(route||directoryOpen)return;if(object.kind==='artifact'&&object.projectId){openProject(object.projectId);return;}if(object.kind==='info'&&object.route){location.hash=object.route;return;}$('status').textContent=object.title+' · '+object.action;}
function setView(mode){world?.setMode(mode);$('walkToggle').setAttribute('aria-pressed',String(mode==='walk'));$('overviewToggle').setAttribute('aria-pressed',String(mode==='overview'));$('status').textContent=mode==='overview'?'总览 · 点击门前往':'自由探索';document.body.classList.toggle('overview',mode==='overview');}
function renderDirectory(){const query=$('projectSearch').value.trim().toLowerCase();let count=0;$('projectList').innerHTML=projects.map(p=>{if((filter!=='all'&&p.stage!==filter)||!`${p.title} ${p.summary} ${p.type}`.toLowerCase().includes(query))return '';count++;return `<article class="directory-item"><div class="directory-item-top"><span class="project-number">${esc(p.number)}</span><span class="directory-stage">${esc(p.stageLabel)}</span></div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><div class="directory-actions">${p.gate!==false?`<button data-go-project="${esc(p.id)}" ${!world?'disabled':''}>前往门口 <span>↗</span></button>`:''}<button data-open-project="${esc(p.id)}">直接打开 <span>→</span></button></div></article>`;}).join('');$('directoryCount').textContent=String(count).padStart(2,'0');$('emptySearch').hidden=count!==0;}
function setDirectory(open){if(open===directoryOpen)return;directoryOpen=open;$('directory').hidden=!open;$('directoryShade').hidden=!open;$('directoryToggle').setAttribute('aria-expanded',String(open));if(open){originFocus=document.activeElement;if(!route)saveHome();stopInput();world?.setPaused(true);renderDirectory();$('projectSearch').focus();}else{resume();originFocus?.focus?.({preventScroll:true});}showNear();}
function goTo(id){const p=projects.find(p=>p.id===id);if(!p)return;if(route){history.replaceState(null,'',location.pathname+location.search);route='';renderRoute();}if(directoryOpen)setDirectory(false);world?.goTo(id);$('status').textContent='前往 · '+p.title;}
const GRAYBOX_LOCAL='http://127.0.0.1:4320/',GRAYBOX_LIVE='https://pseudopau.github.io/graybox/';
const isLocal=()=>['localhost','127.0.0.1','0.0.0.0','::1'].includes(location.hostname);
const destinationURL=p=>p.destination==='graybox'?(isLocal()?GRAYBOX_LOCAL:GRAYBOX_LIVE):p.destination;
function destination(p){if(!p.destination)return false;saveHome();store.set('atlas-return-project',p.id);location.assign(destinationURL(p));return true;}
function openProject(id,{fromGate=false}={}){arrived=null;const p=allProjects.find(p=>p.id===id);if(!p||entering)return;if(!route)saveHome();if(directoryOpen)setDirectory(false);stopInput();world?.setPaused(true);const open=()=>{if(destination(p))return;location.hash='project/'+encodeURIComponent(p.id);entering=false;$('transitionVeil').classList.remove('visible');};if(fromGate&&!reduced){entering=true;$('transitionVeil').classList.add('visible');setTimeout(open,150);}else open();}
function renderRoute(){const wasHome=!document.body.classList.contains('reading');try{route=decodeURIComponent(location.hash.slice(1));}catch{route='not-found';}if(route==='return-graybox'){history.replaceState(null,'',location.pathname+location.search);route='';}
  cleanup?.();cleanup=null;
  if(!route){$('projectPage').hidden=true;$('home').hidden=false;document.body.classList.remove('reading');dispatchEvent(new Event('resize'));resume();$('world').focus({preventScroll:true});showNear();return;}
  $('markLabel').hidden=true;if(wasHome||!saved)saveHome();stopInput();world?.setPaused(true);$('home').hidden=true;$('projectPage').hidden=false;document.body.classList.add('reading');
  if(route.startsWith('project/')){const p=allProjects.find(p=>p.id===route.slice(8));if(p?.destination){destination(p);return;}$('projectBody').innerHTML=renderProject(p);document.title=p?`${p.title} — Atlas`:'Atlas';}
  else {$('projectBody').innerHTML=renderInfo(route);document.title=`${route} — Atlas`;}
  cleanup=bindProjectView($('projectBody'));$('projectPage').scrollTop=0;$('projectPage').focus({preventScroll:true});showNear();}
function returnHome(){if(directoryOpen)setDirectory(false);history.pushState(null,'',location.pathname+location.search);route='';document.title='ATLAS — 作品之间';renderRoute();}
$('directoryToggle').onclick=()=>setDirectory(!directoryOpen);$('closeDirectory').onclick=()=>setDirectory(false);$('directoryShade').onclick=()=>setDirectory(false);$('projectDirectory').onclick=()=>setDirectory(true);
$('overviewToggle').onclick=()=>setView('overview');$('walkToggle').onclick=()=>setView('walk');$('nearGo').onclick=e=>{const button=e.currentTarget;if(button.dataset.kind==='arrived')world?.enterGate(button.dataset.id);else if(button.dataset.kind==='object')world?.activateObject(button.dataset.id);else goTo(button.dataset.id);};$('backHome').onclick=returnHome;
$('nearCard').onpointerleave=()=>world?.clearObjectHover();
$('projectSearch').oninput=renderDirectory;
$('directory').onclick=e=>{const open=e.target.closest('[data-open-project]'),go=e.target.closest('[data-go-project]'),f=e.target.closest('[data-filter]');if(open)openProject(open.dataset.openProject);if(go)goTo(go.dataset.goProject);if(f){filter=f.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===f)));world?.setFilter(filter);renderDirectory();for(const p of projects)labels.get(p.id)?.classList.toggle('dim',filter!=='all'&&p.stage!==filter);}};
function motionUI(){$('motionToggle').setAttribute('aria-pressed',String(reduced));$('motionToggle').textContent=reduced?'动态已减弱':'减弱动态';}soundUI();$('soundToggle').onclick=()=>{muted=!muted;store.set('atlas-muted',muted);soundUI();};motionUI();$('motionToggle').onclick=()=>{reduced=!reduced;store.set('atlas-motion',reduced);world?.setReducedMotion(reduced);motionUI();};
$('errorDirectory').onclick=()=>setDirectory(true);$('retry').onclick=()=>location.reload();
addEventListener('hashchange',renderRoute);addEventListener('popstate',()=>{if(!location.hash)document.title='ATLAS — 作品之间';renderRoute();});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(directoryOpen)setDirectory(false);else if(route)returnHome();else setView('walk');return;}if(route||directoryOpen||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const key=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(key)){e.preventDefault();keys.add(key);updateInput();}if(e.code==='Space'){e.preventDefault();if(!e.repeat)world?.jump();}if(key==='f'&&!e.repeat)world?.flip();if(key==='e'||e.key==='Enter'){e.preventDefault();if(!e.repeat)world?.activateFocused();}});
addEventListener('keyup',e=>{keys.delete(e.key.length===1?e.key.toLowerCase():e.key);updateInput();});addEventListener('blur',stopInput);document.addEventListener('visibilitychange',()=>{stopInput();if(document.hidden&&!route){saveHome();world?.setPaused(true);}else if(!document.hidden)resume();});addEventListener('pagehide',()=>{if(!route)saveHome();});
for(const button of document.querySelectorAll('[data-key]')){button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.key);updateInput();};const release=()=>{keys.delete(button.dataset.key);updateInput();};button.onpointerup=release;button.onpointercancel=release;button.onlostpointercapture=release;}
document.querySelector('[data-jump]').onclick=()=>world?.jump();document.querySelector('[data-flip]').onclick=()=>world?.flip();
document.querySelector('[data-interact]').onclick=()=>{if(!route&&!directoryOpen)world?.activateFocused();};
// Keep keyboard focus inside the open directory, while preserving ordinary page navigation.
$('directory').addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...$('directory').querySelectorAll('button:not([disabled]),input,a[href]')].filter(n=>n.offsetParent!==null);const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}});
window.atlasDebug={showFallback:()=>renderFallback(),getState:()=>({ready,route,directoryOpen,projectCount:projects.length,focusedObject:focusedObject?.id||null}),world:()=>world?.getState(),goTo,openProject,returnHome,getWorld:()=>world};
try{const response=await fetch('./content/projects.json');if(!response.ok)throw Error('项目目录加载失败');const data=await response.json();allProjects=data.projects;projects=allProjects.filter(p=>p.visibility==='published');$('projectCount').textContent=String(projects.length).padStart(2,'0');
  for(const p of projects.filter(p=>p.gate!==false)){const label=document.createElement('button');label.className='gate-label';label.innerHTML=`<span>${esc(p.number)}</span><b>${esc(p.title)}</b>`;label.setAttribute('aria-label',`前往 ${p.title}`);label.onclick=()=>goTo(p.id);label.onfocus=()=>{hovered=p;showNear();};label.onblur=()=>{hovered=null;showNear();};label.onpointerenter=()=>{hovered=p;showNear();};label.onpointerleave=()=>{hovered=null;showNear();};$('gateLabels').append(label);labels.set(p.id,label);}
  try{world=createWorld({canvas:$('world'),projects,reducedMotion:reduced,isInteractionOverlay:element=>$('nearCard').contains(element),onNear:p=>{near=p;showNear();},onHover:p=>{hovered=p;showNear();},onObjectFocus:object=>{focusedObject=object;showNear();},onInteract:interactObject,onEnter:id=>openProject(id,{fromGate:true}),visitor,onMark:showMark,onSound:playSound,onGateArrive:id=>{arrived=id?(projects.find(p=>p.id===id)||allProjects.find(p=>p.id===id)||null):null;showNear();},onModeChange:mode=>{$('walkToggle').setAttribute('aria-pressed',String(mode==='walk'));$('overviewToggle').setAttribute('aria-pressed',String(mode==='overview'));document.body.classList.toggle('overview',mode==='overview');$('status').textContent=mode==='overview'?'总览 · 点击对象互动':'自由探索';},onFrame:({labels:positions,info:infoPositions,water,cube})=>{
      const all=[...(positions||[]),...(infoPositions||[])];if(water)all.push(water);
      const cx=cube?.x??innerWidth/2, cy=cube?.y??innerHeight/2;
      const items=[];
      for(const p of all){const label=labels.get(p.id);if(!label)continue;items.push({p,label,d:Math.hypot(p.x-cx,p.y-cy),visible:p.visible&&p.y>=70&&p.y<=innerHeight-60});}
      const placed=[];
      for(const it of [...items].sort((a,b)=>a.d-b.d)){
        if(!it.visible){it.label.hidden=true;continue;}
        const w=it.label.offsetWidth||60,h=it.label.offsetHeight||46;
        let lx=Math.min(Math.max(it.p.x,64),innerWidth-64),ly=it.p.y,ok=false;
        for(const dy of [0,-(h+6)]){
          const yy=Math.max(ly+dy,h+8),rx=lx-w/2,ry=yy-h;
          if(!placed.some(r=>rx<r.x+r.w&&r.x<rx+w&&ry<r.y+r.h&&r.y<ry+h)){ly=yy;ok=true;break;}
        }
        if(ok){placed.push({x:lx-w/2,y:ly-h,w,h});it.label.style.transform=`translate(${lx}px,${ly}px) translate(-50%,-100%)`;it.label.hidden=false;}
        else it.label.hidden=true;
      }
    }});if(saved)world.restore(saved);
    const infoNumbers={cv:'◦',spark:'◦',about:'◦'};
    for(const item of world.getState().interactables.filter(i=>i.kind==='info')){
      const key=item.id.split(':')[1];
      const label=document.createElement('button');label.className='gate-label meta-label';
      label.innerHTML=`<span>${infoNumbers[key]||''}</span><b>${esc(item.title)}</b>`;
      label.setAttribute('aria-label',`前往 ${item.title}`);
      label.onclick=()=>world.goToPoint(item.x,item.z);
      $('gateLabels').append(label);labels.set(item.id,label);
    }
    const gb=projects.find(p=>p.id==='graybox');
    if(gb){const pit=world.getState().pit;const label=document.createElement('button');label.className='gate-label';
      label.innerHTML=`<span>${esc(gb.number)}</span><b>${esc(gb.title)}</b>`;label.setAttribute('aria-label','前往 Graybox 的水面');
      label.onclick=()=>world.goToPoint(pit.x,pit.z);$('gateLabels').append(label);labels.set(gb.id,label);}}
  catch(error){$('gateLabels').hidden=true;renderFallback();}
  renderDirectory();ready=true;$('loading').hidden=true;renderRoute();
}catch(error){$('loading').hidden=true;$('errorText').textContent=error.message;renderFallback();}
