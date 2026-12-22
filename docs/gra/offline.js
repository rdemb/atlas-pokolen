'use strict';
const version='atlas-mirsk-shell-070-7';
const shell=['./','index.html','start.js?v=7','index.js','index.audio.position.worklet.js','index.audio.worklet.js','paczka.json?v=7','mirsk.webmanifest','atlas192.png','atlas512.png','../media/targ.webp','../media/noto-serif.ttf'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(shell);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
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
