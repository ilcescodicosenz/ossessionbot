// Archivio su SQLite (già dentro Node, niente da installare). Scritture in blocco e atomiche:
// se salta la corrente si perdono al massimo 2 secondi, mai tutto il file come con i vecchi database.json
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readdirSync, rmSync, existsSync, renameSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'

export class Archivio {
  constructor(cartella) {
    this.cartella = cartella
    if (cartella !== ':memory:') mkdirSync(cartella, { recursive: true })
    this.sql = cartella === ':memory:' ? this._apri(cartella) : this._apriSicuro(join(cartella, 'ossession.db'))
    this.scrivi = this.sql.prepare('INSERT INTO doc VALUES(?,?,?) ON CONFLICT(tipo,id) DO UPDATE SET json=excluded.json')
    this.togli = this.sql.prepare('DELETE FROM doc WHERE tipo=? AND id=?')
    this.mem = new Map(); this.sporchi = new Set(); this.via = new Set()
    for (const r of this.sql.prepare('SELECT * FROM doc').all()) {
      try { this._t(r.tipo).set(r.id, JSON.parse(r.json)) } catch { /* riga rovinata: la saltiamo */ }
    }
    this.timer = setInterval(() => { try { this.salva(); this.falliti = 0 } catch (e) { if ((this.falliti = (this.falliti || 0) + 1) % 30 === 1) { console.log('salvataggio:', e.message); this.suErrore?.(e) } } }, 2000); this.timer.unref() // disco pieno o occupato: riprova, non si spegne
  }
  _apri(f) {
    const s = new DatabaseSync(f); try { s.exec(`PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;
      CREATE TABLE IF NOT EXISTS doc(tipo TEXT, id TEXT, json TEXT, PRIMARY KEY(tipo,id)) WITHOUT ROWID;`); if (f !== ':memory:') { const r = Object.values(s.prepare('PRAGMA quick_check(1)').get())[0]; if (r !== 'ok') throw Error('archivio rovinato: ' + r) } return s } catch (e) { try { s.close() } catch { } throw e }
  }
  /** se l'archivio è rovinato lo mette da parte (non lo cancella) e riparte dalla copia buona più recente */
  _apriSicuro(f) {
    try { return this._apri(f) } catch (e) {
      if (!/malformed|not a database|rovinato|corrupt/i.test(e.message)) throw e
      const da = `${f}.rovinato-${Date.now()}`; if (existsSync(f)) renameSync(f, da); for (const x of ['-wal', '-shm']) if (existsSync(f + x)) renameSync(f + x, da + x)
      const dir = join(this.cartella, 'backup'), l = existsSync(dir) ? readdirSync(dir).filter(x => /^ossession-.*\.db$/.test(x)).sort().reverse() : []
      for (const x of l) try { copyFileSync(join(dir, x), f); const s = this._apri(f); this.ripristinato = x; return s } catch { rmSync(f, { force: true }); for (const y of ['-wal', '-shm']) rmSync(f + y, { force: true }) }
      this.ripristinato = 'vuoto'; return this._apri(f)
    }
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
