// Tiene acceso il bot: se si ferma per un errore o per un aggiornamento lo riaccende.
import { spawn } from 'node:child_process'
import { openSync, closeSync, statSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const radice = dirname(fileURLToPath(import.meta.url)), reg = join(radice, 'dati', 'bot.log'); mkdirSync(join(radice, 'dati'), { recursive: true })
let cadute = []
const parti = () => {
  let modo = 'a'; try { if (statSync(reg).size > 1e6) modo = 'w' } catch { }
  const f = openSync(reg, modo), p = spawn(process.execPath, ['--no-warnings', join(radice, 'index.js')], { cwd: radice, windowsHide: true, stdio: ['ignore', f, f, 'ipc'], env: { ...process.env, RIAVVIO: '1' } })
  closeSync(f)
  /* conta i giri senza notizie, non l'orologio: così la sospensione del PC non sembra un blocco */
  let zitto = 0, parlato = false; p.on('message', () => { zitto = 0; parlato = true }); const occhio = setInterval(() => { if (parlato && ++zitto >= 12) { zitto = 0; p.kill('SIGKILL') } }, 20000); p.on('exit', () => clearInterval(occhio))
  p.on('error', () => process.exit(1))
  p.on('exit', c => {
    if (c === 0 || c === 78) process.exit(0)
    if (c === 77) return setTimeout(parti, 1500)
    const o = Date.now(); cadute = cadute.filter(t => o - t < 6e5); cadute.push(o)
    if (cadute.length === 4) return import('./src/aggiorna.js').then(x => new x.Aggiornatore(radice, '').indietro()).catch(() => { }).then(() => setTimeout(parti, 3000))
    if (cadute.length > 8) process.exit(1)
    setTimeout(parti, Math.min(60000, 3000 * cadute.length))
  })
}
parti()
