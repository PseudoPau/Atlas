// Opt-in editorial cover study; does not change the content or normal homepage.
const root=document.documentElement;
if(root.classList.contains('cover-field')){
 const header=document.querySelector('.header');
 const nav=document.createElement('nav');nav.className='field-nav';nav.setAttribute('aria-label','Page sections');
 nav.innerHTML=[
  ...(root.classList.contains('cover-stone')?[['top','地图','Map']]:[]),
  ['work','近期项目','Work'],['workshop','做过的东西','Workshop'],
  ['about','复杂性宣言','Manifesto'],['journal','最近在想','Journal']
 ].map(([id,zh,en])=>`<a href="#${id}"><span class="field-zh">${zh}</span><span class="field-en">${en}</span></a>`).join('');
 header.insertBefore(nav,header.querySelector('.header-utilities'));
 if(root.classList.contains('cover-stone'))import('./atlas13-hand.js?v=14').then(({mountStone})=>mountStone(header,nav));
 const anchors=[...nav.querySelectorAll('a')],sections=anchors.map(a=>document.querySelector(a.hash));
 let scrolled=false;
 const mark=()=>{scrolled=false;let current=-1;const y=(root.classList.contains('cover-stone')?0:header.getBoundingClientRect().bottom)+Math.min(innerHeight*.24,180);
 for(let i=0;i<sections.length;i++)if(sections[i]&&sections[i].getBoundingClientRect().top<=y)current=i;
 anchors.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});};
 const schedule=()=>{if(!scrolled){scrolled=true;requestAnimationFrame(mark)}};
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});mark();
 const body=document.querySelector('#about .statement-body');
 for(const title of [...(body?.querySelectorAll(':scope > h3')||[])]){
  const list=title.nextElementSibling;if(!list||list.tagName!=='UL')continue;
  const group=document.createElement('div');group.className='statement-point';title.before(group);group.append(title,list);
 }
 const filters=document.createElementNS('http://www.w3.org/2000/svg','svg');
 filters.setAttribute('aria-hidden','true');filters.setAttribute('width','0');filters.setAttribute('height','0');filters.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
 filters.innerHTML='<defs><filter id="atlas-field-duotone" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="linear" slope=".839" intercept=".161"/><feFuncG type="linear" slope=".725" intercept=".275"/><feFuncB type="linear" slope=".286" intercept=".714"/></feComponentTransfer></filter></defs>';
 document.body.append(filters);
 const cross=document.createElement('div');cross.className='atlas-crosshair';cross.setAttribute('aria-hidden','true');
 cross.innerHTML='<i class="axis-x"></i><i class="axis-y"></i><i class="axis-point"></i>';document.body.append(cross);
 const pointer=matchMedia('(pointer:fine) and (hover:hover)'),motion=matchMedia('(prefers-reduced-motion:reduce)');
 let tx=-20,ty=-20,x=-20,y=-20,frame=0,shown=false;
 function draw(){frame=0;const k=1;
 x+=(tx-x)*k;y+=(ty-y)*k;
 if(Math.abs(tx-x)<.2)x=tx;if(Math.abs(ty-y)<.2)y=ty;
 cross.style.setProperty('--cx',x.toFixed(2)+'px');cross.style.setProperty('--cy',y.toFixed(2)+'px');
 if(shown&&(x!==tx||y!==ty))frame=requestAnimationFrame(draw);
 }
 const hide=()=>{shown=false;cross.classList.remove('visible','target');if(frame)cancelAnimationFrame(frame);frame=0};
 document.addEventListener('pointermove',e=>{
  if(!pointer.matches||e.pointerType==='touch')return;
  tx=e.clientX;ty=e.clientY;
  if(!shown){shown=true;x=tx;y=ty;cross.classList.add('visible')}
  cross.classList.toggle('target',!!e.target.closest?.('a,button,summary,[role=button],.map-interactive'));
  if(!frame)frame=requestAnimationFrame(draw)
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',hide);addEventListener('blur',hide);pointer.addEventListener('change',hide);
 // Lightweight semantic and geometric inspector, confined to Work and Workshop.
 mountInspector(cross,pointer);

}

const primary=document.querySelector('.recent-primary');
const caseLink=primary?.querySelector('.recent-case');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
for(const a of [primary,caseLink,...document.querySelectorAll('.recent-side-list>a,.career-case-button,.career-entry')].filter(Boolean)){
 let last='';
 a.addEventListener('pointerenter',e=>{
  if(e.pointerType==='touch'||motion.matches)return;
  const r=a.getBoundingClientRect(),d=[e.clientY-r.top,r.right-e.clientX,r.bottom-e.clientY,e.clientX-r.left];
  last=['top','right','bottom','left'][d.indexOf(Math.min(...d))];
  a.style.setProperty('--edge',last);
  a.style.setProperty('--wipe',last==='left'||last==='right'?'0% 100%':'100% 0%');
 });
}

const toolspec=[
 ['work','量尺 · 显示版心','Ruler · Show margins','M6 29L29 6L36 13L13 36Z M10 25L14 29M14 21L16 23M18 17L22 21M22 13L24 15M26 9L30 13'],
 ['workshop','网格 · 切换底图','Grid · Toggle ground','M5 6H35V36H5Z M15 6V36M25 6V36M5 16H35M5 26H35 M2 11H8M10 3V9'],
 ['about','眼睛 · 聚焦阅读','Eye · Focus reading','M2 20Q20 -2 38 20Q20 42 2 20Z M27 20A7 7 0 1 1 13 20A7 7 0 1 1 27 20M23 20A3 3 0 1 1 17 20A3 3 0 1 1 23 20'],
 ['journal','图册 · 切换预览','Book · Toggle preview','M20 11Q10 6 3 9V32Q12 29 20 34Q28 29 37 32V9Q28 6 20 11V34 M7 14L15 16M7 19L15 21M7 24L15 26M24 16L33 14M24 21L33 19']
];
const rail=document.createElement('aside');rail.className='margin-tool';document.body.append(rail);
rail.innerHTML='<button type="button"><svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.25"><path/></svg></button><output aria-live="off"></output>';
const pen=rail.querySelector('button'),readout=rail.querySelector('output');
let live=-1,px=0,py=0,queued=false;
function refreshRail(){
 queued=false;let idx=-1;
 for(const [i,[id]] of toolspec.entries())if(document.getElementById(id).getBoundingClientRect().top<=innerHeight*.5)idx=i;
 if(document.getElementById('contact').getBoundingClientRect().top<innerHeight*.5)idx=-1;
 rail.hidden=idx<0;live=idx;if(idx<0)return;
 const [id,zh,en,d]=toolspec[idx],zone=document.getElementById(id);
 if(pen.dataset.zone!==id){
 pen.dataset.zone=id;pen.title=document.documentElement.lang==='en'?en:zh;pen.setAttribute('aria-label',pen.title);pen.querySelector('path').setAttribute('d',d)}
 pen.setAttribute('aria-pressed',zone.classList.contains('tool-on'));
 const box=zone.getBoundingClientRect();
 readout.textContent=idx===0?'X '+px+'\nY '+py:idx===1?'PL. '+(document.querySelector('.plate.lit i')?.textContent||'—')+' / 11':idx===2?Math.min(100,Math.max(0,Math.round((innerHeight*.5-box.top)*100/box.height)))+'%':(document.querySelector('.editorial-row.selected b')?.textContent||'01')+' / 05';
}
const queueRail=()=>{if(!queued){queued=true;requestAnimationFrame(refreshRail)}};
pen.onclick=()=>{if(live>=0){document.getElementById(toolspec[live][0]).classList.toggle('tool-on');refreshRail()}};
addEventListener('pointermove',e=>{px=Math.round(e.clientX);py=Math.round(e.clientY);queueRail()},{passive:true});
addEventListener('scroll',queueRail,{passive:true});addEventListener('resize',queueRail);refreshRail();

function mountInspector(cross,pointer){
 const work=document.getElementById('work');
 if(!work)return;
 const style=document.createElement('style');
 style.textContent=`
.atlas-inspector{position:fixed;inset:0;z-index:10001;pointer-events:none;color:var(--blue);overflow:hidden}
.atlas-inspector[hidden],.atlas-inspector-tip[hidden],.atlas-inspector-tip code[hidden]{display:none!important}
.atlas-inspector svg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
.atlas-inspector .inference{stroke:currentColor;stroke-width:1;stroke-dasharray:3 4;opacity:.52;fill:none}
.atlas-inspector .reference{stroke:currentColor;stroke-width:1;fill:none;opacity:.9}
.atlas-inspector .intersection{fill:var(--hot);stroke:var(--paper);stroke-width:1}
.atlas-inspector-tip{position:absolute;left:0;top:0;max-width:min(235px,calc(100vw - 24px));padding:7px 9px 8px 10px;white-space:normal;font:12px/1.45 var(--sans);background:var(--paper);color:var(--blue);border-left:2px solid var(--blue);box-shadow:0 2px 12px color-mix(in srgb,var(--blue) 9%,transparent)}
.atlas-inspector-tip b{display:block;font-weight:550;letter-spacing:.005em}
.atlas-inspector-tip small{display:block;color:var(--muted);font-size:11px;margin-top:2px;overflow-wrap:anywhere}
.atlas-inspector-tip code{display:block;font:10px/1.5 var(--mono);white-space:pre-line;color:var(--muted);margin-top:6px;padding-top:5px;border-top:1px solid var(--line)}
.atlas-crosshair.inspecting .axis-x,.atlas-crosshair.inspecting .axis-y{opacity:.32}
#work :is(.plate,.plate-key)[data-inspector-open] small,#work .plate[data-inspector-open] .etch-hint{visibility:hidden!important}
@media(pointer:coarse),(hover:none){.atlas-inspector{display:none!important}}
`;
 document.head.append(style);
 const layer=document.createElement('div');
 layer.className='atlas-inspector';layer.setAttribute('aria-hidden','true');layer.hidden=true;
 layer.innerHTML='<svg aria-hidden="true"><path class="inference"/><path class="reference"/><circle class="intersection" r="3" visibility="hidden"/></svg><div class="atlas-inspector-tip" hidden><b></b><small></small><code hidden></code></div>';
 document.body.append(layer);
 const guide=layer.querySelector('.inference'),ref=layer.querySelector('.reference'),point=layer.querySelector('.intersection'),tip=layer.querySelector('.atlas-inspector-tip');
 const title=tip.querySelector('b'),info=tip.querySelector('small'),measure=tip.querySelector('code');
 let px=-1,py=-1,lastX=-1,lastY=-1,target=null,frame=0,timer=0,settled=false,shift=false,locked={x:null,y:null};
 const all=' .career-entry,.career-case-button,.career-detail-figure,.career-detail h4,.career-detail-action a,.career-all,.career-index h3,.career-intro a,.section-heading h2,.workshop-heading,.plate,.plate-key ';
 const isEn=()=>document.documentElement.lang.startsWith('en'), localized=(zh,en)=>isEn()?en:zh;
 const visibleText=el=>el?.innerText?.replace(/\s+/g,' ').trim()||'';
 const elementName=(el,selector)=>visibleText(el?.querySelector(selector));
 const rect=el=>el?.getBoundingClientRect();
 function semantic(el){
   if(!el)return null;
   if(el.matches('.plate,.plate-key')){
     const name=elementName(el,'b'),desc=elementName(el,'small'),num=elementName(el,'i');
     return {title:name||localized('作品','Work'),info:desc+' · '+localized('作品 '+num+' / 11','Work '+num+' / 11'),kind:'Workshop'};
   }
   if(el.matches('.career-entry')){
     const panel=document.getElementById(el.getAttribute('aria-controls'));
     const count=panel?.querySelectorAll('.career-case-button').length||0;
     const label=elementName(el,' .career-entry-label .'+(isEn()?'en':'zh'));
     const names=el.querySelector('.career-entry-evidence')?.textContent?.trim()||'';
     return {title:label,info:names+' · '+count+localized(' 项内容',' items'),kind:'Tab'};
   }
   if(el.matches('.career-case-button')){
     const section=el.closest('.career-panel'),detail=document.getElementById(el.getAttribute('aria-controls'));
     return {title:elementName(section,'.career-index h3')+' / '+visibleText(detail?.querySelector('h4')).trim() || visibleText(el),info:detail?.querySelector('.career-detail-figure figcaption strong .'+(isEn()?'en':'zh'))?.textContent?.trim()||localized('切换专题预览','Preview topic'),kind:'Topic'};
   }
   if(el.matches('.career-detail-figure'))return {title:elementName(el,'figcaption strong'),info:elementName(el,'figcaption>span'),kind:'Diagram'};
   if(el.matches('.career-detail h4'))return {title:visibleText(el),info:localized('案例专题 · 查看下方图示','Case topic · See diagram'),kind:'H4'};
   if(el.matches('.career-index h3'))return {title:visibleText(el),info:elementName(el.closest('.career-index'),'.career-index-meta'),kind:'H3'};
   if(el.matches('.career-detail-action a,.career-all,.career-intro a'))return {title:visibleText(el),info:localized('打开详细内容','Open details'),kind:'Link'};
   if(el.matches('.workshop-heading'))return {title:'Workshop',info:localized('11 件作品 · 点击图示探索','11 works · Select a diagram'),kind:'H3'};
   return {title:localized('近期项目','Recent projects'),info:localized('按职业经验与作品分类浏览','Explore by experience and project type'),kind:'H2'};
 }
 function clear(){
   clearTimeout(timer);target?.removeAttribute('data-inspector-open');target=null;settled=false;locked={x:null,y:null};layer.hidden=true;tip.hidden=true;cross.classList.remove('inspecting');guide.removeAttribute('d');ref.removeAttribute('d');point.setAttribute('visibility','hidden');
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(render)};
 function render(){
   frame=0;
   if(!pointer.matches||px<0||py<0||document.querySelector('dialog[open]')){clear();return}
   const hit=document.elementFromPoint(px,py);
   if(!hit||!work.contains(hit)){clear();return}
   const zone=hit.closest('#work-list,#workshop')||hit.closest('.career-panels,.career-entries,.career-intro,.section-heading');
   if(!zone){clear();return}
   const found=hit.closest(all);
   if(target!==found){
     target?.removeAttribute('data-inspector-open');target=found;settled=false;clearTimeout(timer);locked={x:null,y:null};
     if(target)timer=setTimeout(()=>{settled=true;queue()},300);
   }
   layer.hidden=false;cross.classList.add('inspecting');
   const zr=rect(zone),wr=rect(work),r=rect(target);
   const near=(v,a,b,t=10)=>v>=a-t&&v<=b+t;
   const options={x:[],y:[]};
   function addRect(r,priority,kind,includeCenter){
     if(!r||!r.width||!r.height)return;
     if(near(py,r.top,r.bottom,16)){options.x.push({v:r.left,p:priority,kind},{v:r.right,p:priority,kind});if(includeCenter)options.x.push({v:r.left+r.width/2,p:priority+.5,kind:'center'})}
     if(near(px,r.left,r.right,16)){options.y.push({v:r.top,p:priority,kind},{v:r.bottom,p:priority,kind});if(includeCenter)options.y.push({v:r.top+r.height/2,p:priority+.5,kind:'center'})}
   }
   addRect(r,0,'edge',true);addRect(zr,2,'section',false);addRect(wr,3,'margin',false);
   // In Workshop, use the actual repeated cross-grid centers when the grid is visible.
   const board=hit.closest('.plates');
   if(board&&root.classList.contains('cover-stone')&&!document.querySelector('#workshop.tool-on')&&innerWidth>760){
     const br=rect(board);
     if(near(px,br.left,br.right)&&near(py,br.top,br.bottom)){
       for(let j=0;j<10;j++)options.x.push({v:br.left+br.width*(j+.5)/10,p:1.5,kind:'grid'});
       for(let j=0;j<5;j++)options.y.push({v:br.top+br.height*(j+.5)/5,p:1.5,kind:'grid'});
     }
   }
   function best(axis,value){
     const keep=locked[axis],candidates=options[axis];
     if(keep&&Math.abs(keep.v-value)<=12&&candidates.some(c=>Math.abs(c.v-keep.v)<1&&c.kind===keep.kind))return keep;
     return candidates.filter(c=>Math.abs(c.v-value)<=7).sort((a,b)=>(Math.abs(a.v-value)+a.p*1.5)-(Math.abs(b.v-value)+b.p*1.5))[0]||null;
   }
   locked.x=best('x',px);locked.y=best('y',py);
   const sx=locked.x?.v??px,sy=locked.y?.v??py;
   let path='',marker='';
   if(locked.x){path+='M'+sx+' '+Math.max(0,sy-72)+'V'+Math.min(innerHeight,sy+72)+' ';marker+='M'+(sx-4)+' '+sy+'h8 '}
   if(locked.y){path+='M'+Math.max(0,sx-72)+' '+sy+'H'+Math.min(innerWidth,sx+72)+' ';marker+='M'+sx+' '+(sy-4)+'v8 '}
   guide.setAttribute('d',path);ref.setAttribute('d',marker);
   point.setAttribute('visibility',locked.x&&locked.y?'visible':'hidden');point.setAttribute('cx',sx);point.setAttribute('cy',sy);
   const label=(settled||shift)?semantic(target):null;
   const show=!!label;
   tip.hidden=!show;
   if(target?.matches('.plate,.plate-key'))target.setAttribute('data-inspector-open','');
   if(show){
     title.textContent=label.title;info.textContent=label.info;
     measure.hidden=!shift;
     if(shift&&r){
       const num=n=>Math.round(n);
       const origin=board?rect(board):zr;
       const scope=board?'Workshop':localized('当前板块','Section');
       measure.textContent=label.kind+' · '+scope+'\nX '+num(r.left-origin.left)+'  Y '+num(r.top-origin.top)+'\n'+num(r.width)+' × '+num(r.height)+' px';
     }
     const tw=tip.offsetWidth,th=tip.offsetHeight;
     const left=px+18+tw>innerWidth-10?Math.max(10,px-tw-18):px+18;
     const top=py+18+th>innerHeight-10?Math.max(10,py-th-18):py+18;
     tip.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
   }
 }
 document.addEventListener('pointermove',e=>{
   if(!pointer.matches||e.pointerType!=='mouse'){clear();return}
   px=e.clientX;py=e.clientY;shift=e.shiftKey;
   if(Math.hypot(px-lastX,py-lastY)>8){settled=false;clearTimeout(timer);if(target)timer=setTimeout(()=>{settled=true;queue()},300);lastX=px;lastY=py}
   queue();
 },{passive:true});
 document.addEventListener('pointerdown',()=>{settled=false;clearTimeout(timer);tip.hidden=true},{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{px=-1;py=-1;clear()});
 window.addEventListener('blur',()=>{shift=false;px=-1;py=-1;clear()});
 window.addEventListener('scroll',()=>{settled=false;clearTimeout(timer);tip.hidden=true;queue()},{passive:true});
 window.addEventListener('resize',queue,{passive:true});
 window.addEventListener('keydown',e=>{if(e.key==='Shift'&&px>=0){shift=true;queue()}});
 window.addEventListener('keyup',e=>{if(e.key==='Shift'){shift=false;queue()}});
 pointer.addEventListener('change',()=>{if(!pointer.matches)clear()});
}
