(() => {
 const root=document.documentElement;
 const q=new URL(location.href);
 const stored=()=>{try{return localStorage.getItem('atlas-lang')}catch{return null}};
 let lang=q.searchParams.get('lang')||stored()||(navigator.language.toLowerCase().startsWith('zh')?'zh':'en');
 lang=lang==='en'?'en':'zh';
 const language=document.getElementById('case-language'),theme=document.getElementById('case-theme');
 let night=q.searchParams.get('theme')==='night';
 function render(){
  root.lang=lang==='en'?'en':'zh-CN';
  document.body.classList.toggle('night',night);
  language.textContent=lang==='en'?'中文':'EN';
  language.setAttribute('aria-label',lang==='en'?'切换中文':'Switch to English');
  theme.setAttribute('aria-pressed',String(night));
  theme.setAttribute('aria-label',lang==='en'?(night?'Switch to light theme':'Switch to dark theme'):(night?'切换日间配色':'切换夜间配色'));
  document.title=lang==='en'?root.dataset.titleEn:root.dataset.titleZh;
  document.querySelectorAll('a[data-atlas-route]').forEach(a=>{
   const u=new URL(a.getAttribute('data-atlas-route'),location.href);
   u.searchParams.set('lang',lang);
   if(night)u.searchParams.set('theme','night');
   a.href=u.href;
  });
 }
 language.addEventListener('click',()=>{
  lang=lang==='en'?'zh':'en';
  try{localStorage.setItem('atlas-lang',lang)}catch{}
  q.searchParams.set('lang',lang);history.replaceState(null,'',q);render();
 });
 theme.addEventListener('click',()=>{
  night=!night;if(night)q.searchParams.set('theme','night');else q.searchParams.delete('theme');
  history.replaceState(null,'',q);render();
 });
 render();
})();
