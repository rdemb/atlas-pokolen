#!/bin/bash
# Dodanie kopii strony na już działającym hoście z Caddyfile.atlas.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
test "$(id -u)" = 0
test -d ../docs/gra
test -f ../docs/gra/paczka.json
test ! -e /opt/atlas-strona
test -z "$(find ../docs ! -type d ! -type f -print -quit)"
systemctl is-active --quiet caddy
systemctl is-active --quiet atlas-mirsk
app=/opt/atlas-mirsk
cfg=/etc/caddy/Caddyfile
test ! -L "$cfg"
test "$(python3 -BE -S "$app/rynek.py" lista)" = '[]'
backup=$(mktemp -d /srv/atlas-pokolen/backups/www.XXXXXXXX)
echo "Kopia: $backup"
cp -p "$cfg" "$backup/poprzedni"
cp -p "$app/rynek.py" "$app/proba.py" "$backup/"
python3 -BE -S - "$backup" <<'PY'
from pathlib import Path
import sys,hashlib,json
b=Path(sys.argv[1])
config=(b/'poprzedni').read_bytes()
old=Path('Caddyfile.atlas').read_bytes()
assert config.count(old)==1 and config.endswith(old)
(b/'nowy').write_bytes(config[:-len(old)]+Path('Caddyfile.www').read_bytes())
d=Path('../docs/gra')
manifest=json.loads((d/'paczka.json').read_text())
h=hashlib.sha256()
for name,size,digest in manifest['parts']:
    data=(d/name).read_bytes()
    assert len(data)==size and hashlib.sha256(data).hexdigest()==digest
    h.update(data)
assert h.hexdigest()==manifest['sha256']
print('Pakiet miasta zgodny')
PY
caddy validate --config "$backup/nowy" --adapter caddyfile >"$backup/walidacja" 2>&1 || { echo 'Walidacja Caddy nieudana'; exit 1; }
python3 -BE -S proba.py
cp -r ../docs /opt/atlas-strona
find /opt/atlas-strona -type d -exec chmod 755 {} +
find /opt/atlas-strona -type f -exec chmod 644 {} +
applied=0
rollback(){
    echo 'Wycofuję zmianę strony'
    if [ "$applied" = 1 ]; then
        cp -p "$backup/poprzedni" "$cfg"
        systemctl reload caddy
    fi
    cp -p "$backup/rynek.py" "$backup/proba.py" "$app/"
    systemctl restart atlas-mirsk
    mv /opt/atlas-strona "$backup/strona"
}
trap rollback ERR
cmp -s "$backup/poprzedni" "$cfg"
install -m 644 rynek.py proba.py "$app/"
systemctl restart atlas-mirsk
sleep 1
python3 -BE -S "$app/proba.py" service
cat "$backup/nowy" > "$cfg"
applied=1
systemctl reload caddy
sleep 1
python3 -BE -S "$app/proba.py" public
python3 -BE -S "$app/proba.py" mirror
curl -fsS https://atlas-pokolen.212-227-86-22.sslip.io/gra/ -o "$backup/gra"
cmp "$backup/gra" ../docs/gra/index.html
systemctl is-active atlas-mirsk caddy
trap - ERR
echo 'Gra udostępniona'
