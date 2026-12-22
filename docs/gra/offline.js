'use strict';
const version='atlas-mirsk-shell-084-12';
const shell=['./','index.html','start.js?v=12','index.js','index.audio.position.worklet.js','index.audio.worklet.js','paczka.json?v=12','mirsk.webmanifest','atlas192.png','atlas512.png','../media/targ.webp','../media/noto-serif.ttf'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(shell);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Zachowaj poprzednio pobrany silnik przy aktualizacji samej zawartości gry.
  const engine=new Request(new URL('index.wasm',self.registration.scope));
  const next=await caches.open(version);
  const old=await caches.open('atlas-mirsk-shell-083-11');
  const wasm=await old.match(engine);
  if(wasm && !await next.match(engine))await next.put(engine,wasm).catch(()=>{});
  await self.clients.claim();
  for(const key of await caches.keys()) if(key.startsWith('atlas-mirsk-shell-')&&key!==version) await caches.delete(key);
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('.bin'))return;
  const engine=u.pathname.endsWith('/index.wasm');
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const cached=await cache.match(r,{ignoreSearch:r.mode==='navigate'});
    if(cached)return cached;
    const response=await fetch(r);
    if(engine&&response.ok)await cache.put(r,response.clone()).catch(()=>{});
    return response;
  })());
});
