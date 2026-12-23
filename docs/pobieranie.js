'use strict';
(async () => {
  const section = document.getElementById('pobieranie');
  if (!section) return;
  const note = document.getElementById('pack-note');
  const host = 'https://atlas-pokolen.212-227-86-22.sslip.io';
  const loopback = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const items = [...section.querySelectorAll('article[data-pack]')];
  if (location.origin === 'https://rdemb.github.io') {
    // Dane gry offline pozostają na tej domenie. Tylko VPS przechowuje ZIP i APK.
    section.querySelector('.install-head p').textContent =
      'Wersję 0.9.0-beta.6 dla systemów Windows i Android pobierzesz bezpośrednio z serwera gry. Żeby widzieć nicki nad postaciami, zaktualizuj grę lub otwórz ją w przeglądarce.';
    for (const item of items) {
      const link = document.createElement('a');
      link.href = host + '/#pobieranie';
      link.textContent = item.dataset.pack === 'win' ? 'Przejdź do pobrania ZIP →' : 'Przejdź do pobrania APK →';
      link.rel = 'noreferrer';
      item.querySelector('.pack-controls').replaceChildren(link);
    }
    note.hidden = true;
    return;
  }
  const fileURL = file => new URL('/pobieranie/0.9.0-beta.6/' + file, location.origin);
  async function packagesAvailable() {
    if (loopback) return true;
    if (location.origin !== host || !window.AbortController) return false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const results = await Promise.all(items.map(async item => {
        const response = await fetch(fileURL(item.dataset.file), {method:'HEAD', mode:'same-origin',
          credentials:'omit', cache:'no-store', redirect:'error', signal:controller.signal});
        return response.status === 200 && response.headers.get('Content-Length') === item.dataset.bytes;
      }));
      return results.every(Boolean);
    } catch { return false; }
    finally { clearTimeout(timer); }
  }
  if (!await packagesAvailable()) {
    note.hidden = true;
    section.querySelector('.install-head p').textContent =
      'Zapisz Mirsk w przeglądarce. Spacer i opowieści działają także bez internetu. Do spotkań z innymi graczami potrzebujesz sieci.';
    const web = section.querySelector('article:not([data-pack])');
    const guides = {
      win: ['Chrome lub Edge', 'Otwórz stronę instalacji i wybierz „Pobierz grę”. Możesz też zainstalować ją jako aplikację z menu przeglądarki.'],
      android: ['Chrome', 'Dodaj grę do ekranu głównego. Uruchom ją z ikony, gdy masz dostęp do Wi-Fi, żeby zapisać miasto na telefonie.']
    };
    for (const item of items) {
      const [browser, guide] = guides[item.dataset.pack];
      item.querySelector('.platform').lastChild.textContent = browser;
      item.querySelector('p').textContent = guide;
      item.querySelector('.pack-controls').replaceWith(web.querySelector('.pack-controls').cloneNode(true));
      item.querySelector('details').remove();
    }
    web.querySelector('.platform').lastChild.textContent = 'Safari';
    web.querySelector('h3').textContent = 'iPhone i iPad';
    web.querySelector('p').textContent = 'W Safari otwórz stronę instalacji. W menu udostępniania wybierz „Do ekranu początkowego”. Otwórz grę z ikony, korzystając z Wi-Fi.';
    web.querySelector('.on-phone').remove();
    section.querySelector('.pack-tip:last-child').textContent = 'Około 252 MB · Wymagany WebGL 2. Pobieranie ZIP i APK jest chwilowo niedostępne.';
    return;
  }
  if (!window.isSecureContext || !window.crypto?.subtle || !window.ReadableStream || !window.AbortController) {
    note.textContent = 'Przeglądarka nie może sprawdzić pliku. Użyj aktualnej przeglądarki przez HTTPS lub wybierz instalację ze strony.';
    return;
  }
  note.hidden = true;
  let active, ready;
  function resetReady() {
    if (!ready) return;
    URL.revokeObjectURL(ready.save.href);
    ready.save.removeAttribute('href');
    ready.save.hidden = true;
    ready.button.hidden = false;
    ready.status.textContent = '';
    ready = null;
  }
  window.addEventListener('pagehide', () => {active?.abort(); resetReady();});
  const failures = {
    size: 'Plik ma niewłaściwy rozmiar. Zapis zablokowany.',
    hash: 'Suma SHA-256 się nie zgadza. Zapis zablokowany.',
    http: 'Plik jest chwilowo niedostępny. Spróbuj później.',
    timeout: 'Serwer przestał odpowiadać. Spróbuj ponownie.'
  };
  for (const item of items) {
    const button = item.querySelector('.take');
    const save = item.querySelector('.save-pack');
    const status = item.querySelector('[role=status]');
    const meter = item.querySelector('progress');
    const size = Number(item.dataset.bytes);
    const file = item.dataset.file;
    const hash = item.querySelector('code').textContent.trim();
    const label = button.getAttribute('aria-label');
    const children = [...button.childNodes];
    if (!/^Atlas-Pokolen-0\.9\.0\-beta\.6-(Windows-x64\.zip|Android-arm64\.apk)$/.test(file)
      || !Number.isSafeInteger(size) || size <= 0 || size > 300000000 || !/^[0-9a-f]{64}$/.test(hash)) {
      status.textContent = 'Błędny opis wydania. Zapis zablokowany.';
      continue;
    }
    const url = fileURL(file);
    button.disabled = false;
    button.addEventListener('click', async () => {
      if (active) {active.abort();return;}
      resetReady();
      const controller = active = new AbortController();
      const signal = controller.signal;
      let timer, timedOut = false;
      const watch = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {timedOut = true; controller.abort();}, 45000);
      };
      const other = items.filter(i => i !== item).map(i => i.querySelector('.take'));
      other.forEach(b => b.disabled = true);
      meter.value = 0;
      meter.hidden = false;
      button.classList.add('busy');
      button.textContent = 'Anuluj pobieranie';
      button.removeAttribute('aria-label');
      status.textContent = 'Łączenie z serwerem…';
      try {
        watch();
        const response = await fetch(url, {mode:'same-origin',credentials:'omit',cache:'no-store',
          referrerPolicy:'no-referrer',redirect:'error',signal});
        if (response.status !== 200 || !response.body) throw Error('http');
        const length = response.headers.get('Content-Length');
        if (length !== null && !response.headers.get('Content-Encoding') && Number(length) !== size) throw Error('size');
        const bytes = new Uint8Array(size);
        const reader = response.body.getReader();
        let pos = 0, last = -1;
        while (true) {
          const {value,done} = await reader.read();
          if (done) break;
          if (value.byteLength > size - pos) throw Error('size');
          bytes.set(value,pos);
          pos += value.byteLength;
          watch();
          const pct = Math.floor(pos * 100 / size);
          if (pct !== last) {
            meter.value = pos;
            if (Math.floor(pct / 10) !== Math.floor(last / 10)) status.textContent = 'Pobieranie · ' + 10*Math.floor(pct/10) + '%';
            last = pct;
          }
        }
        clearTimeout(timer);
        if (pos !== size) throw Error('size');
        status.textContent = 'Sprawdzanie sumy SHA-256…';
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        if (signal.aborted) throw Error('abort');
        if (Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('') !== hash) throw Error('hash');
        const type = file.endsWith('.apk') ? 'application/vnd.android.package-archive' : 'application/zip';
        save.href = URL.createObjectURL(new Blob([bytes],{type}));
        save.download = file;
        ready = {save,status,button};
        save.hidden = false;
        button.hidden = true;
        status.textContent = 'Suma SHA-256 zgodna. Wybierz „'+save.textContent+'”.';
        if (document.activeElement === button) save.focus({preventScroll:true});
      } catch (e) {
        status.textContent = timedOut ? failures.timeout : signal.aborted ? 'Anulowano pobieranie.' :
          failures[e.message] || 'Nie udało się sprawdzić pliku. Zapis zablokowany. Sprawdź połączenie i wolną pamięć.';
        controller.abort();
      } finally {
        clearTimeout(timer);
        meter.hidden = true;
        button.classList.remove('busy');
        button.replaceChildren(...children);
        button.setAttribute('aria-label',label);
        other.forEach(b => b.disabled = false);
        active = null;
      }
    });
  }
})();
