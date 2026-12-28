// Il fondatore può dare ordini senza il punto. Le azioni chiedono sempre conferma.
import { INTERRUTTORI, stop } from '../core.js'
import { pulisci, tag } from '../util.js'
const PERSONE = new Set(['ban', 'banna', 'kick', 'rimuovi', 'espelli', 'caccia', 'warn', 'ammonisci', 'avvertimento', 'muta', 'smuta', 'promuovi', 'retrocedi', 'tempadmin', 'banuser', 'unban', 'sbanna', 'perdona'])
const SOLE = new Set(['chiudi', 'apri', 'riavvia', 'proteggi', 'aggiorna'])
const SUBITO = new Set(['menu', 'ping', 'funzioni', 'guida', 'diagnosi', 'staff', 'quiz', 'gruppi'])
const ALTRI = { banna: 'ban', caccia: 'kick' }
/* con questi, detti a parole, prima chiede conferma */
const PERICOLO = new Set(['azzera', 'lascia', 'spegni', 'riavvia', 'chiuso', 'addowner', 'delowner', 'nuovolink', 'tornaindietro', 'trasloco', 'copiaimpostazioni', 'annuncio', 'community', 'soloio', 'bloccabuio', 'zittoovunque', 'aggiorna', 'clear', 'addmoney', 'spengo', 'blocca', 'privato', 'nomegruppo', 'fotogruppo', 'fotobot', 'nomebot', 'prefisso', 'puliscicommunity', 'inattivi', 'proteggi'])
/* queste invece sono comandi solo da sole o con una parola dopo: «ora» sì, «ora scrivi a Chiara…» no */
const A_META = new Set('ora ancora tutti gruppo gruppi giro notte lavoro lavora cerca chiama scegli domanda giornata serata indovina stasera musica play canzone saluta lancia mangia dormi ridi balla bacia prova vedi carica scrivi sto spara pubblica cambio vento oro forza pesca corsa sfida accetta approva paga dona compra vendo trova conosci guarda partite uscita uscite vengo notizie sogno conto spesa dividi festeggia vocale profilo frase nota impara programma ricordami spiega correggi'.split(' '))
const PRIVATI = new Set(['trucchi', 'vinco', 'dritte', 'chiaveia'])
/* parole di tutti i giorni che sono anche comandi: «bot amore mio» è un saluto, non un ordine */
export const COMUNI = new Set('come bot ia ai gpt cesco chi che cosa amore odio storia vero numero parola voce testo luogo mano fine carta stai mossa re basta scusa bene grazie allora sono sei ti mi il la un una perche quando dove quanto quanta secondo dimmi fammi senti sai puoi vai dai oggi ieri domani si no regalo bio verita famiglia guarda leggi errore boh idea ultimo sfida pace mai info fuori animale'.split(' '))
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
    if (m.testo.startsWith(bot.cfg.prefisso)) return; const nb = pulisci(bot.cfg.nome).split(' ')[0].replace(/\W/g, ''), suo = x => { const y = pulisci(x).replace(/[^a-z0-9]/g, ''); return y === 'bot' || y === nb || /^ossession/.test(y) }, tutte = m.testo.trim().split(/\s+/), chiamato = tutte.length > 1 && (suo(tutte[0]) || suo(tutte.at(-1))) || !!m.cit?.io && tutte.length < 4
    if (m.gruppo && bot.partite.has(m.chat) && !(chiamato && !m.cit?.io)) return
    const [p, ...r] = suo(tutte[0]) && tutte.length > 1 ? tutte.slice(1) : suo(tutte.at(-1)) && tutte.length > 1 ? tutte.slice(0, -1) : tutte, c = pulisci(p).replace(/[^a-z]/g, ''), nome = ALTRI[c] || c, resto = r.join(' ')
    if (SUBITO.has(c) && !r.length) { await lancia(m, nome); return false }
    let cosa
    if (PERSONE.has(c) && m.gruppo) {
      const i = m.citati.find(x => !bot.isIo(x)) || (m.cit && r.length < 5 ? m.cit.chi : null); if (!i) return
      cosa = `*${nome}* su ${tag(i)} (${bot.nome(i)})`; m.citati = [i]
    } else if (SOLE.has(c) && !r.length) cosa = `*${nome}*`
    else if (['attiva', 'disattiva'].includes(c) && m.gruppo && r.length === 1 && Object.hasOwn(INTERRUTTORI, pulisci(r[0]))) cosa = `*${nome} ${pulisci(r[0])}*`
    else if ((chiamato || !m.gruppo) && c.length > 1) {
      const x = bot.alias.get(pulisci(p).replace(/[^a-z0-9]/g, '')); if (!x || COMUNI.has(c) || /^Quanto sei/.test(x.desc) || /\?\s*$/.test(m.testo) && r.length > 1) return; if (!chiamato && r.length > 1 && (A_META.has(c) || r.length > 6)) return; if (chiamato && c === 'ora' && r.length > 2) return; const tagga = r.some(y => /^@/.test(y)) && /@/.test(x.uso || '') || m.cit && !m.cit.io, poche = r.length <= 1 || r.length <= 8 && x.uso && c.length > 3
      if (!(tagga || (chiamato ? poche : !r.length && ['proprietario', 'admin', 'protezioni', 'gruppo', 'utilita', 'classifiche'].includes(x.cat)))) return; if (PRIVATI.has(x.nome)) { if (!m.gruppo) return; return }
      if (!PERICOLO.has(x.nome) && !PERSONE.has(x.nome)) { await lancia(m, `${x.nome} ${resto}`.trim()); return false } if (PERSONE.has(x.nome) && !tagga) return; cosa = `*${x.nome}${resto ? ' ' + resto : ''}*`
    } else return
    attesa.set(k, { m, testo: `${nome} ${resto}`.trim(), t: Date.now() }); if (attesa.size > 100) attesa.delete(attesa.keys().next().value)
    await m.rispondi(`🤔 Sei sicuro? Vuoi fare ${cosa}?\n\nRispondi *sì* o *no*.`, { menziona: m.citati })
    return false
  }, true)
  bot.cmd(['fondatore', 'founder'], { cat: 'gruppo', desc: 'Chi ha creato il bot' }, m => bot.presentaCapo(m.chat, { m }))
}
