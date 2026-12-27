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
import { tieni } from './src/sveglio.js'
import { impacchetta, segno, guasto } from './src/trasloco.js'
import { insieme, possibile } from './src/windows.js'
import { existsSync, readFileSync, rmSync } from 'node:fs'

const radice = dirname(fileURLToPath(import.meta.url)), dati = join(radice, 'dati')
/* traslocato sul telefono: qui non deve riaccendersi, se no WhatsApp li scollega tutti e due */
if (possibile && existsSync(segno(radice))) { console.log('\n   ' + readFileSync(segno(radice), 'utf8').replace(/\n/g, '\n   ') + '\n   Il file da cancellare: dati\\traslocato.txt\n'); process.exit(78) }
const { cfg, salva, pulisciFile } = apriConfig(join(dati, 'impostazioni.json'), join(radice, 'fondatore.json'))
const db = new Archivio(dati)
const bot = carica(new Bot({ db, cfg, lib, salvaCfg: salva }))
bot.cartella = radice
bot.aggiornatore = new Aggiornatore(radice, cfg.aggiornaDa)
const wa = new Collegamento(bot, dati)
let esco; bot.esci = async c => { if (esco) return; esco = true; setTimeout(() => process.exit(c), 8000); try { bot.fotoPartite?.(); db.salva() } catch { } await wa.chiudi(); try { db.chiudi() } catch { } if (bot.trasloca) { const r = impacchetta(radice); if (r.errore) c = 77; else if (possibile) await insieme(radice, false).catch(() => { }) } process.exit(c) }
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
setInterval(() => bot.battito(), 20000); setInterval(() => bot.partite.controlla(), 3000)
/* dice al guardiano che è vivo; se si pianta davvero, il guardiano lo riaccende */
setInterval(() => { try { process.send?.('vivo') } catch { } }, 15000)
/* un proprietario tolto si cancella dai file e dall'archivio, qualche secondo dopo il collegamento */
const scorda = () => { for (const n of pulisciFile()) { bot.scorda(n); bot.log('proprietario', 'Numero tolto da tutti i file') } }
scorda(); bot.ogniMinuto(scorda)
if (existsSync(guasto(radice))) { const t = readFileSync(guasto(radice), 'utf8'); rmSync(guasto(radice), { force: true }); setTimeout(() => bot.avvisaOwner?.(`📦 Il pacco per il trasloco non è venuto, quindi sono rimasto acceso sul PC.\nMotivo: ${t}\n\nMandalo a Claude.`), 25000).unref?.() }
if (db.ripristinato) setTimeout(() => bot.avvisaOwner?.(db.ripristinato === 'vuoto' ? '🛟 L’archivio era rovinato e non c’erano copie: sono ripartito da zero. Il file vecchio è conservato nella cartella dati.' : `🛟 L’archivio era rovinato: sono ripartito dalla copia *${db.ripristinato}*. Il file vecchio è conservato.`), 60000)
db.suErrore = e => bot.guasto('salvataggio', e)
bot.sveglio = si => tieni(si, t => bot.log('sveglio', t)); if (cfg.tieniSveglio !== false) bot.sveglio(true)
/* memoria: se cresce troppo si riavvia da solo, in un momento tranquillo */
bot.ogniMinuto(() => { const mb = process.memoryUsage().rss / 1048576; if (mb > 1500 || mb > 900 && bot.calmo() && Date.now() - bot.avvio > 36e5) { bot.log('memoria', `${Math.round(mb)} MB: riparto pulito`); return bot.esci(77) } })
const esci = c => bot.esci(c)
process.on('SIGINT', () => esci(0)); process.on('SIGTERM', () => esci(0)); process.on('SIGHUP', () => esci(0))
process.on('unhandledRejection', e => bot.guasto('imprevisto', e))
process.on('uncaughtException', e => { bot.guasto('imprevisto', e); try { bot.fotoPartite?.(); db.salva() } catch { } setTimeout(() => process.exit(77), 500) })
