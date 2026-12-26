// Prepara il pacco per portare il bot su un altro dispositivo. Va fatto a bot fermo: solo così l'archivio e il collegamento sono interi.
import { spawnSync } from 'node:child_process'
import { existsSync, statSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
export const NOME = 'ossession-trasloco.tgz'
export const segno = radice => join(radice, 'dati', 'traslocato.txt')
export const guasto = radice => join(radice, 'dati', 'trasloco-guasto.txt')
export function scrivania(radice, env = process.env) {
  const l = [env.OneDrive && join(env.OneDrive, 'Desktop'), env.USERPROFILE && join(env.USERPROFILE, 'OneDrive', 'Desktop'), env.USERPROFILE && join(env.USERPROFILE, 'Desktop')].filter(x => x && existsSync(x)), r = resolve(radice).toLowerCase()
  return l.find(x => r.startsWith(resolve(x).toLowerCase())) || l[0] || resolve(radice, '..')
}
export function impacchetta(radice, dove = scrivania(radice)) {
  const f = join(dove, NOME); try {
    if (!existsSync(join(radice, 'dati', 'sessione.db'))) throw Error('il bot qui non è collegato a WhatsApp'); rmSync(f, { force: true }); const w = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), cmd = process.platform === 'win32' && existsSync(w) ? w : 'tar'
    const r = spawnSync(cmd, ['-czf', f, '--exclude', 'dati/nuova', '--exclude', 'dati/precedente', '--exclude', 'dati/bot.log', '--exclude', 'dati/traslo*', ...['dati', 'fondatore.json', 'musica'].filter(x => existsSync(join(radice, x)))], { cwd: radice, windowsHide: true, encoding: 'utf8', timeout: 6e5 })
    if (r.error) throw r.error; if (r.status !== 0) throw Error((r.stderr || 'errore ' + r.status).trim().slice(0, 300)); const mb = statSync(f).size / 1048576; if (mb < .005) throw Error('il pacco è vuoto')
    writeFileSync(segno(radice), `Il bot adesso vive su un altro dispositivo.\nPer riaccenderlo qui: spegnilo di la, poi cancella questo file e apri AVVIA.\n`); return { f, mb }
  } catch (e) { rmSync(f, { force: true }); try { writeFileSync(guasto(radice), e.message) } catch { } return { errore: e.message } }
}
