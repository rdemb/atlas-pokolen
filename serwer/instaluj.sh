#!/bin/bash
# Instalacja pierwszego wydania. Nie nadpisuje istniejącej instalacji.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
test "$(id -u)" = 0
test -f /etc/caddy/Caddyfile
test ! -L /etc/caddy/Caddyfile
systemctl is-active --quiet caddy
unit=atlas-mirsk.service
app=/opt/atlas-mirsk
dest=/etc/systemd/system/$unit
cfg=/etc/caddy/Caddyfile
domain=atlas-pokolen.212-227-86-22.sslip.io
test ! -e "$app" && test ! -e "$dest" || { echo 'Instalacja już istnieje'; exit 1; }
if grep -Fq "$domain" "$cfg"; then echo 'Host już istnieje'; exit 1; fi
if ss -Hltn 'sport = :28480' | grep -q .; then echo 'Port zajęty'; exit 1; fi
getent ahostsv4 "$domain" | grep -q '^212.227.86.22 '
python3 -BE -S -m unittest testy proba_rpg
python3 -BE -S proba.py
backup=$(mktemp -d /srv/atlas-pokolen/backups/caddy.XXXXXXXX)
echo "Kopia: $backup"
cp -p "$cfg" "$backup/poprzedni"
# Walidacja pliku przed podmianą, bez wypisywania konfiguracji do konsoli.
cp -p "$cfg" "$backup/nowy"
cat Caddyfile.atlas >>"$backup/nowy"
caddy validate --config "$backup/nowy" --adapter caddyfile >"$backup/walidacja" 2>&1 || { echo 'Walidacja Caddy nieudana'; exit 1; }
install -d -m 755 "$app"
cp -r websockets "$app/"
find "$app/websockets" -type d -exec chmod 755 {} +
find "$app/websockets" -type f -exec chmod 644 {} +
install -m 644 rynek.py sasiedzi.py proba.py LICENSE-websockets.txt ../LICENSE "$app/"
install -m 644 "$unit" "$dest"
applied=0
rollback() {
    echo 'Wycofuję wdrożenie'
    if [ "$applied" = 1 ]; then
        cp -p "$backup/poprzedni" "$cfg"
        systemctl reload caddy
    fi
    systemctl disable --now "$unit" || true
    mv "$dest" "$backup/$unit"
    mv "$app" "$backup/aplikacja"
    systemctl daemon-reload
}
trap rollback ERR
systemctl daemon-reload
systemctl enable --now "$unit"
sleep 2
python3 -BE -S "$app/proba.py" service
cmp -s "$backup/poprzedni" "$cfg"
cp -p "$backup/nowy" "$cfg"
applied=1
systemctl reload caddy
systemctl is-active "$unit" caddy
trap - ERR
echo 'Gotowe. Sprawdź certyfikat i wykonaj próbę publiczną.'
