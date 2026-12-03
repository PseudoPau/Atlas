/* Living Atlas homepage: single-language IA, anchors, contact actions and layout.
   Run against the local server (node server.js, default http://127.0.0.1:3000/). */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=process.env.ATLAS_URL||'http://127.0.0.1:3000/';
const OUTPUT=path.resolve(__dirname,'../test-output/homepage');
fs.mkdirSync(OUTPUT,{recursive:true});
const CJK=/[\u4e00-\u9fff]/g;

(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  const checks=[],errors=[];
  async function open({width=1440,height=1000,locale='zh-CN'}={}){
    const context=await browser.newContext({viewport:{width,height},locale});
    const page=await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('favicon.ico'))errors.push('HTTP '+response.status()+' '+response.url());});
    await page.goto(ROOT,{waitUntil:'networkidle'});
    await page.waitForFunction(()=>document.querySelectorAll('.work-item').length>0,{timeout:20000});
    await page.waitForTimeout(400);
    return {context,page};
  }
  let {context,page}=await open();
  try{
    // Chinese mode: one language only, the agreed copy, no stacked bilingual labels.
    const zh=await page.evaluate(()=>({
      lang:document.documentElement.lang,
      title:document.title,
      nav:[...document.querySelectorAll('.header nav>a')].map(a=>a.textContent.trim()),
      hero:document.querySelector('#hero-title').textContent.trim(),
      eyebrow:document.querySelector('.hero .eyebrow').textContent.trim(),
      atlas:document.querySelector('#atlas-title').textContent.trim(),
      work:document.querySelector('#work-title').textContent.trim(),
      about:document.querySelector('#about-title').textContent.trim(),
      contact:document.querySelector('#contact-title').textContent.trim(),
      copy:document.querySelector('#copy-email').textContent.trim(),
      text:document.body.innerText
    }));
    assert.equal(zh.lang,'zh-CN','Chinese mode announces zh-CN');
    assert.equal(zh.title,'Atlas — 建造中的世界');
    assert.deepEqual(zh.nav,['地图','作品','关于','联系']);
    assert.equal(zh.hero,'建造中的世界。');
    assert.equal(zh.eyebrow,'张蔚 · World Builder');
    assert.equal(zh.atlas,'世界切片与空间线索');
    assert.equal(zh.work,'世界的不同切面');
    assert.equal(zh.about,'世界，从好奇开始。');
    assert.equal(zh.contact,'保持联系');
    assert.equal(zh.copy,'复制邮箱');
    for(const leftover of ['Selected work','The masterplan','Field','Objective','Facets of the World','A world in the making.']){
      assert(!zh.text.includes(leftover),'Chinese mode must not stack English leftovers: '+leftover);
    }
    await page.screenshot({path:path.join(OUTPUT,'zh.png'),fullPage:true});
    checks.push('Chinese mode renders the agreed copy without stacked bilingual labels');

    // Header contact anchor and hero contact link both reach the merged contact block.
    await page.click('.header nav a[href="#contact"]');
    await page.waitForTimeout(900);
    assert.equal(await page.evaluate(()=>location.hash),'#contact');
    assert(await page.locator('#contact').isVisible(),'Contact block is visible');
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(300);
    await page.click('.hero-contact');
    await page.waitForTimeout(900);
    assert.equal(await page.evaluate(()=>location.hash),'#contact');
    checks.push('Header contact and hero contact link both reach the About & Contact block');

    // Primary CTA enters the atlas section.
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.click('.explore');
    await page.waitForTimeout(900);
    assert.equal(await page.evaluate(()=>location.hash),'#atlas');
    checks.push('Primary CTA scrolls to the Living Atlas section');

    // Email copy gives clear feedback and restores itself.
    await page.evaluate(()=>{navigator.clipboard.writeText=async value=>{window.__copied=value;};});
    const email=await page.locator('#contact-address').textContent();
    await page.click('#copy-email');
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(()=>window.__copied),email.trim(),'Copy writes the email address');
    assert.equal((await page.locator('#copy-email').textContent()).trim(),'已复制邮箱');
    await page.waitForTimeout(2100);
    assert.equal((await page.locator('#copy-email').textContent()).trim(),'复制邮箱');
    checks.push('Email copy writes the clipboard, confirms, then restores after two seconds');

    // Dark mode survives the revision and keeps the localized label.
    await page.click('#theme');
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>document.body.classList.contains('night')),true);
    assert.equal((await page.locator('#theme span').textContent()).trim(),'蓝图模式');
    await page.screenshot({path:path.join(OUTPUT,'night.png'),fullPage:false});
    await page.click('#theme');
    checks.push('Dark mode still works with a localized label');

    // English mode: full flip, no Chinese residue except the language toggle itself.
    await page.click('#language');
    await page.waitForTimeout(2200);
    const en=await page.evaluate(()=>({
      lang:document.documentElement.lang,
      title:document.title,
      nav:[...document.querySelectorAll('.header nav>a')].map(a=>a.textContent.trim()),
      hero:document.querySelector('#hero-title').textContent.trim(),
      eyebrow:document.querySelector('.hero .eyebrow').textContent.trim(),
      atlas:document.querySelector('#atlas-title').textContent.trim(),
      work:document.querySelector('#work-title').textContent.trim(),
      about:document.querySelector('#about-title').textContent.trim(),
      contact:document.querySelector('#contact-title').textContent.trim(),
      zone:document.querySelector('.map-focus .eyebrow').textContent.trim(),
      copy:document.querySelector('#copy-email').textContent.trim(),
      text:document.body.innerText
    }));
    assert.equal(en.lang,'en');
    assert.equal(en.title,'Atlas — A world in the making.');
    assert.deepEqual(en.nav,['Atlas','Work','About','Contact']);
    assert.equal(en.hero,'A world in the making.');
    assert.equal(en.eyebrow,'WEI ZHANG · WORLD BUILDER');
    assert.equal(en.atlas,'World Slices & Spatial Threads');
    assert.equal(en.work,'Facets of the World');
    assert.equal(en.about,'It starts with curiosity.');
    assert.equal(en.contact,'Get in touch');
    assert.equal(en.zone,'Current Zone');
    assert.equal(en.copy,'Copy email');
    const cjk=(en.text.match(CJK)||[]).join('');
    assert.equal(cjk,'中文','English mode keeps Chinese only on the language toggle');
    for(const leftover of ['想法的形状','世界切片','保持联系','建造中的世界。']){
      assert(!en.text.includes(leftover),'English mode must not keep Chinese copy: '+leftover);
    }
    await page.screenshot({path:path.join(OUTPUT,'en.png'),fullPage:true});
    checks.push('English mode flips every block and leaves no Chinese residue beyond the toggle');

    // Email feedback in English follows the active language.
    await page.evaluate(()=>{navigator.clipboard.writeText=async value=>{window.__copied=value;};});
    await page.click('#copy-email');
    await page.waitForTimeout(200);
    assert.equal((await page.locator('#copy-email').textContent()).trim(),'Copied');
    await page.waitForTimeout(2100);
    assert.equal((await page.locator('#copy-email').textContent()).trim(),'Copy email');
    checks.push('Email feedback follows the active language');

    await context.close();

    // Responsive layouts keep the new IA usable.
    for(const [width,height] of [[1280,900],[1024,768],[661,954],[390,844]]){
      ({context,page}=await open({width,height}));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'No horizontal overflow at '+width);
      assert(await page.locator('.header nav a[href="#contact"]').isVisible(),'Contact link visible at '+width);
      assert(await page.locator('#copy-email').isVisible(),'Copy email visible at '+width);
      await page.locator('#contact').scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(OUTPUT,'contact-'+width+'.png'),animations:'disabled'});
      await context.close();
    }
    checks.push('Header, contact block and email copy stay usable from 1280 down to 390 pixels');
    assert.deepEqual(errors,[]);
    const result={passed:true,checks,errors};
    fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result,null,2));
  }catch(error){
    if(page&&!page.isClosed())await page.screenshot({path:path.join(OUTPUT,'failure.png')}).catch(()=>{});
    fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify({passed:false,checks,errors,error:String(error.stack)},null,2));
    throw error;
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
