// Telefonos értesítések bekapcsolása: engedély, feliratkozás, és az eszköz címének átadása a szervernek.
const UA = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const bytes = k => Uint8Array.from(atob(k.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)), same = (a, b) => !!a && a.byteLength === b.length && new Uint8Array(a).every((v, i) => v === b[i]);
const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 8000, new Error('nincs service worker')))]);

// miért nem kapcsolható be: a szövegkulcs, vagy null, ha minden rendben
export function blocked() {
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return ios && !inApp ? 'ertIos' : 'ertNone';
  return Notification.permission === 'denied' ? 'ertDenied' : null;
}
export const allow = async () => await Notification.requestPermission() === 'granted';
export async function subscribe(key) {
  const reg = await ready(), k = bytes(key); let s = await reg.pushManager.getSubscription(); if (s && !same(s.options.applicationServerKey, k)) { await s.unsubscribe(); s = null; }
  return (s || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k })).toJSON();
}
export const current = async () => (await (await ready()).pushManager.getSubscription())?.toJSON() || null;
