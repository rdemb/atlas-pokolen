'use strict';
const byId = id => document.getElementById(id);
const choice = {
  frieda: 'Frieda zachowała próbkę. Gdy wracasz sprzedać ostatnie krosno po matce, szukasz w jej warsztacie ramy z tkaniną. Wzór zobaczysz dopiero pod światło.',
  kupiec: 'Kupiec wystawił pokwitowanie. Gdy wracasz sprzedać ostatnie krosno po matce, trop prowadzi cię do jego kartoteki. Kogo wpisał do księgi?'
};
const choices = document.querySelectorAll('[data-choice]');
choices.forEach(button => button.addEventListener('click', () => {
  choices.forEach(other => other.setAttribute('aria-pressed', other === button));
  byId('slad').textContent = choice[button.dataset.choice];
}));
byId('wybor').hidden = byId('hint').hidden = false;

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
