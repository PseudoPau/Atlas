import {resolveLocale, translate} from './i18n.js?v=notes-20261226';

const languageButton = document.querySelector('#language');
const themeButton = document.querySelector('#theme');
let lang = resolveLocale({
  search: location.search,
  stored: localStorage.getItem('atlas-lang') ?? undefined,
  languages: navigator.languages
});
let dark = false;
const t = (key, values) => translate(lang, key, values);

function updateTheme() {
  if (!themeButton) return;
  document.body.classList.toggle('night', dark);
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.setAttribute('aria-label', t(dark ? 'theme.light' : 'theme.dark'));
  themeButton.querySelector('span').textContent = t(dark ? 'theme.lightLabel' : 'theme.darkLabel');
}

function applyStatic() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.body.dataset.lang = lang;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
  const titleKey = document.body.dataset.titleKey;
  if (titleKey) document.title = 'Atlas — ' + t(titleKey);
  const metaKey = document.body.dataset.metaKey;
  if (metaKey) document.querySelector('meta[name="description"]')?.setAttribute('content', t(metaKey));
  for (const node of document.querySelectorAll('[data-notes-language-note]')) node.hidden = lang !== 'en';
  if (languageButton) {
    languageButton.querySelector('span').textContent = t('language.target');
    languageButton.dataset.next = lang === 'en' ? 'zh' : 'en';
  }
  updateTheme();
}

function setLang(next) {
  const normalized = next === 'en' ? 'en' : 'zh';
  if (normalized === lang) return;
  lang = normalized;
  localStorage.setItem('atlas-lang', lang);
  const url = new URL(location.href);
  url.searchParams.set('lang', lang === 'en' ? 'en' : 'zh');
  history.replaceState(null, '', url);
  applyStatic();
}

languageButton?.addEventListener('click', () => setLang(languageButton.dataset.next));
themeButton?.addEventListener('click', () => { dark = !dark; updateTheme(); });

applyStatic();
