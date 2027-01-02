// L'organizzatore: quando in chat qualcuno dice «usciamo sts?» mette insieme da solo cosa, dove, a che ora e chi viene. Una scheda sola, che si aggiorna: niente domande a raffica.
import { stop } from '../core.js'
import { pulisci, tag, taglia, istante, quando } from '../util.js'
const GG = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'], CHIARO = /\b(?:usciamo|si esce|chi esce|usciremo|organizziamo|chi viene|chi si unisce|chi c e|ci siete|venite|andiamo|si va|ci vediamo|ci becchiamo|facciamo qualcosa|che si fa)\b/, GIORNO = /\b(oggi|oggi pomeriggio|stasera|stanotte|domani|dopodomani|domenica|lunedi|martedi|mercoledi|giovedi|venerdi|sabato)\b/
const PASSATO = /\b(?:ieri|siamo (?:andati|usciti|stati)|sono (?:andat|uscit|stat)[oaie]|era|eravamo|scorso|scorsa|l altro giorno)\b/, NEGA = /\bnon (?:usciamo|si esce|esco|andiamo|ci vediamo|facciamo)\b/
const SI = /\b(?:ci sto|ci sono|ci saro|io vengo|vengo anche io|vengo pure io|vengo|verrei|io si|mi unisco|mi aggiungo|presente|anche io|pure io|contami|contate anche me)\b/, NO = /\bnon (?:posso|ci sono|ci saro|vengo|riesco|ce la faccio|mi va|esco)\b|\bpasso\b(?! a)/, FORSE = /\b(?:forse|magari|vediamo|vi faccio sapere|ti dico|vi dico|dipende)\b/
export default bot => {
  const P = () => bot.cfg.prefisso, D = c => bot.db.leggi('organizza', c), fuso = () => bot.cfg.fuso, timer = new Map(), TRE = 3 * 36e5
  const netto = (c, t) => pulisci(bot.sciogli?.(c, t) ?? t).replace(/['’]/g, ' ').replace(/[^\p{L}\p{N}:.? ]+/gu, ' ').replace(/\s+/g, ' ').trim()
  const data = g => { const l = bot.oraLocale(), x = new Date(l.giorno + 'T12:00:00Z'), oggi = x.getUTCDay(), n = /^(?:oggi|stasera|stanotte)/.test(g) ? 0 : g === 'domani' ? 1 : g === 'dopodomani' ? 2 : (GG.indexOf(g) - oggi + 7) % 7; x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
  const dire = g => { const n = Math.round((Date.parse(g) - Date.parse(bot.oraLocale().giorno)) / 864e5); return n === 0 ? 'STASERA' : n === 1 ? 'DOMANI' : GG[new Date(g + 'T12:00:00Z').getUTCDay()].replace(/i$/, 'ì').toUpperCase() }
  const istanteDi = x => { const [a, m, g] = x.g.split('-').map(Number), [h, q] = x.ora.split(':').map(Number); return istante(a, m, g, h, q, fuso()) }
  const puo = m => m.gruppo && m.c.on.organizza !== false && !m.c.ragazzi && !bot.bacheca(m.chat) && !(m.u.profilo?.eta < 18)
  const manca = x => [!x.cosa && 'cosa fare', !x.dove && 'dove', !x.ora && 'a che ora'].filter(Boolean)
  const nomi = l => l.map(i => bot.nome(i)).join(', '), scheda = x => { const z = manca(x); return `📍 *${x.fatta ? '✅ SI FA! ' : ''}${dire(x.g)}*\n\nCosa: *${x.cosa || 'da decidere'}*\nDove: *${x.dove || 'da decidere'}*\nOra: *${x.ora || 'da decidere'}*\n\n🙋 ${x.si.length}: ${nomi(x.si)}${x.forse.length ? `\n🤞 Forse: ${nomi(x.forse)}` : ''}\n\n${x.fatta ? `Ve lo ricordo io. Vedetevi in un posto pubblico.\nChi si aggiunge scrive *ci sono*.` : z.length ? `Manca: *${z.join(', ')}*. Ditelo qui, lo segno io.\nVieni? Scrivi *ci sono*.` : `Ci siamo quasi: serve almeno *3* persone. Vieni? Scrivi *ci sono*.`}` }
  /* ci sono tutti e tre i pezzi e almeno tre persone: diventa un'uscita vera, coi promemoria di sempre */
  const decidi = (c, x) => {
    if (x.fatta || manca(x).length || x.si.length < 3) return; const q = istanteDi(x); if (!(q > Date.now() + 9e5)) return
    const z = bot.db.doc('conta', 'uscite', { n: 0 }), id = String(++z.n); bot.db.tocca('conta', 'uscite'); x.fatta = id; Object.assign(bot.db.doc('uscita', id), { chat: c, titolo: x.cosa[0].toUpperCase() + x.cosa.slice(1), luogo: taglia(x.dove, 80), t: q, da: x.da, si: [...x.si], avvisi: 1, bot: 1, matt: x.g === bot.oraLocale().giorno ? 1 : 0 }); bot.db.tocca('uscita', id)
    const f = bot.db.leggi('filo', c); if (f?.sab === x.g) { f.fatta = id; bot.db.tocca('filo', c) }
  }
  const mostra = async (c, subito) => {
    const x = D(c); if (!x || x.si.length < 2 && !subito) return; const prima = !!x.fatta; decidi(c, x); const nuova = !prima && !!x.fatta, t = scheda(x); if (t === x.testo && !subito) return
    /* se la scheda è ancora lì vicino si corregge quella, se no se ne manda una nuova: mai due di fila */
    if (!subito && !nuova && x.id && Date.now() - x.tId < 14 * 6e4 && x.dopo < 12) { x.testo = t; bot.db.tocca('organizza', c); return bot.manda(c, { text: t, edit: { remoteJid: c, id: x.id, fromMe: true } }, { auto: true, preciso: 1 }) }
    if (!subito && !nuova && x.tId && Date.now() - x.tId < 6e5 && x.dopo < 12) return; const r = await bot.manda(c, t, { auto: true, preciso: 1, menziona: nuova ? x.si : [] }); if (r?.key?.id) Object.assign(x, { id: r.key.id, tId: Date.now(), dopo: 0, testo: t, ids: [...(x.ids || []), r.key.id].slice(-6) }); bot.db.tocca('organizza', c)
  }
  const fra = c => { clearTimeout(timer.get(c)); const t = setTimeout(() => { timer.delete(c); if (bot.partite.has(c)) return fra(c); bot.organizzaUltima = mostra(c).catch(e => bot.guasto('organizza', e)) }, bot.attesaOrganizza ?? 20000); t.unref?.(); timer.set(c, t) }
  const metti = (x, i, s) => { for (const k of ['si', 'no', 'forse']) x[k] = x[k].filter(j => j !== i); x[s].push(i); const e = x.fatta && bot.db.leggi('uscita', x.fatta); if (e) { e.si = e.si.filter(j => j !== i); if (s === 'si') e.si.push(i); bot.db.tocca('uscita', x.fatta) } }
  const LUOGO = /\b(al mare|al lago|in montagna|in centro|in piazza|al centro commerciale|in spiaggia|in palestra|al parco|in pizzeria|al pub|in Sila)\b/i, CITTA = /\b(?:a|ad|in|verso|zona) (\p{Lu}[\p{Ll}’']{2,}(?: \p{Lu}[\p{Ll}’']+)?)/u
  const pezzi = (c, t, passo, crudo = '') => { const r = bot.capisciUscita?.(t.replace(/\?/g, ' ').replace(GIORNO, ' '), passo, bot.luogo(c).casa) || {}, o = /\b(?:alle|per le|verso le|ore) (\d{1,2})(?:[:.](\d{2}))?\b/.exec(t); if (!r.ora && o && +o[1] < 24) { let h = +o[1]; if (h >= 1 && h <= 11 && !/\bmattina\b/.test(t)) h += 12; r.ora = `${h}:${o[2] || '00'}` } if (!r.dove) { const l = LUOGO.exec(crudo)?.[1]?.toLowerCase() || (x => x && !GIORNO.test(pulisci(x)) ? 'a ' + x : '')(CITTA.exec(crudo)?.[1]); if (l) r.dove = l } return r }
  bot.ogniMessaggio(async m => {
    if (m.raw.key.fromMe || !m.testo || m.testo.startsWith(P()) || m.testo.length > 160 || bot.partite.has(m.chat) || !puo(m) || Date.now() - Number(m.raw.messageTimestamp) * 1000 > 12e4) return
    let x = D(m.chat); if (x) { x.dopo = (x.dopo || 0) + 1; if (Date.now() - x.t > TRE && !x.fatta || x.g < bot.oraLocale().giorno) { bot.db.elimina('organizza', m.chat); x = null } } const t = netto(m.chat, m.testo), altrui = m.cit && !m.cit.io && m.cit.chi !== x?.da
    /* una proposta: parola chiara, un giorno, e una domanda oppure cosa e dove */
    const gg = GIORNO.exec(t)?.[1]; if (gg && CHIARO.test(t) && !PASSATO.test(t) && !NEGA.test(t) && !bot.db.leggi('usciamo', m.chat) && !bot.filoPrende?.(m)) {
      const r = pezzi(m.chat, t, 'cosa', m.testo), saluto = /\bci (?:vediamo|becchiamo)\b/.test(t) && !/\?/.test(m.testo) && !r.cosa && !r.dove, g = data(gg); if (!saluto && (/\?/.test(m.testo) || r.cosa || r.dove || /\b(?:chi viene|chi esce|chi si unisce|organizziamo|usciamo|si esce)\b/.test(t))) {
        if (x && x.g === g) { for (const k of ['cosa', 'dove', 'ora']) if (r[k]) x[k] = r[k]; if (!x.si.includes(m.chi) && !x.no.includes(m.chi)) metti(x, m.chi, 'si') } else if (!x || !x.fatta && x.si.length < 2) { bot.db.elimina('organizza', m.chat); x = Object.assign(bot.db.doc('organizza', m.chat), { da: m.chi, g, cosa: r.cosa || '', dove: r.dove || '', ora: r.ora || '', si: [m.chi], no: [], forse: [], ids: [], dopo: 0, tId: 0, testo: '', fatta: '' }) } else return
        x.t = Date.now(); bot.db.tocca('organizza', m.chat); if (x.si.length > 1) fra(m.chat); return
      }
    }
    if (!x || altrui || Date.now() - x.t > TRE && !x.fatta) return; const suo = m.cit?.io ? x.ids?.includes(m.cit.raw?.key?.id) : m.cit?.chi === x.da; if (m.cit?.io && !suo) return; const fresco = Date.now() - x.t < 3 * 6e4, prima = JSON.stringify([x.cosa, x.dove, x.ora, x.si, x.no, x.forse])
    const s = NO.test(t) ? 'no' : SI.test(t) ? 'si' : suo && /^(?:si+|ok|okay|certo|dai|volentieri|va bene|io)\b/.test(t) ? 'si' : suo && /^no+\b/.test(t) ? 'no' : (suo || x.si.includes(m.chi)) && FORSE.test(t) && t.split(' ').length < 9 ? 'forse' : ''
    if (s === 'no' && !suo && !fresco && !x.si.includes(m.chi)) return; if (s) metti(x, m.chi, s)
    /* cosa, dove e ora contano solo da chi viene, e solo finché se ne sta parlando */
    if (!x.fatta && s !== 'no' && x.si.includes(m.chi) && (suo || fresco || s) && t.split(' ').length < 16 && !PASSATO.test(t)) { const r = pezzi(m.chat, t, x.dove || !x.cosa ? x.ora ? 'cosa' : 'ora' : 'dove', m.testo); for (const k of ['cosa', 'dove', 'ora']) if (r[k]) x[k] = r[k] }
    if (JSON.stringify([x.cosa, x.dove, x.ora, x.si, x.no, x.forse]) === prima) return; x.t = Date.now(); bot.db.tocca('organizza', m.chat); if (s) await m.reagisci(s === 'si' ? '🙋' : s === 'no' ? '👌' : '🤞'); fra(m.chat)
  })
  bot.cmd(['ilpiano', 'chesifa'], { cat: 'community', gruppo: 1, pausa: 5, desc: 'Il piano che state facendo in chat: cosa, dove, a che ora e chi viene', uso: 'annulla' }, async m => {
    const x = D(m.chat), a = pulisci(m.arg[0] || ''); if (!x || x.g < bot.oraLocale().giorno) stop(`📍 Non state organizzando niente. Basta scrivere normale, per esempio: *usciamo stasera? pizza in centro*`)
    if (a === 'annulla') { if (x.da !== m.chi && !m.vip) stop('Lo annulla chi l’ha proposto o un admin.'); if (x.fatta) bot.db.elimina('uscita', x.fatta); bot.db.elimina('organizza', m.chat); clearTimeout(timer.get(m.chat)); return m.rispondi('❌ Piano annullato.') } return mostra(m.chat, true)
  })
}
