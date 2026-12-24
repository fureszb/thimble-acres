#!/bin/bash
# Egyszeri beállítás a szerveren: sudo bash szerver-telepites.sh  (mellette: tanya.conf és tanya.tgz). Újra futtatható.
set -euo pipefail; cd "$(dirname "$0")"
[ "$(id -u)" = 0 ] || { echo "sudo kell hozzá"; exit 1; }
D=/srv/games/tanya U=${SUDO_USER:?sudo-val futtasd}; A=/etc/nginx/sites-available/tanya.conf E=/etc/nginx/sites-enabled/tanya.conf
install -d -m 755 /srv/games; install -d -m 755 -o "$U" -g "$U" "$D"       # a későbbi npm run deploy már sudo nélkül ír ide
if [ ! -d "$D/public" ]; then sudo -u "$U" mkdir "$D/public"; sudo -u "$U" tar xzf - -C "$D/public" < tanya.tgz; chmod -R u=rwX,go=rX "$D/public"; fi
[ ! -f "$A" ] || cp -p "$A" "/root/tanya.conf.elozo"
install -m 644 tanya.conf "$A"; ln -sfn "$A" "$E"
if ! nginx -t; then rm -f "$E"; echo "HIBA: a site kikapcsolva, a többi oldal érintetlen."; exit 1; fi
systemctl reload nginx; sleep 1
curl -fsS -o /dev/null -w "helyi válasz: %{http_code}\n" -H 'Host: tanya.cortexopsystems.com' http://127.0.0.1/
echo KESZ
