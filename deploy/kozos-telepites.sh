#!/bin/bash
# Egyszeri beállítás a közös farmokhoz: sudo bash kozos-telepites.sh  (mellette: tanya.conf és tanya-kozos.service). Újra futtatható.
# Előtte egy npm run deploy kell, az teszi ki a szerver kódját.
set -euo pipefail; cd "$(dirname "$0")"
[ "$(id -u)" = 0 ] || { echo "sudo kell hozzá"; exit 1; }
A=/etc/nginx/sites-available/tanya.conf; test -f /srv/games/tanya/server/index.mjs || { echo "HIBA: nincs kitelepítve a szerver kódja"; exit 1; }
install -m 644 tanya-kozos.service /etc/systemd/system/tanya-kozos.service; systemctl daemon-reload; systemctl enable tanya-kozos; systemctl restart tanya-kozos; sleep 2
systemctl is-active --quiet tanya-kozos || { journalctl -u tanya-kozos -n 20 --no-pager; echo "HIBA: a szolgáltatás nem indult el, az nginx érintetlen."; exit 1; }
cp -p "$A" /root/tanya.conf.elozo; install -m 644 tanya.conf "$A"
if ! nginx -t; then cp -p /root/tanya.conf.elozo "$A"; echo "HIBA: visszaállt az előző nginx beállítás."; exit 1; fi
systemctl reload nginx; sleep 1
curl -fsS -H 'Host: tanya.cortexopsystems.com' http://127.0.0.1/kozos; echo
curl -fsS -o /dev/null -w "játék: %{http_code}\n" -H 'Host: tanya.cortexopsystems.com' http://127.0.0.1/
echo KESZ
