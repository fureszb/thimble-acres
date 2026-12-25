#!/bin/sh
# npm run deploy: tesztel, majd kiteszi a játékot a saját szerverre. Az előző változat public.elozo néven megmarad.
# A cél a verziókezelésen kívüli deploy/local.env fájlból jön, a minta: deploy/local.env.example
set -e; cd "$(dirname "$0")/.."
[ -f deploy/local.env ] && . deploy/local.env
: "${DEPLOY_SSH:?hiányzik, lásd deploy/local.env.example}" "${DEPLOY_DIR:?hiányzik}" "${DEPLOY_URL:?hiányzik}"
npm ci --prefix server --silent --no-audit --no-fund
node tools/pwa.mjs; for f in sw.js js/*.js js/lang/*.js server/*.mjs; do node --check "$f"; done; npm test --silent > /dev/null
COPYFILE_DISABLE=1 tar --no-xattrs -czf - index.html manifest.webmanifest sw.js css icons js vendor server | ssh $DEPLOY_SSH_OPTS "$DEPLOY_SSH" "set -e; cd '$DEPLOY_DIR'; rm -rf public.uj; mkdir public.uj; tar xzf - -C public.uj; chmod -R u=rwX,go=rX public.uj; test -s public.uj/index.html; test -s public.uj/server/index.mjs; rm -rf server.elozo server.uj; mv public.uj/server server.uj; if [ -d server ]; then mv server server.elozo; fi; mv server.uj server; rm -rf public.elozo; if [ -d public ]; then mv public public.elozo; fi; mv public.uj public; find public -type f | wc -l"
curl -fsS -o /dev/null -w "$DEPLOY_URL válasza: %{http_code}\n" "$DEPLOY_URL"
