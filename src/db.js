// Archivio su SQLite (già dentro Node, niente da installare). Scritture in blocco e atomiche:
// se salta la corrente si perdono al massimo 2 secondi, mai tutto il file come con i vecchi database.json
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'

export class Archivio {
  constructor(cartella) {
    this.cartella = cartella
    if (cartella !== ':memory:') mkdirSync(cartella, { recursive: true })
    this.sql = new DatabaseSync(cartella === ':memory:' ? cartella : join(cartella, 'ossession.db'))
    this.sql.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;
      CREATE TABLE IF NOT EXISTS doc(tipo TEXT, id TEXT, json TEXT, PRIMARY KEY(tipo,id)) WITHOUT ROWID;`)
    this.scrivi = this.sql.prepare('INSERT INTO doc VALUES(?,?,?) ON CONFLICT(tipo,id) DO UPDATE SET json=excluded.json')
    this.togli = this.sql.prepare('DELETE FROM doc WHERE tipo=? AND id=?')
    this.mem = new Map(); this.sporchi = new Set(); this.via = new Set()
    for (const r of this.sql.prepare('SELECT * FROM doc').all()) {
      try { this._t(r.tipo).set(r.id, JSON.parse(r.json)) } catch { /* riga rovinata: la saltiamo */ }
    }
    this.timer = setInterval(() => this.salva(), 2000); this.timer.unref()
  }
  _t(t) { let m = this.mem.get(t); if (!m) this.mem.set(t, m = new Map()); return m }
  /** documento esistente o creato coi valori di base; chiamarlo lo segna come da salvare */
  doc(tipo, id, base) {
    const t = this._t(tipo); let d = t.get(id)
    if (!d) { d = {}; t.set(id, d) }
    if (base) for (const k in base) if (d[k] === undefined) d[k] = structuredClone(base[k])
    this.sporchi.add(tipo + '\n' + id); this.via.delete(tipo + '\n' + id)
    return d
  }
  leggi(tipo, id) { return this._t(tipo).get(id) }
  tutti(tipo) { return [...this._t(tipo).entries()] }
  tocca(tipo, id) { this.sporchi.add(tipo + '\n' + id) }
  elimina(tipo, id) { this._t(tipo).delete(id); this.sporchi.delete(tipo + '\n' + id); this.via.add(tipo + '\n' + id) }
  sposta(tipo, da, a) {
    const t = this._t(tipo), v = t.get(da); if (!v) return
    const n = t.get(a)
    if (!n) t.set(a, v)
    else for (const k in v) if (typeof v[k] === 'number' && typeof n[k] === 'number' && ['soldi', 'banca', 'xp', 'msg'].includes(k)) n[k] += v[k]; else if (n[k] == null || n[k] === '') n[k] = v[k]
    this.sporchi.add(tipo + '\n' + a); this.elimina(tipo, da)
  }
  salva() {
    if (!this.sporchi.size && !this.via.size) return
    const s = [...this.sporchi], v = [...this.via]
    this.sql.exec('BEGIN')
    try {
      for (const k of s) { const [t, id] = k.split('\n'); const d = this._t(t).get(id); if (d) this.scrivi.run(t, id, JSON.stringify(d)) }
      for (const k of v) this.togli.run(...k.split('\n'))
      this.sql.exec('COMMIT')
      s.forEach(k => this.sporchi.delete(k)); v.forEach(k => this.via.delete(k))
    } catch (e) { this.sql.exec('ROLLBACK'); throw e }
  }
  /** copia di sicurezza, tiene le ultime 7 */
  backup(giorno) {
    if (this.cartella === ':memory:') return
    this.salva(); const dir = join(this.cartella, 'backup'); mkdirSync(dir, { recursive: true })
    const f = join(dir, `ossession-${giorno}.db`); if (existsSync(f)) rmSync(f)
    this.sql.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`)
    readdirSync(dir).filter(x => /^ossession-.*\.db$/.test(x)).sort().slice(0, -7).forEach(x => rmSync(join(dir, x)))
    return f
  }
  chiudi() { clearInterval(this.timer); this.salva(); this.sql.close() }
}
