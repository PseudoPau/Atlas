/* Object interactions and expressive Cube acceptance. Run beside the local HTTP preview. */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const BASE = process.env.ATLAS_URL || 'http://127.0.0.1:4173/';
const OUTPUT = path.resolve(__dirname, '../test-output');
const EXECUTABLE = process.env.BROWSER_EXECUTABLE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
fs.mkdirSync(OUTPUT,{recursive:true});

(async()=>{
  const browser = await chromium.launch({headless:true,executablePath:EXECUTABLE});
  const context = await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'no-preference'});
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const checks=[],errors=[],httpErrors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)httpErrors.push(response.url());});
  const state=()=>page.evaluate(()=>window.atlasDebug.world());
  const ready=()=>page.waitForFunction(()=>window.atlasDebug?.getState().ready&&window.atlasDebug.world()?.interactables);
  const snapshot=async name=>page.screenshot({path:path.join(OUTPUT,name+'.png'),fullPage:true});
  // Only position the test fixture through the world API; activation uses real input.
  const position=async(x,z)=>{
    await page.evaluate(({x,z})=>window.atlasDebug.getWorld().restore({cube:{x,z},mode:'walk'}),{x,z});
    await page.waitForTimeout(900);
  };
  const clickObject=async id=>{
    const p=await page.evaluate(id=>window.atlasDebug.getWorld().getObjectScreenPosition(id),id);
    assert(p&&p.x>0&&p.x<1440&&p.y>0&&p.y<960,`${id} must have an onscreen hit point`);
    await page.mouse.move(p.x,p.y);
    await page.waitForTimeout(60);
    await page.mouse.click(p.x,p.y);
  };
  const home=async()=>{
    if(await page.locator('#backHome').isVisible())await page.locator('#backHome').click();
    await page.waitForFunction(()=>window.atlasDebug.getState().route==='');
    await page.waitForTimeout(250);
  };
  try{
    await page.goto(BASE);await ready();
    const initial=await state();
    const exhibits=initial.interactables.filter(item=>item.kind==='artifact');
    assert.equal(exhibits.length,initial.gates.length,'Every project representative has an interaction');
    assert.equal(new Set(initial.interactables.map(item=>item.id)).size,initial.interactables.length,'Interactive IDs are stable and unique');
    for(const kind of ['bench','cube','wall','ground'])assert(initial.interactables.some(item=>item.kind===kind),`${kind} has an explicit meaning`);
    checks.push('Every project representative, bench, Cube, wall and ground has a registered interaction');

    const artifact=exhibits.find(item=>item.projectId==='aicad');
    assert(artifact,'aicad shelf is present');
    await position(artifact.x,artifact.z+2.2);
    await clickObject(artifact.id);
    await page.waitForURL('**/#project/aicad');
    assert(await page.locator('article[data-project="aicad"]').isVisible(),'Clicking a real exhibit opens its project');
    await home();
    await position(artifact.x,artifact.z+1.1);
    await page.keyboard.press('e');
    await page.waitForURL('**/#project/aicad');
    checks.push('Real shelf click and nearby E key both open the relevant project');
    await home();

    // Hover from beyond proximity range, then cross empty ground to the card.
    // Its button must retain the hovered object instead of disappearing on canvas leave.
    await position(artifact.x,artifact.z+4);
    const remoteShelf=await page.evaluate(id=>window.atlasDebug.getWorld().getObjectScreenPosition(id),artifact.id);
    await page.mouse.move(remoteShelf.x,remoteShelf.y);
    await page.waitForFunction(id=>document.getElementById('nearGo').dataset.id===id,artifact.id);
    await page.mouse.move(remoteShelf.x+170,remoteShelf.y+170,{steps:6});
    assert.equal((await state()).focusedObject,artifact.id,'Moving across empty floor retains remote object focus');
    const cardButton=await page.locator('#nearGo').boundingBox();
    assert(cardButton,'Hover action card remains visible');
    await page.mouse.move(cardButton.x+cardButton.width/2,cardButton.y+cardButton.height/2,{steps:6});
    assert.equal(await page.locator('#nearGo').getAttribute('data-id'),artifact.id,'Entering action card preserves the target');
    await page.mouse.click(cardButton.x+cardButton.width/2,cardButton.y+cardButton.height/2);
    await page.waitForURL('**/#project/aicad');
    checks.push('Remote hover survives crossing empty ground into its action card and opens the same project');
    await home();

    const bench=initial.interactables.find(item=>item.kind==='bench');
    await position(bench.x,bench.z+2);
    await clickObject(bench.id);
    await page.waitForFunction(()=>window.atlasDebug.world().resting===true);
    await snapshot('atlas-bench-rest');
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(260);await page.keyboard.up('ArrowRight');
    assert.equal((await state()).resting,false,'Directional input wakes the resting Cube');
    checks.push('Bench invites rest and movement immediately resumes exploration');

    await position(0,1);
    const beforeRoll=await state();
    await clickObject('cube');
    await page.waitForTimeout(100);
    assert((await state()).flipCount>beforeRoll.flipCount,'Clicking the Cube triggers its roll');
    await page.waitForTimeout(900);
    checks.push('Clicking the visitor Cube triggers a playful roll');

    const wall=initial.interactables.find(item=>item.kind==='wall');
    await position(wall.x,wall.z+3);
    await clickObject(wall.id);
    await page.waitForFunction(()=>window.atlasDebug.world().mode==='overview');
    checks.push('Wall interaction opens the scene overview');

    await position(0,1);
    const dustBefore=(await state()).life.counts.dust;
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(650);
    const moving=await state();
    assert(moving.life.counts.dust>dustBefore,'Running emits a bounded dust trail');
    assert(moving.life.particles<=moving.life.particleLimit,'Particle pool remains bounded');
    await snapshot('atlas-cube-trail');
    await page.keyboard.up('ArrowRight');await page.waitForTimeout(650);
    assert((await state()).life.counts.stumble>0,'Hard braking produces a stumble');
    const landBefore=(await state()).life.counts.land;
    await page.keyboard.press('Space');await page.waitForTimeout(1100);
    assert((await state()).life.counts.land>landBefore,'Landing produces a visible reaction');
    checks.push('Running dust, braking stumble and jump landing react to real keyboard input');

    // Aim a real ArrowUp run at solid wall midway between the two middle doors.
    // Camera offset (9,18,24) makes ArrowUp's ground direction (-9,-24).
    const middle=Math.floor(initial.gates.length/2);
    const gateA=initial.gates[middle-1],gateB=initial.gates[middle];
    const angle=(Math.atan2(gateA.x,12-gateA.z)+Math.atan2(gateB.x,12-gateB.z))/2;
    const wallRadius=Math.hypot(gateA.x,gateA.z-12)-.52;
    const forwardLength=Math.hypot(9,24),forwardX=-9/forwardLength,forwardZ=-24/forwardLength;
    await position(wallRadius*Math.sin(angle)-forwardX*3.2,12-wallRadius*Math.cos(angle)-forwardZ*3.2);
    const fallBefore=(await state()).life.counts.fall;
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(before=>window.atlasDebug.world().life.counts.fall>before,fallBefore,{timeout:5000});
    await page.keyboard.up('ArrowUp');
    assert.equal((await state()).life.gesture,'fall','Fast wall collision uses the fall gesture');
    await page.waitForTimeout(160);await snapshot('atlas-cube-fall');
    await page.keyboard.down('ArrowDown');await page.waitForTimeout(260);await page.keyboard.up('ArrowDown');
    assert(Math.hypot((await state()).cube.vx,(await state()).cube.vz)>.1,'Cube remains controllable while recovering');
    assert.equal(await page.evaluate(()=>window.atlasDebug.getState().route),'','Solid wall collision does not enter a project');
    checks.push('Real keyboard wall collision triggers a fall while preserving movement control');

    await page.locator('#motionToggle').click();
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(400);await page.keyboard.up('ArrowRight');
    const reduced=await state();
    assert.equal(reduced.life.reducedMotion,true);
    assert.equal(reduced.life.particles,0,'Reduced motion suppresses dust');
    checks.push('Reduced motion disables particles while retaining movement');

    await position(0,1);
    const groundPoint=await page.evaluate(()=>window.atlasDebug.getWorld().getObjectScreenPosition('ground'));
    await page.mouse.click(groundPoint.x+120,groundPoint.y+90);
    const destination=(await state()).targetPoint;
    assert(destination,'Clicking clear ground chooses a walking destination');
    await page.waitForFunction(({x,z})=>{const cube=window.atlasDebug.world().cube;return Math.hypot(cube.x-x,cube.z-z)<.25;},destination);
    checks.push('Real click on clear ground chooses a destination and walks there');

    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);
    const interact=page.locator('[data-interact]');
    assert(await interact.isVisible(),'Touch has an interaction control');
    assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'Touch controls do not overflow');
    await position(artifact.x,artifact.z+1.1);
    await snapshot('atlas-object-mobile');
    assert(await interact.isEnabled(),'Nearby exhibit enables touch interaction');
    await interact.click();
    await page.waitForURL('**/#project/aicad');
    assert(await page.locator('article[data-project="aicad"]').isVisible());
    checks.push('390px touch interaction opens the nearby project without horizontal overflow');

    assert.deepEqual(errors,[],'No runtime errors');assert.deepEqual(httpErrors,[],'No missing local resources');
    const result={passed:true,checks,errors,httpErrors};
    fs.writeFileSync(path.join(OUTPUT,'objects-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
  }catch(error){
    await snapshot('atlas-object-failure').catch(()=>{});
    const result={passed:false,checks,error:String(error.stack||error),errors,httpErrors};
    fs.writeFileSync(path.join(OUTPUT,'objects-results.json'),JSON.stringify(result,null,2));console.error(JSON.stringify(result,null,2));process.exitCode=1;
  }finally{await browser.close();}
})();
