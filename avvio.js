// Accende il bot di nascosto (niente finestra nera) e apre il pannello.
import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync, mkdirSync } from 'node:fs'
const radice = dirname(fileURLToPath(import.meta.url)), zitto = process.argv.includes('--silenzioso')
let porta = 3330; try { porta = JSON.parse(readFileSync(join(radice, 'dati', 'impostazioni.json'), 'utf8')).porta || 3330 } catch { }
const u = `http://localhost:${porta}`
const vivo = async () => { try { return (await fetch(`http://127.0.0.1:${porta}/api/stato`, { headers: { 'x-ossession': '1' }, signal: AbortSignal.timeout(1500) })).ok } catch { return false } }
const apri = () => { if (zitto || process.env.NIENTE_BROWSER) return; const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', u]] : process.platform === 'darwin' ? ['open', [u]] : ['xdg-open', [u]]; spawn(c, a, { stdio: 'ignore', detached: true, windowsHide: true }).on('error', () => console.log('Apri ' + u)).unref() }
if (!await vivo()) {
  console.log('\n   Accendo Ossession Bot...'); mkdirSync(join(radice, 'dati'), { recursive: true })
  spawn(process.execPath, [join(radice, 'guardiano.js')], { cwd: radice, detached: true, windowsHide: true, stdio: 'ignore' }).unref()
  let ok = false; for (let i = 0; i < 45 && !(ok = await vivo()); i++) await new Promise(r => setTimeout(r, 1000))
  if (!ok) { const l = join(radice, 'dati', 'bot.log'); console.log('\n   Il bot non si accende. Manda a Claude una foto di queste righe:\n\n' + (existsSync(l) ? readFileSync(l, 'utf8').slice(-1500) : 'nessun registro')); process.exit(1) }
}
apri(); console.log('\n   Acceso. Questa finestra si chiude da sola.\n'); setTimeout(() => process.exit(0), 1200)
