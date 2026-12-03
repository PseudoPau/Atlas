import {pieceSVG} from './pieces.js';
import {createMasterplan} from './masterplan.js';
import {infoPages} from '../../project-view.js';
const $ = (selector) => document.querySelector(selector);
const element = (tag, text, className) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
};
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !motionQuery.matches;
let dark = false;
let projects = [];
let mapAPI;

function preview(index) {
  $('#object-preview').innerHTML = pieceSVG(projects[index].id);
  $('#preview-name').textContent = projects[index].title;
  $('#preview-type').textContent = projects[index].type;
}

function select(index) {
  document.querySelectorAll('.work-item').forEach((item, i) => item.classList.toggle('active', i === index));
  preview(index);
  mapAPI?.select(index);
}

function projectDetails(index) {
  const project = projects[index];
  const container = $('#dialog-body');
  container.replaceChildren();
  container.append(element('p', `${project.type} / ${project.stageLabel}`, 'eyebrow'));
  const title = element('h2', project.title);
  title.id = 'dialog-title';
  container.append(title, element('p', project.subtitle, 'dialog-summary'), element('p', project.description));
  for (const section of project.sections ?? []) container.append(element('h3', section.title), element('p', section.text));
  const links = element('div', '', 'dialog-links');
  const entries = project.case ? [{label:'进入作品', url:project.case}, ...(project.links ?? []).filter(link => link.url !== project.case)] : project.links ?? [];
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
  if (kind === 'github') {
    window.open('https://github.com/PseudoPau', '_blank', 'noopener,noreferrer');
    return;
  }
  const info = kind === 'guestbook'
    ? {name:'Guestbook', title:'留下一句话。', text:'这里是 Atlas 的留言入口。', noteLabel:'正在整理', note:'留言投稿与审核尚未接入。'}
    : infoPages[kind];
  if (!info) return;
  const container = $('#dialog-body');
  const title = element('h2', info.name);
  title.id = 'dialog-title';
  container.replaceChildren(title, element('p', info.title, 'dialog-summary'), element('p', info.text));
  if (info.note && kind !== 'about') container.append(element('h3', info.noteLabel), element('p', info.note));
  $('#project-dialog').showModal();
}

$('.dialog-close').addEventListener('click', () => $('#project-dialog').close());
$('#project-dialog').addEventListener('click', event => {
  if (event.target !== event.currentTarget) return;
  const rect = event.currentTarget.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
});

function updateMotion() {
  $('#map-motion').textContent = playing ? 'Ⅱ' : '▷';
  $('#map-motion').setAttribute('aria-pressed', String(playing));
  $('#map-motion').setAttribute('aria-label', playing ? '暂停沿河动画' : '播放沿河动画');
  mapAPI?.motion(playing);
}
$('#map-motion').addEventListener('click', () => { playing = !playing; updateMotion(); });
motionQuery.addEventListener('change', event => { playing = !event.matches; updateMotion(); });
$('#theme').addEventListener('click', () => {
  dark = !dark;
  document.body.classList.toggle('night', dark);
  $('#theme').setAttribute('aria-pressed', String(dark));
  $('#theme').setAttribute('aria-label', dark ? '切换日间配色' : '切换夜间配色');
  $('#theme span').textContent = dark ? 'Blueprint' : 'After dark';
});

async function init() {
  const response = await fetch(new URL('../../content/projects.json', import.meta.url));
  if (!response.ok) throw new Error('无法读取作品数据');
  const data = await response.json();
  projects = data.projects.filter(project => project.visibility === 'published');
  $('#work-list').replaceChildren();
  projects.forEach((project, index) => {
    const item = document.createElement('article');
    item.className = 'work-item';
    const button = document.createElement('button');
    button.className = 'work-button';
    const text = document.createElement('span');
    const meta = document.createElement('small');
    meta.textContent = `${project.type} · ${project.stageLabel}`;
    const title = document.createElement('strong');
    title.textContent = project.title;
    const summary = document.createElement('span');
    summary.className = 'work-subtitle';
    summary.textContent = project.subtitle;
    const plus = document.createElement('span');
    plus.className = 'work-plus';
    plus.setAttribute('aria-hidden', 'true');
    plus.textContent = '+';
    text.append(meta, title, summary);
    button.append(text, plus);
    button.addEventListener('pointerenter', () => select(index));
    button.addEventListener('focus', () => select(index));
    button.addEventListener('click', () => { select(index); projectDetails(index); });
    item.append(button);
    $('#work-list').append(item);
  });
  select(0);
  updateMotion();
  try {
    mapAPI = await createMasterplan({projects, onSelect:select, onOpen:projectDetails, onInfo:informationDetails, onPlay:()=>{playing=true;updateMotion();}, playing});
  } catch(error) {
    console.warn('Masterplan could not load.', error);
    $('#map-hint').textContent = '地图暂时无法载入，可从下方目录继续探索。';
  }
}

init().catch(error=>{
  console.error(error);
  $('#work-list').innerHTML='<p class="load-error">暂时无法展开作品。请刷新，或从原版地图继续探索。</p><a class="text-link" href="./map.html">回到原版地图</a>';
});
