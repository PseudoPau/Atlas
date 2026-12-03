/* Layout checker: measures the sheet, every scene and its title, then
   reports violations of design/LAYOUT.md.  Run with:
     PLAYWRIGHT_MODULE=... BROWSER_EXECUTABLE=... node tools/layout-check.cjs [url]
*/
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const EXEC=process.env.BROWSER_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL=process.env.ATLAS_URL||process.argv[2]||'http://127.0.0.1:3000/map.html';
const fs=require('node:fs');
const path=require('node:path');
// Only texts authored in the sheet count as loose titles; the page adds its own labels.
const sheetSource=fs.readFileSync(path.resolve(__dirname,'../assets/atlas-scene.svg'),'utf8');
const authoredTexts=new Set([...sheetSource.matchAll(/>([^<>]{1,40})<\/text>/g)].map(m=>m[1].trim()));

(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:EXEC});
  const page=await browser.newPage({viewport:{width:1600,height:1000}});
  await page.goto(URL);
  await page.waitForSelector('#field-cube',{timeout:20000});
  await page.waitForTimeout(500);

  const authored=[...authoredTexts];
  const data=await page.evaluate((authored)=>{
    const svg=document.querySelector('#map svg');
    const inv=svg.getScreenCTM().inverse();
    const toRoot=(el,bb)=>{
      const m=svg.getScreenCTM().inverse().multiply(el.getScreenCTM());
      const p=svg.createSVGPoint();p.x=bb.x;p.y=bb.y;const a=p.matrixTransform(m);
      p.x=bb.x+bb.width;p.y=bb.y+bb.height;const c=p.matrixTransform(m);
      return {x1:Math.min(a.x,c.x),y1:Math.min(a.y,c.y),x2:Math.max(a.x,c.x),y2:Math.max(a.y,c.y)};
    };
    const site=document.getElementById('site');
    const sb=site.getBBox(), siteBox=toRoot(site,sb);
    const scenes=[];
    const authoredSet=new Set(authored);
    const loose=[...svg.querySelectorAll('text')].filter(t=>!t.closest('.scene')&&authoredSet.has(t.textContent.trim())&&!/^\d+$/.test(t.textContent.trim()))
      .map(t=>({t:t.textContent.trim(),box:toRoot(t,t.getBBox())}));
    for(const el of document.querySelectorAll('#map .scene')){
      const bb=el.getBBox();
      const box=toRoot(el,bb);
      const texts=[...el.querySelectorAll('text')].map(t=>({t:t.textContent.trim(),box:toRoot(t,t.getBBox())}));
      scenes.push({id:el.id,name:el.dataset.name||el.id,role:el.dataset.role||'',box,texts});
    }
    return {site:siteBox,scenes,loose};
  },authored);

  const R={
    sheetTitleGap:24,    // 标题距白场边 ≥24
    sheetObjectGap:36,   // 物件距白场边 ≥36
    objectGap:16,        // 物件之间 ≥16
    titleOwnGap:6,       // 标题与自身物件之间 ≥6
    titleOwnMax:48,      // 标题离自身物件不超过 48
    titleOtherGap:6      // 标题与其它物件之间 ≥6
  };
  const gap=(a,b)=>({dx:Math.max(b.x1-a.x2,a.x1-b.x2),dy:Math.max(b.y1-a.y2,a.y1-b.y2)});
  const overlaps=(a,b)=>a.x1<b.x2&&b.x1<a.x2&&a.y1<b.y2&&b.y1<a.y2;
  const rows=[],issues=[];
  const S=data.site;
  for(const s of data.scenes){
    rows.push({id:s.id,name:s.name,role:s.role,
      box:[Math.round(s.box.x1),Math.round(s.box.y1),Math.round(s.box.x2),Math.round(s.box.y2)],
      titles:s.texts.map(t=>t.t)});
    const b=s.box;
    const m=Math.min(b.x1-S.x1,S.x2-b.x2,b.y1-S.y1,S.y2-b.y2);
    if(m<R.sheetObjectGap)issues.push(`${s.name}: 距白场边 ${Math.round(m)} < ${R.sheetObjectGap}`);
    for(const t of s.texts){
      const tm=Math.min(t.box.x1-S.x1,S.x2-t.box.x2,t.box.y1-S.y1,S.y2-t.box.y2);
      if(tm<R.sheetTitleGap)issues.push(`${s.name} 标题「${t.t}」距白场边 ${Math.round(tm)} < ${R.sheetTitleGap}`);
      if(overlaps(t.box,b)===false){
        const g=gap(t.box,b);const d=Math.hypot(g.dx,g.dy);
        if(d>R.titleOwnMax)issues.push(`${s.name} 标题「${t.t}」离自身物件 ${Math.round(d)} > ${R.titleOwnMax}`);
      }
    }
  }
  for(let i=0;i<data.scenes.length;i++)for(let j=i+1;j<data.scenes.length;j++){
    const a=data.scenes[i],c=data.scenes[j];
    if(overlaps(a.box,c.box)){issues.push(`${a.name} 与 ${c.name} 外框重叠`);continue;}
    const g=gap(a.box,c.box);const d=Math.hypot(Math.max(0,g.dx),Math.max(0,g.dy));
    if(d<R.objectGap)issues.push(`${a.name} 与 ${c.name} 间距 ${Math.round(d)} < ${R.objectGap}`);
  }
  for(const s of data.scenes)for(const t of s.texts)for(const o of data.scenes){
    if(o.id===s.id)continue;
    if(overlaps(t.box,o.box))issues.push(`${s.name} 标题「${t.t}」压到 ${o.name}`);
  }
  // loose titles (text outside any scene) must not touch scenes and must stay inside the sheet
  for(const t of data.loose){
    const tm=Math.min(t.box.x1-S.x1,S.x2-t.box.x2,t.box.y1-S.y1,S.y2-t.box.y2);
    if(tm<R.sheetTitleGap)issues.push(`游离标题「${t.t}」距白场边 ${Math.round(tm)} < ${R.sheetTitleGap}`);
    for(const s of data.scenes){
      if(overlaps(t.box,s.box)){issues.push(`游离标题「${t.t}」压到 ${s.name}`);break;}
    }
    const near=Math.min(...data.scenes.map(s=>{
      const g=gap(t.box,s.box);return Math.hypot(Math.max(0,g.dx),Math.max(0,g.dy));
    }));
    if(near>60)issues.push(`游离标题「${t.t}」离最近的物件 ${Math.round(near)} > 60（可能没跟上对象）`);
  }
  if(data.loose.length)console.log('游离标题:',data.loose.map(t=>t.t).join(' / '));
  const fmt=(a)=>`[${a.map(n=>String(n).padStart(4)).join(',')}]`;
  console.log('白场:',fmt([S.x1,S.y1,S.x2,S.y2].map(Math.round)));
  for(const r of rows)console.log(r.id.padEnd(9),String(r.name).padEnd(16),String(r.role||'-').padEnd(8),fmt(r.box),r.titles.length?('标题: '+r.titles.join(' / ')):'');
  console.log('\n规则:',JSON.stringify(R));
  console.log(issues.length?`\n发现 ${issues.length} 处问题:`:'\n全部通过');
  for(const i of issues)console.log(' -',i);
  await browser.close();
})();
