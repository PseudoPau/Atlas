/* Isolated SVG regression: exercise the real initWater function without loading
   the application or observing an existing browser tab. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const init=html.slice(html.indexOf('function initWater(svg){'),html.indexOf('\nconst flowerColors'));
assert(init.startsWith('function initWater(svg){'),'Find the production water controller');
const cache=fs.readFileSync(path.join(ROOT,'path-cache.js'),'utf8').replace('export function','function');
const artwork=fs.readFileSync(path.join(ROOT,'assets/atlas-scene.svg'),'utf8');
const river=artwork.match(/<g id="river-route">([\s\S]*?)<\/g>/)[1];
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  const results=[];
  try{
    for(const fps of [30,60,120]){
      const p=await browser.newPage();
      await p.setContent('<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1120"><g id="river-route">'+river+'</g></svg>');
      const result=await p.evaluate(({init,cache,fps})=>{
        let now=1000,frames=[],wraps=0;
        performance.now=()=>now;window.requestAnimationFrame=fn=>frames.push(fn);
        window.__riverToast=()=>wraps++;
        window.eval(`'use strict';${cache}\nlet route=null,cube=null,routeGeometry=null,cubeApi=null,lastT=0;const NS='http://www.w3.org/2000/svg';let walkSpeed=64;function toast(){window.__riverToast();}\n${init}\ninitWater(document.querySelector('svg'));`);
        const advance=(count,dt=1000/fps)=>{
          for(let i=0;i<count;i++){now+=dt;const pending=frames;frames=[];pending.forEach(fn=>fn(now));}
        };
        const route=document.querySelector('#river-route path');
        function measure(){
          const len=route.getTotalLength();
          const samples=Array.from({length:1801},(_,i)=>route.getPointAtLength(len*i/1800));
          return point=>{
            let distance=Infinity,index=0;
            samples.forEach((p,i)=>{const d=Math.hypot(point.x-p.x,point.y-p.y);if(d<distance){distance=d;index=i;}});
            return {distance,t:index/1800};
          };
        }
        let distanceToRiver=measure(),maxDistance=0,maxProgress=0;
        const initial=window.__atlasCube.get();advance(fps*2);
        const initiallyStill=JSON.stringify(initial)===JSON.stringify(window.__atlasCube.get());
        document.getElementById('field-cube').dispatchEvent(new MouseEvent('click',{bubbles:true}));
        const seconds=fps===30?40:fps===60?22:14;
        for(let i=0;i<seconds*fps;i++){
          advance(1);
          if(i%6===0){const q=distanceToRiver(window.__atlasCube.get());maxDistance=Math.max(maxDistance,q.distance);maxProgress=Math.max(maxProgress,q.t);}
        }
        const loopWraps=wraps;
        const firstEnd=window.__atlasCube.get(),ended=window.__atlasCube.getState().mode;
        advance(fps*2);
        const waitsAtEnd=JSON.stringify(firstEnd)===JSON.stringify(window.__atlasCube.get());
        document.getElementById('field-cube').dispatchEvent(new MouseEvent('click',{bubbles:true}));
        advance(fps/2);
        // Move the visible river far away and give it a different length.
        const edited='M400 900 C600 900 900 450 1400 200';
        document.querySelectorAll('#river-route path').forEach(p=>p.setAttribute('d',edited));
        distanceToRiver=measure();advance(1);
        const afterEdit=distanceToRiver(window.__atlasCube.get()).distance;
        for(let i=0;i<fps;i++){advance(1);maxDistance=Math.max(maxDistance,distanceToRiver(window.__atlasCube.get()).distance);}
        // Ending a journey never resets position until the next explicit click.
        const end=route.getPointAtLength(route.getTotalLength());
        window.__atlasCube.set(end.x,end.y);
        document.getElementById('field-cube').dispatchEvent(new MouseEvent('click',{bubbles:true}));advance(1);
        const editedEnd=window.__atlasCube.get();advance(fps*2);
        const editedEndWaits=JSON.stringify(editedEnd)===JSON.stringify(window.__atlasCube.get());
        document.getElementById('field-cube').dispatchEvent(new MouseEvent('click',{bubbles:true}));
        const actualStart=window.__atlasCube.get(),expectedStart=route.getPointAtLength(0);
        const resetDistance=Math.hypot(actualStart.x-expectedStart.x,actualStart.y-expectedStart.y);
        // Keyboard input still leaves the river and walks freely across land.
        window.__atlasCube.set(1100,100);
        window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
        advance(fps/2);
        window.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight'}));
        advance(fps*2);
        const walking=window.__atlasCube.get();
        const manualOffRiver=distanceToRiver(walking).distance;
        // Re-entry should attach to the edited curve, never the old river.
        const entry=route.getPointAtLength(route.getTotalLength()*.35);
        window.__atlasCube.set(entry.x,entry.y);advance(fps);
        const waterWaits=JSON.stringify({x:entry.x,y:entry.y})===JSON.stringify(window.__atlasCube.get());
        document.getElementById('field-cube').dispatchEvent(new MouseEvent('click',{bubbles:true}));advance(2);
        return {fps,seconds,initiallyStill,ended,waitsAtEnd,editedEndWaits,waterWaits,maxDistance,maxProgress,loopWraps,afterEdit,resetDistance,walking,manualOffRiver,reentryDistance:distanceToRiver(window.__atlasCube.get()).distance};
      },{init,cache,fps});
      assert(result.initiallyStill,`${fps} Hz: wait for a human before moving`);
      assert(result.maxDistance<1,`${fps} Hz: requested journey must remain on the visible river: ${JSON.stringify(result)}`);
      assert(result.maxProgress>.99&&result.loopWraps===0&&result.ended==='ended',`${fps} Hz: reach the end without automatically starting another loop`);
      assert(result.waitsAtEnd&&result.editedEndWaits&&result.waterWaits,`${fps} Hz: no implicit restart at the end or on water`);
      assert(result.afterEdit<1,`${fps} Hz: follow a moved/resized river immediately`);
      assert(result.resetDistance<.01,`${fps} Hz: explicit restart uses the current start`);
      assert(result.walking.x>1100&&result.manualOffRiver>24,`${fps} Hz: manual walking remains free`);
      assert(result.reentryDistance<1,`${fps} Hz: re-enter the current river`);
      results.push(result);await p.close();
    }
    const output=path.join(ROOT,'test-output/river-motion-results.json');
    fs.mkdirSync(path.dirname(output),{recursive:true});
    fs.writeFileSync(output,JSON.stringify({passed:true,results},null,2));
    console.log(JSON.stringify({passed:true,results},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
