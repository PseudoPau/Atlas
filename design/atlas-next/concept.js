import {createMasterplan} from './masterplan.js?v=map-restore-1228f';
import {infoPages, renderProjectArtifact, bindProjectView} from '../../project-view.js?v=on-making-20261214';
import {resolveLocale, translate, localizeProject} from './i18n.js?v=workshop-1228a';

const $ = (selector) => document.querySelector(selector);
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
};
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');

let lang = resolveLocale({
  search: location.search,
  stored: localStorage.getItem('atlas-lang') ?? undefined,
  languages: navigator.languages
});
const t = (key, values) => translate(lang, key, values);

let projectsRaw = [];
let english = {projects: {}, information: {}};
let projects = [];
let currentIndex = 0;
let mapAPI = null;
let playing = !motionQuery.matches;
let dark = false;
let workEntries = [];
const curatedIds = new Set(['graybox','createjunior','eveneedle','morphogenesis']);

function localizeProjectList() {
  return projectsRaw.map(project => {
    const localized={...localizeProject(project, lang, english.projects)};
    if(curatedIds.has(project.id)){
      localized.type=t('work.type.'+project.id);
      localized.subtitle=t('work.summary.'+project.id);
    } else localized.subtitle=t('shop.'+project.id+'.copy');
    if(project.id==='morphogenesis' && lang==='en')return {...localized,case:project.case+'?lang=en'};
    return localized;
  });
}

function informationPage(kind) {
  if (kind === 'about') {
    return {
      name: t('about.section'),
      title: t('about.heading'),
      paragraphs: ['first', 'second', 'third'].map(part => t('about.' + part))
    };
  }
  if (kind === 'guestbook') {
    return {
      name: 'Guestbook',
      title: t('guestbook.title'),
      text: t('guestbook.text'),
      noteLabel: t('guestbook.status'),
      note: t('guestbook.note')
    };
  }
  const base = infoPages[kind];
  if (!base) return null;
  if (lang !== 'en') return base;
  return {...base, ...(english.information?.[kind] ?? {})};
}

function buildWorkEntries() {
  const stageOverrides={
    'spatial-canvas':'shop.spatial-canvas.status',
    sitescout:'shop.sitescout.status',
    aicad:'shop.aicad.status',
    'what-if':'shop.what-if.status'
  };
  const projectEntries=projects.map(project=>{
    const stageKey=stageOverrides[project.id];
    return {...project,kind:'project',...(stageKey?{stageLabel:t(stageKey)}:{})};
  });
  const sparkInfo=informationPage('spark');
  workEntries=[
    ...projectEntries,
    {kind:'spark',id:'spark',title:'Spark',type:t('shop.spark.status'),stageLabel:'',subtitle:t('shop.spark.copy'),description:t('shop.spark.copy'),case:sparkInfo.link,links:[]},
    {kind:'experiment',id:'snow-walk',title:'雪地里的散步 / Snow Walk',type:t('shop.snow-walk.status'),stageLabel:'',subtitle:t('shop.snow-walk.copy'),description:t('shop.snow-walk.copy'),case:'https://pseudopau.github.io/WhatIF/experience/snow-walk.html',links:[]},
    {kind:'experiment',id:'tandem',title:'Tandem',type:t('shop.tandem.status'),stageLabel:'',subtitle:t('shop.tandem.copy'),description:t('shop.tandem.copy'),case:'https://pseudopau.github.io/WhatIF/experience/tandem.html',links:[]}
  ];
}

function applyStatic() {
  const today=new Date();document.body.classList.toggle('atlas-festive',today.getMonth()===11&&today.getDate()>=15&&today.getDate()<=26);
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.body.dataset.lang = lang;
  const summary=$('#masterplan summary');
  if(summary)summary.textContent=lang==='en'?'Places':'场所索引';
  $('#map-projects').setAttribute('aria-label',lang==='en'?'Places':'场所');
  document.title = 'Atlas — ' + t('hero.title');
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', t('meta.description'));
  const languageButton = $('#language');
  if (languageButton) {
    languageButton.querySelector('span').textContent = t('language.target');
    languageButton.dataset.next = lang === 'en' ? 'zh' : 'en';
  }
  const themeButton = $('#theme');
  if (themeButton) themeButton.setAttribute('aria-label', t(dark ? 'theme.light' : 'theme.dark'));
}





const mapMarks = {flowers:[],fire:false};
// Guestbook is a local visit receipt, not analytics. No identity or network requests.
const visitRecord={flowers:0,projects:new Set(),visibleMs:0,started:document.hidden?null:performance.now()};
let guestInvited=false;
let guestViewed=false;
let exitSuppressedUntil=0;
let exitTimer=null;
let lastInteriorMouse=-Infinity;
let lastMouseMove=-Infinity;
function cancelExitInvite(){if(exitTimer!==null){clearTimeout(exitTimer);exitTimer=null;}}
function suppressExitInvite(){cancelExitInvite();exitSuppressedUntil=performance.now()+6000;}
function isExitInviteEligible({viewed,hidden,focused,dialogOpen,suppressed,flowers,projects,seconds}){
  const meaningful=(flowers>0||projects>0);
  return !viewed&&!hidden&&focused&&!dialogOpen&&!suppressed&&(seconds>=120||(seconds>=60&&meaningful));
}
function exitEligible(){
  return isExitInviteEligible({viewed:guestViewed,hidden:document.hidden,focused:document.hasFocus(),dialogOpen:$('#project-dialog').open,suppressed:performance.now()<exitSuppressedUntil,flowers:visitRecord.flowers,projects:visitRecord.projects.size,seconds:visitSeconds()});
}
// Navigation is not departure. Never intercept closing, refreshing or opening a project.
function suppressLinkExit(event){
  if(event.target instanceof Element&&event.target.closest('a[href]'))suppressExitInvite();
}
for(const type of ['pointerdown','click','auxclick','contextmenu'])document.addEventListener(type,suppressLinkExit,true);
window.addEventListener('blur',cancelExitInvite);
window.addEventListener('focus',()=>{exitSuppressedUntil=Math.max(exitSuppressedUntil,performance.now()+2000);});
document.addEventListener('visibilitychange',()=>{cancelExitInvite();if(!document.hidden)exitSuppressedUntil=Math.max(exitSuppressedUntil,performance.now()+2000);});
document.addEventListener('pointermove',event=>{
  if(!event.isTrusted||event.pointerType!=='mouse')return;
  cancelExitInvite();
  const now=performance.now();lastMouseMove=now;
  if(event.clientY>=32)lastInteriorMouse=now;
},{passive:true});
document.addEventListener('pointerover',event=>{if(event.pointerType==='mouse')cancelExitInvite();},{passive:true});
document.addEventListener('pointerout',event=>{
  if(!event.isTrusted||event.pointerType!=='mouse'||event.relatedTarget!==null||event.clientY>2||event.buttons!==0)return;
  const now=performance.now();
  // A fresh trajectory from the page interior, not a stray pointerout near a header.
  if(now-lastInteriorMouse>900||now-lastMouseMove>400||!exitEligible()||exitTimer!==null)return;
  exitTimer=setTimeout(()=>{
    exitTimer=null;
    // Cancel if the visitor came back, switched tabs, clicked a link, or opened a dialog.
    if(exitEligible())informationDetails('guestbook');
  },300);
});
function inviteGuest(){if(guestInvited)return;guestInvited=true;const button=$('#guestbook-invite');if(!button)return;button.classList.add('guest-invited');button.addEventListener('animationend',()=>button.classList.remove('guest-invited'),{once:true});}
function recordProject(index){const id=workEntries[index]?.id;if(id){visitRecord.projects.add(id);inviteGuest();}}
$('#guestbook-invite').addEventListener('click',()=>{guestInvited=true;informationDetails('guestbook');});
function visitSeconds(){return Math.floor((visitRecord.visibleMs+(visitRecord.started===null?0:performance.now()-visitRecord.started))/1000);}
document.addEventListener('visibilitychange',()=>{
  const now=performance.now();
  if(document.hidden){if(visitRecord.started!==null)visitRecord.visibleMs+=now-visitRecord.started;visitRecord.started=null;}
  else if(visitRecord.started===null)visitRecord.started=now;
});
let guestTimer=null;
function stopGuestTimer(){if(guestTimer!==null){clearInterval(guestTimer);guestTimer=null;}}
function renderGuestbook(container){
  const title=element('h2',t('guestbook.title'),'guest-title');title.id='dialog-title';
  const hearts=element('p','♥ ♥ ♥ ♥ ♥','guest-hearts');hearts.setAttribute('aria-label',t('guestbook.hearts'));
  const card=element('div','','guest-receipt');
  const counters=element('dl','','guest-stats');
  const add=(label,value)=>{const unit=element('div','','guest-stat');const dt=element('dt',label);const dd=element('dd',String(value));unit.append(dt,dd);counters.append(unit);return dd;};
  add(t('guestbook.flowers'),visitRecord.flowers);
  add(t('guestbook.projects'),visitRecord.projects.size);
  const clock=add(t('guestbook.time'),'');
  const update=()=>{const s=visitSeconds();clock.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
  update();
  const list=element('div','','guest-visited');
  list.append(element('p',t('guestbook.visited'),'guest-label'));
  const names=[...visitRecord.projects].map(id=>workEntries.find(entry=>entry.id===id)?.title).filter(Boolean);
  list.append(element('p',names.join(' · ')||t('guestbook.none')));
  card.append(counters,list);
  container.replaceChildren(element('p','GUESTBOOK / ATLAS','eyebrow'),title,hearts,card,element('p',t('guestbook.thanks'),'guest-thanks'),element('p',t('guestbook.local'),'guest-local'));
  stopGuestTimer();guestTimer=setInterval(update,1000);
}
async function openCV(){
  // Only open a real PDF once the published asset is available.
  const url=new URL('../../assets/cv.pdf',import.meta.url);
  const container=$('#dialog-body'),title=element('h2','CV');title.id='dialog-title';
  container.replaceChildren(title,element('p',t('cv.loading')));
  const dialog=$('#project-dialog');if(!dialog.open)dialog.showModal();
  try{
    const response=await fetch(url,{method:'HEAD',cache:'no-cache'});
    if(!response.ok||!String(response.headers.get('content-type')).includes('application/pdf'))throw Error('PDF unavailable');
    if(!dialog.open||container.firstChild!==title)return;
    const actions=element('div','','dialog-links');
    const view=element('a',t('cv.view')+' ↗');view.href=url.href;view.target='_blank';view.rel='noopener noreferrer';
    const download=element('a',t('cv.download')+' ↓');download.href=url.href;download.download='ZhangWei_CV.pdf';
    actions.append(view,download);
    const embed=document.createElement('object');embed.type='application/pdf';embed.data=url.href;embed.className='cv-preview';embed.append(element('p',t('cv.view')));
    container.replaceChildren(title,actions,embed);
  }catch{
    if(dialog.open&&container.firstChild===title)container.replaceChildren(title,element('p',t('cv.unavailable')));
  }
}
function workURL(project) {
  return [project.case, ...(project.links ?? []).map(link => link.url)]
    .find(value => /^https:\/\//.test(value ?? ''));
}
function centerWork(row){
 row.scrollIntoView({block:'center',behavior:motionQuery.matches?'instant':'smooth'});
 row.focus({preventScroll:true});
}
function select(index){if(workEntries[index]){currentIndex=index;mapAPI?.select(index)}}
function projectDetails(project) {
  const container = $('#dialog-body');
  container.replaceChildren();
  container.append(element('p', `${project.type} / ${project.stageLabel}`, 'eyebrow'));
  const title = element('h2', project.title);
  title.id = 'dialog-title';
  container.append(title, element('p', project.subtitle, 'dialog-summary'), element('p', project.description));
  if(project.id==='createjunior'){
    const artifact=element('div','','project-artifact');
    artifact.innerHTML=renderProjectArtifact(project,lang);
    artifact.append(element('p',project.artifactNote,'artifact-note'));
    container.append(artifact);
  }
  for (const section of project.sections ?? []) container.append(element('h3', section.title), element('p', section.text));
  const links = element('div', '', 'dialog-links');
  const entries = project.case
    ? [{label: t('work.open'), url: project.case}, ...(project.links ?? []).filter(link => link.url !== project.case)]
    : project.links ?? [];
  for (const link of entries) {
    if (!/^https:\/\//.test(link.url)) continue;
    const anchor = element('a', link.label);
    anchor.href = link.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    links.append(anchor);
  }
  container.append(links);
  $('#project-dialog').showModal();
}

function informationDetails(kind) {
  stopGuestTimer();
  if(kind==='studio'){
    const body=$('#dialog-body'),dialog=$('#project-dialog');
    const title=element('h2',lang==='en'?'Studio':'工作室');title.id='dialog-title';
    const links=element('div','','studio-links');
    for(const [id,zh,en] of [['about','关于我','About'],['journal','文字与研究','Journal'],['github','GitHub','GitHub'],['contact','联系我','Contact']]){
      const a=element('a',(lang==='en'?en:zh)+(id==='github'?' ↗':' ↓'));
      a.href=id==='github'?'https://github.com/PseudoPau':'#'+id;
      if(id==='github'){a.target='_blank';a.rel='noopener noreferrer'}
      a.onclick=()=>dialog.close();links.append(a);
    }
    body.replaceChildren(element('p','ATLAS','eyebrow'),title,links);
    if(!dialog.open)dialog.showModal();return;
  }
  if(kind==='guestbook'){
    cancelExitInvite();guestViewed=true;guestInvited=true;
    renderGuestbook($('#dialog-body'));
    const dialog=$('#project-dialog');if(!dialog.open)dialog.showModal();return;
  }
  if(kind==='cv'){ $('#contact').scrollIntoView({block:'center'});return;}
  if(kind==='about'){
    $('#about').scrollIntoView({behavior:motionQuery.matches?'instant':'smooth',block:'start'});
    return;
  }
  if (kind === 'github') {
    suppressExitInvite();
    window.open('https://github.com/PseudoPau', '_blank', 'noopener,noreferrer');
    return;
  }
  const info = informationPage(kind);
  if (!info) return;
  const container = $('#dialog-body');
  const title = element('h2', info.name);
  title.id = 'dialog-title';
  container.replaceChildren(title, element('p', info.title, 'dialog-summary'));
  for (const paragraph of info.paragraphs ?? [info.text]) container.append(element('p', paragraph));
  if (info.note && kind !== 'about') container.append(element('h3', info.noteLabel), element('p', info.note));
  if (kind === 'spark') {
    const links = element('div', '', 'dialog-links');
    const anchor = element('a', info.linkLabel);
    anchor.href = info.link;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    links.append(anchor);
    container.append(links);
  }
  $('#project-dialog').showModal();
}

bindProjectView($('#dialog-body'));

$('.dialog-close').addEventListener('click', () => $('#project-dialog').close());
$('#project-dialog').addEventListener('close',stopGuestTimer);
$('#project-dialog').addEventListener('click', event => {
  if (event.target !== event.currentTarget) return;
  const rect = event.currentTarget.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
});

function updateMotion() {
  $('#map-motion').textContent = playing ? 'Ⅱ' : '▷';
  $('#map-motion').setAttribute('aria-pressed', String(playing));
  $('#map-motion').setAttribute('aria-label', t(playing ? 'map.pause' : 'map.play'));
  mapAPI?.motion(playing);
}
$('#map-motion').addEventListener('click', () => { playing = !playing; updateMotion(); });
motionQuery.addEventListener('change', event => { playing = !event.matches; updateMotion(); });

function updateTheme() {
  document.body.classList.toggle('night', dark);
  const themeButton = $('#theme');
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.setAttribute('aria-label', t(dark ? 'theme.light' : 'theme.dark'));
  themeButton.querySelector('span').textContent = t(dark ? 'theme.lightLabel' : 'theme.darkLabel');
}
$('#theme').addEventListener('click', () => { dark = !dark; updateTheme(); });


function renderWorkList(){
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),line=(d,c='#d8dddf',w=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>',dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`,box=(w,h,c)=>`<rect width="${w}" height="${h}" fill="${c}"/>`,txt=(x,y,s,z,c='#192729',f='Arial')=>`<text x="${x}" y="${y}" font-family="${f}, Noto Sans CJK SC" font-size="${z}" fill="${c}">${s}</text>`,o='#ff602e';
let art=[
[85,246,254,115,box(254,115,'#263338')+rep(10,i=>'<path fill="'+(i===5?o:'#c9d3d4')+'" fill-opacity="'+(.18+i*.08)+'" fill-rule="evenodd" d="M'+(9+i*17)+' 8h82v99h-82z m9 9v81h64v-81z"/>')+line('M0 115L125 56 254 115M0 0L125 56 254 0','#fff',.8)],
[382,155,98,162,'<path fill="#dfab6c" d="M15 26L64 6l29 15-50 21zM5 83l50-20 38 19-51 22zM8 135l48-19 34 15-47 22z"/><path fill="#936238" d="M15 26l28 16 50-21v6L43 48 15 32zM5 83l37 21 51-22v6l-51 22L5 89zM8 135l35 18 47-22v6l-47 22-35-18z"/>'+line('M15 35v99M43 48v103M90 29v104','#98724e',1)],
[575,206,237,144,line('M36 72H85V27H190M85 72V119H190M85 72H190','#5661ac',2)+rep(5,i=>'<g transform="translate('+[0,100,100,175,175][i]+' '+[51,6,98,6,51][i]+')">'+box(60,40,['#a6b4fc','#313f7e','#a6b4fc','#f29972','#bac8f8'][i])+line('M6 9H54M6 17H35M6 23H43','#fff',2)+'</g>')+dot(85,72,5,o)],
[912,168,158,115,box(158,115,'#e0ebdd')+line('M32 0L0 64M74 0L16 115M116 0L58 115M158 0L100 115M158 84L142 115M0 56L158 7M0 88L158 39M16 115L158 71M113 115L158 102','white',5)+dot(79,52,21,'#fcaf81')+dot(79,52,6,o)+box(0,0,'white')+txt(8,98,lang==='zh'?'36 单 / 日':'36 / DAY',16)],
[1086,325,160,166,box(160,166,'#111320')+rep(130,i=>dot(80+Math.sin(i*45)*i*.58,83+Math.cos(i*33)*i*.6,i%5*.32,'#dad6ff'))+rep(36,i=>line('M80 83l'+Math.sin(i)*57+' '+Math.cos(i)*57,'#786e91',.5))+line('M80 83L104 15','#ffc375',2)+dot(80,83,5,'white')],
[292,410,180,120,rep(5,i=>line('M'+i*38+' 110v-90l26 -18v85l-26 23M'+i*38+' 20h-0','#285586',2))+rep(4,i=>line('M0 '+(20+i*30)+'h152l26 -18h-152z','#ec8038',2))],
[540,402,164,164,rep(90,i=>`<ellipse cx="82" cy="82" rx="${23+16*Math.cos(i*.21)}" ry="${71+10*Math.sin(i*.42)}" transform="rotate(${i*2} 82 82)" fill="none" stroke="#134f43" stroke-width=".8"/>`)],
[805,362,145,113,box(145,113,'#f6d9ae')+dot(103,32,18,'#ff7041')+rep(15,i=>line('M0 '+(68+i*3)+'q35 -13 73 0t72 0','#2c6370',2))+dot(51,61,13,'#172629')+'<path d="M38 61V41l12 11 13 -11v20M35 85q10 -45 31 0" fill="#172629"/>'+dot(47,60,1.6,'white')+dot(56,60,1.6,'white')],
[101,458,117,150,box(117,150,'#ff6839')+txt(6,42,'Spark',40)+rep(17,i=>line('M58 97l'+Math.cos(i*.37)*41+' '+Math.sin(i*.37)*41,'#192729',2))],
[746,543,182,87,box(182,87,'#e2eaf3')+rep(15,i=>dot(10+i*8,50+10*Math.sin(i*.34)+i%2*6,2,'#afbfce'))+dot(137,32,9,'#253342')+dot(132,42,10,'#253342')+'<path d="M128 31v-12l10 8 8 -7v12"/>'+line('M130 47q-22 2 -15 -15','#253342',4)],
[1010,538,200,80,line('M0 46Q50 -13 104 43T195 20','#98a3aa',1)+dot(52,17,15,o)+dot(146,58,18,'#5867cb')+dot(57,15,3,'white')+dot(139,55,3,'white')]]

 const ids='graybox createjunior spatial-canvas sitescout eveneedle aicad morphogenesis what-if spark snow-walk tandem'.split(' ');
 const descriptions=(lang==='zh'?'空间与数字艺术|家具设计与加工|网页研究路径|店铺选址测算|时间与观察者|仓储布局设计|模拟物质生长|AI 主动馈赠|数字出版|雪地漫步|双人互动':'Spatial studies|Furniture design|Research paths|Store planning|Time & perception|Storage layouts|Growth simulation|AI gifts|Digital publishing|A winter walk|Paired motion').split('|');
 const board=element('div','','plates'),legend=element('div','','plate-index');
 const host=$('#work-list');
 const layout=$('#work-layout');
 if(layout)layout.replaceWith(host);
 if(!$('#folio-style')){
  const style=element('style',`#work .section-heading{display:block;text-align:left;margin:0 0 var(--space-4)}
#work-title:after{content:' ✳';color:#f66936;font-size:.5em;vertical-align:top}
#work .folio{width:100%;margin:auto;--rule:color-mix(in srgb,currentColor 15%,transparent)}
.plates{position:relative;aspect-ratio:1184/511;border:1px solid var(--rule);background:linear-gradient(90deg,transparent calc(50% - .5px),var(--rule) 50%,transparent calc(50% + .5px))}
.plates:before,.plates:after{content:'+';position:absolute;left:50%;transform:translate(-50%,-50%);opacity:.55;font:18px monospace}
.plates:after{top:100%}
#work .plate,#work .plate-key{color:inherit;cursor:pointer;text-decoration:none;text-align:left;padding:0;background:none;border:0;font:inherit}
.plate{position:absolute;display:block}
.plate svg{display:block;width:100%;overflow:hidden}
.plate i{position:absolute;left:100%;top:0;margin-left:4px}
.folio i{font:12px monospace}
.plate b,.plate small{display:none}
.plate-index{display:grid;grid-template-columns:repeat(4,1fr);gap:0 var(--grid-gap);margin:var(--space-3) auto 0}
#work .plate-key{display:flex;align-items:baseline;gap:8px;min-height:36px;flex-wrap:wrap;align-content:center}
.folio b{font:500 clamp(13px,1.1vw,17px) Arial,sans-serif}
.folio small{font-size:12px;opacity:.75}
#work .lit,#work .plate:focus-visible{color:#f26939}
.plate.lit{z-index:2}
.plate.lit svg{transform:scale(1.07)}
@media(prefers-reduced-motion:no-preference){.plate svg{transition:transform .22s}}
@media(max-width:1150px){.plate-index{grid-template-columns:repeat(3,1fr)}}
@media(max-width:850px){.plate-index{grid-template-columns:repeat(2,1fr)}}
@media(max-width:760px){
#work .folio{width:100%}
.plate-index,.plates:before,.plates:after{display:none}
.plates{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));aspect-ratio:auto;background:none;border:0;gap:24px var(--grid-gap)}
#work .plate{position:static;width:100%!important;border-top:1px solid var(--rule);padding-top:12px}
.plate svg{height:clamp(98px,29vw,148px);margin-bottom:10px}
.plate i{position:static;margin:0 5px 0 0;font-size:10px}
.plate b{display:inline}.plate small{display:block;margin-top:4px}
}
.plates.auto{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));aspect-ratio:auto;gap:24px}
.plates.auto .plate{position:relative;inset:auto!important;width:90%!important}
.plates.auto svg{height:120px}`);
  style.id='folio-style';document.head.append(style);
 }
 host.className='folio';
 host.replaceChildren(board,legend);
 workEntries.forEach((work,i)=>{
  const j=ids.indexOf(work.id),url=workURL(work),name=work.id==='snow-walk'?'Snow Walk':work.title;
  const label=descriptions[j]||work.subtitle,num=String(i+1).padStart(2,'0')+'.';
  const link=cls=>{
    const a=element(url?'a':'button','',cls);
    if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
    a.setAttribute('aria-label',name+' · '+label);
    a.addEventListener('click',()=>{recordProject(i);if(!url)projectDetails(work)});
    return a;
  };
  const plate=link('plate'),key=link('plate-key');
  plate.dataset.workIndex=i;
  const [x,y,w,h,svg]=art[j]||[0,0,100,80,''];
  if(j<0)board.classList.add('auto');
  plate.style.cssText='left:'+((x-78)/1184*100)+'%;top:'+((y-145)/511*100)+'%;width:'+w/1184*100+'%';
  plate.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'+svg+'</svg>';
  for(const a of [plate,key]){
   a.append(element('i',num),element('b',name),element('small',label));
   for(const ev of ['pointerenter','pointerleave','focus','blur'])a.addEventListener(ev,()=>{
    for(const el of [plate,key])el.classList.toggle('lit',ev==='pointerenter'||ev==='focus');
   });
  }
  board.append(plate);legend.append(key);
 });
}
async function rebuildMasterplan() {
  mapAPI?.destroy(); mapAPI=null;
  $('#masterplan-canvas').replaceChildren();
  $('#map-labels').replaceChildren();
  $('#map-projects').replaceChildren();
  $('#map-information').replaceChildren();
  try {
    mapAPI = await createMasterplan({
      projects:workEntries.slice(0,projects.length+1),works:workEntries,onVisit:recordProject,
      marks:mapMarks,
      t,
      onSelect:select,
      onPlant: ()=>{visitRecord.flowers++;inviteGuest();},
      onReview: index => {
        select(index);
        const row = document.querySelector(`[data-work-index="${index}"]`);
        if(row) centerWork(row);
      },
      onInfo: informationDetails,
      onPlay: () => { playing = true; updateMotion(); },
      onToggleMotion: () => { playing = !playing; updateMotion(); },
      playing
    });
    select(currentIndex);
  } catch (error) {
    console.warn('Masterplan could not load.', error);
    $('#map-hint').textContent = t('map.unavailable');
  }
}

async function setLang(next) {
  const normalized = next === 'en' ? 'en' : 'zh';
  if (normalized === lang) return;
  lang = normalized;
  localStorage.setItem('atlas-lang', lang);
  const url = new URL(location.href);
  url.searchParams.set('lang', lang === 'en' ? 'en' : 'zh');
  history.replaceState(null, '', url);
  projects = localizeProjectList();
  buildWorkEntries();
  applyStatic();
  renderWorkList();
  updateMotion();
  updateTheme();
  updateMasterplanLanguage();
  select(Math.min(currentIndex, workEntries.length-1));
}

function updateMasterplanLanguage() {
  // Rebuild keeps every label, hint and aria string in the active language.
  rebuildMasterplan();
}

$('#language').addEventListener('click', () => setLang(lang === 'en' ? 'zh' : 'en'));

async function init() {
  const responses = await Promise.all([
    fetch(new URL('../../content/projects.json?v=proposition-20261215', import.meta.url)),
    fetch(new URL('../../content/locales/en.json?v=proposition-20261215', import.meta.url))
  ]);
  if (!responses[0].ok) throw new Error('Unable to load the project registry');
  const registry = await responses[0].json();
  projectsRaw = registry.projects.filter(project => project.visibility === 'published');
  if (responses[1].ok) english = await responses[1].json();
  projects = localizeProjectList();
  buildWorkEntries();
  applyStatic();
  renderWorkList();
  updateTheme();
  updateMotion();
  select(0);
  await rebuildMasterplan();
}

init().catch(error => {
  console.error(error);
  $('#work-list').innerHTML = `<p class="load-error">${t('work.error')}</p><a class="text-link" href="./map.html">${t('work.back')}</a>`;
});
