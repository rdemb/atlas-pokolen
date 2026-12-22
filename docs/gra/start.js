'use strict';
const el = id => document.getElementById(id);
el('again').onclick = () => location.reload();
el('anyway').onclick = () => { el('rotate').hidden = true; el('canvas').focus(); };
const sha = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  n => n.toString(16).padStart(2,'0')).join('');

async function fetchPart(cache,[name,size,hash]) {
  const path = new URL(name, location.href);
  if (!/^mirsk-[0-9a-f]{20}\.bin$/.test(name)) throw Error('Błąd spisu plików.');
  for(let attempt=0;attempt<3;attempt++) {
    try {
      const hit = !attempt && cache && await cache.match(path).catch(()=>null);
      const response = hit || await fetch(path,{cache:attempt?'reload':'default',signal:AbortSignal.timeout(90000)});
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
  if(Engine.getMissingFeatures({threads:false}).length)
    throw Error('Gra wymaga WebGL 2 i bezpiecznego połączenia HTTPS. Włącz przyspieszenie graficzne i zaktualizuj przeglądarkę.');
  if ('serviceWorker' in navigator) {
    const install=navigator.serviceWorker.register('./offline.js').then(()=>navigator.serviceWorker.ready).catch(()=>null);
    await Promise.race([install,new Promise(resolve=>setTimeout(resolve,2400))]);
  }
  const manifest=await (await fetch('paczka.json',{cache:'no-cache'})).json();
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
    onExit(){location.replace('../');}
  });
  const [,pack]=await Promise.all([engine.init('index'),unpack(manifest,n=>{city+=n;show();})]);
  el('bar').value=100;
  el('info').textContent='Otwieram rynek i przygotowuję światło…';
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  await engine.preloadFile(pack,'index.pck');
  await engine.start({args:['--main-pack','index.pck']});
  el('load').hidden=true;
  document.body.classList.add('ready');
  el('canvas').focus();
}
launch().catch(error=>{
  el('info').textContent=error instanceof Error && !/^(?:Failed|Network|Load|Out of|WebAssembly)/.test(error.message)
    ? error.message : 'Nie udało się otworzyć miasta. Sprawdź sieć i wolną pamięć urządzenia.';
  el('help').textContent='Pierwsze wejście wymaga pobrania około 208 MB. Zamknij zbędne karty lub spróbuj w innej przeglądarce z WebGL 2.';
  el('again').hidden=false;
  el('bar').hidden=true;
});
