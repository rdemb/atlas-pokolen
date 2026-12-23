'use strict';
(() => {
  const get = id => document.getElementById(id);
  const links = [...document.querySelectorAll('#chapters a')];
  const panels = links.map(a => get(a.hash.slice(1)));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bar = get('chapters');
  const viewer = get('viewer');
  const mast = get('mast'), menu = get('menu');
  const compact = matchMedia('(max-width:980px)');
  const expanded = () => menu.getAttribute('aria-expanded') === 'true';
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
  }
  function sizeMenu() {
    toggleMenu(false);
    menu.hidden = !compact.matches;
  }
  sizeMenu();
  compact.addEventListener('change',sizeMenu);
  menu.addEventListener('click',()=>toggleMenu(!expanded()));
  document.addEventListener('keydown',e=>{
    if (expanded() && e.key==='Escape') {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin',e=>{if (!mast.contains(e.target)) toggleMenu(false);});
  document.addEventListener('pointerdown',e=>{if (!mast.contains(e.target)) toggleMenu(false);});
  const barColor = () => mast.classList.toggle('solid',scrollY>32);
  addEventListener('scroll',barColor,{passive:true});
  barColor();
  const locate = hash => get(hash.slice(1))?.closest('.chapter');
  function choose(hash, scroll, focus = false) {
    const next = locate(hash) || panels[0];
    const target = get(hash.slice(1));
    panels.forEach((p,i) => {
      p.hidden = p !== next;
      p.tabIndex = -1;
      if (p === next && locate(hash)) links[i].setAttribute('aria-current','location');
      else links[i].removeAttribute('aria-current');
    });
    toggleMenu(false);
    if (target instanceof HTMLDetailsElement) target.open = true;
    if (focus) {
      const dest = target instanceof HTMLDetailsElement ? target.querySelector('summary') : next;
      dest.focus({preventScroll:true});
    }
    if (scroll) (target || get('poczatek')).scrollIntoView({block:'start',behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  document.addEventListener('click',e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (!locate(a.hash) && a.hash!=='#poczatek') return;
    e.preventDefault();
    if (viewer.open) viewer.close();
    if (location.hash!==a.hash) history.pushState(null,'',a.hash);
    choose(a.hash,true,!!locate(a.hash));
  });
  bar.addEventListener('keydown',e=>{
    const i=links.indexOf(e.target);
    if (i<0) return;
    const offsets={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:links.length-1};
    if (!Object.hasOwn(offsets,e.key)) return;
    e.preventDefault();
    links[(offsets[e.key]+links.length)%links.length].focus();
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
    else if (cover.contains(document.activeElement)) get('mast').querySelector('.brand').focus({preventScroll:true});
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
    skip.focus({preventScroll:true});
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
