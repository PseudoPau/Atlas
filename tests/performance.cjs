/* Performance and behavior comparison against an uncached reference.
   Start serve.py, then run with PLAYWRIGHT_MODULE/BROWSER_EXECUTABLE as needed.
   Default reference: current behavior with the geometry cache bypassed.
   ATLAS_BASELINE_FILE/ATLAS_BASELINE_REF can select a compatible external baseline.
   Results and exact screenshot comparisons are written to test-output/performance/.
*/
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {PNG}=require(process.env.PNGJS_MODULE||require.resolve('pngjs',{paths:[path.dirname(require.resolve(process.env.PLAYWRIGHT_MODULE||'playwright'))]}));
const ROOT=path.resolve(__dirname,'..');
const BASE=process.env.ATLAS_URL||'http://127.0.0.1:3000/';
const externalBaseline=!!(process.env.ATLAS_BASELINE_FILE||process.env.ATLAS_BASELINE_REF);
const baseline=process.env.ATLAS_BASELINE_FILE
  ?fs.readFileSync(process.env.ATLAS_BASELINE_FILE,'utf8')
  :process.env.ATLAS_BASELINE_REF
    ?execFileSync('git',['show',`${process.env.ATLAS_BASELINE_REF}:index.html`],{cwd:ROOT,encoding:'utf8'})
    :fs.readFileSync(path.join(ROOT,'map.html'),'utf8');
const OUTPUT=path.join(ROOT,'test-output/performance');
fs.mkdirSync(OUTPUT,{recursive:true});

// Control frame timestamps, timers and randomness, so comparison does not confuse
// a higher frame rate with a change in the movement equations or visual output.
const {deterministicClock}=require('./helpers/clock.cjs');

async function main(){
  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  const result={browser:browser.version(),reference:externalBaseline?'external baseline':'same behavior with native SVG measurements uncached',checks:[],behavior:[],performance:[]};
  const errors=[];
  async function pageFor(original,{width=1440,height=900,edit=false,clock=true}={}){
    const page=await browser.newPage({viewport:{width,height}});
    page.on('pageerror',e=>errors.push(e.message));
    if(clock)await page.addInitScript(deterministicClock);
    if(original){
      await page.route('**/baseline.html*',r=>r.fulfill({contentType:'text/html',body:baseline}));
      if(!externalBaseline)await page.route('**/path-cache.js',r=>r.fulfill({contentType:'text/javascript',body:'export function createPathCache(path){return {get length(){return path.getTotalLength()},pointAt(distance){return path.getPointAtLength(distance)}}}'}));
    }
    await page.goto(new URL((original?'baseline.html':'map.html')+(edit?'?edit=1':''),BASE).href,{waitUntil:'networkidle'});
    assert(await page.locator('#field-cube').count(),'Map initialized');
    return page;
  }
  const advance=(page,n=1,dt=1000/60)=>page.evaluate(({n,dt})=>window.__advance(n,dt),{n,dt});
  const key=(page,type,k)=>page.evaluate(({type,k})=>window.dispatchEvent(new KeyboardEvent(type,{key:k,bubbles:true})),{type,k});
  const click=(page,selector)=>page.locator(selector).dispatchEvent('click');
  async function snapshot(page){
    return page.evaluate(()=>({
      svg:document.querySelector('#map svg').outerHTML,
      cube:window.__atlasCube.get(),reader:document.getElementById('reader').hidden,
      state:window.__atlasCube.getState(),
      content:document.getElementById('readerBody').innerHTML,hash:location.hash,
      toast:document.getElementById('toast').className,
      tip:document.getElementById('tip').outerHTML,
      controls:['followToggle','speedSlider','soundToggle','controlsChip','editToggle'].map(id=>{const e=document.getElementById(id);return e?{id,pressed:e.getAttribute('aria-pressed'),value:e.value??null}:null}),
      export:document.getElementById('edOut')?.value||'',
      readout:document.getElementById('edReadout')?.outerHTML||''
    }));
  }
  async function comparePair(options,exercise){
    const a=await pageFor(true,options),z=await pageFor(false,options);
    async function check(label,shot=false){
      assert.deepEqual(await snapshot(z),await snapshot(a),label);
      if(shot){
        const original=await a.screenshot({path:path.join(OUTPUT,label+'-before.png'),animations:'disabled'});
        const optimized=await z.screenshot({path:path.join(OUTPUT,label+'-after.png'),animations:'disabled'});
        if(!original.equals(optimized)){
          // Chromium can round an unchanged background gradient one RGB level
          // differently after partial repaint. DOM/geometry above remain exact;
          // permit only that rounding, on at most 0.02% of screenshot pixels.
          const before=PNG.sync.read(original),after=PNG.sync.read(optimized);
          assert.equal(after.width,before.width);assert.equal(after.height,before.height);
          let pixels=0,maxChannelDelta=0;
          for(let i=0;i<before.data.length;i+=4){
            let different=false;
            for(let k=0;k<4;k++){
              const delta=Math.abs(before.data[i+k]-after.data[i+k]);
              maxChannelDelta=Math.max(maxChannelDelta,delta);different||=delta!==0;
            }
            if(different)pixels++;
          }
          assert(maxChannelDelta<=100&&pixels<=before.width*before.height*.002,`${label}: unexpected visual difference (${pixels} pixels, max channel delta ${maxChannelDelta})`);
          result.checks.push({screenshot:label,roundingPixels:pixels,maxChannelDelta});
        }
      }
      result.behavior.push(label);
    }
    async function both(fn){await fn(a);await fn(z);}
    try{await exercise({a,z,both,check});}finally{await a.close();await z.close();}
  }
  async function measure(original){
    const page=await pageFor(original,{clock:false});
    await page.addScriptTag({content:'window.__frameCount=0;(function count(){window.__frameCount++;requestAnimationFrame(count)})();'});
    const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
    const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
    async function sample(){
      const m=await metrics(),a=await page.evaluate(()=>({time:performance.now(),frames:window.__frameCount}));
      await page.waitForTimeout(2200);
      const z=await page.evaluate(()=>({time:performance.now(),frames:window.__frameCount})),n=await metrics();
      const seconds=n.Timestamp-m.Timestamp;
      return {seconds,fps:1000*(z.frames-a.frames)/(z.time-a.time),scriptMsPerSecond:1000*(n.ScriptDuration-m.ScriptDuration)/seconds,taskMsPerSecond:1000*(n.TaskDuration-m.TaskDuration)/seconds};
    }
    try{
      await page.evaluate(()=>{const b=document.getElementById('introBalloon');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
      await page.evaluate(()=>{const b=document.getElementById('introBalloon');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
      await page.waitForFunction(()=>!document.querySelector('main#stage').classList.contains('intro-active'),{timeout:15000});
      await page.locator('#field-cube').dispatchEvent('click');
      const home=await sample();await page.locator('#scene-18').dispatchEvent('click');
      await page.waitForFunction(()=>!document.getElementById('reader').hidden);
      const stopped=await page.evaluate(()=>window.__atlasCube.get());
      const reader=await sample();
      assert.deepEqual(await page.evaluate(()=>window.__atlasCube.get()),stopped,'Reading pauses the cube');
      return {variant:original?'before':'after',home,reader};
    }finally{await page.close();}
  }
  try{
    // Run timings alone, before comparison pages exist, to avoid CPU contention.
    result.performance.push(await measure(true));
    if(process.argv.includes('--baseline'))return;
    result.performance.push(await measure(false));
    console.log('Measured baseline and optimized runtime');

    await comparePair({},async({a,z,both,check})=>{
      await both(p=>advance(p));await check('initial-map',true);
      await both(p=>p.evaluate(()=>{const b=document.getElementById('introBalloon');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));}));
      await both(p=>p.waitForFunction(()=>!document.querySelector('main#stage').classList.contains('intro-active'),{timeout:15000}));
      await both(p=>click(p,'#field-cube'));
      for(const fps of [30,60,120]){
        await both(p=>advance(p,4,1000/fps));await check('river-'+fps+'hz');
      }
      await both(p=>click(p,'#followToggle'));await both(p=>advance(p,3));await check('follow-camera',true);
      await both(async p=>{
        await p.evaluate(()=>window.__atlasCube.set(1200,400));
        await key(p,'keydown','ArrowRight');await key(p,'keydown',' ');await key(p,'keydown','f');
        await advance(p,8,40);await key(p,'keyup','ArrowRight');
      });await check('grass-jump-roll',true);
      await both(p=>advance(p,9,60));await check('motion-settled');
      await both(p=>p.evaluate(()=>{const r=document.getElementById('speedSlider');r.value=100;r.dispatchEvent(new Event('input'));}));
      await both(p=>key(p,'keydown','w'));await both(p=>advance(p,3));await both(p=>key(p,'keyup','w'));await check('speed-setting');
      await both(p=>p.locator('#scene-07').dispatchEvent('mousemove',{clientX:900,clientY:600}));
      await both(p=>p.locator('#scene-07').dispatchEvent('mousemove',{clientX:901,clientY:601}));await check('tooltip');
      await both(p=>click(p,'#scene-18'));await both(p=>advance(p,28,60));await check('open-info',true);
      assert.equal(await z.evaluate(()=>location.hash),'#about');
      await both(p=>click(p,'#readerBack'));await check('return-to-map');
      await both(p=>p.locator('#map svg').dispatchEvent('click',{clientX:900,clientY:400}));await check('plant-flower',true);
      await both(p=>click(p,'#scene-16'));await both(p=>advance(p,4,60));await check('pond-ripples');
      await both(p=>click(p,'#scene-04'));await both(p=>advance(p,3,60));await check('train-station-a',true);
      await both(p=>advance(p,1,4000));
      await both(p=>click(p,'#scene-19'));await both(p=>advance(p,3,60));await check('train-station-c');
      await both(p=>p.evaluate(()=>{const r=document.querySelector('#river-route path'),q=r.getPointAtLength(r.getTotalLength()*.99);window.__atlasCube.set(q.x,q.y);}));
      await both(p=>p.evaluate(()=>{const r=document.querySelector('#river-route path'),q=r.getPointAtLength(r.getTotalLength()*.99);window.__atlasCube.set(q.x,q.y);}));
      await both(p=>click(p,'#field-cube'));await both(p=>advance(p,30,60));await check('river-end-waits');
      assert.equal(await z.evaluate(()=>window.__atlasCube.getState().mode),'ended');
      const calls=await z.evaluate(()=>({...window.__nativeCalls}));
      const originalCalls=await a.evaluate(()=>({...window.__nativeCalls}));
      assert(calls.points<1600,`Geometry calls must be bounded after warmup: ${JSON.stringify(calls)}`);
      assert(calls.points<originalCalls.points*.1,'Native point queries drop by at least 90% for the same interaction sequence');
      result.checks.push({geometryCalls:{before:originalCalls,after:calls}});
    });
    console.log('Compared movement, camera, reader, flowers, ripples and both trains');

    await comparePair({edit:true},async({both,check,z})=>{
      await both(p=>p.evaluate(()=>{const b=document.getElementById('introBalloon');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));}));
      await both(p=>p.evaluate(()=>{const f=document.getElementById('followToggle');if(f&&f.getAttribute('aria-pressed')==='true')f.click();}));
      await both(p=>advance(p,30));await check('editor-initial',true);
      const riverBefore=await z.locator('#river-route path').first().getAttribute('d');
      const sceneBefore=await z.locator('#scene-23').getAttribute('transform');
      await both(async p=>{
        const handle=await p.locator('.ed-handle.anchor').first().boundingBox();
        await p.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await p.mouse.down();
        await p.mouse.move(handle.x+handle.width/2+22,handle.y+handle.height/2+10);await p.mouse.up();
        await advance(p,2);
      });await check('editor-river-change',true);
      assert.notEqual(await z.locator('#river-route path').first().getAttribute('d'),riverBefore,'The real editor changed the river');
      await both(async p=>{
        const box=await p.locator('#scene-23').boundingBox();
        await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
        await p.mouse.move(box.x+box.width/2+14,box.y+box.height/2+10);await p.mouse.up();await advance(p,2);
      });await check('editor-scene-drag');
      assert.notEqual(await z.locator('#scene-23').getAttribute('transform'),sceneBefore,'Scene drag is exercised');
      await both(p=>click(p,'[data-tool="fill"]'));
      await both(p=>p.locator('#scene-23 path').first().dispatchEvent('pointerdown',{button:0,pointerId:1}));
      await check('editor-fill');
      await both(p=>click(p,'[data-tool="draw"]'));
      await both(async p=>{await p.mouse.move(700,300);await p.mouse.down();await p.mouse.move(730,320);await p.mouse.move(750,310);await p.mouse.up();await advance(p,2);});
      await both(p=>click(p,'#edExport'));await check('editor-export');
      const exported=JSON.parse(await z.locator('#edOut').inputValue());
      assert(exported.doodles.length>0,'Drawing export preserved');
      assert(exported.fills.length>0,'Fill export preserved');
      assert(exported.scenes.length>0,'Scene transform export preserved');
      await both(p=>advance(p,2,60)); // Finish the editor's existing click cooldown.
      await both(p=>click(p,'#scene-04'));await both(p=>advance(p,2));await check('editor-does-not-launch-train');
      assert.equal(await z.locator('[data-train]').count(),0,'Editor gestures never launch visitor interactions');
    });
    console.log('Compared editor river/scene edits, drawing, export and train invalidation');

    for(const width of [1280,1024,661,390])await comparePair({width,height:900},async({both,check})=>{
      await both(p=>advance(p));await check('viewport-'+width,true);
    });
    const geometryPage=await pageFor(false);
    try{
      const exact=await geometryPage.evaluate(async()=>{
        const {createPathCache}=await import('./path-cache.js');
        const p=document.querySelector('#river-route path').cloneNode();
        const original=p.getAttribute('d'),cached=createPathCache(p);
        let comparisons=0;
        for(const d of [original,'M20 30 C120 50 180 200 300 80 L500 210',original]){
          p.setAttribute('d',d);const len=p.getTotalLength();
          if(cached.length!==len)throw Error('Stale path length');
          for(const at of [-20,0,...Array.from({length:41},(_,i)=>len*i/40),len+20]){
            const expected=p.getPointAtLength(at),actual=cached.pointAt(at);
            if(actual.x!==expected.x||actual.y!==expected.y)throw Error('Geometry changed');
            const calls=window.__nativeCalls.points;cached.pointAt(at);
            if(window.__nativeCalls.points!==calls)throw Error('Repeated native query');
            comparisons++;
          }
        }
        return comparisons;
      });
      result.checks.push({exactNativePointComparisons:exact,includes:'edited path, restored path, endpoints and out-of-range distances'});
    }finally{await geometryPage.close();}
    const live=await pageFor(false,{clock:false});
    await live.evaluate(()=>{const b=document.getElementById('introBalloon');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
    await live.waitForFunction(()=>!document.querySelector('main#stage').classList.contains('intro-active'),{timeout:20000});
    await live.evaluate(()=>{const f=document.getElementById('followToggle');if(f&&f.getAttribute('aria-pressed')==='true')f.click();});
    await live.waitForTimeout(1300);
    try{
      const published=JSON.parse(fs.readFileSync(path.join(ROOT,'content/projects.json'),'utf8')).projects.filter(p=>p.visibility==='published');
      const createJunior=published.find(p=>p.id==='createjunior');
      const [openedCase]=await Promise.all([
        live.waitForEvent('popup'),
        live.locator('#scene-08').click()
      ]);
      try{await openedCase.waitForURL(createJunior.case);}finally{await openedCase.close();}
      result.checks.push({externalCase:createJunior.case});
      for(const [selector,hash] of [['#scene-12','#project/aicad'],['#scene-09','#cv'],['#scene-15','#spark'],['#scene-18','#about']]){
        await live.locator(selector).click();await live.waitForFunction(h=>location.hash===h,hash);
        const project=published.find(p=>hash==='#project/'+p.id);
        if(project){
          assert.equal(await live.locator(`article[data-project="${project.id}"] h1`).innerText(),project.subtitle||project.title,hash+': project content loaded');
        }else assert(await live.locator('.info-content h1').isVisible(),hash+': information content loaded');
        await live.locator('#readerBack').click();assert.equal(await live.evaluate(()=>location.hash),'');
        result.checks.push({liveRoute:hash});
      }
      result.checks.push('Real pointer clicks open the CreateJunior case and the AICAD, CV, Spark and About readers');
    }finally{await live.close();}
    const before=result.performance[0],after=result.performance[1];
    assert(after.home.scriptMsPerSecond<=before.home.scriptMsPerSecond*1.5,'Home script CPU must not regress against the uncached reference');
    assert(after.reader.scriptMsPerSecond<50,'Paused reading uses less than 5% of one CPU core for scripts');
    assert(after.home.fps>=before.home.fps*0.9,'Home frame rate must not fall behind the uncached reference');
    assert.deepEqual(errors,[],'No browser runtime errors');
    result.checks.push('Exact SVG/DOM snapshots, screenshot comparisons and native geometry limits passed');
    result.passed=true;
  }finally{
    result.errors=errors;await browser.close();
    fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result,null,2));
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
