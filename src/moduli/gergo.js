// Il bot impara come scrivete: «sts» è stasera, «cmq» è comunque, e le parole che usate solo voi. Se sbaglia lo correggete in chat.
import { stop } from '../core.js'
import { pulisci, taglia } from '../util.js'
import { BRUTTE } from '../giudizio.js'
import { sciogli, presenti, SIGLE } from '../gergo.js'
const PRIVATO = /\b(?:tumore|malat|depress|incint|gay|lesbic|indirizzo|password|debit|arrestat|droga|coca\b|fumo\b)\w*|https?:|\d{5,}/i
/* «sts vuol dire stasera», «sts sta per stasera», «sts = stasera» */
const SPIEGA = /^(?:(?:ehi |no |guarda )?bot[ ,]+)?(?:no[ ,]+)?["«“]?([\p{L}][\p{L}\p{N}]{0,14})["»”]?\s*(?:=|(?:vuol(?:e)? dire|significa|sta per|intendo|si intende)\s*:?)\s*["«“]?([\p{L}][\p{L}\p{N} '’,]{1,45})["»”]?[.!]*$/iu
export default bot => {
  const P = () => bot.cfg.prefisso, D = c => bot.db.doc('gergo', c, { l: {} }), suoi = c => bot.db.leggi('gergo', c)?.l || {}, NO = /^(?:bot|si|no|e|o|a|i|il|la|lo|le|un|io|tu|lui|lei|noi|voi|che|chi|cosa|questo|quello|amore|ti|mi|ci)$/
  const significati = c => Object.fromEntries(Object.entries(suoi(c)).map(([k, v]) => [k, v.s]))
  /** segna una parola del gruppo; ritorna falso se non va bene */
  bot.segnaGergo = (c, parola, senso, mano) => {
    const k = pulisci(parola).trim(), s = taglia(String(senso || '').replace(/[«»"“”*_§]/g, '').replace(/\s+/g, ' ').trim(), 45); if (!/^[a-z][a-z0-9]{1,14}$/.test(k) || s.length < 2 || NO.test(k) || BRUTTE.test(k + ' ' + s) || PRIVATO.test(k + ' ' + s) || pulisci(s) === k) return false
    if (bot.membri(c).some(i => { const n = pulisci(bot.nome(i)).split(' ')[0]; return n.length > 2 && (n === k || pulisci(s).split(' ').includes(n)) })) return false
    const d = D(c), v = d.l[k]; if (!mano && (v?.mano || SIGLE[k])) return false; d.l[k] = { s, t: Date.now(), ...(mano ? { mano: 1 } : {}) }; const l = Object.entries(d.l); if (l.length > 80) d.l = Object.fromEntries(l.sort((a, b) => (b[1].mano || 0) - (a[1].mano || 0) || b[1].t - a[1].t).slice(0, 70)); bot.db.tocca('gergo', c); return true
  }
  /** la nota per l'IA: solo le sigle che ci sono davvero in quei messaggi */
  bot.gergoIn = (c, testo) => { const l = presenti(testo, c ? significati(c) : {}).slice(0, 25); return `${l.length ? `\n\nCOME SCRIVONO QUI. In questi messaggi: ${l.map(([k, s]) => `«${k}» = ${s}`).join('; ')}.` : ''}\nSe trovi un’altra parola accorciata, capiscila dal discorso. Se proprio non si capisce, chiedi con naturalezza cosa vuol dire: non tirare a indovinare.` }
  bot.sciogli = (c, t) => sciogli(t, significati(c))
  bot.ogniMessaggio(async m => {
    if (m.raw.key.fromMe || !m.testo || m.testo.startsWith(P()) || m.testo.length > 300) return; const mio = !m.gruppo || !!m.cit?.io || /^\W*(?:(?:ehi|oh|hey|ciao|senti|scusa)[ ,]+)?bot\b|\bbot\W*$/i.test(m.testo)
    /* durante un gioco le risposte restano come sono scritte */
    if (m.gruppo && bot.partite.has(m.chat)) return
    if (m.gruppo) { const x = SPIEGA.exec(m.testo.trim()); if (x && (mio || /vuol|sta per/i.test(m.testo)) && x[2].split(/\s+/).length <= 5 && bot.segnaGergo(m.chat, x[1], x[2], true)) { await m.reagisci('✍️'); if (mio) { await m.rispondi(`✍️ Segnato: *${pulisci(x[1])}* vuol dire ${taglia(x[2], 45)}.`); return false } return } }
    if (mio) { const t = sciogli(m.testo, m.gruppo ? significati(m.chat) : {}); if (t !== m.testo) { m.scritto = m.testo; m.testo = t } }
  }, true)
  bot.cmd(['gergo', 'abbreviazioni', 'slang'], { cat: 'ia', gruppo: 1, pausa: 3, desc: 'Le parole e le abbreviazioni del gruppo che il bot ha imparato', uso: 'sts = stasera' }, m => {
    const t = m.resto.trim(), via = /^(?:togli|cancella|via)\s+(\S+)/i.exec(t), d = D(m.chat)
    if (via) { const k = pulisci(via[1]); if (!d.l[k]) stop(`Non ce l’ho. Guarda l’elenco: *${P()}gergo*`); delete d.l[k]; bot.db.tocca('gergo', m.chat); return m.rispondi(`🧹 Dimenticata: *${k}*.`) }
    if (t) { const x = /^(\S+)\s*(?:=|:|vuol dire|significa)\s*(.+)$/i.exec(t); if (!x) stop(`Così: *${P()}gergo sts = stasera*`); if (!bot.segnaGergo(m.chat, x[1], x[2], true)) stop('✋ Questa non la segno: niente nomi di persone, offese o cose private.'); return m.rispondi(`✍️ Segnato: *${pulisci(x[1])}* vuol dire ${taglia(x[2], 45)}.`) }
    const l = Object.entries(d.l).sort((a, b) => a[0].localeCompare(b[0])); return m.rispondi(`🗣️ *COME PARLATE*\n\n${l.length ? l.slice(0, 60).map(([k, v]) => `▸ *${k}* = ${v.s}`).join('\n') : 'Di parole solo vostre non ne ho ancora: le imparo leggendovi.'}\n\nLe più comuni le so già: sts, cmq, nn, dmn, xke, qnd…\n\nInsegnamene una: *${P()}gergo sts = stasera*\nÈ sbagliata: *${P()}gergo togli sts*`)
  })
}
