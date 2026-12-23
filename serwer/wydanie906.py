"""Narzędzie wydania 0.9.0-beta.6 dla instalacji z beta.5. Python 3.11+.

Polecenia administratora wykonuj osobno w pustym, prywatnym katalogu
/opt/atlas6.XXXXXXXX utworzonym przez mktemp -d. Używaj python3 -IBS.
przygotuj     — zbuduj kopię witryny z plików o ustalonych skrótach
otworz SHA    — przyjmij na krótko dwie paczki. SHA to skrót jednorazowego
                losowego klucza. Samego klucza nie podawaj na serwerze.
zamknij       — przywróć ustawienia i zweryfikuj odebrane pliki
wdroz         — uruchom usługę i przełącz katalog, gdy serwer jest pusty
strona COMMIT — uaktualnij przyciski po publikacji strony w repozytorium
wycofaj       — wróć do poprzedniego wydania, gdy serwer jest pusty

Bez parametrów skrypt wypisuje pomoc. Polecenia nie zmieniają pliku
konfiguracyjnego Caddy. Podczas odbioru nie wprowadzaj innych zmian w Caddy.
"""
import hashlib
import hmac
import http.server
import json
import os
from pathlib import Path
import re
import shutil
import socketserver
import stat
import subprocess
import sys
import time

VERSION = '0.9.0-beta.6'
FILES = {
    'w': ('Atlas-Pokolen-' + VERSION + '-Windows-x64.zip', 236632453,
          'cc8bb99232b21b5fe5f33b8fcd004693fc3c7d3a40f5ca6eae512c40147b94f4'),
    'a': ('Atlas-Pokolen-' + VERSION + '-Android-arm64.apk', 230070947,
          'b780b92444354eb4ab4222b54dc573e8221d4b3bd6b7e7f75609daa487b34980'),
}
BASE = 'https://raw.githubusercontent.com/rdemb/atlas-pokolen/'
REV = '25e8cbd143c91b16ec36dd48f87df5e071da489e'
OLD = '98a4da33acce1362aac93dcf7feb2fc14010db30ca557021086287455a91da2f'
NEW = '864a5481aa8d10d0418626e2a7ebab26bc1a9f06cca7478ab82aec37332a9e6e'
NEIGHBOURS = '53e3eeff2cc5b3a891653faaba6464dff6073ad4a96d9ccb1f8f87bbf59ded6e'
OLD_PACK = '052e3d4d92f8ea686f3507ec2f36b82f62e2538d3a88112e94729470ecb9c265'
WEB = {
    'gra/aplikacja.js': 'ecc8be47dda2031ce8243192396210443114946306a18edf35face5c7504c57f',
    'gra/index.html': 'a1b11261e0cf8dc23a47de8b51a899e17d9efb7a95c1671e0d50f2a4d886a5ee',
    'gra/instalacja.html': '86beb0b6b953a0c14e822c34f4a723caa8f5608f9a94f393708aebc193c111ae',
    'gra/offline.js': '02f2cb8ed6739bf1bfa314ab20456bbb571f7bcc9aec5bc13b81a0694050999c',
    'gra/paczka.json': '87b94c03739ee5732cd2afe4a9ed97aab6125c955b28e4e7a48cdd653806ae3a',
    'gra/start.js': 'c83dcb13fdf5709d42bb5b4485cc69a880d4e22a049b3af202dfa7ec13d393ee',
    'materialy.html': '7232688ec8d33e9853d410b06dc15a9c3e81b254ab7228729907736dc8179cb6',
    'porownanie.html': 'e7d8cf035e0c3ca6a5acc9732be6a3ca6a8474f09dfd0f369a56300f7807df33',
    'porownanie.js': 'd37962c04cd3c6bf05f13418153177e024dd8ed2ddfb94e368ab4c271b84b8fe',
    'strona.js': '15a2afb7af4aa889d8a166ecdccf1fa49eb4a23ecddd33ee343c63646879b485',
}
HOME = {'index.html': 'f1bf79b1c62d888ed7e1fd2ef877ce84d609fa0d61e7c533f73dea08ef77b6a1',
        'pobieranie.js': '5d80d533675a8389222bf18ccc4456c97759e976c62dd8c867427c67a1d0257e'}
APP, LIVE = Path('/opt/atlas-mirsk'), Path('/opt/atlas-strona')
CONF = Path('/etc/caddy/Caddyfile')
STAGE = Path('www')
PACKAGES = Path('pobieranie') / VERSION
SERVICE = 'atlas-mirsk'
PREFIX = '/atlas-transfer-906/'
CHUNK = 4 * 1024 * 1024
UNIT = 'atlas-odbior906'
BACK = 'atlas-przywroc906'
RUNTIME = Path('/run') / UNIT
SOCK = RUNTIME / 'odbior.sock'


def require(valid, msg):
    if not valid:
        raise RuntimeError(msg)


def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def check(path, digest, size=None):
    require(stat.S_ISREG(path.lstat().st_mode) and
            (size is None or path.stat().st_size == size) and sha(path) == digest, str(path))


def run(*args, **kw):
    return subprocess.run(args, check=True, **kw)


def fetch(target, repo_path, digest, rev=REV):
    if target.is_file() and sha(target) == digest:
        return
    tmp = Path('download.part')
    run('curl', '-fsS', '--proto', '=https', '--max-time', '65', '--retry', '2',
        '--max-filesize', str(CHUNK + 4096), '-o', tmp, BASE + rev + '/' + repo_path)
    check(tmp, digest)
    tmp.chmod(0o644)
    tmp.replace(target)


def web(root, download=False):
    for name, digest in WEB.items():
        if download:
            fetch(root / name, 'docs/' + name, digest)
        check(root / name, digest)
    gra = root / 'gra'
    pack = json.loads((gra / 'paczka.json').read_text())
    check(gra / 'index.wasm', 'fc74679e3b97f76878947fcd4fbe1268cbfa6188182a2e33bbc3f5dc9bfa57d0', pack['wasm'])
    whole = hashlib.sha256()
    total = 0
    for name, size, digest in pack['parts']:
        require(name == 'mirsk-' + digest[:20] + '.bin', 'nazwa')
        if download:
            fetch(gra / name, 'docs/gra/' + name, digest)
        check(gra / name, digest, size)
        whole.update((gra / name).read_bytes())
        total += size
    require(len(pack['parts']) == 51 and total == pack['total'] and
            whole.hexdigest() == pack['sha256'], 'gra')
    print('WWW OK', total, len(pack['parts']), 'WASM OK', flush=True)


def empty():
    result = run('python3', '-BE', '-S', APP / 'rynek.py', 'lista', capture_output=True, timeout=7)
    require(result.stdout.strip() == b'[]', 'Gracze online lub brak odpowiedzi. Poczekaj.')


def active():
    for unit in (SERVICE, 'caddy'):
        run('systemctl', 'is-active', '--quiet', unit)


def before():
    active()
    check(APP / 'rynek.py', OLD)
    check(APP / 'sasiedzi.py', NEIGHBOURS)
    check(LIVE / 'gra/paczka.json', OLD_PACK)
    require(not (LIVE / PACKAGES).exists(), 'Wersja juz istnieje')


def prepare():
    before()
    require(shutil.disk_usage('.').free > 4 * 1024**3, 'Dysk')
    require(not (STAGE / PACKAGES).exists(), 'Paczki w katalogu')
    if not STAGE.exists():
        require(not LIVE.is_symlink() and all(not p.is_symlink() for p in LIVE.rglob('*')), 'Dowiazanie')
        run('cp', '-a', '--reflink=auto', LIVE, 'kopia-www')
        Path('kopia-www').rename(STAGE)
    fetch(Path('rynek.py'), 'serwer/rynek.py', NEW)
    check(Path('rynek.py'), NEW)
    compile(Path('rynek.py').read_bytes(), 'rynek.py', 'exec')
    web(STAGE, True)


class Receiver(http.server.BaseHTTPRequestHandler):
    timeout = 20

    def log_message(self, *args):
        pass

    def do_PUT(self):
        auth = self.headers.get('Authorization', '')
        if (time.monotonic() >= self.server.expiry or not auth.startswith('Bearer ') or
                not hmac.compare_digest(hashlib.sha256(auth[7:].encode()).hexdigest(), self.server.digest)):
            return self.send_error(403)
        if self.path not in (PREFIX + 'w', PREFIX + 'a'):
            return self.send_error(404)
        key = self.path[-1]
        _, total, expected = FILES[key]
        path = Path(key)
        pos = path.stat().st_size if path.exists() else 0
        sizes = self.headers.get_all('Content-Length', [])
        if (self.headers.get('Transfer-Encoding') or len(sizes) != 1 or
                not re.fullmatch('[0-9]{1,8}', sizes[0])):
            return self.send_error(400)
        size = int(sizes[0])
        if size > CHUNK or pos + size > total or (size and str(pos) != self.headers.get('Offset')):
            return self.send_error(409)
        data = self.rfile.read(size)
        if len(data) != size or hashlib.sha256(data).hexdigest() != self.headers.get('Checksum'):
            return self.send_error(400)
        if size:
            with path.open('ab') as f:
                f.write(data)
        if pos + size == total and sha(path) != expected:
            return self.send_error(422)
        self.send_response(200)
        self.send_header('Offset', str(pos + size))
        self.send_header('Content-Length', '0')
        self.end_headers()


def serve(digest):
    require(os.getuid() != 0 and Path.cwd() == RUNTIME, 'Tylko w izolowanej usludze')
    os.umask(0o077)
    with socketserver.UnixStreamServer(str(SOCK), Receiver) as server:
        SOCK.chmod(0o660)
        server.digest, server.expiry = digest, time.monotonic() + 900
        server.serve_forever()


def temporary_config(source):
    start = 'atlas-pokolen.212-227-86-22.sslip.io {\n'
    require(source.count(start) == 1 and PREFIX not in source, 'Host')
    pre, block = source.split(start)
    body, rest = block.split('\n}', 1)
    require('@market' in body and '/opt/atlas-strona' in body, 'Rozpoznanie hosta')
    rule = f"""
    @odbior906 {{
        path {PREFIX}w {PREFIX}a
        method PUT
    }}
    handle @odbior906 {{
        reverse_proxy unix/{SOCK}
    }}
"""
    return pre + start + body + rule + '\n}' + rest


def reload_config(path):
    run('caddy', 'validate', '--config', path, '--adapter', 'caddyfile', capture_output=True)
    run('caddy', 'reload', '--config', path, '--adapter', 'caddyfile', capture_output=True)


def restore():
    # W razie równoległej zmiany konfiguracji zawsze obowiązuje aktualny plik administratora.
    reload_config(CONF)
    Path('przywrocono').touch()
    print('CADDY OK', 'identyczny' if CONF.read_bytes() == Path('pierwotny').read_bytes() else 'zmiana administratora')


def open_upload(digest):
    before()
    require(re.fullmatch('[a-f0-9]{64}', digest), 'SHA256')
    require(not RUNTIME.exists() and not Path('przywrocono').exists(), 'Sesja juz istnieje')
    require(not Path('pierwotny').exists() or CONF.read_bytes() == Path('pierwotny').read_bytes(), 'Konfiguracja')
    require(shutil.disk_usage('/run').free > 900 * 1024**2, 'Brak miejsca w /run')
    source = CONF.read_bytes()
    Path('pierwotny').write_bytes(source)
    cfg = Path('przesylanie').resolve()
    cfg.write_text(temporary_config(source.decode()))
    run('caddy', 'validate', '--config', cfg, '--adapter', 'caddyfile', capture_output=True)
    script = Path(__file__).resolve()
    # Kod odbiornika jest publiczny. Konto usługi nie może czytać katalogu kopii.
    runner = Path('/run') / (Path.cwd().name + '.py')
    with runner.open('xb') as f:
        f.write(script.read_bytes())
    runner.chmod(0o644)
    run('systemd-run', '--quiet', '--collect', '--unit=' + UNIT,
        '-p', 'RuntimeMaxSec=960', '-p', 'RuntimeDirectory=' + UNIT, '-p', 'RuntimeDirectoryMode=0750',
        '-p', 'WorkingDirectory=' + str(RUNTIME), '-p', 'DynamicUser=yes', '-p', 'Group=caddy',
        '-p', 'MemoryMax=640M', '-p', 'CPUQuota=70%', '-p', 'NoNewPrivileges=yes',
        '-p', 'RestrictAddressFamilies=AF_UNIX', '-p', 'ProtectSystem=strict', '-p', 'ProtectHome=yes',
        '/usr/bin/python3', '-IBS', runner, 'odbior', digest)
    try:
        for i in range(50):
            if SOCK.is_socket():
                break
            time.sleep(.1)
        require(SOCK.is_socket(), 'Brak gniazda odbioru')
        run('runuser', '-u', 'caddy', '--', 'test', '-w', SOCK)
        run('systemd-run', '--quiet', '--unit=' + BACK, '--on-active=15min', '--timer-property=AccuracySec=1s',
            '--working-directory=' + str(Path.cwd()), '/usr/bin/python3', '-IBS', script, 'odtworz')
        run('systemctl', 'is-active', '--quiet', BACK + '.timer')
        empty()
        require(CONF.read_bytes() == source, 'Konfiguracja zostala zmieniona')
        reload_config(cfg)
        print('ODBIOR 15 MIN', flush=True)
    except BaseException:
        run('systemctl', 'stop', UNIT)
        raise
    finally:
        runner.unlink(missing_ok=True)


def packages(root):
    for name, size, digest in FILES.values():
        check(root / PACKAGES / name, digest, size)


def close_upload():
    require(Path('pierwotny').is_file(), 'Brak sesji')
    restore()
    subprocess.run(['systemctl', 'stop', BACK + '.timer'], capture_output=True)
    try:
        folder = STAGE / PACKAGES
        folder.mkdir(exist_ok=True)
        folder.chmod(0o755)
        for key, (name, size, digest) in FILES.items():
            src = RUNTIME / key
            check(src, digest, size)
            dest = folder / name
            with src.open('rb') as f, dest.open('xb') as out:
                shutil.copyfileobj(f, out)
            dest.chmod(0o644)
        packages(STAGE)
        print('APK ZIP OK')
    finally:
        run('systemctl', 'stop', UNIT)


def health():
    for _ in range(35):
        try:
            run('python3', '-BE', '-S', APP / 'rynek.py', 'lista', capture_output=True, timeout=6)
            active()
            return
        except subprocess.CalledProcessError:
            time.sleep(.2)
    raise RuntimeError('Brak odpowiedzi')


def rollback():
    check(Path('rynek-b5.py'), OLD)
    if Path('strona-b5').is_dir():
        if LIVE.exists():
            LIVE.rename('odlozona-b6')
        Path('strona-b5').rename(LIVE)
    shutil.copy2('rynek-b5.py', 'przywracany.py')
    Path('przywracany.py').replace(APP / 'rynek.py')
    run('systemctl', 'restart', SERVICE)
    health()
    print('BETA.5 OK')


def deploy():
    before()
    require(Path('przywrocono').exists() and not RUNTIME.exists(), 'Zamknij odbior')
    require(not Path('strona-b5').exists(), 'Istnieje kopia')
    require(CONF.read_bytes() == Path('pierwotny').read_bytes(), 'Sprawdz Caddy')
    packages(STAGE)
    web(STAGE)
    check(Path('rynek.py'), NEW)
    shutil.copy2(APP / 'rynek.py', 'rynek-b5.py')
    check(Path('rynek-b5.py'), OLD)
    empty()
    try:
        Path('rynek.py').replace(APP / 'rynek.py')
        run('systemctl', 'restart', SERVICE)
        health()
        LIVE.rename('strona-b5')
        STAGE.rename(LIVE)
        check(LIVE / 'gra/paczka.json', WEB['gra/paczka.json'])
        active()
    except BaseException:
        rollback()
        raise
    print('BETA.6 OK')


def buttons(rev):
    require(re.fullmatch('[0-9a-f]{8,40}', rev), 'COMMIT')
    check(APP / 'rynek.py', NEW)
    packages(LIVE)
    web(LIVE)
    health()
    for name, digest in HOME.items():
        fetch(Path(name), 'docs/' + name, digest, rev)
        check(Path(name), digest)
    for name in ('pobieranie.js', 'index.html'):
        Path(name).replace(LIVE / name)
    print('STRONA OK')


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return
    cmd, *args = sys.argv[1:]
    if cmd == 'odbior':
        return serve(*args)
    os.umask(0o077)
    cwd = Path.cwd()
    require(os.getuid() == 0 and re.fullmatch('/opt/atlas6[.][a-zA-Z0-9]{8}', str(cwd))
            and cwd.stat().st_uid == 0 and cwd.stat().st_mode & 0o077 == 0, 'Katalog administratora')
    actions = {'przygotuj': prepare, 'otworz': open_upload, 'zamknij': close_upload,
               'odtworz': restore, 'wdroz': deploy, 'strona': buttons}
    if cmd == 'wycofaj':
        empty()
        rollback()
    else:
        actions[cmd](*args)


if __name__ == '__main__':
    main()
