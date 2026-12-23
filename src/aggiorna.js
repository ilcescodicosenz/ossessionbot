// Aggiornamento da GitHub: scarica solo i file cambiati, li prova da parte e solo se funzionano li mette al posto dei vecchi.
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
export const FILE_OK = /^(?:src\/(?:moduli\/)?[a-z0-9_-]+\.(?:js|html)|media\/[a-z0-9_-]+\.jpg|prove\/[a-z0-9_-]+\.js|index\.js|avvio\.js|guardiano\.js|package\.json|avvia\.sh|LEGGIMI\.txt)$/i
export const impronta = b => createHash('sha256').update(b).digest('hex')
const lancia = (cmd, arg, opz) => new Promise((ok, ko) => { const p = spawn(cmd, arg, { stdio: ['ignore', 'pipe', 'pipe'], ...opz }); let o = ''; const f = d => { o = (o + d).slice(-600) }; p.stdout.on('data', f); p.stderr.on('data', f); const t = setTimeout(() => p.kill(), 300000); p.on('error', ko); p.on('close', c => { clearTimeout(t); c === 0 ? ok(o) : ko(Error(o.trim() || 'codice ' + c)) }) })
export class Aggiornatore {
  constructor(radice, sorgente) { this.radice = radice; this.base = `https://raw.githubusercontent.com/${sorgente}/` }
  async _prendi(f) { const r = await fetch(this.base + f + '?t=' + Date.now(), { signal: AbortSignal.timeout(30000) }); if (r.status === 404) throw Error('su GitHub non c’è ancora nessuna versione'); if (!r.ok) throw Error('GitHub risponde ' + r.status); return Buffer.from(await r.arrayBuffer()) }
  qui() { try { return JSON.parse(readFileSync(join(this.radice, 'versione.json'), 'utf8')) } catch { return { versione: '?', file: {} } } }
  async cerca() {
    const v = JSON.parse((await this._prendi('versione.json')).toString()), cambiati = []
    if (typeof v.versione !== 'string' || !v.file) throw Error('elenco dei file non valido')
    for (const [f, h] of Object.entries(v.file)) { if (!FILE_OK.test(f)) throw Error('file non ammesso: ' + f); const p = join(this.radice, f); if (!existsSync(p) || impronta(readFileSync(p)) !== h) cambiati.push(f) }
    return { ...v, cambiati, attuale: this.qui().versione }
  }
  async installa(v) {
    const { radice } = this, nuova = join(radice, 'dati', 'nuova'), prima = join(radice, 'dati', 'precedente')
    rmSync(nuova, { recursive: true, force: true })
    try {
      for (const f of Object.keys(v.file)) { const d = join(nuova, f); mkdirSync(dirname(d), { recursive: true }); if (v.cambiati.includes(f)) { const b = await this._prendi(f); if (impronta(b) !== v.file[f]) throw Error('file scaricato male: ' + f); writeFileSync(d, b) } else cpSync(join(radice, f), d) }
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
      writeFileSync(join(radice, 'versione.json'), JSON.stringify({ versione: v.versione, novita: v.novita, file: v.file }, null, 1))
    } finally { rmSync(nuova, { recursive: true, force: true }) }
  }
  indietro() { const p = join(this.radice, 'dati', 'precedente'); if (!existsSync(p)) throw Error('non c’è una versione precedente'); cpSync(p, this.radice, { recursive: true }); rmSync(p, { recursive: true, force: true }) }
}
