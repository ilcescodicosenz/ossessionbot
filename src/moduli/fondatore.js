// Il fondatore può dare ordini senza il punto. Le azioni chiedono sempre conferma.
import { INTERRUTTORI, stop } from '../core.js'
import { pulisci, tag } from '../util.js'
const PERSONE = new Set(['ban', 'banna', 'kick', 'rimuovi', 'espelli', 'caccia', 'warn', 'ammonisci', 'avvertimento', 'muta', 'smuta', 'promuovi', 'retrocedi', 'tempadmin', 'banuser', 'unban', 'sbanna', 'perdona'])
const SOLE = new Set(['chiudi', 'apri', 'riavvia', 'proteggi', 'aggiorna'])
const SUBITO = new Set(['menu', 'ping', 'funzioni', 'guida', 'diagnosi', 'staff', 'quiz', 'gruppi'])
const ALTRI = { banna: 'ban', caccia: 'kick' }
export default bot => {
  const attesa = new Map()
  bot.isFondatore = id => bot.isOwner(id) && bot.cfg.fondatori.includes(bot.numero(id))
  const lancia = (m, testo) => bot.esegui(Object.assign(m, { testo: bot.cfg.prefisso + testo }))
  bot.ogniMessaggio(async m => {
    if (m.raw.key.fromMe || !m.testo || !bot.isFondatore(m.chi)) return
    if (Date.now() - Number(m.raw.messageTimestamp) * 1000 > 120000 || m.raw.isGroupStatus) return
    const k = m.chat + m.chi, a = attesa.get(k), t = pulisci(m.testo).replace(/[.!]+$/, '')
    if (a) {
      attesa.delete(k) // vale solo il messaggio subito dopo: un "sì" detto ad altri non fa partire niente
      if (Date.now() - a.t < 60000) {
        if (/^(si|si si|sicuro|sicurissimo|confermo|ok|certo|vai)$/.test(t)) { await lancia(a.m, a.testo); return false }
        if (/^(no|annulla|lascia stare)$/.test(t)) { await m.rispondi('👌 Annullato.'); return false }
      }
    }
    if (m.testo.startsWith(bot.cfg.prefisso) || (m.gruppo && bot.partite.has(m.chat))) return
    const [p, ...r] = m.testo.trim().split(/\s+/), c = pulisci(p).replace(/[^a-z]/g, ''), nome = ALTRI[c] || c, resto = r.join(' ')
    if (SUBITO.has(c) && !r.length) { await lancia(m, nome); return false }
    let cosa
    if (PERSONE.has(c) && m.gruppo) {
      const i = m.citati.find(x => !bot.isIo(x)) || (m.cit && r.length < 5 ? m.cit.chi : null); if (!i) return
      cosa = `*${nome}* su ${tag(i)} (${bot.nome(i)})`; m.citati = [i]
    } else if (SOLE.has(c) && !r.length) cosa = `*${nome}*`
    else if (['attiva', 'disattiva'].includes(c) && m.gruppo && r.length === 1 && Object.hasOwn(INTERRUTTORI, pulisci(r[0]))) cosa = `*${nome} ${pulisci(r[0])}*`
    else return
    attesa.set(k, { m, testo: `${nome} ${resto}`.trim(), t: Date.now() }); if (attesa.size > 100) attesa.delete(attesa.keys().next().value)
    await m.rispondi(`🤔 Sei sicuro? Vuoi fare ${cosa}?\n\nRispondi *sì* o *no*.`, { menziona: m.citati })
    return false
  }, true)
  bot.cmd(['fondatore', 'founder'], { cat: 'gruppo', desc: 'Chi ha creato il bot' }, m => m.rispondi(`👑 Fondatore di *${bot.cfg.nome}*: *${bot.cfg.creatore}*`))
}
