import {pieceSVG} from './pieces.js?v=workshop-1228a';
import {createMasterplan} from './masterplan.js?v=atlas-graybox-two-tone-20261216';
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

const narrowWork = matchMedia('(max-width: 760px)');
let lockedWork = 0;
let mobileExpanded = true;
let previewQuietUntil = 0;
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
function centerWork(item) {
  previewQuietUntil = performance.now()+900;
  const reader = $('#work-reader');
  const vh = window.innerHeight;
  const box = item.getBoundingClientRect();
  if (!narrowWork.matches) {
    const layout = $('#work-layout').getBoundingClientRect();
    const gap = Math.max(18,(vh-reader.offsetHeight)/2);
    reader.style.top = `${gap}px`;
    const desired = box.top+box.height/2-vh/2;
    const min = layout.top-gap;
    const max = Math.max(min,layout.bottom-vh+gap);
    window.scrollBy({top:Math.max(min,Math.min(max,desired)),behavior:motionQuery.matches?'instant':'smooth'});
  } else {
    reader.style.removeProperty('top');
    window.scrollBy({top:box.top-Math.max(16,(vh-box.height)/2),behavior:motionQuery.matches?'instant':'smooth'});
  }
}
const readerResize = new ResizeObserver(()=>{
  const reader=$('#work-reader');
  if(narrowWork.matches)reader.style.removeProperty('top');
  else reader.style.top=`${Math.max(18,(innerHeight-reader.offsetHeight)/2)}px`;
});
readerResize.observe($('#work-reader'));
window.addEventListener('resize',()=>{if(!narrowWork.matches)$('#work-reader').style.top=`${Math.max(18,(innerHeight-$('#work-reader').offsetHeight)/2)}px`;});

function workURL(project) {
  return [project.case, ...(project.links ?? []).map(link => link.url)]
    .find(value => /^https:\/\//.test(value ?? ''));
}
function placeReader() {
  const reader = $('#work-reader'), layout = $('#work-layout'), list = $('#work-list');
  if (!reader || !layout || !list) return;
  const row = list.querySelector(`[data-work-index="${lockedWork}"]`);
  if (narrowWork.matches && row) {
    if (reader.parentElement !== row) row.append(reader);
    reader.hidden = !mobileExpanded;
  } else {
    if (reader.parentElement !== layout) layout.insertBefore(reader, layout.firstChild);
    reader.hidden = false;
  }
}
function preview(index) {
  const work = workEntries[index];
  if (!work) return;
  const project = work.kind === 'project' ? work : null;
  const spark = work.kind === 'spark';
  const info = spark ? informationPage('spark') : null;
  const graphic = $('#object-preview');
  // Spark is a publication; its symbol is a small stack of folded pages.
  graphic.innerHTML = spark
    ? '<svg viewBox="0 0 480 420" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true"><g stroke-width="1.2"><path d="M240 107 104 150v140l136-43 136 43V150L240 107v140M104 290l136 30 136-30M240 121 118 160v112l122-39 122 39V160L240 121"/><path d="m137 176 78-25m-78 47 78-25m-78 47 78-25m-78 47 78-25m50-66 78 25m-78-3 78 25m-78-3 78 25m-78-3 78 25" opacity=".55"/></g></svg>'
    : pieceSVG(work.id);
  $('#preview-name').textContent = work.title;
  $('#preview-type').textContent = work.type;
  $('#reader-subtitle').textContent = work.subtitle;
  const target = $('#reader-case');
  target.replaceChildren();
  const section = spark
    ? {title:lang === 'en' ? 'Authorship · Knowledge production' : 'Authorship · 作者性与知识生产', text:info.text}
    : project ? homepageCase(project) : null;
  if (project && curatedIds.has(project.id)) {
    target.append(element('p',t('work.card.'+project.id),'work-case-copy'));
  } else if (spark) {
    target.append(workCase(section.title, section.text));
  } else if (section) {
    const copy = ['createjunior','graybox','sitescout'].includes(project.id)
      ? section.text : [project.description, section.text].filter(Boolean).join(lang === 'en' ? ' ' : '');
    if (project.id === 'what-if') {
      const block = element('div', '', 'work-case');
      const first = element('p', project.description, 'work-case-copy');
      first.style.margin = '0 0 12px';
      const second = element('p', section.text, 'work-case-copy');
      second.style.margin = '0'; second.style.fontWeight = '600';
      block.append(first, second); target.append(block);
    } else target.append(workCase(section.title, copy));
  }
  const url = workURL(work);
  const open = element(url ? 'a' : 'button', t('work.open') + ' ↗');
  if (url) { open.href=url; open.target='_blank'; open.rel='noopener noreferrer'; }
  else { open.type='button'; open.addEventListener('click', () => projectDetails(work)); }
  $('#reader-actions').replaceChildren(open);
  document.querySelectorAll('#work-list .work-item').forEach(row => {
    const button = row.querySelector('.work-button');
    const rowIndex=Number(row.dataset.workIndex);
    const active = rowIndex === index, locked = rowIndex === lockedWork;
    row.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(locked));
    button.setAttribute('aria-expanded', String(locked && (!narrowWork.matches || mobileExpanded)));
    row.querySelector('.work-plus').textContent = active ? (narrowWork.matches && !mobileExpanded ? '+' : '←') : '+';
  });
}
function select(index) {
  if (!workEntries[index]) return;
  currentIndex = index;
  lockedWork = index;
  mobileExpanded = true;
  preview(index);
  placeReader();
  mapAPI?.select(index);
}
narrowWork.addEventListener('change', () => { preview(lockedWork); placeReader(); });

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


// Only display author-approved case narratives. Junior foregrounds its market validation.
const onMakingProjects = new Set(['aicad', 'morphogenesis', 'spatial-canvas']);
function homepageCase(project) {
  if (project.id === 'createjunior') return project.sections?.find(section => section.title === 'Market Validation');
  if (project.id === 'graybox') return project.sections?.find(section => section.title.startsWith('Creation ·'));
  if (project.id === 'sitescout') return project.sections?.find(section => section.title.startsWith('Decision ·'));
  if (project.id === 'what-if') return project.sections?.[0];
  return onMakingProjects.has(project.id) ? project.sections?.[0] : undefined;
}
function workCase(theme, copy) {
  const block = element('span', '', 'work-case');
  block.append(element('span', theme, 'work-case-theme'), element('span', copy, 'work-case-copy'));
  return block;
}

function renderWorkList() {
  const list = $('#work-list'), layout = $('#work-layout'), reader = $('#work-reader');
  // Move the shared reading desk out before replacing its mobile host.
  if (reader.parentElement !== layout) layout.insertBefore(reader,layout.firstChild);
  list.replaceChildren();
  for (const [index, work] of workEntries.entries()) {
    const item = element('article','','work-item');
    item.dataset.workIndex = String(index);
    const entry = element('button','','work-button');
    entry.type='button';
    entry.setAttribute('aria-controls','work-reader');
    entry.setAttribute('aria-pressed','false');
    const number = element('span', String(index+1).padStart(2,'0'), 'work-number');
    const text = document.createElement('span');
    const meta = element('small', [work.type,work.stageLabel].filter(Boolean).join(' · '));
    const title = element('strong',work.title);
    const summary = element('span',work.subtitle,'work-subtitle');
    const plus = element('span','+','work-plus');
    plus.setAttribute('aria-hidden','true');
    text.append(meta,title,summary);
    entry.append(number,text,plus);
    entry.addEventListener('pointerenter', event => {
      if (!narrowWork.matches && event.pointerType === 'mouse' && performance.now()>previewQuietUntil) preview(index);
    });
    entry.addEventListener('focus', () => { if (!narrowWork.matches) preview(index); });
    entry.addEventListener('click', () => {
      if (narrowWork.matches && lockedWork === index && mobileExpanded) {
        mobileExpanded=false; preview(index); placeReader(); return;
      }
      recordProject(index);
      select(index);
      centerWork(item);
    });
    item.append(entry);
    list.append(item);
  }
  list.onpointerleave = () => { if (!narrowWork.matches) preview(lockedWork); };
  list.onfocusout = event => {
    if (!narrowWork.matches && !list.contains(event.relatedTarget)) preview(lockedWork);
  };
  preview(Math.min(lockedWork,workEntries.length-1));
  placeReader();
}

async function rebuildMasterplan() {
  mapAPI?.destroy(); mapAPI=null;
  $('#masterplan-canvas').replaceChildren();
  $('#map-labels').replaceChildren();
  $('#map-projects').replaceChildren();
  $('#map-information').replaceChildren();
  try {
    mapAPI = await createMasterplan({
      projects:workEntries.slice(0,projects.length+1),
      marks:mapMarks,
      t,
      onSelect: index=>{recordProject(index);select(index);},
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
