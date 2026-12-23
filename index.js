// OSSESSION BOT 3.0
import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Archivio } from './src/db.js'
import { apriConfig } from './src/config.js'
import { Bot } from './src/core.js'
import { carica } from './src/carica.js'
import { pannello } from './src/pannello.js'
import { Aggiornatore } from './src/aggiorna.js'
import { Segnala } from './src/segnala.js'
import { Telegram } from './src/telegram.js'
import { lib, Collegamento } from './src/wa.js'

const radice = dirname(fileURLToPath(import.meta.url)), dati = join(radice, 'dati')
const { cfg, salva } = apriConfig(join(dati, 'impostazioni.json'), join(radice, 'fondatore.json'))
const db = new Archivio(dati)
const bot = carica(new Bot({ db, cfg, lib, salvaCfg: salva }))
bot.cartella = radice
bot.aggiornatore = new Aggiornatore(radice, cfg.aggiornaDa)
const wa = new Collegamento(bot, dati)
let esco; bot.esci = async c => { if (esco) return; esco = true; setTimeout(() => process.exit(c), 8000); try { db.salva() } catch { } await wa.chiudi(); try { db.chiudi() } catch { } process.exit(c) }
new Segnala(bot, cfg.aggiornaDa.split('/').slice(0, 2).join('/'))
const tele = new Telegram(bot, wa); tele.avvia(); setInterval(() => tele.guarda().catch(() => { }), 20000)
const apri = u => { if (process.env.NIENTE_BROWSER || process.env.TERMUX_VERSION) return; const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', u]] : process.platform === 'darwin' ? ['open', [u]] : ['xdg-open', [u]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => { }).unref() }

const srv = pannello(bot, wa, radice); let porta = cfg.porta
srv.on('error', e => { if (e.code === 'EADDRINUSE' && porta < cfg.porta + 1) { console.log('\n⚠️  Il bot è già acceso in un’altra finestra. Chiudi quella e riprova.\n'); process.exit(78) } throw e })
srv.listen(porta, '127.0.0.1', () => {
  const u = `http://localhost:${porta}`
  console.log(`\n   ⟆ OSSESSION BOT ${bot.aggiornatore.qui().versione} ⟇ ✦   ${bot.comandi.size} comandi\n\n   Pannello:  ${u}\n`)
  if (!process.env.RIAVVIO) apri(u)
  wa.avvia().catch(e => { bot.guasto('avvio', e); bot.stato.avviso = 'Avvio non riuscito: ' + e.message })
})
setInterval(() => bot.battito(), 20000)
const esci = c => bot.esci(c)
process.on('SIGINT', () => esci(0)); process.on('SIGTERM', () => esci(0)); process.on('SIGHUP', () => esci(0))
process.on('unhandledRejection', e => bot.guasto('imprevisto', e))
process.on('uncaughtException', e => { bot.guasto('imprevisto', e); try { db.salva() } catch { } setTimeout(() => process.exit(77), 500) })
