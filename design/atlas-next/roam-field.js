// Opt-in editorial cover study; does not change the content or normal homepage.
const root=document.documentElement;
if(root.classList.contains('cover-field')){
 const header=document.querySelector('.header');
 const nav=document.createElement('nav');nav.className='field-nav';nav.setAttribute('aria-label','Page sections');
 nav.innerHTML=[
  ...(root.classList.contains('cover-stone')?[['top','地图','Map']]:[]),
  ['work','近期项目','Work'],['workshop','Workshop','Workshop'],
  ['about','Manifesto','Manifesto'],['journal','Journal','Journal']
 ].map(([id,zh,en])=>`<a href="#${id}"><span class="field-zh">${zh}</span><span class="field-en">${en}</span></a>`).join('');
 header.insertBefore(nav,header.querySelector('.header-utilities'));
 if(root.classList.contains('cover-stone'))import('./roam-stone.js?v=1').then(({mountStone})=>mountStone(header,nav));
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
 function draw(){frame=0;const k=motion.matches?1:.38;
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
}

const primary=document.querySelector('.recent-primary');
const caseLink=primary.querySelector('.recent-case');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
for(const a of [primary,caseLink,...document.querySelectorAll('.recent-side-list>a')]){
 let last='';
 a.addEventListener('pointerenter',e=>{
  if(e.pointerType==='touch'||motion.matches)return;
  const r=a.getBoundingClientRect(),d=[e.clientY-r.top,r.right-e.clientX,r.bottom-e.clientY,e.clientX-r.left];
  last=['top','right','bottom','left'][d.indexOf(Math.min(...d))];
  a.style.setProperty('--edge',last);
  a.style.setProperty('--wipe',last==='left'||last==='right'?'0% 100%':'100% 0%');
 });
}
