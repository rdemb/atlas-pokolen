'use strict';
(() => {
 const BUILD=17, RELEASE='0.8.9-rc1';
 const by=id=>document.getElementById(id);
 const setup=!!by('download');
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const format=n=>(n/1e6).toLocaleString('pl-PL',{maximumFractionDigits:1})+' MB';
 const state=msg=>{if(setup)by('state').textContent=msg;};
 let promptEvent,reg,saving=false,timer,checking=false,last=0;
 function news(msg){
  if(setup){by('update').textContent=msg;return;}
  if(!by('news'))return;
  by('news').hidden=false;
  by('newsText').textContent=msg;
  clearTimeout(timer);
  timer=setTimeout(()=>by('news').hidden=true,10500);
 }
 function showRelease(){
  const key='atlas-pokolen.mirsk.nowosci';
  try{if(localStorage.getItem(key)===RELEASE)return;}catch{}
  news('Co nowego w '+RELEASE+'? W kampanii otwórz kartę postaci klawiszem I. Sprawdź swój ekwipunek i umiejętności. Podczas spaceru zajrzyj nad Kwisę o zmierzchu.');
  try{localStorage.setItem(key,RELEASE);}catch{}
 }
 if(setup){
  if(ios)by('guide').textContent='W Safari stuknij Udostępnij → Do ekranu początkowego → Dodaj. Otwórz ikonę z dostępem do sieci, aby gra zapisała się w pamięci aplikacji.';
  function installed(){
   by('install').hidden=true;
   by('guide').textContent='Ikona jest gotowa. Przy pierwszym uruchomieniu gry pozostaw włączony internet.';
  }
  if(standalone)installed();
  window.addEventListener('appinstalled',installed);
  window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault();
   promptEvent=event;
   if(!standalone)by('install').hidden=false;
  });
  by('install').onclick=async()=>{
   if(!promptEvent)return;
   const evt=promptEvent;
   promptEvent=null;
   by('install').hidden=true;
   try{await evt.prompt();await evt.userChoice;}catch{by('guide').textContent='Skorzystaj z menu instalacji w przeglądarce.';}
  };
  by('download').onclick=()=>save(true);
  by('check').onclick=()=>check(true);
 }else{
  showRelease();
  function dismiss(){
   if(document.body.classList.contains('ready')&&by('news'))by('news').hidden=true;
  }
  window.addEventListener('keydown',dismiss);
  window.addEventListener('pointerdown',dismiss);
 }

 function request(kind){
  return new Promise((resolve,reject)=>{
   if(!reg?.active)return reject(Error('worker'));
   const channel=new MessageChannel();
   const timeout=setTimeout(()=>{channel.port1.close();reject(Error('timeout'));},kind==='save'?1800000:7500);
   channel.port1.onmessage=({data})=>{clearTimeout(timeout);channel.port1.close();resolve(data);};
   reg.active.postMessage({kind},[channel.port2]);
  });
 }
 function pendingUpdate(){
  news('Nowe wydanie jest gotowe. Zamknij wszystkie okna gry, także instalator. Otwórz ponownie, aby zagrać w nową wersję.');
  if(setup){by('download').disabled=true;by('progress').hidden=true;state('Aktualizacja pobrana.');}
 }
 function observe(worker){
  if(!worker||!reg.active)return;
  if(setup)news('Pobieram zmiany. Poprzednia wersja pozostaje dostępna.');
  worker.addEventListener('statechange',()=>{
   if(worker.state==='installed')pendingUpdate();
   if(worker.state==='redundant'&&!reg.waiting)news('Aktualizacja nie została ukończona. Sprawdź połączenie i wolne miejsce.');
  });
 }
 async function check(manual=false){
  if(!reg||checking)return;
  if(reg.waiting){pendingUpdate();return;}
  if(reg.installing)return;
  if(!navigator.onLine){if(manual)news('Brak sieci. Spróbuj po połączeniu.');return;}
  checking=true;
  last=Date.now();
  if(manual){by('check').disabled=true;news('Sprawdzam dostępność nowszej wersji…');}
  try{
   await reg.update();
   if(reg.waiting)pendingUpdate();
   else if(manual&&!reg.installing)news('Masz najnowszą wersję · '+RELEASE+'. Kolejną pobierzemy automatycznie po wejściu online.');
  }catch{if(manual)news('Nie udało się sprawdzić aktualizacji. Spróbuj ponownie później.');}
  finally{checking=false;if(manual)by('check').disabled=false;}
 }
 async function save(manual=false){
  if(saving||!reg?.active||reg.waiting)return;
  saving=true;
  if(setup){
   by('download').disabled=true;
   if(manual){by('progress').hidden=false;by('progress').value=0;state('Sprawdzam pliki gry…');}
  }
  try{
   if(manual&&setup)navigator.storage?.persist?.().catch(()=>{});
   const info=await request(manual?'save':'status');
   if(!info.ok)throw Error(info.quota?'quota':'save');
   if(setup){
    by('size').textContent=format(info.total);
    by('download').textContent=info.saved?'Sprawdź pliki':'Pobierz grę';
    state(info.saved?'Gra '+info.release+' zapisana. Możesz grać offline.':'Gra wymaga pobrania. Pliki zapiszą się na tym urządzeniu.');
   }
   return info.saved;
  }catch(e){
   state(e.message==='quota'?'Brakuje miejsca. Zwolnij pamięć poza grą i spróbuj ponownie.':'Nie ukończono sprawdzania plików. Sprawdź sieć i wolną pamięć, a następnie ponów próbę.');
  }finally{
   saving=false;
   if(setup){by('download').disabled=!!reg.waiting;by('progress').hidden=true;}
  }
 }
 async function start(){
  if(!window.isSecureContext||!('serviceWorker' in navigator)){
   state('Do pobrania gry użyj HTTPS oraz przeglądarki obsługującej aplikacje internetowe.');
   if(setup)by('check').disabled=true;
   return;
  }
  navigator.serviceWorker.addEventListener('message',({data})=>{
   if(!data)return;
   if(data.kind==='progress'&&setup){
    by('progress').hidden=false;
    by('progress').value=data.done/data.total;
    state('Sprawdzono '+format(data.done)+' z '+format(data.total)+'.');
   }
   if(data.kind==='failed'&&setup){by('progress').hidden=true;news('Nie udało się pobrać zmian. Poprzednia wersja pozostaje dostępna.');}
  });
  try{
   reg=await navigator.serviceWorker.register('./offline.js',{updateViaCache:'none'});
   reg.addEventListener('updatefound',()=>observe(reg.installing));
   observe(reg.installing);
   if(reg.waiting)pendingUpdate();
   if(!reg.active){
    const worker=reg.installing;
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{
     worker?.addEventListener('statechange',()=>{if(worker.state==='redundant')reject(Error('install'));});
     setTimeout(()=>reject(Error('timeout')),60000);
    })]);
   }
   if(setup&&!reg.waiting&&!reg.installing)await save();
   last=Date.now();
   window.addEventListener('online',()=>check());
   document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>3600000)check();});
   setInterval(()=>{if(!document.hidden)check();},3600000);
   return reg;
  }catch{
   state('Pobranie gry jest niedostępne. Odśwież stronę po połączeniu z internetem.');
   if(setup)by('check').onclick=()=>location.reload();
  }
 }
 window.mirskPWA=start();
 // Gdy silnik ruszył przed aktywacją pierwszego workera, uzupełnij brakujące pliki.
 window.mirskFinish=async()=>{
  await window.mirskPWA;
  if(!reg?.active||reg.installing||reg.waiting||!navigator.onLine)return;
  if(await save()===false)await save(true);
 };
})();
