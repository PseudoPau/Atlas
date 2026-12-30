// A persistent, movable stone. Its 3D mesh is drawn locally; no asset or renderer dependency.
export function mountStone(header,nav){
 const root=document.documentElement;
 const utilities=header.querySelector('.header-utilities');
 const signature=document.querySelector('#top .atlas-signature');
 if(!utilities||!signature||!nav)return;
 const dock=document.createElement('div');dock.className='stone-dock';
 const trigger=document.createElement('button');trigger.type='button';trigger.className='stone-trigger';trigger.setAttribute('aria-controls','stone-panel');trigger.setAttribute('aria-expanded','false');
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');trigger.append(canvas);
 const panel=document.createElement('aside');panel.id='stone-panel';panel.className='stone-panel';panel.hidden=true;
 panel.setAttribute('aria-label','Atlas');
 signature.querySelector('p:not(.atlas-open)').innerHTML='<span class="cn">D5 · 三维建模工具从 0 到 1</span><span class="us">D5 · 3D modeling, 0 to 1</span>';
 signature.querySelector('.atlas-open').innerHTML='<span class="cn">寻找 AI 产品经理机会</span><span class="us">Open to AI product roles</span>';
 for(const a of nav.querySelectorAll('a')){const arrow=document.createElement('span');arrow.className='stone-nav-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='→';a.append(arrow);}
 panel.append(signature,nav,utilities);dock.append(trigger,panel);document.body.append(dock);root.classList.add('stone-ready');
 const fine=matchMedia('(pointer:fine) and (hover:hover)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let x=0,y=0,pinned=false,drag=null,closeTimer=0,showTimer=0,suppressUntil=0,blockedHover=false,lastClick=0;
 const setLabel=()=>trigger.setAttribute('aria-label',root.lang.startsWith('en')?'Navigation stone. Activate to open; drag or use arrow keys to move.':'导航石头。点击打开，拖拽或方向键移动。');
 setLabel();new MutationObserver(setLabel).observe(root,{attributes:true,attributeFilter:['lang']});
 const size=()=>trigger.offsetWidth||78;
 const margin=8;
 function layoutPanel(){
  if(panel.hidden)return;
  const w=panel.offsetWidth,h=panel.offsetHeight,s=size(),gap=7;
  const vw=innerWidth,vh=innerHeight;
  let left=x-w-gap,top=y;
  if(left<margin){left=x+s+gap;if(left+w>vw-margin){left=clamp(x,margin,vw-w-margin);top=y+s+gap;if(top+h>vh-margin)top=y-h-gap;}}
  panel.style.left=clamp(left,margin,vw-w-margin)+'px';
  panel.style.top=clamp(top,margin,Math.max(margin,vh-h-margin))+'px';
 }
 function position(nx,ny){
  x=clamp(nx,margin,Math.max(margin,innerWidth-size()-margin));y=clamp(ny,margin,Math.max(margin,innerHeight-size()-margin));
  trigger.style.transform='translate3d('+x+'px,'+y+'px,0)';layoutPanel();
 }
 const park=()=>position(innerWidth-size()-Math.max(12,innerWidth*.018),8);
 park();
 let moved=false;
 addEventListener('resize',()=>{if(!moved)park();else position(x,y);resizeCanvas()},{passive:true});
 const panelResize=new ResizeObserver(layoutPanel);panelResize.observe(panel);
 function show(keep=false){
  clearTimeout(closeTimer);clearTimeout(showTimer);if(keep)pinned=true;
  panel.hidden=false;trigger.setAttribute('aria-expanded','true');layoutPanel();
 }
 function close(){
  clearTimeout(closeTimer);clearTimeout(showTimer);pinned=false;panel.hidden=true;trigger.setAttribute('aria-expanded','false');
 }
 function leave(){
  clearTimeout(showTimer);clearTimeout(closeTimer);
  if(!pinned&&!drag)closeTimer=setTimeout(()=>{if(!pinned&&!trigger.matches(':hover')&&!panel.matches(':hover')&&!panel.contains(document.activeElement))close()},220);
 }
 trigger.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='mouse'||!fine.matches||drag||blockedHover)return;
  clearTimeout(closeTimer);clearTimeout(showTimer);showTimer=setTimeout(()=>{if(!drag&&!blockedHover)show()},100);
 });
 trigger.addEventListener('pointerleave',()=>{blockedHover=false;leave()});
 panel.addEventListener('pointerenter',()=>clearTimeout(closeTimer));panel.addEventListener('pointerleave',leave);
 panel.addEventListener('focusin',()=>clearTimeout(closeTimer));panel.addEventListener('focusout',leave);
 document.addEventListener('pointerdown',e=>{if(!dock.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){close();trigger.focus({preventScroll:true});blockedHover=true;}});
 nav.addEventListener('click',e=>{if(e.target.closest('a')){close();trigger.focus({preventScroll:true});blockedHover=true;}});
 trigger.addEventListener('click',e=>{
  if(performance.now()<suppressUntil){e.preventDefault();return;}
  lastClick=performance.now();if(pinned){close();blockedHover=true;}else show(true);
 });
 trigger.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;clearTimeout(showTimer);clearTimeout(closeTimer);
  drag={id:e.pointerId,px:e.clientX,py:e.clientY,bx:x,by:y,lx:e.clientX,ly:e.clientY,moving:false};
  trigger.setPointerCapture(e.pointerId);
 });
 trigger.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
  if(!drag.moving&&Math.hypot(dx,dy)>5){drag.moving=true;moved=true;close();trigger.classList.add('dragging')}
  if(drag.moving){position(drag.bx+dx,drag.by+dy);rollX+=(e.clientY-drag.ly)*.035;rollY+=(e.clientX-drag.lx)*.035;drag.lx=e.clientX;drag.ly=e.clientY;}
 });
 function release(e){
  if(drag?.id!==e.pointerId)return;
  if(drag.moving){suppressUntil=performance.now()+400;blockedHover=true;trigger.classList.remove('dragging')}
  drag=null;if(trigger.hasPointerCapture(e.pointerId))trigger.releasePointerCapture(e.pointerId);
 }
 trigger.addEventListener('pointerup',release);trigger.addEventListener('pointercancel',release);trigger.addEventListener('lostpointercapture',release);
 trigger.addEventListener('keydown',e=>{
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(!directions[e.key])return;e.preventDefault();const [dx,dy]=directions[e.key],step=e.shiftKey?48:16;
  moved=true;close();position(x+dx*step,y+dy*step);rollY+=dx*.35;rollX+=dy*.35;
 });
 // A small irregular convex rock, shaded in Atlas ink. Faces vary by shape and light.
 const verts=[],faces=[],rings=[[-.67,.54],[-.29,.98],[.29,.91],[.58,.51]],n=7;
 const offsets=[1.13,.82,1.10,.93,1.04,.86,1.06];
 for(let j=0;j<rings.length;j++){
  const [h,r]=rings[j];
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n+(j%2)*.22+.12;
   const rr=r*offsets[(i+j*2)%n];
   verts.push([Math.cos(a)*rr*1.06,h+Math.sin(i*4.7+j)*.075,Math.sin(a)*rr*.81]);
  }
 }
 const capA=verts.push([-.09,-.78,.12])-1,capB=verts.push([.09,.70,-.06])-1;
 for(let i=0;i<n;i++){let q=(i+1)%n;faces.push([capA,i,q],[capB,3*n+q,3*n+i]);}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+i,d=(j+1)*n+(i+1)%n;
  if((i+j)%2===0)faces.push([a,c,b],[b,c,d]);else faces.push([a,c,d],[a,d,b]);
 }
 let rollX=.4,rollY=.35,rollZ=-.22,pxSize=78,dpr=1,ctx=canvas.getContext('2d');
 function resizeCanvas(){pxSize=size();dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(pxSize*dpr);canvas.height=Math.round(pxSize*dpr)}
 resizeCanvas();
 function rot(v,ax,ay,az){
  let [x,y,z]=v,c=Math.cos(ax),s=Math.sin(ax);[y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(ay);s=Math.sin(ay);[x,z]=[x*c+z*s,-x*s+z*c];c=Math.cos(az);s=Math.sin(az);[x,y]=[x*c-y*s,x*s+y*c];return [x,y,z];
 }
 const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
 const rgb=a=>'rgb('+a.join(',')+')';
 let prev=performance.now(),painted=0;
 function render(now){
  requestAnimationFrame(render);if(!ctx||document.hidden||now-painted<32)return;painted=now;
  const dt=Math.min(.08,(now-prev)/1000);prev=now;
  if(!reduced.matches&&!drag?.moving){rollX+=dt*(panel.hidden ? .40 : .12);rollY+=dt*(panel.hidden ? .66 : .22);rollZ+=dt*.11}
  const bump=reduced.matches?0:Math.max(0,1-(now-lastClick)/380)*Math.sin(Math.min(1,(now-lastClick)/380)*Math.PI)*5;
  const pts=verts.map(v=>rot(v,rollX,rollY,rollZ));const dark=document.body.classList.contains('night');
  const base=dark?[118,145,245]:[41,70,182],paper=dark?[23,32,49]:[255,255,255];
  const S=pxSize*.328,cx=pxSize/2,cy=pxSize/2-3-bump;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,pxSize,pxSize);
  ctx.fillStyle=dark?'rgba(140,164,255,.12)':'rgba(41,70,182,.11)';ctx.beginPath();ctx.ellipse(cx,pxSize*.835,S*.74,2.5,0,0,Math.PI*2);ctx.fill();
  const to2=v=>[cx+v[0]*S*(1+v[2]*.12),cy+v[1]*S*(1+v[2]*.12)];
  const layers=faces.map((f,i)=>({f,i,z:f.reduce((s,k)=>s+pts[k][2],0)/3})).sort((a,b)=>a.z-b.z);
  for(const {f,i} of layers){
   let [a,b,c]=f.map(k=>pts[k]);let u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
   let norm=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const mid=a.map((v,k)=>(v+b[k]+c[k])/3);if(norm.reduce((s,v,k)=>s+v*mid[k],0)<0)norm=norm.map(v=>-v);
   if(norm[2]<-.035)continue;
   const len=Math.hypot(...norm)||1;const light=clamp((norm[0]*-.36+norm[1]*-.65+norm[2]*.68)/len*.5+.48,0,1);
   const strength=clamp(.91-light*.61+Math.sin(i*26.1)*.055,.20,.96);
   const p=f.map(k=>to2(pts[k]));ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[1]);ctx.lineTo(...p[2]);ctx.closePath();
   ctx.fillStyle=rgb(mix(paper,base,strength));ctx.fill();ctx.strokeStyle=rgb(mix(paper,base,.58));ctx.lineWidth=.55;ctx.lineJoin='round';ctx.stroke();
  }
 }
 requestAnimationFrame(render);
}
