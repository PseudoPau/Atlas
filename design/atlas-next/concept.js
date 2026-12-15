import {pieceSVG} from './pieces.js?v=shoal1';
import {createMasterplan} from './masterplan.js?v=shoal1';
import {infoPages, renderProjectArtifact, bindProjectView} from '../../project-view.js?v=on-making-20261214';
import {resolveLocale, translate, localizeProject} from './i18n.js?v=on-making-20261214';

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

function localizeProjectList() {
  return projectsRaw.map(project => {
    const localized=localizeProject(project, lang, english.projects);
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

function applyStatic() {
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

function preview(index) {
  const project=projects[index];
  const preview=$('#object-preview');
  preview.innerHTML=pieceSVG(project.id);
  $('#preview-name').textContent = projects[index].title;
  $('#preview-type').textContent = projects[index].type;
}

function select(index) {
  currentIndex = index;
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
  if (kind === 'github') {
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
  return onMakingProjects.has(project.id) ? project.sections?.[0] : undefined;
}
function workCase(theme, copy) {
  const block = element('span', '', 'work-case');
  block.append(element('span', theme, 'work-case-theme'), element('span', copy, 'work-case-copy'));
  return block;
}

function renderWorkList() {
  const list = $('#work-list');
  list.replaceChildren();
  for (const [index, project] of projects.entries()) {
    const item = document.createElement('article');
    item.className = 'work-item';
    const url = [project.case, ...(project.links ?? []).map(link => link.url)]
      .find(value => /^https:\/\//.test(value ?? ''));
    const entry = document.createElement(url ? 'a' : 'button');
    entry.className = 'work-button';
    if (url) {
      entry.href = url;
      entry.target = '_blank';
      entry.rel = 'noopener noreferrer';
    } else entry.type = 'button';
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
    const caseSection = homepageCase(project);
    if (caseSection) {
      const copy = ['createjunior', 'graybox', 'sitescout'].includes(project.id) ? caseSection.text : [project.description, caseSection.text].filter(Boolean).join(lang === 'en' ? ' ' : '');
      text.append(workCase(caseSection.title, copy));
    }
    entry.append(text, plus);
    entry.addEventListener('pointerenter', () => select(index));
    entry.addEventListener('focus', () => select(index));
    entry.addEventListener('click', () => { select(index); if (!url) projectDetails(index); });
    item.append(entry);
    list.append(item);
  }
  const spark = informationPage('spark');
  const sparkCase = $('#spark-case');
  if (sparkCase && spark) sparkCase.replaceChildren(workCase(lang === 'en' ? 'Authorship · Knowledge production' : 'Authorship · 作者性与知识生产', spark.text));
}

async function rebuildMasterplan() {
  $('#masterplan-canvas').replaceChildren();
  $('#map-labels').replaceChildren();
  $('#map-projects').replaceChildren();
  $('#map-information').replaceChildren();
  try {
    mapAPI = await createMasterplan({
      projects,
      t,
      onSelect: select,
      onOpen: index => {
        const project=projects[index];
        if(project.id==='morphogenesis')window.open(project.case,'_blank','noopener,noreferrer');
        else projectDetails(index);
      },
      onInfo: informationDetails,
      onPlay: () => { playing = true; updateMotion(); },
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
  applyStatic();
  renderWorkList();
  updateMotion();
  updateTheme();
  updateMasterplanLanguage();
  select(Math.min(currentIndex, projects.length - 1));
}

function updateMasterplanLanguage() {
  // Rebuild keeps every label, hint and aria string in the active language.
  rebuildMasterplan();
}

$('#language').addEventListener('click', () => setLang(lang === 'en' ? 'zh' : 'en'));

async function init() {
  const responses = await Promise.all([
    fetch(new URL('../../content/projects.json?v=on-making-20261214', import.meta.url)),
    fetch(new URL('../../content/locales/en.json?v=on-making-20261214', import.meta.url))
  ]);
  if (!responses[0].ok) throw new Error('Unable to load the project registry');
  const registry = await responses[0].json();
  projectsRaw = registry.projects.filter(project => project.visibility === 'published');
  if (responses[1].ok) english = await responses[1].json();
  projects = localizeProjectList();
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
