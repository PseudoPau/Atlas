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
 const size=()=>trigger.offsetWidth||120;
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
 let moved=false;
 const hand=document.createElement('div');hand.className='pinch';hand.setAttribute('aria-hidden','true');document.body.append(hand);
 const get=s=>document.querySelector(s);
 const ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
 let travel=0,queued=false,manualAt=0,returning=null,scrollTime=-1000;
 const css=(el,k,v)=>el.style.setProperty('--'+k,v);
 // Bend both digits in one continuous image, leaving the palm anchored.
 const fingers=document.createElement('canvas');fingers.width=203;fingers.height=258;
 const fc=fingers.getContext('2d'),photo=new Image();let palm,openStep=-1;
 function flex(open){
   const step=Math.round(open*42);if(!palm||step===openStep)return;
   openStep=step;fc.clearRect(0,0,203,258);fc.imageSmoothingEnabled=false;
   for(let i=0;i<203;i++){
     const lift=step*.82*ease(clamp((i-55)/134,0,1));
     const mid=133,split=clamp((i-137)/38,0,1)*lift;
     fc.drawImage(palm,i,0,1,94,i,34-lift,1,94);
     fc.drawImage(palm,i,94,1,39,i,128-lift,1,39+lift-split);
     fc.drawImage(palm,i,mid,1,23,i,167+split,1,23+.83*lift-split);
     fc.drawImage(palm,i,156,1,36,i,190+.83*lift,1,36);
   }
 }
 function loadPhotos(){
  if(innerWidth<1100)return;
  const url=(el,p)=>getComputedStyle(el,p).backgroundImage.slice(4,-1).replace(/["']/g,'');
  if(!photo.src)photo.src=url(hand,'::before');
  if(!eyeImg.src)eyeImg.src=url(about,'::before');
 }
 photo.onload=()=>{
   palm=document.createElement('canvas');palm.width=203;palm.height=192;
   const c=palm.getContext('2d');
   c.clip(new Path2D('M0 0H203V127L197 134L182 128L162 123L141 130L137 144L155 151L168 162L171 178L158 192H0Z'));
   c.drawImage(photo,0,0);hand.append(fingers);hand.classList.add('flex');schedule();
 };
 const spring=document.createElement('div');
 spring.className='rock-spring';spring.setAttribute('aria-hidden','true');
 spring.innerHTML='<svg viewBox="0 0 90 96" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 86H78M19 86l-7 7m19-7-7 7m19-7-7 7m19-7-7 7m19-7-7 7m19-7-7 7"/><g class="coil"><path d="M45 86v-9l-18-6 36-10-36-10 36-10-36-10 36-10-18-5v-6"/><path d="M12 6Q45 16 78 6" stroke-width="3"/><circle cx="45" cy="10" r="4" fill="#ff6025" stroke="none"/></g></svg>';
 document.body.append(spring);
 const about=get('#about'),iris=document.createElement('canvas');
 iris.className='tracking-eye';iris.width=197;iris.height=166;iris.setAttribute('aria-hidden','true');
 const eyeImg=new Image(),ec=iris.getContext('2d');let pixels,out,lastLook='';

 eyeImg.onload=()=>{
   ec.drawImage(eyeImg,0,0);pixels=ec.getImageData(0,0,197,166).data;out=ec.createImageData(197,166);
   about.append(iris);about.classList.add('eye-ready');schedule();
 };
 loadPhotos();addEventListener('resize',loadPhotos);
 function look(X,Y,b,v){
   if(!pixels||b.bottom<0||b.top>innerHeight)return;
   const a=Math.atan2(Y-b.top-b.height*.18-9*v,X-10.4*v);
   const dx=Math.round(Math.cos(a)*5),dy=Math.round(clamp(Math.sin(a)*34,-12,12));
   if(lastLook===dx+','+dy)return;lastLook=dx+','+dy;
   out.data.set(pixels);
   for(let j=36;j<137;j++)for(let i=40;i<145;i++){
     const weight=ease(clamp((1-Math.hypot((i-97)/47,(j-87)/45))*1.6,0,1));
     const to=4*(197*j+i),from=4*(197*Math.round(j-dy*weight)+Math.round(i-dx*weight));
     for(let k=0;k<3;k++)out.data[to+k]=pixels[from+k];
   }
   ec.putImageData(out,0,0);
   css(about,'sight',a+'rad');
 }
 function route(){
  queued=false;
  const w=innerWidth,h=innerHeight,s=scrollY,r=size()/2,wide=w>=1100,v=w/100;
  const start=Math.min(.41*h,370),left=Math.max(r+10,.055*w),right=w-left;
  const prog=(a,b)=>clamp((s-a)/(b-a),0,1);
  const release=ease(prog(.095*h,.34*h)),hx=.143*w,hy=start;
  hand.style.transform='translate3d('+(hx-32*v*release)+'px,'+(hy-.14*h*release)+'px,0) rotate('+(-12*release)+'deg)';
  hand.style.visibility=wide&&release<1?'visible':'hidden';
  const opening=moved||drag?.moving?1:ease(prog(.005*h,.13*h));
  flex(opening);
  spring.style.visibility='hidden';
  if((drag||moved)&&wide&&!reduced.matches)look(x+r,y+r,get('#about').getBoundingClientRect(),v);
  if(drag||!panel.hidden)return;
  if(moved){
   if(Math.abs(s-manualAt)<h*.07){position(x,y);return}
   returning=[manualAt+Math.sign(s-manualAt)*h*.07,x,y];moved=false;
  }
  const pen=get('#workshop'),eye=get('#about'),journal=get('#journal'),foot=get('.survey-word'),work=get('#work');
  if(!pen||!eye||!journal||!foot||!work)return;
  const rect=el=>el.getBoundingClientRect(),pr=rect(pen),er=rect(eye),jr=rect(journal),fr=rect(foot);
  const end=Math.max(1,document.documentElement.scrollHeight-h);
  const pinY=pr.top-pr.height*.15+24*v, pinX=.784*w;
  const catchAt=Math.max(.8*h,s+pinY-.64*h),launch=Math.max(.35*h,catchAt-.7*h);
  const watch=s+er.top+er.height*.18+9*v-.5*h;
  let X=left,Y=.5*h,angle=0;
  const t=prog(launch,catchAt),hold=prog(catchAt,catchAt+.31*h);
  const arm=wide&&!reduced.matches?5*ease(clamp((t-.48)/.45,0,1))*(1-ease(Math.min(1,hold/.33)))-10*Math.sin(Math.PI*clamp(hold/.72,0,1))**2+2*Math.sin(Math.PI*clamp((hold-.72)/.28,0,1)):0;
  css(pen,'give',arm+'deg');
  const a=arm*Math.PI/180,dx=20*v,dy=20.4*v;
  const tipX=pinX+dx*(1-Math.cos(a))-dy*Math.sin(a),tipY=pinY-dx*Math.sin(a)+dy*(Math.cos(a)-1);
  if(reduced.matches){X=wide?left:right;Y=wide?h*.48:r+12;hand.style.visibility='hidden'}
  else if(!wide){X=right;Y=lerp(r+12,h*.68,ease(prog(0,h)));angle=s/h*2}
  else if(s<launch){
    X=lerp(hx,left,release);Y=lerp(hy,.5*h,release)+.09*h*Math.sin(Math.PI*release);angle=-2*release;
  }else if(s<catchAt){
    const seam=(rect(get('.career-panels')||get('.recent-projects')||work).bottom+pr.top)/2;
    const f=ease(clamp((t-.28)/.52,0,1)),fall=clamp((t-.79)/.21,0,1);
    X=lerp(left,tipX,f);
    Y=lerp(.5*h,seam,ease(clamp((t-.25)/.16,0,1)))-Math.sin(f*Math.PI)*Math.min(2*v,28);
    Y=lerp(Y,tipY,fall*fall);angle=-2+6*f;
  }else{
    const leave=prog(catchAt+.21*h,catchAt+.51*h),q=ease(leave);
    const follow=prog(watch-.22*h,watch+.22*h);
    const settle=ease(prog(Math.max(catchAt+.51*h,end-.44*h),end));
    X=lerp(lerp(tipX,right,q),fr.right-fr.width*.04-v*2.3,settle);
    Y=lerp(lerp(tipY,h*(.245+.51*ease(follow)),q)+.13*h*Math.sin(Math.PI*leave),fr.bottom-v*5.8,settle);
    angle=4+3*q+2*follow+settle;
  }
  if(wide&&!reduced.matches){
    const rise=ease(prog(launch-.16*h,launch)),hide=ease(clamp((t-.37)/.3,0,1));
    const c=ease(clamp(t/.22,0,1))*(1-ease(clamp((t-.22)/.075,0,1)));
    const recoil=Math.sin(Math.PI*clamp((t-.295)/.14,0,1));
    const push=2.6*v*c-.9*v*recoil;
    if(t<.295)Y+=push;
    spring.style.visibility=rise>0&&hide<1?'visible':'hidden';
    spring.style.opacity=rise*(1-hide);
    spring.style.transform='translate3d('+(left-2.5*v)+'px,'+(.5*h+r*.66-.55*v+(1-rise+hide)*5*v)+'px,0)';
    css(spring,'compression',1-push/(4.22*v));
  }
  if(returning){let q=ease(clamp(Math.abs(s-returning[0])/(.22*h),0,1));X=lerp(returning[1]+r,X,q);Y=lerp(returning[2]+r,Y,q);if(q===1)returning=null}
  travel=angle;position(X-r,Y-r);if(wide&&!reduced.matches)look(x+r,y+r,er,v);
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(route)}}
 addEventListener('scroll',()=>{scrollTime=performance.now();clearTimeout(showTimer);if(!pinned&&!panel.hidden&&!drag)close();schedule()},{passive:true});
 addEventListener('resize',()=>{resizeCanvas();schedule()},{passive:true});
 new ResizeObserver(schedule).observe(document.body);reduced.addEventListener('change',schedule);route();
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
  if(e.pointerType!=='mouse'||!fine.matches||drag||performance.now()-scrollTime<160||blockedHover)return;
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
  if(!drag.moving&&Math.hypot(dx,dy)>5){drag.moving=true;moved=true;trigger.classList.remove("in-hand");close();trigger.classList.add('dragging')}
  if(drag.moving){position(drag.bx+dx,drag.by+dy);rollX+=(e.clientY-drag.ly)*.035;rollY+=(e.clientX-drag.lx)*.035;drag.lx=e.clientX;drag.ly=e.clientY;schedule();}
 });
 function release(e){
  if(drag?.id!==e.pointerId)return;
  if(drag.moving){suppressUntil=performance.now()+400;blockedHover=true;trigger.classList.remove('dragging')}
  if(drag.moving)manualAt=scrollY;drag=null;if(trigger.hasPointerCapture(e.pointerId))trigger.releasePointerCapture(e.pointerId);
 }
 trigger.addEventListener('pointerup',release);trigger.addEventListener('pointercancel',release);trigger.addEventListener('lostpointercapture',release);
 trigger.addEventListener('keydown',e=>{
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(!directions[e.key])return;e.preventDefault();const [dx,dy]=directions[e.key],step=e.shiftKey?48:16;
  manualAt=scrollY;moved=true;trigger.classList.remove("in-hand");close();position(x+dx*step,y+dy*step);rollY+=dx*.35;rollX+=dy*.35;
 });
 // An original, irregular mineral: continuous surface, fine grain and diffuse lighting.
 const verts=[],faces=[],n=28,steps=14;
 const tau=Math.PI*2;
 function mineral(t,a){
  const st=Math.sin(t),ct=Math.cos(t);
  const x=st*Math.cos(a),z=st*Math.sin(a),y=ct;
  const r=1+.12*Math.sin(3*x+2*y-4*z)+.075*Math.cos(6*x-3*y+4*z)+.035*Math.sin(12*x+7*y-10*z);
  return [x*r*1.07+.12*y,y*r*.79+.05*x,z*r*.85-.07*y];
 }
 for(let j=1;j<steps;j++)for(let i=0;i<n;i++)verts.push(mineral(j*Math.PI/steps,i*tau/n));
 const top=verts.push(mineral(0,0))-1,bottom=verts.push(mineral(Math.PI,0))-1;
 for(let i=0;i<n;i++){const k=(i+1)%n;faces.push([top,i,k],[bottom,(steps-2)*n+k,(steps-2)*n+i]);}
 for(let j=0;j<steps-2;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;
  if((j+i)%2)faces.push([a,b,c],[b,d,c]);else faces.push([a,b,d],[a,d,c]);
 }
 let seed=883;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Stipple samples remain attached to the surface as it turns.
 const grit=faces.map(()=>Array.from({length:6},()=>{const a=Math.sqrt(random()),b=random();return [1-a,a*(1-b),a*b,random()]}));
 let rollX=.4,rollY=.35,rollZ=-.22,pxSize=120,dpr=1,ctx=canvas.getContext('2d');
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
  if(!reduced.matches&&!drag?.moving){rollX+=dt*(panel.hidden ? .14 : .05);rollY+=dt*(panel.hidden ? .27 : .08);rollZ+=dt*.075}
  const bump=reduced.matches?0:Math.max(0,1-(now-lastClick)/380)*Math.sin(Math.min(1,(now-lastClick)/380)*Math.PI)*5;
  const pts=verts.map(v=>rot(v,rollX,rollY,rollZ+travel));const dark=document.body.classList.contains('night');
  const base=dark?[124,151,236]:[44,64,111],paper=dark?[25,34,53]:[237,241,250];
  const S=pxSize*.382,cx=pxSize/2,cy=pxSize/2-2-bump;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,pxSize,pxSize);
  ctx.fillStyle=dark?'rgba(140,164,255,.12)':'rgba(41,70,182,.11)';ctx.beginPath();ctx.ellipse(cx,pxSize*.91,S*.70,2.8,0,0,Math.PI*2);ctx.fill();
  const to2=v=>[cx+v[0]*S*(1+v[2]*.12),cy+v[1]*S*(1+v[2]*.12)];
  const layers=faces.map((f,i)=>({f,i,z:f.reduce((s,k)=>s+pts[k][2],0)/3})).sort((a,b)=>a.z-b.z);
  for(const {f,i} of layers){
   let [a,b,c]=f.map(k=>pts[k]);let u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
   let norm=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const mid=a.map((v,k)=>(v+b[k]+c[k])/3);if(norm.reduce((s,v,k)=>s+v*mid[k],0)<0)norm=norm.map(v=>-v);
   if(norm[2]<-.035)continue;
   const len=Math.hypot(...norm)||1;const light=clamp((norm[0]*-.36+norm[1]*-.65+norm[2]*.68)/len*.5+.48,0,1);
   const strength=clamp(1.03-light*.83+.022*Math.sin(i*26.1),.18,.97);
   const p=f.map(k=>to2(pts[k]));ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[1]);ctx.lineTo(...p[2]);ctx.closePath();
   const tone=rgb(mix(paper,base,strength));ctx.fillStyle=tone;ctx.fill();ctx.strokeStyle=tone;ctx.lineWidth=.45;ctx.lineJoin='round';ctx.stroke();
   for(const [wa,wb,wc,v] of grit[i]){
    const xx=p[0][0]*wa+p[1][0]*wb+p[2][0]*wc,yy=p[0][1]*wa+p[1][1]*wb+p[2][1]*wc;
    ctx.fillStyle=v<.56?'rgba(17,31,70,.19)':'rgba(255,255,255,.25)';
    ctx.fillRect(xx,yy,v<.18?.85:.5,v<.18?.85:.5);
   }
  }
 }
 requestAnimationFrame(render);
}
