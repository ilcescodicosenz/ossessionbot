// Banca sicura: PIN personale per le operazioni grosse. Nessun limite giornaliero: con il PIN si manda quanto si vuole, saldo permettendo.
// Il PIN non si scrive mai in gruppo: sopra la soglia l'operazione resta in attesa e si conferma in privato.
// Nel database finisce solo l'impronta (scrypt con sale), mai il PIN in chiaro, e non finisce nei messaggi.
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { stop } from './core.js'
import { num, durata } from './util.js'

/* soglie di partenza, cambiabili da configurazione: sogliaPin, sogliaPinObbligo */
export const PIN_BASE = { soglia: 5000, obbligo: 10000 }
const ATTESA_CONFERMA = 5 * 6e4, TENTATIVI = 3
const intero = (v, base) => Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : base
export const soglie = bot => ({
  soglia: intero(bot.cfg?.sogliaPin, PIN_BASE.soglia),
  obbligo: Math.max(intero(bot.cfg?.sogliaPin, PIN_BASE.soglia), intero(bot.cfg?.sogliaPinObbligo, PIN_BASE.obbligo)),
})
const P = bot => bot.cfg?.prefisso || '.', d = '💎'
const salva = (bot, i) => bot.db.tocca('utente', i)
export const haPin = u => !!(u?.pinbanca?.h && u?.pinbanca?.s)
const esente = (bot, m) => !!m.owner || !!bot.infinito?.(m.chi)

/* ---------- il PIN: formato, impronta, controllo ---------- */
export const pinValido = pin => {
  if (!/^\d{4,6}$/.test(pin || '')) return 'Il PIN deve avere da 4 a 6 cifre, solo numeri.'
  if (/^(\d)\1+$/.test(pin)) return 'Troppo facile: non usare la stessa cifra ripetuta.'
  const su = '0123456789', giu = '9876543210'
  if (su.includes(pin) || giu.includes(pin)) return 'Troppo facile: non usare cifre in fila.'
  return null
}
const impronta = (pin, sale) => scryptSync(pin, sale, 32, { N: 16384, r: 8, p: 1 })
export const impostaPin = (bot, m, pin) => {
  const guaio = pinValido(pin); if (guaio) stop(`🔐 ${guaio}`)
  const sale = randomBytes(16)
  m.u.pinbanca = { s: sale.toString('base64'), h: impronta(pin, sale).toString('base64'), err: 0, blocchi: 0, fino: 0, t: Date.now() }
  salva(bot, m.chi)
}
export const togliPin = (bot, i) => { const u = bot.utente(i); if (!haPin(u)) return false; delete u.pinbanca; salva(bot, i); return true }
export const sbloccaPin = (bot, i) => { const u = bot.utente(i); if (!haPin(u)) return false; u.pinbanca.err = 0; u.pinbanca.blocchi = 0; u.pinbanca.fino = 0; salva(bot, i); return true }

/* vero se il PIN è giusto; se è sbagliato conta il tentativo e dopo tre blocca per un po', ogni volta di più */
export const verificaPin = (bot, m, pin) => {
  const p = m.u.pinbanca; if (!haPin(m.u)) return false
  if (p.fino > Date.now()) stop(`🔒 PIN bloccato per troppi tentativi. Riprova tra *${durata(p.fino - Date.now())}*, oppure chiedi al proprietario di sbloccartelo.`)
  let giusto = false
  try { const a = impronta(String(pin || ''), Buffer.from(p.s, 'base64')), b = Buffer.from(p.h, 'base64'); giusto = a.length === b.length && timingSafeEqual(a, b) } catch { giusto = false }
  if (giusto) { if (p.err || p.blocchi) { p.err = 0; p.blocchi = 0; salva(bot, m.chi) } return true }
  p.err = (p.err || 0) + 1
  if (p.err >= TENTATIVI) {
    p.blocchi = (p.blocchi || 0) + 1; p.err = 0
    p.fino = Date.now() + Math.min(60, 5 * 2 ** (p.blocchi - 1)) * 6e4
    salva(bot, m.chi)
    stop(`🔒 PIN sbagliato. Troppi tentativi: banca bloccata per *${durata(p.fino - Date.now())}*. Il proprietario può sbloccartela prima.`)
  }
  salva(bot, m.chi)
  stop(`🔐 PIN sbagliato. ${TENTATIVI - p.err === 1 ? 'Ancora un tentativo' : `Ancora ${TENTATIVI - p.err} tentativi`} e la banca si blocca per un po'.`)
}

/* ---------- sopra la soglia si conferma in privato, mai col PIN in gruppo ---------- */
/* 'no' = si fa subito, 'pin' = serve la conferma in privato, 'imposta' = prima va impostato un PIN */
export const servePin = (bot, m, n) => {
  const { soglia, obbligo } = soglie(bot)
  if (n <= soglia) return 'no'
  if (haPin(m.u)) return 'pin'
  return n > obbligo && !esente(bot, m) ? 'imposta' : 'no'
}
export const messaggioImposta = (bot, n) => `🔐 Per muovere *${num(n)}* ${d} in una volta serve il PIN della banca: così, se qualcuno prende il tuo telefono, non ti svuota il conto.\n\nScrivimi *in privato* (non qui nel gruppo):\n*${P(bot)}pinbanca imposta 1234*\ncon un PIN tuo di 4-6 cifre. Poi rifai l'operazione.`

const inAttesa = new Map() // una conferma alla volta per persona: { chat, cosa, fai, fino }
export const chiediConferma = (bot, m, cosa, fai) => {
  inAttesa.set(m.chi, { chat: m.chat, gruppo: !!m.gruppo, cosa, fai, fino: Date.now() + ATTESA_CONFERMA })
  if (inAttesa.size > 500) for (const [k, v] of inAttesa) if (v.fino < Date.now()) inAttesa.delete(k)
  return m.gruppo
    ? `🔐 *Serve il tuo PIN* per ${cosa}.\nNon scriverlo qui nel gruppo: scrivimi *in privato* entro 5 minuti:\n*${P(bot)}conferma* seguito dal tuo PIN\n\nPer annullare, in privato: *${P(bot)}conferma annulla*`
    : `🔐 *Serve il tuo PIN* per ${cosa}.\nConferma entro 5 minuti con *${P(bot)}conferma* seguito dal tuo PIN, oppure annulla con *${P(bot)}conferma annulla*.`
}
export const confermaInAttesa = m => { const x = inAttesa.get(m.chi); return x && x.fino > Date.now() ? x : null }

/* da chiamare in privato: controlla il PIN e solo allora esegue davvero l'operazione */
export const confermaPin = async (bot, m, pin) => {
  const x = confermaInAttesa(m)
  if (!x) { inAttesa.delete(m.chi); stop(`🔐 Non c'è nessuna operazione in attesa di conferma, o sono passati più di 5 minuti.\nRifai l'operazione e poi conferma subito.`) }
  verificaPin(bot, m, pin) // se è sbagliato si ferma qui, con il conto dei tentativi
  inAttesa.delete(m.chi)
  const esito = await x.fai() // { privato, gruppo, menziona } oppure una frase sola
  const r = typeof esito === 'string' ? { privato: esito } : esito || {}
  if (r.gruppo && x.chat !== m.chat) await bot.manda(x.chat, r.gruppo, { menziona: r.menziona || [] }).catch(() => {})
  return r.privato || '✅ Fatto.'
}
export const annullaConferma = m => inAttesa.delete(m.chi)
