// Telefonos értesítések (Web Push): a feliratkozás a játékosé, a szöveg az ő nyelvén készül.
import * as webpush from 'web-push';
import { readFileSync, writeFileSync } from 'node:fs';

export const KINDS = ['be', 'farm', 'posta'], MAX_DEVICES = 4;      // be: valaki belépett; farm: beérett, elkészült, elromlott, elkelt; posta: üzenet vagy ajándék a portán
const HOSTS = [/^fcm\.googleapis\.com$/, /^(updates\.)?push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /^[\w-]+\.push\.apple\.com$/, /^[\w-]+\.notify\.windows\.com$/];
const b64 = (v, min, max) => typeof v === 'string' && v.length >= min && v.length <= max && /^[\w-]+=*$/.test(v);
export const prefs = v => Object.fromEntries(KINDS.map(k => [k, v?.[k] !== false]));

// csak ismert értesítőszolgálat címére küldünk, különben a szervert bárhová be lehetne irányítani
export function subscription(v) {
  if (!v || typeof v !== 'object' || typeof v.endpoint !== 'string' || v.endpoint.length > 1000 || !b64(v.keys?.p256dh, 80, 100) || !b64(v.keys?.auth, 16, 32)) return null;
  let u; try { u = new URL(v.endpoint); } catch { return null; } if (u.protocol !== 'https:' || u.port || u.username || !HOSTS.some(h => h.test(u.hostname))) return null;
  return { endpoint: u.href, keys: { p256dh: v.keys.p256dh, auth: v.keys.auth } };
}

export class Notifier {
  // post: teszthez kicserélhető küldő
  constructor(file, post) { this.file = file; this.post = post || ((s, body, o) => webpush.sendNotification(s, body, o)); this.quiet = 0; }
  get keys() {                             // az aláíró kulcspár az első feliratkozáskor készül, és a farmok mellett marad
    if (this.pair) return this.pair; try { return this.pair = JSON.parse(readFileSync(this.file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const pair = webpush.generateVAPIDKeys(); writeFileSync(this.file, JSON.stringify(pair), { mode: 0o600, flag: 'wx' }); return this.pair = pair;
  }
  // hamis: ez az eszköz már nem él, a feliratkozás törölhető; null: most nem sikerült elküldeni; urgent: az alvó telefon is azonnal jelez
  async send(sub, message, urgent) {
    if (!this.site) return null;
    try { await this.post(sub, JSON.stringify(message), { TTL: 6 * 3600, timeout: 10000, urgency: urgent ? 'high' : 'normal', vapidDetails: { subject: this.site, ...this.keys } }); return true; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) return false; if (Date.now() - this.quiet > 3600e3) { this.quiet = Date.now(); console.error('értesítés', e.statusCode || e.code || e.message); } return null; }
  }
}
