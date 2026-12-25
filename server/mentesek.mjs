// Napi mentések: minden nap utolsó állapota megmarad, így egy félresikerült nap után vissza lehet lépni.
import { mkdir, readdir, readFile, copyFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';

export const KEEP = 14, BEFORE = 'elott';      // ennyi nap marad meg; elott: a visszaállítás előtti pillanat
const two = n => String(n).padStart(2, '0'), ID = /^(20\d\d-\d\d-\d\d|elott)$/;
export const dayOf = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const isId = v => typeof v === 'string' && ID.test(v);

export class Backups {
  constructor(root) { this.root = root; }
  at(code, id) { return join(this.root, code, id + '.json'); }
  async ids(code) { try { return (await readdir(join(this.root, code))).map(f => f.replace(/\.json$/, '')).filter(isId).sort().reverse(); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } }
  // from: a farm mostani mentése a lemezen
  async keep(code, from, id) {
    await mkdir(join(this.root, code), { recursive: true, mode: 0o700 }); const to = this.at(code, id); await copyFile(from, to + '.uj'); await rename(to + '.uj', to);
    for (const old of (await this.ids(code)).filter(q => q !== BEFORE).slice(KEEP)) await unlink(this.at(code, old));
  }
  async read(code, id) { return JSON.parse(await readFile(this.at(code, id), 'utf8')); }
  async list(code) {
    const out = []; for (const id of await this.ids(code)) try { const d = await this.read(code, id); out.push({ id, ment: d.saved, nap: d.dump.raw.day, penz: Math.round(d.dump.raw.money) }); } catch (e) { console.error('sérült mentés', code, id, e.message); }
    return out.sort((a, b) => b.ment - a.ment);
  }
}
