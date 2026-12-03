/* Local preview acceptance. No model calls or remote writes. */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.env.ATLAS_URL || 'http://127.0.0.1:3000/';
const BASE = ROOT + 'field.html';
const GRAYBOX = process.env.GRAYBOX_URL || 'http://127.0.0.1:4320/';
const OUTPUT = path.resolve(__dirname, '../test-output');
const EXECUTABLE = process.env.BROWSER_EXECUTABLE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
fs.mkdirSync(OUTPUT, {recursive:true});

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:EXECUTABLE});
  const errors=[], failedRequests=[], httpErrors=[], apiRequests=[], checks=[];
  const context = await browser.newContext({viewport:{width:1440,height:960}});
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  const noteFailed=r=>{
    const reason=r.failure()?.errorText||'';
    // The Graybox return lands on the homepage, which forwards to the field map;
    // the landing page's own assets are aborted by that navigation, not missing.
    if(reason==='net::ERR_ABORTED'&&/\/design\/atlas-next\//.test(r.url()))return;
    failedRequests.push({url:r.url(),error:reason});
  };
  page.on('requestfailed',noteFailed);
  page.on('response',r=>{if(r.status()>=400)httpErrors.push({url:r.url(),status:r.status()});});
  // Guard every page, including Graybox, from accidentally issuing API/model calls.
  await context.route(/\/api(?:\/|\?|$)/, route=>{
    apiRequests.push(route.request().url());
    return route.abort('blockedbyclient');
  });
  const state = () => page.evaluate(()=>window.atlasDebug.getState());
  const world = () => page.evaluate(()=>{
    const d=window.atlasDebug;
    return typeof d.world==='function' ? d.world() : d.getState().world;
  });
  const ready = async () => {
    await page.waitForFunction(()=>window.atlasDebug?.getState().ready===true);
    await page.waitForLoadState('networkidle');
  };
  const shot = name => page.screenshot({path:path.join(OUTPUT, name+'.png'),fullPage:true});
  const clickFirst = async selectors => {
    for(const selector of selectors){
      const candidate=page.locator(selector).filter({visible:true});
      if(await candidate.count()){await candidate.first().click();return;}
    }
    throw new Error('No visible control: '+selectors.join(' | '));
  };
  const speed = s => Math.hypot(s.cube.vx,s.cube.vz);
  const distance = (a,b)=>Math.hypot(a.cube.x-b.cube.x,a.cube.z-b.cube.z);
  try {
    // The map homepage: 21 scenes, intro balloon, camera follow, case links, cube.
    await page.goto(new URL('map.html', ROOT).href);
    await page.waitForSelector('#map svg',{timeout:15000});
    await page.waitForFunction(()=>document.querySelectorAll('#map .scene').length===21,{timeout:15000});
    assert.equal(await page.locator('#field-cube').count(),1,'The cube must ride the river on the map');
    const balloon=page.locator('#introBalloon');
    if(await balloon.count())await balloon.click({force:true}).catch(()=>{});
    await page.waitForFunction(()=>!document.getElementById('stage').classList.contains('intro-active'),{timeout:8000});
    await page.locator('#followToggle').click();
    await page.waitForTimeout(1000);
    const viewBox=await page.evaluate(()=>document.querySelector('#map svg').getAttribute('viewBox').split(' ').map(Number));
    assert(viewBox[2]>1400,'Turning follow off must show the whole sheet');
    const sceneBox=await page.evaluate(()=>{const el=document.getElementById('scene-07');const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
    await page.mouse.move(sceneBox.x,sceneBox.y);await page.waitForTimeout(450);
    assert(await page.locator('#tip').isVisible(),'Hovering a work must show its one-line note');
    await page.evaluate(()=>{window.__opened=null;window.open=u=>{window.__opened=u;return null;};});
    await page.mouse.click(sceneBox.x,sceneBox.y);
    await page.waitForFunction(()=>window.__opened!==null,{timeout:6000});
    assert.equal(await page.evaluate(()=>window.__opened),'https://pseudopau.github.io/spatial-canvas/','A work with a prepared case page must open it');
    const cubeBefore=await page.evaluate(()=>document.getElementById('field-cube').getAttribute('transform'));
    await page.locator('#map').focus();
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(500);await page.keyboard.up('ArrowRight');
    const cubeAfter=await page.evaluate(()=>document.getElementById('field-cube').getAttribute('transform'));
    assert.notEqual(cubeAfter,cubeBefore,'Arrow keys must move the cube');
    await page.keyboard.press(' ');await page.waitForTimeout(180);
    const lifted=await page.evaluate(()=>document.getElementById('cubeBody').getAttribute('transform'));
    assert(/translate\(0 -[1-9]/.test(lifted||''),'Space must lift the cube');
    checks.push('Map homepage: 21 scenes, intro, follow camera, note card, case page, free cube');

    await page.goto(BASE); await ready();
    const graphics=await page.locator('#world').evaluate(canvas=>{
      const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
      return {width:canvas.width,height:canvas.height,version:gl?.getParameter(gl.VERSION),lost:gl?.isContextLost()};
    });
    assert(graphics.version&&graphics.width>0&&graphics.height>0&&!graphics.lost,'WebGL must render');
    const registry=await page.evaluate(async()=>await (await fetch('content/projects.json')).json());
    const published=registry.projects.filter(p=>p.visibility==='published');
    assert(published.length>=3,'Atlas must list the current portfolio, not a fixed door count');
    assert.equal((await world()).gates.length,published.filter(p=>p.gate!==false).length,'Gates follow the published product list');
    checks.push('Data-driven gates match the published portfolio and WebGL is active');
    const labelBoxes=await page.evaluate(()=>[...document.querySelectorAll('.gate-label')].filter(el=>!el.hidden).map(el=>{const b=el.getBoundingClientRect();return{id:el.querySelector('b')?.textContent,n:el.querySelector('span')?.textContent,x:b.x,y:b.y,w:b.width,h:b.height};}));
    assert(labelBoxes.length>=5,'Labels must exist for every entry');
    const ids=labelBoxes.map(l=>l.id); assert.equal(new Set(ids).size,ids.length,'Each entry has exactly one label');
    for(let i=0;i<labelBoxes.length;i++)for(let j=i+1;j<labelBoxes.length;j++){const a=labelBoxes[i],b=labelBoxes[j];assert(!(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h),`Labels overlap: ${a.id} / ${b.id}`);}
    for(const l of labelBoxes){assert(l.x>=0&&l.x+l.w<=1441,`Label of ${l.id} leaves the viewport`);}
    checks.push('Every entry label is unique, inside the viewport and does not overlap');

    await shot('atlas-home');

    const initial=await world();
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(75);
    const accelerating=await world();
    await page.waitForTimeout(260);
    const moving=await world();
    assert(speed(moving)>speed(accelerating),'Held direction must accelerate');
    assert(distance(initial,moving)>.1,'Keyboard must move the cube');
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(100);
    const braking=await world();
    assert(speed(braking)<=speed(moving)+.3,'Released direction must not keep accelerating');
    await page.waitForTimeout(1000);
    assert(speed(await world())<1.8,'Cube settles to the river current instead of sliding');
    checks.push('Real keyboard acceleration, release deceleration and river current');

    await page.keyboard.press('Space');
    await page.waitForTimeout(120);
    const jumping=await world();
    assert((jumping.jumpY??jumping.jumpHeight??jumping.cube.y??0)>0,'Space must trigger jump');
    await page.waitForTimeout(750);
    await page.keyboard.press('f');
    await page.waitForTimeout(150);
    const flipping=await world();
    assert(Math.abs(flipping.flipAngle??flipping.cube.flip??0)>.01,'F must trigger flip');
    await page.waitForTimeout(900);
    checks.push('Space jump and F flip respond to real keyboard events');

    await clickFirst(['#overviewToggle','#overview-toggle','[data-mode="overview"]']);
    await page.waitForFunction(()=>window.atlasDebug.world().mode==='overview');
    await page.waitForTimeout(650); await shot('atlas-overview');
    await clickFirst(['#walkToggle','#walk-toggle','[data-mode="walk"]']);
    await page.waitForFunction(()=>window.atlasDebug.world().mode==='walk');
    checks.push('Overview and roaming share one world');

    await clickFirst(['#directoryToggle','#directory-toggle','[data-action="directory"]']);
    assert.equal(await page.locator('[data-open-project]').count(),published.length,'Directory must include every published project');
    await page.locator('[data-open-project="createjunior"]').click();
    await page.waitForURL(/#project\/createjunior/,{timeout:20000});
    assert(await page.locator('article[data-project="createjunior"]').isVisible());
    await shot('atlas-project');
    const stopped=await world();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(150);
    assert(distance(stopped,await world())<.01,'Reading must not move the cube');
    await page.reload(); await ready();
    assert(await page.locator('article[data-project="createjunior"]').isVisible(),'Project route survives refresh');
    await clickFirst(['#backHome','#back-home','[data-action="back"]']);
    await page.waitForFunction(()=>!location.hash.startsWith('#project/'));
    await page.waitForTimeout(200);
    checks.push('Directory opening, stable project address, refresh and return');
    await page.evaluate(()=>window.atlasDebug.openProject('aicad'));
    await page.waitForFunction(()=>location.hash==='#project/aicad');
    await page.goBack();
    await page.waitForFunction(()=>!document.getElementById('home').hidden,{timeout:8000});
    assert.equal(await page.evaluate(()=>location.hash),'','Browser back must return to the field');
    checks.push('Browser back returns from a project to the field');


    await clickFirst(['#directoryToggle','#directory-toggle','[data-action="directory"]']);
    await clickFirst(['[data-go-project="sitescout"]','[data-locate-project="sitescout"]']);
    await page.waitForFunction(()=>{const b=document.getElementById('nearGo');return b.dataset.kind==='arrived'&&(document.getElementById('nearTitle').textContent||'').includes('SiteScout');},{timeout:30000});
    await page.locator('#nearGo').click();
    await page.waitForURL(/#project\/sitescout/,{timeout:30000});
    assert(await page.locator('article[data-project="sitescout"]').isVisible());
    checks.push('Distant gate navigation arrives, then a confirm opens the project');
    await clickFirst(['#backHome','#back-home','[data-action="back"]']);
    await page.waitForFunction(()=>!location.hash.startsWith('#project/'));
    await page.waitForTimeout(1400);
    assert(!page.url().includes('#project/'),'Returning must not immediately retrigger the gate');
    checks.push('Gate exit cooldown prevents immediate re-entry');

    await page.goto(new URL('#project/spatial-canvas',BASE).href); await ready();
    assert(await page.locator('article[data-project="spatial-canvas"]').isVisible());
    assert(await page.locator('a[href*="spatial-canvas-releases"]').count()>0);
    await page.locator('img[src*="spatial-path"]').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('img[src*="spatial-path"]')?.naturalWidth>0);
    await page.locator('[data-view="home"]').click();
    await page.waitForFunction(()=>document.querySelector('img[src*="spatial-home"]')?.naturalWidth>0);
    checks.push('Direct project deep link, real Spatial imagery and release link');

    // Use a distinct tab: exercise the real Atlas link, Graybox reader and return
    // without inheriting the first tab's keyboard or route state.
    const grayPage=await context.newPage();
    grayPage.setDefaultTimeout(20000);
    grayPage.on('pageerror',e=>errors.push('Graybox journey: '+e.message));
    grayPage.on('requestfailed',r=>failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
    grayPage.on('response',r=>{if(r.status()>=400)httpErrors.push({url:r.url(),status:r.status()});});
    try {
      // Graybox is no longer in the Atlas listing; its snapshot is still served for direct reading.
      await grayPage.goto(GRAYBOX);
      await grayPage.waitForURL(url=>url.href.startsWith(GRAYBOX));
      await grayPage.waitForFunction(()=>!!window.__grayboxExhibition?.getScene()&&document.getElementById('loading').hidden);
      await grayPage.waitForLoadState('networkidle');
      assert(!(await grayPage.locator('#scene-fallback').isVisible()),'Graybox must render its actual exhibition');
      const grayGraphics=await grayPage.locator('#scene').evaluate(canvas=>{
        const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
        return {version:gl?.getParameter(gl.VERSION),lost:gl?.isContextLost()};
      });
      assert(grayGraphics.version&&!grayGraphics.lost,'Graybox WebGL must be active');
      await grayPage.screenshot({path:path.join(OUTPUT,'atlas-graybox.png'),fullPage:true});
      await grayPage.locator('#read-collection').click();
      await grayPage.locator('#reader').waitFor({state:'visible'});
      assert.equal(await grayPage.locator('#reader-chapter option').count(),8,'Complete eight-chapter collection available');
      assert((await grayPage.locator('#reader-body').innerText()).length>500,'Graybox must display real full text');
      await grayPage.screenshot({path:path.join(OUTPUT,'atlas-graybox-reading.png'),fullPage:true});
      await grayPage.locator('#close-reader').click();
      await grayPage.locator('.atlas-return').click();
      await grayPage.waitForURL(url=>!url.href.includes('/graybox/'),{timeout:15000});
      await grayPage.waitForSelector('#map svg',{timeout:20000});
      await grayPage.waitForTimeout(600);
      assert(!grayPage.url().includes('/graybox/'),'Graybox return must not reopen immediately');
      checks.push('Graybox opens from its own site, reads and returns to Atlas');
    } catch(error) {
      await grayPage.screenshot({path:path.join(OUTPUT,'atlas-graybox-failure.png'),fullPage:true}).catch(()=>{});
      throw error;
    } finally { await grayPage.close(); }

    // The hole is the second way in: walk into it and Graybox opens.
    const pitPage=await context.newPage();
    pitPage.setDefaultTimeout(20000);
    pitPage.on('pageerror',e=>errors.push('Pit journey: '+e.message));
    try {
      await pitPage.goto(BASE);
      await pitPage.waitForFunction(()=>window.atlasDebug?.getState().ready===true);
      // Step onto the water: a warning mark appears, then Graybox opens.
      const pitCenter=await pitPage.evaluate(()=>window.atlasDebug.world().pit);
      await pitPage.evaluate(({x,z})=>window.atlasDebug.getWorld().restore({cube:{x,z},mode:'walk'}),pitCenter);
      // The pool needs a deliberate step: hold a direction while standing on the water.
      await pitPage.keyboard.down('ArrowUp'); await pitPage.waitForTimeout(250);
      await pitPage.waitForFunction(()=>window.atlasDebug.world().pitAlert>0,{timeout:6000});
      await pitPage.keyboard.up('ArrowUp');
      await pitPage.waitForURL(url=>url.href.startsWith(GRAYBOX),{timeout:12000});
      await pitPage.waitForFunction(()=>!!window.__grayboxExhibition);
      checks.push('Stepping onto the pool raises a warning, then opens Graybox');
    } finally { await pitPage.close(); }

    await page.goto(BASE); await ready();
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(450);
    assert(await page.locator('[data-key="ArrowUp"]').isVisible(),'Mobile must expose touch controls');
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
    assert(!overflow,'Mobile layout must not overflow horizontally');
    const touch=page.locator('[data-key="ArrowUp"]');
    const touchBox=await touch.boundingBox();
    const touchStart=await world();
    await page.mouse.move(touchBox.x+touchBox.width/2,touchBox.y+touchBox.height/2);
    await page.mouse.down();await page.waitForTimeout(300);await page.mouse.up();
    await page.waitForTimeout(200);
    assert(distance(touchStart,await world())>.1,'Touch pointer controls move Cube');
    await shot('atlas-mobile');
    checks.push('390px mobile layout and touch movement');

    assert.deepEqual(apiRequests,[],'Reading/preview must not initiate API or model calls');
    assert.deepEqual(errors,[],'No browser runtime errors');
    assert.deepEqual(httpErrors,[],'No missing local resources');
    assert.deepEqual(failedRequests,[],'No failed resource requests');
    const result={passed:true,checks,errors,failedRequests,httpErrors,apiRequests};
    fs.writeFileSync(path.join(OUTPUT,'preview-results.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result,null,2));
  } catch(error) {
    await shot('atlas-failure').catch(()=>{});
    const result={passed:false,checks,error:String(error.stack||error),errors,failedRequests,httpErrors,apiRequests};
    fs.writeFileSync(path.join(OUTPUT,'preview-results.json'),JSON.stringify(result,null,2));
    console.error(JSON.stringify(result,null,2));
    process.exitCode=1;
  } finally {await browser.close();}
})();
