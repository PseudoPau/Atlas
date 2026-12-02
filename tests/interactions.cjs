/* Visitor-triggered interactions. Run against serve.py with PLAYWRIGHT_MODULE
   and BROWSER_EXECUTABLE as needed. Virtual time exercises long journeys quickly;
   pointer and keyboard actions still use real browser input. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {deterministicClock}=require('./helpers/clock.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const BASE=process.env.ATLAS_URL||'http://127.0.0.1:4173/';
const OUTPUT=path.resolve(__dirname,'../test-output/interactions');
fs.mkdirSync(OUTPUT,{recursive:true});
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  const checks=[],errors=[];let page;
  const advance=(p,n=1,dt=1000/60)=>p.evaluate(({n,dt})=>window.__advance(n,dt),{n,dt});
  const position=p=>p.evaluate(()=>window.__atlasCube.get());
  const state=p=>p.evaluate(()=>window.__atlasCube.getState());
  const readerHidden=p=>p.locator('#reader').evaluate(el=>el.hidden);
  async function still(p,n=120){const before=await position(p);await advance(p,n);assert.deepEqual(await position(p),before);}
  async function atWater(p,fraction=0){await p.evaluate(f=>{const r=document.querySelector('#river-route path'),q=r.getPointAtLength(r.getTotalLength()*f);window.__atlasCube.set(q.x,q.y);},fraction);await advance(p);}
  async function groundClick(p,point={x:1200,y:400}){
    const screen=await p.evaluate(q=>{const svg=document.querySelector('#map svg'),p=new DOMPoint(q.x,q.y).matrixTransform(svg.getScreenCTM());return {x:p.x,y:p.y};},point);
    await p.locator('#map svg').dispatchEvent('click',{clientX:screen.x,clientY:screen.y});
  }
  async function open(edit=false,width=1440){
    const p=await browser.newPage({viewport:{width,height:900}});p.setDefaultTimeout(10000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push('HTTP '+r.status()+' '+r.url());});
    await p.addInitScript(deterministicClock);
    await p.goto(BASE+(edit?'?edit=1':''),{waitUntil:'networkidle'});await advance(p);return p;
  }
  try{
    page=await open();
    const cold=await page.evaluate(()=>({...window.__nativeCalls}));
    await still(page);assert.equal((await state(page)).mode,'idle');
    assert.deepEqual(await page.evaluate(()=>({...window.__nativeCalls})),cold,'Idle frames do not scan the river');
    await page.screenshot({path:path.join(OUTPUT,'default.png'),animations:'disabled'});
    checks.push('Initial scene is still, overview is unchanged, idle frames perform no geometry scans');

    await groundClick(page);assert.equal(await page.locator('[data-flower]').count(),0);
    await page.locator('#plantToggle').click();await groundClick(page);await groundClick(page,{x:1250,y:400});
    assert.equal(await page.locator('[data-flower]').count(),2);
    await groundClick(page,{x:165.6,y:89});assert.equal(await page.locator('[data-flower]').count(),2,'No flowers in the river');
    await page.keyboard.press('Escape');await groundClick(page);assert.equal(await page.locator('[data-flower]').count(),2);
    checks.push('Planting requires explicit mode, creates one flower per click, avoids water and exits with Escape');

    await page.locator('#field-cube').click();assert.equal((await state(page)).mode,'river');await advance(page,30);
    await page.locator('#field-cube').click();assert.equal((await state(page)).mode,'idle');await still(page);
    await page.locator('#riverToggle').click();
    await page.keyboard.down('ArrowRight');await advance(page,20);await page.keyboard.up('ArrowRight');
    await advance(page,180);assert.equal((await state(page)).mode,'idle');await still(page);
    checks.push('Cube click starts/pauses; arrow keys immediately interrupt a journey even after clicking the HUD');

    await atWater(page,.25);await still(page);
    await page.locator('#map').focus();await page.keyboard.press('Space');await advance(page,5);
    assert.match(await page.locator('#cubeBody').getAttribute('transform'),/translate\(0 -[1-9]/);
    await advance(page,60);await still(page);
    await page.keyboard.press('f');await advance(page,5);
    assert.notEqual(await page.locator('#cubeBody').getAttribute('transform'),'translate(0 0.0) rotate(0.0 0 0)');
    await advance(page,60);assert.equal((await state(page)).mode,'idle');await still(page);
    checks.push('Standing on water does not start drifting; jump/roll happen once and return to rest');

    await page.locator('#riverToggle').click();await advance(page,20);const beforeRead=await position(page);
    await page.locator('#scene-07').click();assert.equal(await readerHidden(page),false);
    assert.equal(await page.evaluate(()=>location.hash),'#project/spatial-canvas');
    assert.deepEqual(await position(page),beforeRead,'Reading opens directly without a cube hop');
    assert(await page.locator('#map').evaluate(el=>el.inert));
    await page.locator('#reader').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Space');await page.keyboard.press('f');
    await still(page);await page.locator('#readerBack').click();await still(page);assert.equal((await state(page)).mode,'idle');
    await page.locator('#scene-08').focus();await page.keyboard.press('Space');
    assert.equal(await readerHidden(page),false);await page.keyboard.press('Escape');await still(page);
    checks.push('Direct reading pauses movement/input; return stays still; Space on a focused work activates only that work');

    await page.locator('#scene-12').click();await page.goBack();assert(await readerHidden(page));await still(page);
    await page.goForward();assert.equal(await readerHidden(page),false);await page.locator('#readerBack').click();
    await page.evaluate(()=>{const el=document.getElementById('scene-08'),svg=el.ownerSVGElement,r=el.getBoundingClientRect(),p=new DOMPoint(r.x+r.width/2,r.y+r.height/2).matrixTransform(svg.getScreenCTM().inverse());window.__atlasCube.set(p.x,p.y);});
    await advance(page);await still(page);assert(await readerHidden(page));
    await page.locator('#map').focus();await page.keyboard.press('e');assert.equal(await page.evaluate(()=>location.hash),'#project/createjunior');
    await page.keyboard.press('Escape');
    checks.push('Browser back/forward remain consistent; approaching a work does not open it until E is pressed');

    await atWater(page,1);await page.locator('#riverToggle').click();await advance(page,2);
    assert.equal((await state(page)).mode,'ended');await still(page,240);
    assert.equal(await page.locator('#riverToggle').innerText(),'再走一圈');
    await page.locator('#riverToggle').click();
    const restart=await position(page);assert(Math.hypot(restart.x-165.6,restart.y-89)<.01);
    await advance(page,5);await page.keyboard.press('Escape');await still(page);
    await page.evaluate(()=>window.__atlasCube.set(1200,400));await advance(page);
    assert.equal(await page.locator('#riverToggle').innerText(),'回到河边');
    await page.locator('#riverToggle').click();assert.equal((await state(page)).mode,'approach');await advance(page,120);
    assert.equal((await state(page)).mode,'idle');await still(page);
    await page.locator('#riverToggle').click();assert.equal((await state(page)).mode,'river');await page.keyboard.press('Escape');
    checks.push('End waits without jumping/resetting; restart is explicit; returning from land stops at the shore before another departure');

    await page.locator('#settingsToggle').click();await page.locator('#speedRange').focus();
    const beforeSlider=await position(page);await page.keyboard.press('ArrowRight');await advance(page,60);
    assert.deepEqual(await position(page),beforeSlider);assert.equal((await state(page)).mode,'idle');
    await page.locator('#followToggle').click();await advance(page,120);assert((await state(page)).follow);
    await page.locator('#followToggle').click();await advance(page,120);assert.equal((await state(page)).follow,false);
    await page.keyboard.press('Escape');
    await page.locator('#riverToggle').click();await advance(page,5);
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await still(page);
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await still(page);
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
    await still(page);await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await still(page);
    checks.push('Settings retain keyboard control; camera follow is explicit; blur/background pause without resuming on focus');

    await page.locator('#scene-04').click();assert.equal(await page.locator('[data-train]').count(),1);
    for(const selector of ['#scene-04','#scene-19']){
      const b=await page.locator(selector).boundingBox();await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
    }
    assert.equal(await page.locator('[data-train]').count(),1);
    await advance(page,1,5000);assert.equal(await page.locator('[data-train]').count(),0);await advance(page,1,5000);assert.equal(await page.locator('[data-train]').count(),0);
    await page.locator('#scene-19').click();const returnStart=await page.locator('[data-train]').getAttribute('transform');
    await advance(page,1,300);assert.notEqual(await page.locator('[data-train]').getAttribute('transform'),returnStart);
    assert.notEqual(await page.locator('[data-train]').evaluate(el=>el.style.opacity),'0');
    await advance(page,1,5000);assert.equal(await page.locator('[data-train]').count(),0);
    checks.push('Each station launches one finite trip, blocks repeats while busy, and returns along the river without teleporting');

    await page.locator('#scene-16').click();assert.equal(await page.locator('#map svg > circle').count(),3);
    await advance(page,1,1500);assert.equal(await page.locator('#map svg > circle').count(),0);
    const resting=await position(page);await page.locator('#scene-21').click();await page.locator('#scene-23').click();
    assert(await readerHidden(page));assert.deepEqual(await position(page),resting);
    checks.push('Pond feedback finishes once; unfinished entries explain themselves without movement or navigation');
    await page.close();

    page=await open(true);await still(page);assert(await page.locator('#playControls').evaluate(el=>el.hidden));
    const editorPos=await position(page),handle=await page.locator('.ed-handle.anchor').first().boundingBox();
    await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await page.mouse.down();await page.mouse.move(handle.x+20,handle.y+10);await page.mouse.up();
    await advance(page,10);await page.locator('#scene-04').click();await page.locator('#scene-07').click();
    await page.keyboard.press('ArrowRight');await page.keyboard.press('Space');await advance(page,120);
    assert.deepEqual(await position(page),editorPos);assert(await readerHidden(page));
    assert.equal(await page.locator('[data-train],[data-flower]').count(),0);
    await page.locator('#edExport').click();assert(JSON.parse(await page.locator('#edOut').inputValue()).river.d);
    checks.push('Editor river changes/export remain available and never trigger visitor movement, flowers, trains or reading');
    await page.close();

    for(const width of [1440,1280,1024,661,390]){
      page=await open(false,width);assert(await page.locator('#riverToggle').isVisible());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      await page.locator('#riverToggle').click();assert.equal((await state(page)).mode,'river');await page.locator('#riverToggle').click();await still(page,30);
      await page.screenshot({path:path.join(OUTPUT,'viewport-'+width+'.png'),animations:'disabled'});await page.close();
    }
    checks.push('Visible and usable start/pause controls at 1440, 1280, 1024, 661 and 390 pixels');
    assert.deepEqual(errors,[]);
    const result={passed:true,checks,errors};fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
  }catch(e){if(page&&!page.isClosed())await page.screenshot({path:path.join(OUTPUT,'failure.png')}).catch(()=>{});fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify({passed:false,checks,errors,error:String(e.stack)},null,2));throw e;}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
