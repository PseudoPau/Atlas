import {createMasterplan} from './atlas13-overview.js?v=8';
import {infoPages, renderProjectArtifact, bindProjectView} from '../../project-view.js?v=on-making-20261214';
import {resolveLocale, translate, localizeProject} from './i18n.js?v=manifesto-1230';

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
      title: t('about.manifesto.0')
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
  if(summary){const moved=!!document.querySelector('.cover-index-study');summary.textContent=lang==='en'?(moved?'More places':'Places'):(moved?'更多场所':'场所索引');}
  $('#map-projects').setAttribute('aria-label',lang==='en'?'Places':'场所');
  document.title = 'Atlas — ' + t('hero.title');
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', t('meta.description'));
  for(const b of document.querySelectorAll('.map-toolbar>div>button,.footer-top a')) b.title=b.getAttribute('aria-label')||b.textContent.trim().replace('♥','');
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
  const url=new URL('../../assets/ZhangWei_CV.pdf',import.meta.url);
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
  if(kind==='about'){
    container.append(document.querySelector('#about .statement-body').cloneNode(true));
  }else{
    for(const paragraph of info.paragraphs ?? [info.text]) container.append(element('p',paragraph));
  }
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
  $('#map-motion').title=$('#map-motion').getAttribute('aria-label');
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
const series=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
 const part=(i,body,move)=>'<g style="--motion:'+move+';--lag:'+Math.min(125,i*11)+'ms" class="etch">'+body+'</g>';
 const ink=(w,h,body)=>[0,0,w,h,'<g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.15">'+body+'</g>'];
 const dot=(x,y,r=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="currentColor"/>';
 const materials='<defs><pattern id="veneer" width="58" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(21)"><rect width="58" height="18" fill="var(--paper)"/><g stroke="var(--blue)" fill="none" stroke-width=".55">'+series(7,i=>'<path d="M0 '+(2*i+2)+' Q12 '+(2*i-1)+' 24 '+(2*i+2)+' T58 '+(2*i+2)+'"/>')+'<ellipse cx="25" cy="10" rx="7" ry="2"/></g></pattern><pattern id="aggregate" width="29" height="31" patternUnits="userSpaceOnUse"><rect width="29" height="31" fill="var(--paper)"/>'+series(66,i=>'<circle cx="'+((i*i*1.721)%29)+'" cy="'+((i*17.37)%31)+'" r="'+(.18+i%5*.12)+'" fill="var(--blue)"/>')+'</pattern></defs>';
 const art=[
 ink(160,94,series(10,i=>part(i,'<path transform="translate('+(9+8*i)+' '+(36-3*i)+')" fill="url(#aggregate)" d="M0 0H65V48H0Z M12 10V38H52V10Z" fill-rule="evenodd"/>','translate('+(i-5)*1.8+'px,'+(i-5)*-1.1+'px)'))),
 ink(102,164,series(4,i=>part(i,'<g transform="translate(6 '+(30+i*32)+')"><path fill="var(--paper)" d="M0 0L36 -18L88 2L52 20L0 0V5L52 25L88 7V2M52 20V25"/><path d="M0 0L36 -18L88 2L52 20Z" fill="var(--paper)"/><path d="M0 2L52 22L88 4" stroke-width=".55"/></g>','translateY('+(i-1.5)*7+'px)'))+'<path d="M6 30V137M42 12V114M94 32V139M58 50V157"/>'),
 ink(172,102,'<path d="M12 52H46Q60 52 60 38V26Q60 14 72 14H121M48 52H154M60 34V76Q60 88 74 88H108"/>'+[[12,52],[60,52],[121,14],[154,52],[108,88]].map(([x,y],i)=>part(i,'<circle cx="'+x+'" cy="'+y+'" r="9" fill="var(--paper)"/>'+dot(x,y,i===1?6:2),'scale(1.42)')).join('')),
 ink(144,112,series(9,i=>'<path d="M'+(8+i*4)+' '+(69+i*4)+'Q'+(30+i*6)+' '+(24+i*6)+' 74 '+(42+i*4)+'T'+(110+i*3)+' '+(11+i*7)+'"/>')+part(1,'<circle cx="73" cy="52" r="35"/><path d="M73 8V96M29 52H117"/>'+dot(73,52,6),'translate(15px,-9px)')),
 ink(110,124,series(28,i=>'<path d="M55 63L'+(55+49*Math.cos(i*Math.PI/14))+' '+(63+25*Math.sin(i*Math.PI/14))+'"/>')+'<ellipse cx="55" cy="63" rx="49" ry="25"/>'+part(0,'<path d="M55 5V119M9 37L101 89" stroke-width="2"/>'+dot(55,63,7),'rotate(55deg)')),
 ink(150,94,series(5,i=>part(i,'<path transform="translate('+(5+i*18)+' '+(53-i*8)+')" fill="var(--paper)" d="M0 0V-14L19 -23L66 -4V10L47 19Z M0 -14L47 5L66 -4M47 5V19M6 -11V2M13 -8V5M20 -5V8M27 -2V11M34 1V14M41 4V17"/>','translate('+(i%2?9:-5)+'px,'+(i%2?4:-3)+'px)'))),
 ink(180,180,series(64,i=>'<g transform="rotate('+i*5.625+' 90 90)">'+part(i%8,'<ellipse cx="90" cy="65" rx="'+(20+10*Math.cos(i*.589))+'" ry="57" stroke-width=".85"/>','rotate(24deg)')+'</g>')),
 ink(120,100,'<g stroke-width="2.6"><path fill="var(--paper)" d="M34 76Q20 58 34 44Q44 32 68 43L89 57Q103 62 97 77L81 78L63 71Q53 80 34 76Z"/>'+part(0,'<path d="M34 65C7 70 4 35 18 31Q29 28 25 39" stroke-width="4"/>','rotate(-23deg)')+part(1,'<path fill="var(--paper)" d="M61 48L59 25L72 33Q81 30 89 34L102 26L99 49Q98 61 82 63Q62 61 61 48Z"/><path fill="currentColor" d="M62 31L69 35L63 38Z M92 36L99 31L97 39Z M78 51H84L81 54Z"/><path d="M70 46Q73 49 76 46M86 46Q89 49 92 46M69 52L55 50M69 56L56 59M94 52L108 50M94 56L107 59"/>','translateY(-4px)')+'<path d="M44 54Q61 49 57 66L74 69Q83 72 73 77H49M85 65L103 70Q111 77 100 77H86M20 82H105"/></g>'),
 ink(86,110,series(13,i=>'<g transform="rotate('+(i-6)*10+' 43 93)">'+part(i,'<path fill="var(--paper)" d="M43 93L35 15L48 18Z"/>','rotate('+(i-6)*3+'deg)')+'</g>')+dot(43,93,4)),
 ink(150,70,series(8,i=>part(i,'<g transform="translate('+(10+i*18)+' '+(40+Math.sin(i*.9)*13+(i%2?6:-6))+') rotate(-55)"><ellipse rx="4" ry="6" fill="currentColor"/>'+dot(-5,-6,1.4)+dot(0,-8,1.4)+dot(5,-6,1.4)+'</g>','translate(6px,-5px)'))),
 ink(165,70,series(9,i=>'<path d="M27 35C63 '+(-42+i*12)+' 103 '+(112-i*12)+' 138 35"/>')+part(0,dot(27,35,13),'translate(16px,-10px)')+part(1,'<circle cx="138" cy="35" r="15" fill="var(--paper)" stroke-width="3"/>','translate(-16px,10px)'))
 ];
 const ids='graybox createjunior spatial-canvas sitescout eveneedle aicad morphogenesis what-if spark snow-walk tandem'.split(' ');
 const descriptions=(lang==='zh'?'空间与数字艺术|家具设计与加工|网页研究路径|店铺选址测算|时间与观察者|仓储布局设计|模拟物质生长|AI 主动馈赠|数字出版|雪地漫步|双人互动':'Spatial studies|Furniture design|Research paths|Store planning|Time & perception|Storage layouts|Growth simulation|AI gifts|Digital publishing|A winter walk|Paired motion').split('|');
 const board=element('div','','plates'),legend=element('div','','plate-index');
 const host=$('#work-list');
 const layout=$('#work-layout');
 if(layout)layout.replaceWith(host);

 host.className='folio';
 host.replaceChildren(board,legend);
 workEntries.forEach((work,i)=>{
  const j=ids.indexOf(work.id),url=workURL(work),name=work.id==='snow-walk'?'Snow Walk':work.title;
  const label=descriptions[j]||work.subtitle,num=String(i+1).padStart(2,'0');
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
  const layoutPoint=[[6,23,14],[27,7,8],[44,13,14],[69,7,11],[84,39,10],[20,49,12],[41,48,14],[64,39,10],[8,66,7],[58,76,13],[76,78,13]][i];
  if(layoutPoint)['--x','--y','--w'].forEach((k,n)=>plate.style.setProperty(k,layoutPoint[n]+'%'));
  plate.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'+(j===0?materials:'')+svg+'</svg>';
  const hint=element('span',label+' ↗','etch-hint');plate.append(hint);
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

{
 const directory=$('.place-directory'),hint=$('#map-hint');
 document.addEventListener('pointerdown',e=>{if(!directory.contains(e.target))directory.open=false});
 directory.addEventListener('keydown',e=>{if(e.key==='Escape'){directory.open=false;directory.querySelector('summary').focus()}});
 directory.addEventListener('focusout',e=>{if(e.relatedTarget&&!directory.contains(e.relatedTarget))directory.open=false});
 let timer,visible=false,introduced=false;
 const announce=()=>{
   clearTimeout(timer);
   hint.classList.remove('show-tip');
   if(!visible)return;
   const msg=hint.textContent;
   if(!msg||msg===t('map.loading'))return;
   const intro=msg===t('map.free')||msg===t('map.roaming');
   if(intro&&introduced)return;
   if(intro)introduced=true;
   hint.classList.add('show-tip');
   if(msg!==t('map.unavailable'))timer=setTimeout(()=>hint.classList.remove('show-tip'),intro?4300:2400);
 };
 new MutationObserver(announce).observe(hint,{childList:true,subtree:true,characterData:true});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!introduced||!visible||hint.textContent===t('map.unavailable'))announce()},{threshold:0.15}).observe($('#map-viewport'));
}
