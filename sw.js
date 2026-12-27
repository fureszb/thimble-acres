// Offline működés: telepítéskor a teljes játék a gyorsítótárba kerül, utána onnan indul.
// A következő két sort az `npm run pwa` írja (tools/pwa.mjs), kézzel ne módosítsd.
const VERSION = '84c5a6e3e5c6';
const FILES = ["css/style.css","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","js/audio.js","js/camera.js","js/commands.js","js/crew.js","js/data.js","js/estate.js","js/feast.js","js/figure.js","js/fleet.js","js/flora.js","js/folk.js","js/fx.js","js/goods.js","js/guide.js","js/home.js","js/i18n.js","js/kit.js","js/lang/en.js","js/lang/hu.js","js/life.js","js/lobby.js","js/looks.js","js/main.js","js/map.js","js/minimap.js","js/models.js","js/music.js","js/net.js","js/notify.js","js/peers.js","js/penz.js","js/photo.js","js/porta.js","js/portam.js","js/post.js","js/pwa.js","js/qr.js","js/rules.js","js/share.js","js/sim.js","js/sync.js","js/team.js","js/thumbs.js","js/together.js","js/ui.js","js/utca.js","js/wardrobe.js","js/wild.js","js/wings.js","js/works.js","js/world.js","manifest.webmanifest","vendor/fonts/fonts.css","vendor/fonts/nunito-sans-latin-ext-opsz-normal.woff2","vendor/fonts/nunito-sans-latin-opsz-normal.woff2","vendor/fonts/paytone-one-latin-400-normal.woff2","vendor/fonts/paytone-one-latin-ext-400-normal.woff2","vendor/three/addons/environments/RoomEnvironment.js","vendor/three/addons/geometries/RoundedBoxGeometry.js","vendor/three/addons/utils/BufferGeometryUtils.js","vendor/three/three.module.min.js"];

const PREFIX = 'tanya-', CACHE = PREFIX + VERSION, ROOT = new URL('./', self.location).pathname;

// no-cache: a böngésző HTTP-tárából se kerülhessen régi fájl az új változatba. Ha egy fájl is hiányzik, marad az előző változat.
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...FILES].map(f => new Request(f, { cache: 'no-cache' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('message', e => { if (e.data === 'frissits') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') { if (u.pathname !== ROOT && u.pathname !== ROOT + 'index.html') return; e.respondWith(serve('./', e.request)); return; }   // a ?lang= és a ?nap= ugyanaz az oldal
  if (FILES.includes(u.pathname.slice(ROOT.length))) e.respondWith(serve(e.request, e.request));
});
// értesítés a közös farmról; koppintásra a farm nyílik meg
self.addEventListener('push', e => {
  let m; try { m = e.data.json(); } catch { return; }
  e.waitUntil(self.registration.showNotification(String(m.t), { body: String(m.b), tag: String(m.g), renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: /^#f=\w{6}$/.test(m.u) ? m.u : '' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = e.notification.data || '';
  e.waitUntil((async () => { const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), c = l.find(c => new URL(c.url).hash === u); return c ? c.focus() : self.clients.openWindow('./' + u); })());
});
const serve = async (key, req) => (await (await caches.open(CACHE)).match(key, { ignoreSearch: true })) || fetch(req);
