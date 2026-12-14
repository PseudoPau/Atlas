export const infoPages={
    spark:{name:'Spark',title:'Notes, essays & other accidents.',text:'Spark 是一个以材料关联与写作为基础的认知工具，探讨 AI 参与知识生产时人的作者性。我将既有研究、零散想法与创作材料组织为可重新关联和发展的内容体系，完成了一份交互式出版物，并在实际使用中启发了新项目的诞生。',noteLabel:'Authorship · 作者性与知识生产',note:'交互式出版物与作者的创作实验；对其他读者的认知价值仍待验证。',link:'https://pseudopau.github.io/Spark/editorial-preview/',linkLabel:'Spark'},
    about:{name:'About',title:'World Builder · 建筑、工具与交互世界。',text:'作为一名 World Builder，我用图纸、模型与可漫游的场景来搭建可体验的数字世界，呈现建筑训练、空间工具与创作过程。',noteLabel:'作者与图面',note:'你可以在图纸世界里自由探索，或点击建筑进入对应项目；如需调整图面物件排版、河流路径或局部涂鸦，可从下方进入作者模式。',link:'./map.html?edit=1',linkLabel:'作者模式（图面排版编辑）'},
    cv:{name:'CV',title:'履历与联系方式。',text:'简历会在这里提供直接阅读和下载，不需要通过游戏操作解锁。',noteLabel:'正在整理',note:'正式简历与联系方式尚未接入本地预览。'}
  };

/** Content presentation is independent of Cube and camera controls. */
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeURL = value => {
  const raw=String(value||'').trim();
  return /^https:\/\//i.test(raw) || /^\/(?!\/)/.test(raw) || /^\.\//.test(raw) ? escape(raw) : '';
};
const svg = (label, body) => `<svg class="artifact-diagram" viewBox="0 0 800 390" role="img" aria-label="${escape(label)}" xmlns="http://www.w3.org/2000/svg"><g stroke="#6d746c" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const text=(x,y,label,size=12)=>`<text x="${x}" y="${y}" fill="#6d746c" stroke="none" font-family="system-ui,sans-serif" font-size="${size}">${escape(label)}</text>`;
export function renderProjectArtifact(project, locale = 'zh'){
  if(project.id==='createjunior'){
    const en=locale==='en';
    const screens=[
      ['cafe','junior-cafe-ai-20261208.webp',en?'Cafe Chair · AI mode':'Cafe Chair · AI 模式',en?'Cafe Chair loaded in the AI workspace with directly editable part dimensions':'Cafe Chair 已载入 AI 工作台，可以直接修改部件尺寸'],
      ['samples','junior-sample-entry-20261208.webp',en?'Choose a sample':'选择打开示例',en?'Current AI workspace entry with Cafe Chair, Studio Chair and IKEA PS 2026 example choices':'AI 工作台示例入口：入门 Cafe Chair、进阶 Studio Chair、高级盗版 IKEA PS 2026']
    ];
    return `<div class="artifact-controls" role="group" aria-label="${en?'Choose a product screenshot':'选择产品截图'}">${screens.map(([id,,label],i)=>`<button type="button" data-view="${id}" aria-pressed="${i===0}">${label}</button>`).join('')}<span>${en?'Actual product screens':'真实产品界面'}</span></div>${screens.map(([id,file,,alt],i)=>`<figure data-artifact-panel="${id}"${i?' hidden':''}><a href="assets/${file}" target="_blank" rel="noopener noreferrer"><img class="project-screenshot" src="assets/${file}" alt="${alt}" width="1440" height="960" loading="lazy"></a></figure>`).join('')}`;
  }
  if(project.visual==='route')return `<div class="artifact-controls" role="group" aria-label="选择产品截图"><button type="button" data-view="path" aria-pressed="true">探索路径</button><button type="button" data-view="home" aria-pressed="false">回到探索</button><span>真实界面 · 演示数据</span></div><figure data-artifact-panel="path"><img class="project-screenshot" src="assets/spatial-path.png" alt="Spatial Canvas 的二维探索路径，展示来源页面、分支与主题分组" loading="lazy"></figure><figure data-artifact-panel="home" hidden><img class="project-screenshot" src="assets/spatial-home.png" alt="Spatial Canvas 探索首页与继续探索入口" loading="lazy"></figure>`;
  if(project.visual==='shelf')return svg('货架参数构成示意',`<g fill="#e1dfd0"><path d="M245 111l244-52 77 35-244 54Z"/><path d="M245 196l244-52 77 35-244 54Z"/><path d="M245 281l244-52 77 35-244 54Z"/></g><g fill="#c4c6ba"><path d="M245 111v209l9 4V114Z"/><path d="M322 148v209l9 4V151Z"/><path d="M489 59v209l8 4V62Z"/><path d="M566 94v209l8 4V97Z"/></g><path d="M217 111v209m-5-209h10m-10 209h10M322 370l244-52m-244 47v10m244-62v10" fill="none" stroke="#b98b6c"/>${text(170,222,'高度')}${text(440,360,'长度')}${text(584,114,'确认尺寸')}`);
  if(project.visual==='nodes')return svg('材料、主张和依据之间的关系示意',`<path d="M204 195h145m101-78-55 64m61 102-61-64m102-102h110m-106 166h110" fill="none" stroke="#a2a99a"/><g fill="#f5f3e9"><circle cx="181" cy="195" r="37"/><circle cx="386" cy="195" r="44"/><circle cx="473" cy="95" r="32"/><circle cx="478" cy="300" r="32"/><circle cx="642" cy="95" r="24"/><circle cx="642" cy="300" r="24"/></g>${text(164,200,'材料')}${text(368,200,'主张')}${text(454,100,'支持')}${text(460,305,'反驳')}${text(620,100,'出处')}${text(620,305,'出处')}`);
  if(project.visual==='papers')return svg('检索、筛选、研究记录的流程示意',`<g fill="#f3f0e4"><path d="M143 122h126v166H143Z"/><path d="M152 113h126v166H152Z"/><path d="M161 104h126v166H161Z"/><path d="M358 130h122v143H358Z"/><path d="M568 103h126v168H568Z"/></g><path d="M177 132h88m-88 15h63m-63 15h79m-79 15h70M376 156h85m-85 18h58m-58 18h77M587 133h87m-87 17h72m-72 17h80M301 190h38m-8-6 8 6-8 6M497 190h50m-8-6 8 6-8 6" fill="none" stroke="#a4a89b"/>${text(196,316,'检索')}${text(397,316,'筛选')}${text(602,316,'记录')}`);
  if(project.visual==='cylinder')return svg('斜轴等径圆柱示意：每个时间切片的圆盘半径相同', `<line x1="270" y1="330" x2="540" y2="60" stroke="#c73264" stroke-width="2"/><ellipse cx="300" cy="300" rx="205" ry="54" transform="rotate(-12 300 300)" fill="#f4f7fb" fill-opacity=".55"/><ellipse cx="300" cy="300" rx="205" ry="54" transform="rotate(-12 300 300)" fill="none"/><ellipse cx="520" cy="92" rx="205" ry="54" transform="rotate(-12 520 92)" fill="#f4f7fb" fill-opacity=".4"/><ellipse cx="520" cy="92" rx="205" ry="54" transform="rotate(-12 520 92)" fill="none"/><path d="M111 322 L319 112 M489 322 L697 112" stroke="#6d746c" stroke-width="1.1" fill="none"/><ellipse cx="348" cy="264" rx="205" ry="54" transform="rotate(-12 348 264)" fill="none" stroke-dasharray="4 5" stroke-width=".8"/><ellipse cx="405" cy="211" rx="205" ry="54" transform="rotate(-12 405 211)" fill="none" stroke-dasharray="4 5" stroke-width=".8"/><ellipse cx="462" cy="158" rx="205" ry="54" transform="rotate(-12 462 158)" fill="none" stroke-dasharray="4 5" stroke-width=".8"/><g fill="#353b3b"><circle cx="270" cy="242" r="4"/><circle cx="350" cy="190" r="4"/><circle cx="470" cy="235" r="4"/><circle cx="520" cy="150" r="4"/><circle cx="410" cy="285" r="4"/></g>${text(218,356,'远古')}${text(386,218,'公元 0 年 · 等大圆盘')}${text(548,44,'2026')}`);

  if(project.visual==='site')return svg('场地与经营假设的示意',`<path d="M180 249l236-143 227 127-237 141Z" fill="#e8e8dd"/><path d="M180 249l227 125m-106-196 222 126M416 106l227 127m-344 80 235-141" fill="none" stroke="#bec2b5"/><path d="M330 211l80-47 80 45-81 49Z" fill="#cdd2bf"/><path d="M330 211v57l79 47v-57Z" fill="#b4bcaa"/><path d="M409 258v57l81-49v-57Z" fill="#dbe0ce"/>${text(188,160,'场地')}${text(545,178,'预算')}${text(528,337,'条件')}`);
  return svg('不同角色视角的组成示意',`<g fill="#e2e4d9"><path d="M234 157l79-43 80 45-79 43Z"/><path d="M234 157v77l80 45v-77Z" fill="#c9cebd"/><path d="M314 202v77l79-43v-77Z"/><path d="M408 199l79-43 80 45-79 43Z"/><path d="M408 199v77l80 45v-77Z" fill="#d5bfa8"/><path d="M488 244v77l79-43v-77Z" fill="#e6d3be"/></g><path d="M350 302l57 31 51-28" fill="none" stroke-dasharray="4 5"/>${text(247,89,'一个视角')}${text(466,134,'另一个视角')}${text(319,362,'共同面对的任务')}`);
}
export function renderProject(project,nav=null){
  if(!project)return '<div class="project-hero"><p class="eyebrow">ATLAS</p><h1>没有找到这个项目</h1><p>请返回项目目录选择入口。</p></div>';
  const sections=(project.sections||[]).map((s,i)=>`<section><span class="section-number">${String(i+1).padStart(2,'0')}</span><div><h2>${escape(s.title)}</h2><p>${escape(s.text)}</p></div></section>`).join('');
  const links=(project.links||[]).map(link=>{const url=safeURL(link.url);return url?`<a class="project-action" href="${url}" target="_blank" rel="noopener noreferrer">前往 ${escape(link.label)} <span aria-hidden="true">↗</span></a>`:'';}).join('');
  const pager=nav&&(nav.prev||nav.next)?`<nav class="project-pager" aria-label="切换作品">${nav.prev?`<button type="button" class="pager-btn" data-nav-project="${escape(nav.prev.id)}"><small>← 上一个</small><b>${escape(nav.prev.title)}</b></button>`:'<span></span>'}${nav.next?`<button type="button" class="pager-btn next" data-nav-project="${escape(nav.next.id)}"><small>下一个 →</small><b>${escape(nav.next.title)}</b></button>`:'<span></span>'}</nav>`:'';
  return `<article class="project-content" data-project="${escape(project.id)}"><header class="project-hero"><div class="project-meta"><span>${escape(project.type)}</span><span>${escape(project.stageLabel)}</span></div><p class="project-name">${escape(project.title)}</p><h1>${escape(project.subtitle||project.title)}</h1><p class="project-lede">${escape(project.description||project.summary)}</p>${links?`<div class="project-links">${links}</div>`:''}</header><div class="project-artifact">${renderProjectArtifact(project)}<p class="artifact-note">${escape(project.artifactNote||'项目内容与体验持续发展中。')}</p></div><div class="project-facts">${(project.facts||[]).map((item,i)=>`<span><small>${String(i+1).padStart(2,'0')}</small>${escape(item)}</span>`).join('')}</div><div class="project-sections">${sections}</div>${pager}<footer class="project-end"><span>ATLAS / ${escape(project.number)}</span><span>内容核对 ${escape(project.updatedAt||'2026-11-20')}</span></footer></article>`;
}
export function bindProjectView(container){
  const click=event=>{
    const button=event.target.closest('[data-view]');
    if(!button||!container.contains(button))return;
    container.querySelectorAll('[data-view]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    container.querySelectorAll('[data-artifact-panel]').forEach(el=>{el.hidden=el.dataset.artifactPanel!==button.dataset.view;});
  };
  container.addEventListener('click',click);
  return ()=>container.removeEventListener('click',click);
}
export function renderInfo(kind){
  const info=infoPages[kind]||{name:'Atlas',title:'回到作品中。',text:'请从项目目录选择一个入口。',noteLabel:'说明',note:''};
  return `<article class="project-content info-content"><header class="project-hero"><p class="eyebrow">${escape(info.name)}</p><h1>${escape(info.title)}</h1><p class="project-lede">${escape(info.text)}</p></header><div class="info-note"><span class="small-label">${escape(info.noteLabel||'正在整理')}</span><p>${escape(info.note)}</p>${info.link?`<a class="project-action" href="${safeURL(info.link)}"${kind==='spark'?' target="_blank" rel="noopener noreferrer"':''}>前往 ${escape(info.linkLabel)} ↗</a>`:''}</div></article>`;
}
