'use strict';
// Nowa publikacja wymaga zmiany BUILD, RELEASE, PACK i ewentualnie ENGINE.
// Nie przejmujemy aktywnej rozgrywki. Domyślne oczekiwanie SW chroni stare karty.
const BUILD=19, RELEASE='0.9.0-beta.6';
const ENGINE='fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0';
const PACK='2074d72d529e175fa7f6145bc517c265d2d59635e1836bd0c6636e84a59d9fea';
const root=self.registration.scope, url=p=>new URL(p,root).href;
const shellName='atlas-mirsk-shell-'+RELEASE+'-'+BUILD+'-pwa-'+PACK.slice(0,12);
const partName='atlas-mirsk-pck-v1', engineName='atlas-mirsk-wasm-v1';
const packPath='paczka.json?v='+BUILD;
const wasmKey=url('index.wasm?sha='+ENGINE);
const shell=['index.html','instalacja.html','start.js?v='+BUILD,'aplikacja.js?v='+BUILD,
 'index.js','index.audio.position.worklet.js','index.audio.worklet.js',packPath,
 'mirsk.webmanifest','atlas192.png','atlas512.png','../media/targ.webp','../media/noto-serif.ttf'];
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
 b=>b.toString(16).padStart(2,'0')).join('');

async function manifest(cache){
 const entry=await cache.match(url(packPath));
 if(!entry)throw Error('Brak spisu gry.');
 const m=await entry.json();
 if(m.sha256!==PACK||!Number.isSafeInteger(m.wasm)||m.wasm<1||!Array.isArray(m.parts)||
   !m.parts.length||m.parts.some(([name,n,hash])=>!Number.isSafeInteger(n)||n<1||
   !/^[0-9a-f]{64}$/.test(hash)||name!=='mirsk-'+hash.slice(0,20)+'.bin')||
   m.parts.reduce((n,p)=>n+p[1],0)!==m.total)throw Error('Niespójne wydanie gry.');
 return m;
}
async function verified(r,size,hash){
 if(!r||!r.ok)return null;
 const bytes=await r.arrayBuffer();
 return bytes.byteLength===size&&await digest(bytes)===hash?bytes:null;
}
async function download(path){
 const r=await fetch(url(path),{cache:'no-store',signal:AbortSignal.timeout?.(120000)});
 if(!r.ok||r.redirected)throw Error('Nie udało się pobrać danych wydania.');
 return r;
}
let fetchingWasm;
async function saveEngine(size){
 const storage=await caches.open(engineName);
 const cached=await storage.match(wasmKey);
 if(await verified(cached,size,ENGINE))return;
 for(const name of await caches.keys()){
  if(!name.startsWith('atlas-mirsk-shell-'))continue;
  const old=await (await caches.open(name)).match(url('index.wasm'));
  const bytes=await verified(old,size,ENGINE);
  if(bytes){await storage.put(wasmKey,new Response(bytes,{headers:{'Content-Type':'application/wasm'}}));return;}
 }
 const bytes=await verified(await download('index.wasm'),size,ENGINE);
 if(!bytes)throw Error('Niepoprawny silnik gry.');
 await storage.put(wasmKey,new Response(bytes,{headers:{'Content-Type':'application/wasm'}}));
}
function engine(size){
 if(!fetchingWasm)fetchingWasm=saveEngine(size).finally(()=>{fetchingWasm=null;});
 return fetchingWasm;
}
async function broadcast(data){
 for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
  if(client.url.startsWith(root))client.postMessage({...data,release:RELEASE,build:BUILD});
 }
}
async function complete(m){
 const cache=await caches.open(partName);
 if(!await (await caches.open(engineName)).match(wasmKey))return false;
 const stored=new Set((await cache.keys()).map(k=>k.url));
 return m.parts.every(([name])=>stored.has(url(name)));
}
let pending;
async function prepare(m){
 if(!pending)pending=(async()=>{
  const cache=await caches.open(partName);
  let done=0;
  const progress=()=>broadcast({kind:'progress',done,total:m.total+m.wasm});
  await progress();
  await engine(m.wasm);
  done+=m.wasm;
  await progress();
  // Sekwencyjnie, aby nie trzymać kilku fragmentów w RAM telefonu.
  for(const [name,size,hash] of m.parts){
   const key=url(name);
   if(!await verified(await cache.match(key),size,hash)){
    const bytes=await verified(await download(name),size,hash);
    if(!bytes)throw Error('Weryfikacja SHA-256 fragmentu nie powiodła się.');
    await cache.put(key,new Response(bytes));
   }
   done+=size;
   await progress();
  }
  if(!await complete(m))throw Error('Pamięć urządzenia jest niedostępna.');
 })().finally(()=>{pending=null;});
 return pending;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const staging=await caches.open(shellName);
 try{
  await Promise.all(shell.map(async name=>staging.put(url(name),await download(name))));
  const m=await manifest(staging);
  const old=(await caches.keys()).some(n=>n!==shellName&&n.startsWith('atlas-mirsk-shell-'));
  // Migracja zachowuje działającą instalację do potwierdzenia ostatniego pliku.
  if(self.registration.active||old)await prepare(m);
 }catch(e){
  await broadcast({kind:'failed'});
  throw e;
 }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const m=await manifest(await caches.open(shellName));
 if(await complete(m)){
  const cache=await caches.open(partName);
  const keep=new Set(m.parts.map(p=>url(p[0])));
  for(const k of await caches.keys())if(k.startsWith('atlas-mirsk-shell-')&&k!==shellName)await caches.delete(k);
  for(const req of await cache.keys())if(req.url.startsWith(root)&&!keep.has(req.url))await cache.delete(req);
  const wasm=await caches.open(engineName);
  for(const req of await wasm.keys())if(req.url.startsWith(root)&&req.url!==wasmKey)await wasm.delete(req);
 }
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(!['status','save'].includes(event.data?.kind)||!event.ports[0])return;
 event.waitUntil((async()=>{
  try{
   const m=await manifest(await caches.open(shellName));
   if(event.data.kind==='save')await prepare(m);
   event.ports[0].postMessage({ok:true,saved:await complete(m),total:m.total+m.wasm,release:RELEASE});
  }catch(e){event.ports[0].postMessage({ok:false,quota:e.name==='QuotaExceededError'});}
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('.bin'))return;
 const path=u.origin+u.pathname;
 if(path===url('index.wasm')){
  event.respondWith((async()=>{
   try{
    const cache=await caches.open(engineName);
    const hit=await cache.match(wasmKey);
    if(hit)return hit;
    const m=await manifest(await caches.open(shellName));
    await engine(m.wasm);
    return await cache.match(wasmKey)||fetch(req);
   }catch(e){return fetch(req);}
  })());
  return;
 }
 const key=path===root?url('index.html'):req.mode==='navigate'?path:req.url;
 if(!shell.some(p=>url(p)===key))return;
 event.respondWith(caches.open(shellName).then(c=>c.match(key)).then(hit=>hit||fetch(req)));
});
