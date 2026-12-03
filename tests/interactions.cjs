/* Visitor-triggered interactions on the SVG map, aligned to the board/flight design.
   Run against the local server (node server.js, default http://127.0.0.1:3000/). */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=process.env.ATLAS_URL||'http://127.0.0.1:3000/';
const OUTPUT=path.resolve(__dirname,'../test-output/interactions');
fs.mkdirSync(OUTPUT,{recursive:true});

(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  const checks=[],errors=[];let page;
  const state=()=>page.evaluate(()=>window.__atlasCube.getState());
  const position=()=>page.evaluate(()=>window.__atlasCube.get());
  const center=id=>page.evaluate(i=>{const r=document.getElementById(i).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};},id);
  const write=()=>{const result={passed:true,checks,errors};
    fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));};
  async function open(width=1440,query=''){
    const p=await browser.newPage({viewport:{width,height:900}});p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push('HTTP '+r.status()+' '+r.url());});
    await p.goto(new URL('map.html'+query,ROOT).href,{waitUntil:'networkidle'});
    await p.waitForFunction(()=>document.getElementById('map')?.querySelectorAll('.scene').length>0,{timeout:15000});
    return p;
  }
  async function finishIntro(p=page){
    const balloon=p.locator('#introBalloon');
    if(await balloon.count())await balloon.click({force:true}).catch(()=>{});
    await p.waitForFunction(()=>!document.querySelector('main#stage')?.classList.contains('intro-active'),{timeout:12000});
    await p.waitForTimeout(400);
  }
  async function wholeSheet(p=page){
    if(await p.locator('#followToggle').getAttribute('aria-pressed')==='true')await p.locator('#followToggle').click();
    await p.waitForTimeout(1100);
  }
  try{
    page=await open();
    assert.equal(await page.locator('#boardBar').isVisible(),true,'Board bar must be visible');
    assert.equal(await page.locator('#map .scene').count(),21,'The map exposes 21 scenes');
    assert.equal(await page.locator('#field-cube').count(),1,'The cube rides the river');
    await page.screenshot({path:path.join(OUTPUT,'opening.png'),animations:'disabled'});
    checks.push('Opening screen shows the board bar, 21 scenes and the cube');

    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(()=>document.querySelector('main#stage').classList.contains('intro-active')),true,'The opening balloon asks for one tap');
    await finishIntro();
    checks.push('A single balloon tap ends the intro and unlocks the map');

    await wholeSheet();
    assert.equal((await state()).follow,false,'Follow can be switched off');
    const viewBox=await page.evaluate(()=>document.querySelector('#map svg').getAttribute('viewBox').split(' ').map(Number));
    assert(viewBox[2]>1400,'Follow off shows the whole sheet');
    const s7=await center('scene-07');
    await page.mouse.move(s7.x,s7.y);await page.waitForTimeout(500);
    assert(await page.locator('#tip').isVisible(),'Hovering a work shows its one-line note');
    assert((await page.locator('#tip').innerText()).length>10,'The note carries a sentence');
    checks.push('Camera follow is explicit and hover shows the one-line note');

    await page.evaluate(()=>{window.__opened=null;window.open=u=>{window.__opened=u;return null;};});
    await page.mouse.click(s7.x,s7.y);
    await page.waitForFunction(()=>window.__opened!==null,{timeout:6000});
    assert.equal(await page.evaluate(()=>window.__opened),'https://pseudopau.github.io/spatial-canvas/','A work with a prepared case page opens it');
    checks.push('A work with a prepared case page opens it in a new tab');

    const about=await center('scene-18');
    await page.mouse.click(about.x,about.y);
    await page.waitForFunction(()=>!document.getElementById('reader').hidden,{timeout:6000});
    assert.equal(await page.evaluate(()=>location.hash),'#about');
    assert((await page.locator('#readerBody').innerText()).length>60,'Information entrances render their text');
    await page.locator('#readerBack').click();
    await page.waitForFunction(()=>document.getElementById('reader').hidden,{timeout:6000});
    checks.push('Information entrances read in place and return to the map');

    const stationA=await center('scene-04');
    await page.mouse.click(stationA.x,stationA.y);await page.waitForTimeout(500);
    assert.equal(await page.locator('[data-train]').count(),1,'A station sends one train');
    const stationC=await center('scene-19');
    await page.mouse.click(stationC.x,stationC.y);await page.waitForTimeout(400);
    assert.equal(await page.locator('[data-train]').count(),1,'Only one trip at a time');
    await page.waitForTimeout(6500);
    checks.push('Stations dispatch one finite trip at a time');

    const before=await page.evaluate(()=>document.getElementById('field-cube').getAttribute('transform'));
    await page.locator('#map').focus();
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(500);await page.keyboard.up('ArrowRight');
    assert.notEqual(await page.evaluate(()=>document.getElementById('field-cube').getAttribute('transform')),before,'Arrow keys move the cube');
    await page.keyboard.press(' ');await page.waitForTimeout(160);
    assert(/translate\(0 -[1-9]/.test(await page.locator('#cubeBody').getAttribute('transform')),'Space lifts the cube');
    checks.push('Arrow keys walk the cube and Space lifts it');

    await page.close();
    page=await open(1440,'?edit=1');
    assert(await page.locator('#editorBar').isVisible(),'Editor toolbar opens on demand');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
    await page.locator('#edExport').click();
    const patch=JSON.parse(await page.locator('#edOut').inputValue());
    assert(patch.river&&patch.river.d,'Editor exports the river geometry');
    assert(Array.isArray(patch.scenes)&&Array.isArray(patch.fills)&&Array.isArray(patch.doodles),'Editor exports scenes, fills and doodles');
    await page.locator('#edExit').click();
    await page.waitForFunction(()=>!document.getElementById('editorBar'),{timeout:10000});
    checks.push('Editor mode opens from the board bar, exports a patch and exits cleanly');

    await page.close();
    for(const width of [1440,1280,1024,661,390]){
      page=await open(width);
      assert(await page.locator('#boardBar').isVisible(),'Board bar visible at '+width);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'No horizontal overflow at '+width);
      await finishIntro(page).catch(()=>{});
      await page.screenshot({path:path.join(OUTPUT,'viewport-'+width+'.png'),animations:'disabled'});
      await page.close();
    }
    checks.push('Board bar and layout hold from 1440 down to 390 pixels');

    assert.deepEqual(errors,[]);
    write();
  }catch(e){
    if(page&&!page.isClosed())await page.screenshot({path:path.join(OUTPUT,'failure.png')}).catch(()=>{});
    fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify({passed:false,checks,errors,error:String(e.stack)},null,2));
    throw e;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
