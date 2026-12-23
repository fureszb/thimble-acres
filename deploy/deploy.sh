#!/bin/sh
# npm run deploy: tesztel, majd kiteszi a játékot a saját szerverre. Az előző változat public.elozo néven megmarad.
# A cél a verziókezelésen kívüli deploy/local.env fájlból jön, a minta: deploy/local.env.example
set -e; cd "$(dirname "$0")/.."
[ -f deploy/local.env ] && . deploy/local.env
: "${DEPLOY_SSH:?hiányzik, lásd deploy/local.env.example}" "${DEPLOY_DIR:?hiányzik}" "${DEPLOY_URL:?hiányzik}"
for f in js/*.js js/lang/*.js; do node --check "$f"; done; npm test --silent > /dev/null
COPYFILE_DISABLE=1 tar --no-xattrs -czf - index.html css js | ssh "$DEPLOY_SSH" "set -e; cd '$DEPLOY_DIR'; rm -rf public.uj; mkdir public.uj; tar xzf - -C public.uj; chmod -R u=rwX,go=rX public.uj; test -s public.uj/index.html; rm -rf public.elozo; if [ -d public ]; then mv public public.elozo; fi; mv public.uj public; find public -type f | wc -l"
curl -fsS -o /dev/null -w "$DEPLOY_URL válasza: %{http_code}\n" "$DEPLOY_URL"
