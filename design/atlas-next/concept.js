import {pieceSVG} from './pieces.js';
import {createMasterplan} from './masterplan.js';
import {infoPages} from '../../project-view.js';
import {resolveLocale, translate, localizeProject} from './i18n.js';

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
let socialItems = [];
let projects = [];
let currentIndex = 0;
let mapAPI = null;
let playing = !motionQuery.matches;
let dark = false;

function localizeProjectList() {
  return projectsRaw.map(project => lang === 'en' ? localizeProject(project, 'en', english.projects) : project);
}

function informationPage(kind) {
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
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
  document.title = t('meta.title');
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', t('meta.description'));
  const copyEmail = document.querySelector('#copy-email');
  if (copyEmail) {
    copyEmail.textContent = t('contact.copy');
    copyEmail.classList.remove('copied');
  }
  const languageButton = $('#language');
  if (languageButton) {
    languageButton.querySelector('span').textContent = t('language.target');
    languageButton.dataset.next = lang === 'en' ? 'zh' : 'en';
  }
  const themeButton = $('#theme');
  if (themeButton) themeButton.setAttribute('aria-label', t(dark ? 'theme.light' : 'theme.dark'));
}

function preview(index) {
  $('#object-preview').innerHTML = pieceSVG(projects[index].id);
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
  themeButton.querySelector('span').textContent = t(dark ? 'theme.blueprint' : 'theme.after');
}
$('#theme').addEventListener('click', () => { dark = !dark; updateTheme(); });

function bindEmailCopy() {
  const button = document.querySelector('#copy-email');
  const address = document.querySelector('#contact-address');
  if (!button || !address) return;
  const email = address.textContent.trim();
  let resetTimer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
      button.textContent = t('contact.copied');
      button.classList.add('copied');
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        button.textContent = t('contact.copy');
        button.classList.remove('copied');
      }, 2000);
    } catch (error) {
      button.title = t('social.manual');
    }
  });
}
bindEmailCopy();

function renderSocial() {
  const list = $('#social-list');
  if (!list) return;
  list.replaceChildren();
  const entries = [
    {platform: 'GitHub', account: 'github.com/PseudoPau', url: 'https://github.com/PseudoPau'},
    ...socialItems.filter(item => !/^Gmail$/i.test(item.platform))
  ];
  for (const item of entries) {
    const row = element('li', '', 'social-item');
    row.append(element('span', item.platform, 'social-platform'), element('span', item.account, 'social-account'));
    if (item.url) {
      const link = element('a', '↗', 'social-link');
      link.href = item.url;
      link.target = item.url.startsWith('mailto:') ? '_self' : '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `${item.platform} · ${item.account}`);
      row.append(link);
    } else if (item.copy) {
      const button = element('button', t('social.copy'), 'social-copy');
      button.type = 'button';
      button.setAttribute('aria-label', t('social.copyLabel', {platform: item.platform}));
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(item.copy);
          button.textContent = '✓';
          button.title = t('social.copied', {platform: item.platform, account: item.account});
          setTimeout(() => { button.textContent = t('social.copy'); }, 2200);
        } catch (error) {
          button.title = t('social.manual');
        }
      });
      row.append(button);
    }
    list.append(row);
  }
}

function renderWorkList() {
  const list = $('#work-list');
  list.replaceChildren();
  for (const [index, project] of projects.entries()) {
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
    list.append(item);
  }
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
      onOpen: projectDetails,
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
  renderSocial();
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
    fetch(new URL('../../content/projects.json', import.meta.url)),
    fetch(new URL('../../content/locales/en.json', import.meta.url)),
    fetch(new URL('../../content/social.json', import.meta.url))
  ]);
  if (!responses[0].ok) throw new Error('Unable to load the project registry');
  const registry = await responses[0].json();
  projectsRaw = registry.projects.filter(project => project.visibility === 'published');
  if (responses[1].ok) english = await responses[1].json();
  if (responses[2].ok) socialItems = await responses[2].json();
  projects = localizeProjectList();
  applyStatic();
  renderWorkList();
  renderSocial();
  updateTheme();
  updateMotion();
  select(0);
  await rebuildMasterplan();
}

init().catch(error => {
  console.error(error);
  $('#work-list').innerHTML = `<p class="load-error">${t('work.error')}</p><a class="text-link" href="./map.html">${t('work.back')}</a>`;
});
