'use strict';
(() => {
  const get = id => document.getElementById(id);
  const links = [...document.querySelectorAll('#chapters a')];
  const panels = links.map(a => get(a.hash.slice(1)));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bar = get('chapters');
  const viewer = get('viewer');
  const group = bar.firstElementChild;
  group.setAttribute('role','tablist');
  group.setAttribute('aria-label','Atlas Pokoleń');
  links.forEach((a,i) => {
    a.setAttribute('role','tab');
    a.setAttribute('aria-controls',panels[i].id);
    panels[i].setAttribute('role','tabpanel');
    panels[i].tabIndex = 0;
  });
  const locate = hash => get(hash.slice(1))?.closest('.chapter');
  function choose(hash, scroll, focus = false) {
    const next = locate(hash) || panels[0];
    const index = panels.indexOf(next);
    panels.forEach((p,i) => {
      p.hidden = i !== index;
      links[i].tabIndex = i === index ? 0 : -1;
      links[i].setAttribute('aria-selected',String(i === index));
    });
    if (focus) links[index].focus({preventScroll:true});
    if (scroll) {
      const target = get(hash.slice(1));
      const spot = target === next ? next : target;
      spot?.scrollIntoView({block:'start',behavior:reduced.matches ? 'instant' : 'smooth'});
    }
  }
  function navigate(hash, fromBar) {
    if (viewer.open) viewer.close();
    if (location.hash !== hash) history.pushState(null,'',hash);
    choose(hash,true,fromBar);
    if (!fromBar) locate(hash)?.focus({preventScroll:true});
  }
  document.addEventListener('click',e => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (!locate(anchor.hash)) return;
    e.preventDefault();
    navigate(anchor.hash,bar.contains(anchor));
  });
  group.addEventListener('keydown',e => {
    const i = links.indexOf(e.target);
    if (i<0) return;
    const offsets = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:links.length-1,' ':i};
    if (!Object.hasOwn(offsets,e.key)) return;
    e.preventDefault();
    const next = (offsets[e.key]+links.length)%links.length;
    navigate(links[next].hash,true);
  });
  choose(location.hash,false);
  function restore() {
    choose(location.hash,!!locate(location.hash));
    if (!location.hash || location.hash==='#poczatek') window.scrollTo({top:0,behavior:'instant'});
  }
  window.addEventListener('hashchange',restore);
  if (locate(location.hash)) requestAnimationFrame(restore);

  const cover = get('otwarcie'), film = get('lot'), replay = get('replay'), skip = get('omin'), sound = get('sound');
  const rest = [...document.querySelectorAll('body > header,body > main,body > footer,body > .skip')];
  const sessionKey = 'atlas-mirsk-czolowka-87';
  let played = false;
  try {played = sessionStorage.getItem(sessionKey)==='1';} catch {}
  let safety, deadline, manual = false, hiding, tick;
  const notify = () => document.dispatchEvent(new Event('atlas-motion'));
  const isOpen = () => document.body.classList.contains('opening');
  function close(fast = false) {
    if (!isOpen()) return;
    clearTimeout(safety);
    clearTimeout(deadline);
    cancelAnimationFrame(tick);
    document.body.classList.remove('opening');
    film.pause();
    film.muted = true;
    cover.classList.add('closed');
    cover.inert = true;
    rest.forEach(el => {el.inert = false;});
    if (manual) replay.focus({preventScroll:true});
    if (fast || reduced.matches) cover.hidden = true;
    else hiding = setTimeout(()=> {cover.hidden=true;},950);
    try {sessionStorage.setItem(sessionKey,'1');} catch {}
    notify();
  }
  function show(explicit) {
    if (isOpen()) return;
    manual = explicit;
    clearTimeout(hiding);
    film.muted = true;
    sound.textContent = 'Włącz dźwięk';
    sound.setAttribute('aria-pressed','false');
    rest.forEach(el => {el.inert = true;});
    document.body.classList.add('opening');
    cover.hidden = false;
    cover.inert = false;
    cover.classList.remove('closed','moving');
    cover.style.setProperty('--time','0');
    notify();
    if (!film.hasAttribute('src')) film.src = window.innerWidth / window.innerHeight < 0.88 ? 'media/mirsk87/otwarcie-pion.mp4' : 'media/mirsk87/otwarcie.mp4';
    else film.currentTime = 0;
    safety = setTimeout(()=>close(true),3500);
    deadline = setTimeout(()=>close(),10500);
    if (explicit) skip.focus({preventScroll:true});
    film.play().catch(()=>close(true));
  }
  film.addEventListener('playing', () => {
    if (!isOpen()) return;
    clearTimeout(safety);
    cover.classList.add('moving');
    cancelAnimationFrame(tick);
    function progress() {
      if (!isOpen()) return;
      if (film.duration) cover.style.setProperty('--time',String(film.currentTime/film.duration));
      tick = requestAnimationFrame(progress);
    }
    progress();
  });
  film.addEventListener('ended',()=>close());
  film.addEventListener('error',()=>close(true));
  skip.addEventListener('click',()=>close(true));
  replay.hidden = false;
  replay.addEventListener('click',()=>show(true));
  sound.addEventListener('click',()=>{
    film.muted = !film.muted;
    sound.setAttribute('aria-pressed',String(!film.muted));
    sound.textContent = film.muted ? 'Włącz dźwięk' : 'Wycisz';
    if (film.paused) film.play().catch(()=>close(true));
  });
  window.addEventListener('keydown',e=>{if(isOpen() && e.key==='Escape')close(true);});
  window.addEventListener('pagehide',()=>close(true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)close(true);});
  reduced.addEventListener?.('change',()=>{if(reduced.matches)close(true);});
  if (!played && !location.hash && !reduced.matches && !navigator.connection?.saveData && !document.hidden) show(false);
  else notify();
})();
