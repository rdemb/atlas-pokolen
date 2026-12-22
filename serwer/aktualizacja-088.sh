#!/bin/bash
# Przejście z 0.8.7 do 0.8.8. Uruchom z osobnego, sprawdzonego
# archiwum Git zawierającego docs oraz serwer. Bez zmian w Caddy.
set -euo pipefail
umask 022
cd "$(dirname "$0")"
stage=$(pwd -P)
src=$(realpath ../docs)
app=/opt/atlas-mirsk
www=/opt/atlas-strona
unit=atlas-mirsk
python3 -IBS - "$src/gra" <<'PY'
import hashlib,json,pathlib,re,sys
d=pathlib.Path(sys.argv[1])
m=json.loads((d/'paczka.json').read_text())
sw=(d/'offline.js').read_text()
assert "BUILD=16, RELEASE='0.8.8'" in sw and "0.8.8" in (d/'index.html').read_text()
h=hashlib.sha256()
total=0
for name,size,digest in m['parts']:
    assert re.fullmatch(r'mirsk-[a-f0-9]{20}\.bin',name) and name=='mirsk-'+digest[:20]+'.bin'
    data=(d/name).read_bytes()
    assert len(data)==size and hashlib.sha256(data).hexdigest()==digest
    h.update(data)
    total+=size
assert h.hexdigest()==m['sha256'] and total==m['total'] and "PACK='"+h.hexdigest()+"'" in sw
wasm=(d/'index.wasm').read_bytes()
assert len(wasm)==m['wasm'] and "ENGINE='"+hashlib.sha256(wasm).hexdigest()+"'" in sw
print('OK 0.8.8',len(m['parts']),'czesci i WASM',total+len(wasm))
PY
if [[ ${1:-} == sprawdz ]]; then exit 0; fi
[[ ${1:-} == wdroz && $(id -u) == 0 && $stage == /opt/atlas-*/serwer ]]
[[ -d $www && ! -L $www && -d $app && ! -L $app && -d $www/pobieranie ]]
[[ ! -e $app/sasiedzi.py && ! -e $src/pobieranie && ! -L $src ]]
test -z "$(find "$src" "$stage" ! -type d ! -type f -print -quit)"
echo "94d573e17b28497e542a80b8b5b7a460393f2a18d620551dc8b9bf57243cd26a  $app/rynek.py" | sha256sum --check
systemctl is-active --quiet "$unit"
# Próba odbywa się na osobnym porcie pętli zwrotnej i tymczasowym gnieździe.
runuser -u nobody -- nice -n 15 python3 -BE -S -m unittest testy proba_rpg
runuser -u nobody -- nice -n 15 python3 -BE -S testy.py --miasto-100
cp -a "$www/pobieranie" "$src/"
(
 cd "$src/pobieranie/0.8.7"
 echo "47944647d9c5117b2f5da46326a792074d84eff6b55aa33720ef89ea1f668331  Atlas-Pokolen-0.8.7-Windows-x64.zip" | sha256sum --check
 echo "cc54beef4e3fc663c3cabc634a923164237943b0b95087cc6116811d4749e691  Atlas-Pokolen-0.8.7-Android-arm64.apk" | sha256sum --check
)
# Wszystkie fragmenty poprzedniego wydania nadal mają swoje adresy.
for f in "$www"/gra/mirsk-*.bin; do test -f "$src/gra/${f##*/}"; done
find "$src" -type d -exec chmod 755 {} +
find "$src" -type f -exec chmod 644 {} +
empty_game() { test "$(python3 -BE -S "$app/rynek.py" lista)" = '[]'; }
empty_game || { echo 'Gracze online. Aktualizacja wstrzymana.'; exit 1; }
backup=$(mktemp -d /opt/atlas-kopia.XXXXXXXX)
echo "Kopia $backup"
cp -a "$app" "$backup/aplikacja"
install -m 644 rynek.py "$backup/nowy.py"
install -m 644 sasiedzi.py "$backup/grupy.py"
empty_game
rollback() {
 trap - ERR
 set +e
 if [[ -d $backup/strona ]]; then
  if [[ -d $www ]]; then mv -T "$www" "$backup/nieaktywna"; fi
  mv -T "$backup/strona" "$www"
 fi
 cp -p "$backup/aplikacja/rynek.py" "$app/rynek.py"
 if [[ -f $app/sasiedzi.py ]]; then mv -T "$app/sasiedzi.py" "$backup/grupy-odlozone.py"; fi
 systemctl restart "$unit"
 echo 'Przywrócono poprzednie pliki. Sprawdź usługę.'
 exit 1
}
trap rollback ERR
mv -T "$backup/grupy.py" "$app/sasiedzi.py"
mv -T "$backup/nowy.py" "$app/rynek.py"
systemctl restart "$unit"
sleep 2
systemctl is-active "$unit"
python3 -BE -S "$app/rynek.py" lista >/dev/null
mv -T "$www" "$backup/strona"
mv -T "$src" "$www"
systemctl is-active "$unit"
test -f "$www/gra/offline.js"
trap - ERR
echo 'MIRSK WEB 0.8.8 OK'
sha256sum "$www/index.html"
