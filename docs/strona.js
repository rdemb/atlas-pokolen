'use strict';
const byId = id => document.getElementById(id);
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const goods=[...document.querySelectorAll('[data-good]')];
const seals=[...document.querySelectorAll('[data-seal]')];
const letters=[
  'Bochenek jest jeszcze ciepły. Piekarka chciałaby wiedzieć, czy w Gryfowie też jedzą piętkę po drodze.',
  'Pod światło na obrusie widać liście. W co drugim brakuje ząbków. Frieda mówi, że tak właśnie miało być.',
  'Woźnica dwa razy poprawia sznurek. „Wierz mi, choć raz spróbuj zbierać len z bruku, to też tak będziesz wiązać”.'
];
function select(items,button) {
  items.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
}
function prepareParcel(){
  const item=goods.findIndex(b=>b.getAttribute('aria-pressed')==='true');
  const mark=seals.findIndex(b=>b.getAttribute('aria-pressed')==='true');
  byId('parcel').textContent=goods[item].textContent+'  ·  '+seals[mark].title;
  byId('slad').textContent=letters[item];
  byId('send').href='gra/?paczka='+(3*mark+item);
  if(!motionPreference.matches && byId('manifest').animate) {
    byId('manifest').animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
  }
}
for(const group of [goods,seals])for(const button of group)button.onclick=()=>{select(group,button);prepareParcel();};
document.querySelector('.waybill').hidden=false;
prepareParcel();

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
  document.querySelectorAll('.shot, [data-movie]').forEach(item => item.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button > 0) return;
    event.preventDefault();
    const movie = !!item.dataset.movie;
    const prologue = item.dataset.movie === 'prolog';
    byId('dalszy-ciag').hidden = !prologue;
    video.hidden = !movie;
    still.hidden = movie;
    byId('label').textContent = prologue ? 'Od pocztówki do gry' : movie ? 'Rozmowa z Idą' : item.textContent.trim();
    byId('opis').textContent = prologue ? 'Kamera zagląda na rynek i przed dworzec. Nad Kwisą jesień przechodzi w zimę. Po 25 latach wracamy do Anny. W filmie są ujęcia z gry, muzyka i napisy.' : movie ? 'Ida odpowiada na rynku i wraca na swoją trasę z koszem jabłek. Ujęcie z prototypu bez dźwięku, 6,8 s.' : item.querySelector('img').alt;
    if (movie) {
      video.poster = prologue ? 'media/mirsk87/mirsk.webp' : 'media/mijanie.webp';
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
let inView=!location.hash || location.hash==='#poczatek';
let scene=0;
const views=[
  ['ratusz','Rynek w Mirsku','Kramy na rynku i wieża ratusza w Mirsku.'],
  ['aleja81','Aleja nad Kwisą','Jesienna droga wzdłuż Kwisy, z drewnianą barierą nad wodą.'],
  ['mirsk87/zachod-b','Przy kamienicach','Zachodnia strona rynku. Za drzewem widać schodkowy szczyt kamienicy.'],
  ['mirsk87/mirsk','U stóp Gór Izerskich','Widok ponad dachami Mirska w stronę gór.']
];
function changeScene(step) {
  scene=(scene+step+views.length)%views.length;
  const [file,name,description]=views[scene];
  const photo=byId('panorama-photo');
  photo.src='media/'+file+'.webp';
  photo.alt=description;
  byId('landmark').textContent=name;
  byId('counter').textContent='0'+(scene+1)+' / 0'+views.length;
  toggle.hidden=scene!==0;
  byId('timebar').hidden=scene!==0;
  panorama.classList.toggle('visible',scene===0 && !panorama.paused);
  playScene();
}
byId('scenes').hidden=false;
byId('prev').onclick=()=>changeScene(-1);
byId('next').onclick=()=>changeScene(1);
function movieButton() {
  const running=!panorama.paused;
  const label=running?'Zatrzymaj animację rynku':'Włącz animację rynku';
  toggle.setAttribute('aria-label',label);
  toggle.title=label;
  toggle.classList.toggle('running',running);
}
function playScene() {
  if(scene!==0 || !automatic || !inView || document.hidden || viewer.open || document.body.classList.contains('opening')) {
    panorama.pause();
    return;
  }
  if(!panorama.hasAttribute('src'))panorama.src=panorama.dataset.src;
  panorama.muted=true;
  panorama.play().catch(movieButton);
}
toggle.hidden=false;
movieButton();
toggle.onclick=()=>{automatic=panorama.paused;playScene();};
panorama.addEventListener('playing',()=>{panorama.classList.toggle('visible',scene===0);movieButton();});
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
document.addEventListener('atlas-motion', playScene);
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

// Przyjmujemy wyłącznie lokalny zapis spaceru. Kopia nie zawiera danych kampanii.
const walkBackup=byId('kopia');
if(walkBackup) {
  // W beta.6 do 36 celów w Mirsku i dwóch za miastem dołączyła Krobica.
  const places=39, weatherModes=8;
  const profile=byId('miejsce'), status=byId('zapisInfo'), save=byId('pobierz'), load=byId('wczytaj'), file=byId('plik');
  const keys=i=>[0,1].map(n=>'atlas-pokolen.mirsk.spacer.'+i+'.'+n);
  const number=(x,low,high)=>Number.isFinite(x)&&x>=low&&x<=high;
  const integer=(x,low,high)=>Number.isInteger(x)&&number(x,low,high);
  function checked(raw) {
    if(!raw||raw.length>12288)return null;
    let r;
    try{r=JSON.parse(raw);}catch{return null;}
    if(!r||r.format!=='mirsk-spacer-1'||!integer(r.rev,1,999999999)||!integer(r.slot,1,4))return null;
    if(!number(r.x,-2900,3030)||!number(r.z,-2420,3850)||!number(r.pitch,-1.35,1.35)||!number(r.yaw,-2*Math.PI,2*Math.PI))return null;
    // Granice spaceru solo i pola zapisu muszą odpowiadać wersji gry.
    if(r.z>3250&&!number(r.x,-2100,-1550))return null;
    const {krobica=0,stamina=1,meal=0}=r;
    if(!integer(krobica,0,5)||!number(stamina,0,1)||!integer(meal,0,2))return null;
    if(!integer(r.sky,0,weatherModes-1)||![r.cloth,r.wet,r.frost].every(v=>number(v,0,1)))return null;
    if(!integer(r.chosen,0,places-1)||typeof r.story!=='boolean'||!number(r.distance,0,1e10))return null;
    if(!Array.isArray(r.seen)||r.seen.length>places||r.seen.some(v=>!integer(v,0,places-1))||new Set(r.seen).size!==r.seen.length)return null;
    if(!Array.isArray(r.answers)||r.answers.length>4||r.answers.some(v=>!integer(v,0,1)))return null;
    if(r.answers.length<4&&meal!==0)return null;
    if(r.delivered!==(r.answers.length===4?r.cloth:-1))return null;
    const {water=0,tree=0,book=0,cart=0,flow=0,omnibus=0,omnibus_mark=0}=r;
    if(!integer(omnibus,0,5)||!integer(omnibus_mark,0,5))return null;
    if(!integer(water,0,5)||!integer(tree,0,8)||!integer(book,0,6))return null;
    if((book>0&&water<4)||!integer(cart,0,4)||!number(flow,0,1))return null;
    const {format,slot,rev,x,z,yaw,pitch,seen,story,chosen,answers,distance,delivered,sky,cloth,wet,frost}=r;
    return {format,slot,rev,x,z,yaw,pitch,seen,story,chosen,answers,distance,delivered,sky,cloth,wet,frost,water,tree,book,cart,flow,omnibus,omnibus_mark,krobica,stamina,meal};
  }
  function showSlot() {
    save.disabled=load.disabled=true;
    try{
      const slot=Number(profile.value);
      const raw=keys(slot).map(k=>localStorage.getItem(k));
      const data=raw.map(checked).filter(v=>v?.slot===slot).sort((a,b)=>b.rev-a.rev)[0];
      save.disabled=!data;
      load.disabled=raw.some(v=>v!==null);
      status.textContent=data?'Odwiedzone miejsca '+data.seen.length+'/'+places+' · Rozmowy '+data.answers.length+'/4':
        load.disabled?'Nie można odczytać tego zapisu. Zachowano oryginał.':'Puste miejsce. Możesz tu wczytać kopię spaceru.';
      return data;
    }catch{status.textContent='Przeglądarka zablokowała dostęp do lokalnych zapisów.';}
  }
  walkBackup.hidden=false;
  walkBackup.addEventListener('toggle',()=>{if(walkBackup.open)showSlot();});
  profile.onchange=showSlot;
  window.addEventListener('storage',()=>{if(walkBackup.open)showSlot();});
  save.onclick=()=>{
    const r=showSlot();
    if(!r)return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:'application/json'}));
    link.download='Mirsk-spacer-'+r.slot+'.json';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  let target=0;
  load.onclick=()=>{showSlot();if(!load.disabled){target=Number(profile.value);file.value='';file.click();}};
  file.onchange=async()=>{
    const input=file.files?.[0],slot=target;
    if(!input)return;
    try {
      const r=input.size<=12288?checked(await input.text()):null;
      if(!r){status.textContent='Nieprawidłowa kopia spaceru. Niczego nie zmieniono.';return;}
      if(slot!==Number(profile.value)||!integer(slot,1,4)){showSlot();return;}
      const locations=keys(slot);
      if(locations.some(k=>localStorage.getItem(k)!==null)){showSlot();return;}
      r.slot=slot;r.rev=1;
      localStorage.setItem(locations[0],JSON.stringify(r));
      if(showSlot())status.textContent='Wczytano spacer na miejsce '+slot+'. Wybierz ten numer w menu gry.';
    }catch{showSlot();status.textContent='Nie udało się wczytać kopii. Sprawdź plik i wolne miejsce.';}
  };
}

const portraits={
  "anna": [
    "Anna · tkaczka",
    "Słyszysz gwizd? Zdążysz, nim orkiestra złoży nuty.",
    "Anna w brązowym kapeluszu, na rynku w Mirsku."
  ],
  "anna1909": [
    "Anna · tkaczka",
    "Wypłowiały brzeg? Zagnij go do środka. Tak uczyła mnie matka.",
    "Anna po 25 latach. Za jej plecami widać fontannę."
  ],
  "robert": [
    "Robert · kupiec",
    "Tu przyjmę paczkę. Potwierdzenie bierz ze składu.",
    "Kupiec Robert w ciemnym surducie i jasnej koszuli."
  ],
  "hedwig": [
    "Hedwig · sadowniczka",
    "Mama kładła mi pod głowę worek jabłek. Do dziś tak pachnie mi sen.",
    "Hedwig w czerwonym stroju na rynku."
  ]
};
const people=[...document.querySelectorAll('[data-person]')];
for(const button of people)button.addEventListener('click',()=>{
  const key=button.dataset.person;
  const [name,quote,alt]=portraits[key];
  select(people,button);
  byId('portrait').src='media/mirsk87/'+key+'.webp';
  byId('portrait').alt=alt;
  byId('sitter').textContent=name;
  byId('memory').textContent='„'+quote+'”';
});
