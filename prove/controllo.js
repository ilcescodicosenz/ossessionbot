// Controllo veloce: il bot si carica e risponde? Usato prima di installare un aggiornamento.
import { Archivio } from '../src/db.js'
import { Bot } from '../src/core.js'
import { BASE } from '../src/config.js'
import { carica } from '../src/carica.js'
const bot = carica(new Bot({ db: new Archivio(':memory:'), cfg: structuredClone(BASE), pausa: [0, 0], log() { }, lib: { normalizeMessageContent: m => m } })), out = []
bot.cfg.privatoAltri = true
bot.sock = { user: { id: '1@s.whatsapp.net' }, sendMessage: async (c, x) => { out.push(x); return { key: { id: 'a' } } } }
await bot.ricevi({ key: { remoteJid: '393330000000@s.whatsapp.net', id: 'x' }, message: { conversation: bot.cfg.prefisso + 'menu' }, messageTimestamp: Date.now() / 1000 })
if (!out.length || bot.conta.errori || bot.comandi.size < 100) { console.error('La nuova versione non risponde', bot.registro[0]?.testo || ''); process.exit(1) }
process.exit(0)
