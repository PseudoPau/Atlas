/* Local rendering and navigation checks for the illustrated river landscape. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const output=path.resolve(__dirname,'../test-output');
const root=(process.env.ATLAS_URL||'http://127.0.0.1:3000/').replace(/\/?$/,'/');
const base=root+'field.html';
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
fs.mkdirSync(output,{recursive:true});
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[],missing=[],checks=[],measurements=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)missing.push(r.url());});
  const world=()=>page.evaluate(()=>window.atlasDebug.world());
  const settle=()=>page.waitForTimeout(1100);
  try{
    await page.goto(base);
    await page.waitForFunction(()=>window.atlasDebug?.getState().ready);
    await page.evaluate(()=>window.atlasDebug.getWorld().setReducedMotion(true));
    assert.equal((await world()).river.loops,2);
    assert((await world()).river.branches>=2,'The field keeps its branching river');
    for(const viewport of [{width:1440,height:900},{width:1280,height:720},{width:1024,height:768},{width:661,height:954}]){
      await page.setViewportSize(viewport);await settle();
      const state=await world();
      for(const g of state.gates){
        const b=g.screen,w=b.right-b.left,h=b.bottom-b.top;
        assert(w>=35&&h>=24&&Math.max(w,h)>=(viewport.width<900?45:60),`${g.id} too small at ${viewport.width}: ${w} × ${h}`);
        if(viewport.width>=900)assert(b.left>24&&b.right<viewport.width-24&&b.top>145&&b.bottom<viewport.height-70,`${g.id} clipped at ${viewport.width}`);
        measurements.push({viewport:viewport.width,id:g.id,width:Math.round(w),height:Math.round(h)});
      }
      for(let i=0;i<state.gates.length;i++)for(let j=i+1;j<state.gates.length;j++){
        assert(!overlaps(state.gates[i].screen,state.gates[j].screen),'Project silhouettes overlap');
      }
      const labels=await page.locator('.gate-label').evaluateAll(els=>els.filter(el=>!el.hidden).map(el=>{
        const b=el.getBoundingClientRect();return {id:el.getAttribute('aria-label'),left:b.left,right:b.right,top:b.top,bottom:b.bottom};
      }));
      if(viewport.width>=900)assert.equal(labels.length,8,'All project and secondary labels remain visible');
      else for(const name of ['CreateJunior','Spatial Canvas','aicad','SiteScout'])assert(await page.getByRole('button',{name:'打开 '+name,exact:true}).isVisible(),name+' label must remain readable');
      for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++)assert(!overlaps(labels[i],labels[j]),'Label collision');
      await page.screenshot({path:path.join(output,`illustrated-${viewport.width}.png`)});
    }
    checks.push('1440, 1280, 1024 and 661px: separate readable project volumes and labels');
    await page.setViewportSize({width:1440,height:900});await settle();
    for(const b of (await world()).bridges){
      await page.evaluate(b=>window.atlasDebug.getWorld().restore({cube:b,mode:'overview'}),b);await settle();
      const onDeck=await world();
      assert(onDeck.onBridge&&!onDeck.onWater&&!onDeck.onGrass,'Bridge must provide dry passage');
      assert(onDeck.bodyY>.7,'Cube must stand on the elevated deck');
      const water=b.waterPoint;
      await page.evaluate(cube=>window.atlasDebug.getWorld().restore({cube,mode:'overview'}),water);await page.waitForTimeout(180);
      const inRiver=await world();assert(inRiver.onWater&&!inRiver.onBridge,'Adjacent stream still carries water');
    }
    checks.push('Both bridges lift the body above the water; the nearby stream remains navigable');
    for(const [factor,limit] of [[100,'max'],[.001,'min'],[NaN,'min']]){
      await page.evaluate(factor=>window.atlasDebug.getWorld().setZoom(factor),factor);await settle();
      const state=await world();assert.equal(state.zoom,state.zoomLimits[limit]);
    }
    await page.evaluate(()=>{window.atlasDebug.getWorld().setZoom(1/.72);window.atlasDebug.getWorld().setReducedMotion(false);});
    await page.mouse.move(80,48);
    for(let i=0;i<3;i++)await page.mouse.wheel(0,10000);
    await page.waitForTimeout(150);assert.equal((await world()).zoom,(await world()).zoomLimits.max);
    for(let i=0;i<5;i++)await page.mouse.wheel(0,-10000);
    await page.waitForTimeout(150);assert.equal((await world()).zoom,(await world()).zoomLimits.min);
    checks.push('Zoom clamps at both limits, rejects invalid inputs, and wheel events over the page header share the limits');
    for(const id of ['createjunior','spatial-canvas','aicad','sitescout']){
      const title={createjunior:'CreateJunior','spatial-canvas':'Spatial Canvas',aicad:'aicad',sitescout:'SiteScout'}[id];
      await page.locator('#overviewToggle').click();await settle();
      await page.evaluate(id=>window.atlasDebug.openProject(id),id);
      await page.waitForFunction(i=>location.hash==='#project/'+i,id,{timeout:20000});
      assert(await page.locator(`article[data-project="${id}"]`).isVisible());
      await page.locator('#backHome').click();await settle();
      assert.equal(new URL(page.url()).hash,'','Returning must not reopen the project');
    }
    checks.push('All four physical project approaches open their routes and return without re-entry');
    await page.locator('#overviewToggle').click();await settle();
    await page.getByRole('button',{name:'打开 Spatial Canvas',exact:true}).click();
    await page.waitForFunction(()=>location.hash==='#project/spatial-canvas',{timeout:20000});await page.locator('#backHome').click();await settle();
    const target=await page.evaluate(()=>window.atlasDebug.getWorld().getScreenPosition('createjunior'));
    await page.mouse.click(target.x,target.y);await page.waitForFunction(()=>location.hash==='#project/createjunior',{timeout:20000});
    await page.locator('#backHome').click();await settle();
    checks.push('Specimen labels and the 3D objects open projects directly');
    await page.locator('#overviewToggle').click();await settle();
    await page.screenshot({path:path.join(output,'illustrated-final.png')});
    assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
    const result={passed:true,checks,measurements,errors,missing};
    fs.writeFileSync(path.join(output,'visual-layout-results.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result,null,2));
  }catch(error){
    await page.screenshot({path:path.join(output,'illustrated-failure.png')});
    console.error(error);process.exitCode=1;
  }finally{await browser.close();}
})();
