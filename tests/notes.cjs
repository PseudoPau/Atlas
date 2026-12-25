/* Notes acceptance: home → Notes → article → back, direct URLs, language,
   theme, mobile layout and the existing map/project reading path. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const ROOT=process.env.ATLAS_URL||'http://127.0.0.1:3000/';
const OUTPUT=path.resolve(__dirname,'../test-output/notes');
fs.mkdirSync(OUTPUT,{recursive:true});

const ARTICLE_URL=new URL('notes/09-computer-use/',ROOT).href;
const NOTES_URL=new URL('notes/',ROOT).href;
const HOME_URL=new URL(ROOT).href;

(async()=>{
  const errors=[],checks=[];
  const {parseNoteSource,renderMarkdown}=await import('../tools/notes-content.mjs');
  const fixture=parseNoteSource(`---\nnumber: "10"\ntitle: "关系测试"\nslug: "10-relation-test"\ndate: "2026-12-27"\nprojects: [graybox, createjunior]\n---\n\n正文。\n`);
  assert.deepEqual(fixture.projects,['graybox','createjunior'],'Projects can be attached to a note');
  const markdown=renderMarkdown('**Bold** and *italic* with a [source](https://example.com/source).');
  assert.match(markdown,/<strong>Bold<\/strong>/);
  assert.match(markdown,/<em>italic<\/em>/);
  assert.match(markdown,/<a href="https:\/\/example.com\/source" target="_blank" rel="noopener noreferrer">source<\/a>/);
  assert.doesNotMatch(renderMarkdown('<script>alert(1)</script>'),/<script>/,'Raw HTML stays escaped');

  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-notes-'));
  try{
    fs.mkdirSync(path.join(temporary,'content/notes'),{recursive:true});
    fs.writeFileSync(path.join(temporary,'content/projects.json'),JSON.stringify({projects:[{id:'graybox',title:'Graybox',case:'https://example.com/graybox',links:[]}]}));
    fs.writeFileSync(path.join(temporary,'content/notes/11-newer.md'),'---\nnumber: "11"\ntitle: "Newer note"\nslug: "11-newer"\ndate: "2026-12-27"\nlang: "zh"\nprojects: [graybox]\n---\n\nNewer body.\n');
    fs.writeFileSync(path.join(temporary,'content/notes/10-older.md'),'---\nnumber: "10"\ntitle: "Older note"\nslug: "10-older"\ndate: "2026-12-25"\nlang: "zh"\nprojects: []\n---\n\nOlder body.\n');
    const {buildNotes}=await import('../tools/build-notes.mjs');
    const built=await buildNotes({root:temporary,quiet:true});
    assert.deepEqual(built.notes.map(note=>note.number),['11','10'],'Build sorts notes newest first');
    const index=fs.readFileSync(path.join(temporary,'notes/index.html'),'utf8');
    assert(index.indexOf('Newer note')<index.indexOf('Older note'));
    const newest=fs.readFileSync(path.join(temporary,'notes/11-newer/index.html'),'utf8');
    const oldest=fs.readFileSync(path.join(temporary,'notes/10-older/index.html'),'utf8');
    assert.match(newest,/data-projects="graybox"/,'Project IDs are retained in article markup');
    assert.match(newest,/class="note-related"/,'Related projects render when supplied');
    assert.match(newest,/href="https:\/\/example.com\/graybox"/);
    assert.match(newest,/href="\.\.\/10-older\/" rel="prev"/,'The newest note links to the older one as previous');
    assert.doesNotMatch(newest,/rel="next"/);
    assert.match(oldest,/href="\.\.\/11-newer\/" rel="next"/,'The oldest note links to the newer one as next');
    assert.doesNotMatch(oldest,/rel="prev"/);
    assert.equal(built.output.length,3);
    checks.push('Build: chronological index, adjacent-note links, and optional project relations');
  }finally{fs.rmSync(temporary,{recursive:true,force:true});}

  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  const watch=page=>{
    page.setDefaultTimeout(20000);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',response=>{if(response.status()>=400)errors.push('HTTP '+response.status()+' '+response.url());});
  };
  const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
  const shot=(page,name,fullPage=false)=>page.screenshot({path:path.join(OUTPUT,name+'.png'),fullPage,animations:'disabled'});
  let desktop,mobile;
  try{
    const context=await browser.newContext({viewport:{width:1440,height:900},locale:'zh-CN'});
    desktop=await context.newPage();watch(desktop);

    // 1. Home: approved copy, two entries, nav, and the About wording stay intact.
    await desktop.goto(HOME_URL,{waitUntil:'networkidle'});
    await desktop.waitForFunction(()=>document.querySelectorAll('#map-projects button').length>0);
    assert.equal(await desktop.evaluate(()=>document.documentElement.lang),'zh-CN');
    assert.equal(await desktop.locator('[data-i18n="hero.first"]').innerText(),'一个不断展开的');
    assert.equal(await desktop.locator('[data-i18n="hero.last"]').innerText(),'世界');
    assert.equal(await desktop.locator('.hero-intro').innerText(),'关于设计、技术，以及我们如何创造和理解世界。');
    assert.equal(await desktop.locator('[data-i18n="hero.enter"]').innerText(),'进入 Atlas');
    assert.equal(await desktop.locator('[data-i18n="hero.notes"]').innerText(),'阅读笔记');
    assert.equal(await desktop.locator('.hero-paths .explore').getAttribute('href'),'#masterplan');
    assert.equal(await desktop.locator('.hero-paths .notes-entry').getAttribute('href'),'./notes/');
    assert.equal(await desktop.locator('.header nav a[data-i18n="nav.notes"]').getAttribute('href'),'./notes/');
    assert.match(await desktop.locator('#about-title').innerText(),/在实践中形成认识/);
    assert.equal(await overflow(desktop),false,'Homepage has no horizontal overflow');
    await desktop.locator('#theme').click();
    await desktop.waitForTimeout(520);
    assert.equal(await desktop.evaluate(()=>document.body.classList.contains('night')),true);
    assert.notEqual(await desktop.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(247, 248, 252)');
    await desktop.locator('#theme').click();
    await desktop.locator('#language').click();
    await desktop.waitForFunction(()=>document.documentElement.lang==='en');
    assert.equal(await desktop.locator('[data-i18n="hero.first"]').innerText(),'A world');
    assert.equal(await desktop.locator('[data-i18n="hero.last"]').innerText(),'unfolding.');
    assert.equal(await desktop.locator('[data-i18n="hero.notes"]').innerText(),'Read Notes');
    assert.match(await desktop.locator('#about-title').innerText(),/Learning through practice/);
    await desktop.locator('#language').click();
    await desktop.waitForFunction(()=>document.documentElement.lang==='zh-CN');
    await shot(desktop,'desktop-home');
    checks.push('Home: new hero copy, dual entries, Notes nav, preserved About, language and day/night controls');

    // 2. Home → Notes index.
    await desktop.locator('.hero-paths .notes-entry').click();
    await desktop.waitForURL(url=>url.pathname.endsWith('/notes/'));
    await desktop.waitForLoadState('networkidle');
    assert.equal(await desktop.locator('.notes-hero h1').innerText(),'一些阶段性的认识');
    assert.equal(await desktop.locator('.notes-intro').innerText(),'观察、判断，以及尚未想清楚的问题。');
    assert.equal(await desktop.locator('.header nav a[aria-current="page"]').innerText(),'Notes');
    assert.equal(await overflow(desktop),false,'Notes index has no horizontal overflow');
    const rows=desktop.locator('.note-row');
    assert(await rows.count()>=1,'Notes index lists the available articles');
    assert.equal(await desktop.locator('.note-row').first().locator('.note-number').innerText(),'09');
    assert.equal(await desktop.locator('.note-row').first().locator('.note-row-title').innerText(),'Computer Use 的一些思考');
    assert.equal(await desktop.locator('.note-row').first().locator('.note-row-date').innerText(),'2026.12.26');
    const dates=await desktop.locator('.note-row-date').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('datetime')));
    assert.deepEqual([...dates].sort().reverse(),dates,'Notes are ordered newest first');
    assert.equal(await desktop.locator('.notes-index img').count(),0,'The Notes index has no cover images');
    assert.equal(await desktop.locator('.note-row').first().evaluate(node=>node.tagName),'A','The whole article row is the link');
    const row=desktop.locator('.note-row').first();
    const bgBefore=await row.evaluate(node=>getComputedStyle(node).backgroundColor);
    await row.hover();await desktop.waitForTimeout(260);
    const bgAfter=await row.evaluate(node=>getComputedStyle(node).backgroundColor);
    const decoration=await row.locator('.note-row-title').evaluate(node=>getComputedStyle(node).textDecorationLine);
    assert.notEqual(bgBefore,bgAfter,'Hovering the row changes its surface');
    assert.match(decoration,/underline/,'Hovering the row underlines the title');
    await desktop.mouse.move(10,10);await desktop.waitForTimeout(220);
    await shot(desktop,'desktop-notes',true);
    checks.push('Notes index: title/subtitle, number, title, date, reverse chronological rows, hover feedback');

    // 3. Notes index → article.
    await row.click();
    await desktop.waitForURL(url=>url.pathname.endsWith('/notes/09-computer-use/'));
    await desktop.waitForLoadState('networkidle');
    assert.equal(await desktop.locator('.note-header .eyebrow').innerText(),'NOTE 09');
    assert.equal(await desktop.locator('.note-title').innerText(),'Computer Use 的一些思考');
    assert.equal(await desktop.locator('.note-meta time').innerText(),'2026.12.26');
    assert.equal(await desktop.locator('.note-body h2').count(),3,'All three section headings render');
    assert.deepEqual(await desktop.locator('.note-body h2').allInnerTexts(),[
      '✳Computer Use 的前世今生？',
      '✳Computer Use 的工程建设还有多少价值？',
      '✳那应用团队还能做些什么事？'
    ]);
    assert.equal(await desktop.locator('.note-body ul').count(),2,'Both bullet lists render');
    assert.equal(await desktop.locator('.note-body ul').nth(1).locator('li').count(),3);
    assert.equal(await desktop.locator('.note-body em').innerText(),'Evolving Agent Interfaces');
    const articleText=await desktop.locator('.note-body').innerText();
    assert.match(articleText,/现在很多应用团队在做 Computer Use 相关的建设/);
    assert.match(articleText,/ScienceBoard 中，任务成功率由 41\.4% 提升至 58\.6%/);
    assert.match(articleText,/这里不展开。/);
    assert.doesNotMatch(articleText,/\*\*/, 'Markdown markers are rendered, not exposed');
    assert.equal(await desktop.locator('.note-adjacent').count(),0,'A lone article has no previous/next placeholders');
    assert.equal(await desktop.locator('.note-language-note').isVisible(),false);
    assert.equal(await overflow(desktop),false,'Article has no horizontal overflow');
    assert.equal(await desktop.locator('.note-body').evaluate(node=>getComputedStyle(node).maxWidth),'720px');
    await shot(desktop,'desktop-article');
    await shot(desktop,'desktop-article-full',true);
    const directResponse=await desktop.reload({waitUntil:'networkidle'});
    assert.equal(directResponse.status(),200,'Direct article URL and refresh return 200');
    assert.equal(await desktop.locator('.note-title').innerText(),'Computer Use 的一些思考');
    checks.push('Article: standalone URL, refresh, number/title/date, headings, lists, emphasis, no adjacent placeholders');

    // 4. Article → Notes index → Atlas home.
    await desktop.locator('.note-footer .note-back').click();
    await desktop.waitForURL(url=>url.pathname.endsWith('/notes/'));
    await desktop.waitForLoadState('networkidle');
    await desktop.locator('.notes-return a[href="../"]').click();
    await desktop.waitForURL(url=>url.pathname.endsWith('/index.html')||url.pathname.endsWith('/'));
    await desktop.waitForLoadState('networkidle');
    assert.equal(await desktop.locator('[data-i18n="hero.first"]').innerText(),'一个不断展开的');
    checks.push('Article → Notes index → Atlas home');

    // 5. Home → map → project detail (the original spatial path).
    await desktop.locator('.hero-paths .explore').click();
    await desktop.waitForFunction(()=>location.hash==='#masterplan');
    await desktop.waitForFunction(()=>document.querySelectorAll('#map-projects button').length>0);
    await desktop.locator('#map-projects button').filter({hasText:'Junior'}).click();
    await desktop.waitForFunction(()=>document.querySelector('.work-reader .preview-caption b')?.textContent==='Junior');
    await desktop.locator('#map-review').waitFor({state:'visible'});
    await desktop.locator('#map-review').click();
    await desktop.waitForFunction(()=>document.querySelector('.reader-detail .work-case-theme')?.textContent==='Market Validation');
    assert.equal(await desktop.locator('.work-reader').isVisible(),true);
    assert.match(await desktop.locator('#reader-actions a').getAttribute('href'),/create-junior/);
    checks.push('Home → interactive map → project reader detail still works');

    // 6. Direct article URL in a separate tab, then its language switch.
    const direct=await context.newPage();watch(direct);
    const response=await direct.goto(ARTICLE_URL,{waitUntil:'networkidle'});
    assert.equal(response.status(),200,'Direct article URL loads');
    assert.equal(await direct.locator('.note-title').innerText(),'Computer Use 的一些思考');
    await direct.locator('#language').click();
    await direct.waitForFunction(()=>document.documentElement.lang==='en');
    assert.equal(await direct.locator('.note-breadcrumb .note-back').innerText(),'←\nBack to Notes');
    assert.equal(await direct.locator('.note-language-note').isVisible(),true);
    assert.equal(await direct.locator('.note-language-note').innerText(),'This note is currently available in Chinese only.');
    assert.equal(await direct.locator('.note-title').innerText(),'Computer Use 的一些思考','The untranslated title stays Chinese');
    assert.equal(await direct.locator('.note-body').getAttribute('lang'),'zh-CN');
    assert.match(await direct.locator('.note-body').innerText(),/这里不展开。/,'The untranslated article stays Chinese');
    assert.match(direct.url(),/[?&]lang=en/);
    await direct.reload({waitUntil:'networkidle'});
    assert.equal(await direct.locator('.note-language-note').isVisible(),true,'Language choice survives a refresh');
    await direct.locator('.note-breadcrumb .note-back').click();
    await direct.waitForURL(url=>url.pathname.endsWith('/notes/'));
    await direct.waitForLoadState('networkidle');
    assert.equal(await direct.locator('.notes-hero h1').innerText(),'Understandings in progress');
    assert.equal(await direct.locator('.note-row-title').innerText(),'Computer Use 的一些思考','Article titles are not machine-translated');
    await shot(direct,'desktop-notes-en');
    await direct.locator('.notes-return a[href$="#masterplan"]').click();
    await direct.waitForFunction(()=>location.hash==='#masterplan');
    assert.equal(await direct.locator('#map-viewport').isVisible(),true);
    await direct.close();
    checks.push('Direct article URL, Chinese-only note notice, English UI shell, language persistence, Notes → map path');

    // 7. Day/night toggle on both new page types.
    const themePage=await context.newPage();watch(themePage);
    await themePage.goto(ARTICLE_URL+'?lang=zh',{waitUntil:'networkidle'});
    const lightBg=await themePage.evaluate(()=>getComputedStyle(document.body).backgroundColor);
    await themePage.locator('#theme').click();
    await themePage.waitForTimeout(550);
    assert.equal(await themePage.evaluate(()=>document.body.classList.contains('night')),true);
    assert.notEqual(await themePage.evaluate(()=>getComputedStyle(document.body).backgroundColor),lightBg);
    await themePage.locator('#theme').click();
    assert.equal(await themePage.evaluate(()=>document.body.classList.contains('night')),false);
    await themePage.goto(NOTES_URL+'?lang=zh',{waitUntil:'networkidle'});
    await themePage.locator('#theme').click();
    assert.equal(await themePage.evaluate(()=>document.body.classList.contains('night')),true);
    await shot(themePage,'desktop-notes-night',true);
    await themePage.locator('#theme').click();
    await themePage.close();
    checks.push('Day/night toggle works on the article and Notes index');

    // 8. Mobile paths and overflow.
    const mobileContext=await browser.newContext({viewport:{width:390,height:844},locale:'zh-CN'});
    mobile=await mobileContext.newPage();watch(mobile);
    await mobile.goto(HOME_URL,{waitUntil:'networkidle'});
    await mobile.waitForFunction(()=>document.querySelectorAll('#map-projects button').length>0);
    assert.equal(await overflow(mobile),false,'Mobile home has no horizontal overflow');
    assert.equal(await mobile.locator('.hero-paths .explore').isVisible(),true);
    assert.equal(await mobile.locator('.hero-paths .notes-entry').isVisible(),true);
    await shot(mobile,'mobile-home',true);
    await mobile.locator('.hero-paths .notes-entry').click();
    await mobile.waitForURL(url=>url.pathname.endsWith('/notes/'));
    await mobile.waitForLoadState('networkidle');
    assert.equal(await overflow(mobile),false,'Mobile Notes index has no horizontal overflow');
    await shot(mobile,'mobile-notes',true);
    await mobile.locator('.note-row').click();
    await mobile.waitForURL(url=>url.pathname.endsWith('/notes/09-computer-use/'));
    await mobile.waitForLoadState('networkidle');
    assert.equal(await overflow(mobile),false,'Mobile article has no horizontal overflow');
    assert.equal(await mobile.locator('.note-title').innerText(),'Computer Use 的一些思考');
    assert((await mobile.locator('.note-body p').first().evaluate(node=>parseFloat(getComputedStyle(node).fontSize)))>=17,'Mobile body type stays readable');
    await shot(mobile,'mobile-article',true);
    for(const width of [360,320]){
      await mobile.setViewportSize({width,height:800});
      for(const [label,url] of [['home',HOME_URL],['notes',NOTES_URL],['article',ARTICLE_URL]]){
        await mobile.goto(url,{waitUntil:'networkidle'});
        assert.equal(await overflow(mobile),false,`${width}px ${label} has no horizontal overflow`);
      }
    }
    checks.push('Mobile home → Notes → article, readable type, no overflow at 390, 360 and 320');

    assert.deepEqual(errors,[],'No page errors or failed requests');
    const result={passed:true,checks,errors};
    fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result,null,2));
  }catch(error){
    if(desktop&&!desktop.isClosed())await desktop.screenshot({path:path.join(OUTPUT,'failure-desktop.png'),fullPage:true}).catch(()=>{});
    if(mobile&&!mobile.isClosed())await mobile.screenshot({path:path.join(OUTPUT,'failure-mobile.png'),fullPage:true}).catch(()=>{});
    fs.writeFileSync(path.join(OUTPUT,'results.json'),JSON.stringify({passed:false,checks,errors,error:String(error.stack)},null,2));
    throw error;
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
