// Aggiornamento da GitHub: scarica solo i file cambiati, li prova da parte e solo se funzionano li mette al posto dei vecchi.
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
export const FILE_OK = /^(?:src\/(?:moduli\/)?[a-z0-9_-]+\.(?:js|html)|media\/[a-z0-9_-]+\.jpg|prove\/[a-z0-9_-]+\.js|index\.js|avvio\.js|guardiano\.js|package\.json|avvia\.sh|LEGGIMI\.txt)$/i
export const impronta = b => createHash('sha256').update(b).digest('hex')
/* la stessa impronta che GitHub calcola da solo per ogni file: così si vede qualsiasi modifica, chiunque l'abbia fatta */
export const improntaGit = b => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const uguale = (b, h) => (h.length === 40 ? improntaGit(b) : impronta(b)) === h
const lancia = (cmd, arg, opz) => new Promise((ok, ko) => { const p = spawn(cmd, arg, { stdio: ['ignore', 'pipe', 'pipe'], ...opz }); let o = ''; const f = d => { o = (o + d).slice(-600) }; p.stdout.on('data', f); p.stderr.on('data', f); const t = setTimeout(() => p.kill(), 300000); p.on('error', ko); p.on('close', c => { clearTimeout(t); c === 0 ? ok(o) : ko(Error(o.trim() || 'codice ' + c)) }) })
export class Aggiornatore {
  constructor(radice, sorgente) { this.radice = radice; this.base = `https://raw.githubusercontent.com/${sorgente}/`; const [a, b, ...c] = sorgente.split('/'); this.repo = `${a}/${b}`; this.ramo = c.join('/') || 'main' }
  async _api(u) { const r = await fetch(`https://api.github.com/repos/${this.repo}/${u}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'ossession-bot' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('GitHub risponde ' + r.status); return r.json() }
  async _prendi(f, sha) { const r = await fetch((sha ? `https://raw.githubusercontent.com/${this.repo}/${sha}/` : this.base) + f + '?t=' + Date.now(), { signal: AbortSignal.timeout(30000) }); if (r.status === 404) throw Error('su GitHub non c’è ancora nessuna versione'); if (!r.ok) throw Error('GitHub risponde ' + r.status); return Buffer.from(await r.arrayBuffer()) }
  qui() { try { return JSON.parse(readFileSync(join(this.radice, 'versione.json'), 'utf8')) } catch { return { versione: '?', file: {} } } }
  async cerca() {
    const io = this.qui(); let v
    try { // guarda i file uno per uno, all'ultima modifica pubblicata
      const c = await this._api('commits/' + encodeURIComponent(this.ramo)), t = await this._api(`git/trees/${c.sha}?recursive=1`); if (t.truncated) throw Error('elenco incompleto')
      const file = Object.fromEntries(t.tree.filter(x => x.type === 'blob' && FILE_OK.test(x.path)).map(x => [x.path, x.sha])), info = JSON.parse((await this._prendi('versione.json', c.sha)).toString())
      v = { versione: String(info.versione), novita: info.versione === io.versione ? String(c.commit.message).split('\n')[0].slice(0, 300) : info.novita, file, id: c.sha }
    } catch (e) { v = JSON.parse((await this._prendi('versione.json')).toString()); v.id = v.versione; if (io.id && v.versione === io.versione) return { ...v, cambiati: [], attuale: io.versione, nome: v.versione } } // riserva: l'elenco preparato a mano
    if (typeof v.versione !== 'string' || !v.file || !v.file['index.js']) throw Error('elenco dei file non valido')
    const cambiati = []; for (const [f, h] of Object.entries(v.file)) { if (!FILE_OK.test(f)) throw Error('file non ammesso: ' + f); const p = join(this.radice, f); if (!existsSync(p) || !uguale(readFileSync(p), h)) cambiati.push(f) }
    return { ...v, cambiati, attuale: io.versione, nome: v.versione + (v.id.length === 40 ? ` · ${v.id.slice(0, 7)}` : '') }
  }
  async installa(v) {
    const { radice } = this, nuova = join(radice, 'dati', 'nuova'), prima = join(radice, 'dati', 'precedente')
    rmSync(nuova, { recursive: true, force: true })
    try {
      for (const f of Object.keys(v.file)) { const d = join(nuova, f); mkdirSync(dirname(d), { recursive: true }); if (v.cambiati.includes(f)) { const b = await this._prendi(f, v.id?.length === 40 ? v.id : ''); if (!uguale(b, v.file[f])) throw Error('file scaricato male: ' + f); writeFileSync(d, b) } else cpSync(join(radice, f), d) }
      const dip = x => { try { const p = JSON.parse(readFileSync(join(x, 'package.json'), 'utf8')); return JSON.stringify([p.dependencies, p.optionalDependencies]) } catch { return '' } }
      const pezzi = dip(nuova) !== dip(radice)
      await lancia(process.execPath, ['--no-warnings', join(nuova, 'prove', 'controllo.js')], { cwd: nuova }) // la nuova versione deve accendersi
      rmSync(prima, { recursive: true, force: true })
      for (const f of v.cambiati) if (existsSync(join(radice, f))) { mkdirSync(dirname(join(prima, f)), { recursive: true }); cpSync(join(radice, f), join(prima, f)) }
      if (existsSync(join(radice, 'versione.json'))) { mkdirSync(prima, { recursive: true }); cpSync(join(radice, 'versione.json'), join(prima, 'versione.json')) }
      try {
        for (const f of v.cambiati) { mkdirSync(dirname(join(radice, f)), { recursive: true }); cpSync(join(nuova, f), join(radice, f)) }
        if (pezzi) await lancia('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: radice, shell: process.platform === 'win32' })
      } catch (e) { cpSync(prima, radice, { recursive: true }); throw e }
      writeFileSync(join(radice, 'versione.json'), JSON.stringify({ versione: v.versione, novita: v.novita, id: v.id, file: v.file }, null, 1))
    } finally { rmSync(nuova, { recursive: true, force: true }) }
  }
  salta() { try { return readFileSync(join(this.radice, 'dati', 'salta.txt'), 'utf8').trim() } catch { return '' } }
  indietro() { const p = join(this.radice, 'dati', 'precedente'); if (!existsSync(p)) throw Error('non c’è una versione precedente'); writeFileSync(join(this.radice, 'dati', 'salta.txt'), this.qui().id || this.qui().versione); cpSync(p, this.radice, { recursive: true }); rmSync(p, { recursive: true, force: true }) }
}
