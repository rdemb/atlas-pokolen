'use strict';
const byId = id => document.getElementById(id);
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const yarn = {
  indigo:['#253e70','granatową nić','granatowy ścieg'],
  madder:['#9f3d37','ceglastą nić','czerwony ścieg'],
  flax:['#a4814a','niebarwioną nić','jasny ścieg']
};
const choices=document.querySelectorAll('[data-choice]');
const swatches=document.querySelectorAll('[data-thread]');
let thread='indigo',route='';
function outcome() {
  const [ink,cord,stitch]=yarn[thread];
  byId('skutek').style.setProperty('--yarn',ink);
  if(!route) {
    byId('slad').textContent='Po dwudziestu pięciu latach zostanie ci jeden trop. Kto jeszcze rozpozna '+stitch+'?';
  } else if(route==='frieda') {
    byId('slad').textContent='Frieda wypruwa z podszewki płaszcza znajomą próbkę. Pod światło widać '+cord+' i dwa inicjały. „Twoja matka rysowała liście. Ja przeliczałam je na nitki”. W księdze jest miejsce na jedno nazwisko.';
  } else {
    byId('slad').textContent='W kantorku kupca znajdujesz próbnik z Gryfowa. Ten sam liść, ten sam '+stitch+'. Ktoś odpruł metkę z nazwiskiem matki. Na odwrocie widnieje kwit wypłaty. Podpisała go ciotka Frieda.';
  }
  if(!motionPreference.matches && byId('stitch').animate) {
    byId('stitch').animate([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],{duration:760,easing:'ease-out'});
  }
}
function select(items,button) {
  items.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
}
swatches.forEach(b=>{
  b.style.setProperty('--thread',yarn[b.dataset.thread][0]);
  b.onclick=()=>{thread=b.dataset.thread;select(swatches,b);outcome();};
});
choices.forEach(b=>{b.onclick=()=>{route=b.dataset.choice;select(choices,b);outcome();};});
for(const id of ['nici','wybor','hint','motif'])byId(id).removeAttribute('hidden');
outcome();

const slider = byId('range');
const line = document.querySelector('.handle');
function move() {
  const x = slider.valueAsNumber;
  byId('panel').style.setProperty('--pos', x + '%');
  slider.setAttribute('aria-valuetext', 'Poprzednia wersja zajmuje ' + x + ' procent kadru');
  line.hidden = x === 100 || x === 0;
}
byId('old').hidden = slider.hidden = document.querySelector('.guide').hidden = false;
move();
slider.addEventListener('input', move);

const viewer = byId('viewer');
const video = byId('film');
const still = byId('still');
if (typeof viewer.showModal === 'function') {
  document.querySelectorAll('.shot, #open').forEach(item => item.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button > 0) return;
    event.preventDefault();
    const movie = item.id === 'open';
    video.hidden = !movie;
    still.hidden = movie;
    byId('label').textContent = movie ? 'Rozmowa z Idą' : item.textContent.trim();
    byId('opis').textContent = movie ? 'Ida odpowiada na rynku i wraca na swoją trasę z koszem jabłek. Ujęcie z prototypu bez dźwięku, 6,8 s.' : item.querySelector('img').alt;
    if (movie) {
      video.src = item.href;
    } else {
      still.src = item.href;
      still.alt = item.querySelector('img').alt;
    }
    viewer.showModal();
    if (movie) video.play().catch(() => { /* Odtwarzacz ma własne sterowanie. */ });
  }));
  byId('close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (!video.hidden) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  });
}

// Tło to scena z Godota. Nie pobieraj filmu w trybie oszczędzania danych ani po ograniczeniu ruchu.
const panorama=byId('panorama'),toggle=byId('motion');
let automatic=!motionPreference.matches && !navigator.connection?.saveData;
let inView=true;
function movieButton() {
  const running=!panorama.paused;
  const label=running?'Zatrzymaj animację rynku':'Włącz animację rynku';
  toggle.setAttribute('aria-label',label);
  toggle.title=label;
  toggle.classList.toggle('running',running);
}
function playScene() {
  if(!automatic || !inView || document.hidden || viewer.open) {
    panorama.pause();
    return;
  }
  if(!panorama.hasAttribute('src'))panorama.src=panorama.dataset.src;
  panorama.muted=true;
  panorama.play().catch(movieButton);
}
toggle.hidden=false;
toggle.onclick=()=>{automatic=panorama.paused;playScene();};
panorama.addEventListener('playing',()=>{panorama.classList.add('visible');movieButton();});
panorama.addEventListener('pause',()=>{panorama.classList.remove('dissolve');movieButton();});
panorama.addEventListener('error',()=>{toggle.hidden=true;panorama.classList.remove('visible');});
panorama.addEventListener('timeupdate',()=>{
  panorama.classList.toggle('dissolve',panorama.duration-panorama.currentTime<.67 && !panorama.paused);
  if(panorama.duration>0)byId('timebar').style.transform='scaleX('+(panorama.currentTime/panorama.duration)+')';
});
if('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;playScene();},{threshold:.03}).observe(document.querySelector('.hero'));
}
new MutationObserver(playScene).observe(viewer,{attributes:true,attributeFilter:['open']});
motionPreference.addEventListener?.('change',()=>{automatic=!motionPreference.matches && !navigator.connection?.saveData;playScene();});
document.addEventListener('visibilitychange',playScene);
playScene();
const weatherBar=byId('pogoda');
if(weatherBar) {
  const panel=byId('kwisa');
  let pendingView=0;
  weatherBar.hidden=false;
  for(const button of weatherBar.querySelectorAll('button')) {
    button.addEventListener('click',()=>{
      const next=new Image(), request=++pendingView;
      panel.setAttribute('aria-busy','true');
      next.onload=()=>{
        if(request!==pendingView)return;
        panel.src=next.src;
        panel.alt=button.dataset.desc;
        for(const other of weatherBar.querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===button));
        panel.removeAttribute('aria-busy');
      };
      next.onerror=()=>{if(request===pendingView)panel.removeAttribute('aria-busy');};
      next.src='media/'+button.dataset.view+'.webp';
    });
  }
}
