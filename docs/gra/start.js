'use strict';
const el = id => document.getElementById(id);
el('again').onclick = () => location.reload();

const sha = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  n => n.toString(16).padStart(2,'0')).join('');

async function fetchPart(cache,[name,size,hash]) {
  const path = new URL(name, location.href);
  if (!/^mirsk-[0-9a-f]{20}\.bin$/.test(name)) throw Error('Błąd spisu plików.');
  for(let attempt=0;attempt<3;attempt++) {
    try {
      const hit = !attempt && cache && await cache.match(path).catch(()=>null);
      const response = hit || await fetch(path,{cache:attempt?'reload':'default',signal:AbortSignal.timeout?.(90000)});
      if(!response.ok) throw Error('HTTP '+response.status);
      const data = await response.arrayBuffer();
      if(data.byteLength!==size || await sha(data)!==hash) throw Error('Uszkodzony fragment.');
      if(cache&&!hit) await cache.put(path,new Response(data)).catch(()=>{});
      return new Uint8Array(data);
    } catch(e) {
      if(attempt===2) throw Error('Nie udało się pobrać części miasta. Sprawdź połączenie i spróbuj ponownie.');
      await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));
    }
  }
}

async function unpack(manifest,report) {
  const cache = window.caches && await caches.open('atlas-mirsk-pck-v1').catch(()=>null);
  const buffer = new Uint8Array(manifest.total);
  let index=0,offset=0;
  async function next() {
    while(index<manifest.parts.length) {
      const part=manifest.parts[index++],start=offset;
      offset+=part[1];
      const bytes=await fetchPart(cache,part);
      buffer.set(bytes,start);
      report(bytes.length);
    }
  }
  await Promise.all([next(),next(),next()]);
  if(offset!==buffer.length) throw Error('Niezgodny rozmiar danych.');
  return buffer;
}

async function launch() {
  if(typeof Engine==='undefined') throw Error('Nie udało się wczytać silnika. Sprawdź połączenie.');
  if(!window.isSecureContext) throw Error('Otwórz stronę gry przez HTTPS.');
  if(!Engine.isWebGLAvailable(2)) throw Error('Ta przeglądarka nie udostępnia WebGL 2.');
  if(Engine.getMissingFeatures({threads:false}).length) throw Error('Zaktualizuj przeglądarkę, aby pobrać grę.');
  // Aktualizacja oczekująca na zamknięcie kart nie zatrzymuje bieżącej sesji.
  if(window.mirskPWA)await Promise.race([window.mirskPWA,new Promise(resolve=>setTimeout(resolve,2400))]);
  const manifest=await (await fetch('paczka.json?v=19',{cache:'no-cache'})).json();
  let city=0,wasm=0;
  function show() {
    const pct=Math.min(99,Math.floor(100*(city+wasm)/(manifest.total+manifest.wasm)));
    el('bar').value=pct;
    el('info').textContent='Wczytuję miasto · '+pct+'%';
  }
  const engine=new Engine({
    executable:'index',canvas:el('canvas'),canvasResizePolicy:2,focusCanvas:true,
    fileSizes:{'index.wasm':manifest.wasm},ensureCrossOriginIsolationHeaders:false,
    onProgress(n){wasm=Math.max(wasm,Math.min(n,manifest.wasm));show();},
    onExit(){location.replace(matchMedia('(display-mode: standalone)').matches||navigator.standalone?'instalacja.html':'../');}
  });
  let [,pack]=await Promise.all([engine.init('index'),unpack(manifest,n=>{city+=n;show();})]);
  el('bar').value=100;
  el('info').textContent='Przygotowuję ulice i oświetlenie…';
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  // Pass the binary buffer directly. preloadFile also looks up fileSizes[file],
  // which coerces a large Uint8Array into a string and exceeds V8 limits.
  engine.copyToFS('index.pck',pack.buffer);
  pack=null;
  await engine.start({args:['--main-pack','index.pck']});
  el('load').hidden=true;
  document.body.classList.add('ready');
  el('canvas').focus();
  window.mirskFinish?.().catch(()=>{});
}
launch().catch(error=>{
  console.error(error);
  el('info').textContent=error instanceof Error && !/^(?:Failed|Network|Load|Out of|WebAssembly)/.test(error.message)
    ? error.message : 'Nie udało się otworzyć miasta. Sprawdź sieć i wolną pamięć urządzenia.';
  el('help').textContent='Pierwsze wejście wymaga pobrania około 252 MB. Zamknij zbędne karty lub spróbuj w innej przeglądarce z WebGL 2.';
  if(!navigator.onLine) {
    el('info').textContent='W tym urządzeniu brakuje części gry do uruchomienia offline.';
    el('help').textContent='Połącz się z siecią i otwórz grę ponownie pod tym samym adresem. Zachowaj dane witryny, żeby nie stracić postępów.';
  }
  if(error?.message?.includes('WebGL 2')) {
    el('help').textContent='Otwórz grę bezpośrednio w aktualnym Chrome, Edge, Firefox lub Safari. Włącz przyspieszenie grafiki w ustawieniach przeglądarki i uruchom ją ponownie. Nie musisz pobierać gry, żeby sprawdzić serwer.';
  }
  el('load').classList.add('error');
  el('network').hidden=false;
  el('again').hidden=false;
  el('bar').hidden=true;
});

// Rzeczywista odpowiedź protokołu, bez konta, awatara i publikowania czatu.
el('diagnose').onclick=()=>{
  const button=el('diagnose'),status=el('status');
  button.disabled=true;
  status.textContent='Łączę z serwerem Mirska…';
  let ws,ended=false;
  const timer=setTimeout(()=>finish('Serwer nie odpowiedział w ciągu 10 sekund.'),10000);
  function finish(msg) {
    if(ended) return;
    ended=true;
    clearTimeout(timer);
    status.textContent=msg;
    button.disabled=false;
    ws?.close();
  }
  try {
    ws=new WebSocket(['127.0.0.1','localhost'].includes(location.hostname)?'ws://127.0.0.1:28480/mirsk':'wss://atlas-pokolen.212-227-86-22.sslip.io/mirsk');
    ws.onmessage=e=>{
      try {
        const [type,,limit]=JSON.parse(e.data);
        if(type==='hello'&&Number.isInteger(limit)) finish('Połączenie działa. Serwer przyjął gościa testowego i zwolnił miejsce. Limit testowy wynosi '+limit+'.');
        if(type==='full') finish('Połączenie działa. Wszystkie miejsca są zajęte.');
      } catch { finish('Nieznana odpowiedź serwera.'); }
    };
    ws.onclose=ws.onerror=()=>finish('Nie udało się połączyć. Sprawdź dostęp do internetu i spróbuj ponownie.');
  } catch { finish('Ta przeglądarka nie obsługuje połączenia z rynkiem.'); }
};
