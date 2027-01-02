// Quando qualcuno scrive in privato al bot, il proprietario lo sa subito e può archiviare la chat rispondendo «archivia».
import { stop } from '../core.js'
import { RISERVATI } from '../segnala.js'
import { durata, num, pulisci, taglia } from '../util.js'
const COSA = { imageMessage: '📷 una foto', videoMessage: '🎬 un video', audioMessage: '🎙️ un vocale', stickerMessage: '🎭 uno sticker', documentMessage: '📄 un file' }, SETTE = 7 * 864e5
export default bot => {
  const P = () => bot.cfg.prefisso, visti = new Map(), avvisi = new Map(), ore = []
  bot.attesaPosta = 6000
  /* la posta del numero del bot: gli ultimi messaggi di ogni chat privata, per una settimana. Sta solo sul telefono del bot */
  const L = j => bot.db.leggi('lettere', bot.id(j)), pulisciVecchie = () => { for (const [k, d] of [...bot.db.tutti('lettere')]) { d.l = (d.l || []).filter(x => Date.now() - x.t < SETTE); if (!d.l.length) bot.db.elimina('lettere', k) } }
  const tieni = (j, nome, x, mio) => { const k = bot.id(j), d = bot.db.doc('lettere', k, { l: [] }); d.j = j; if (nome) d.nome = taglia(nome, 40); d.l = [...d.l, { t: Date.now(), x: taglia(String(x).replace(/\s+/g, ' ').trim(), 400), ...(mio ? { io: 1 } : {}) }].slice(-12); d.nuovi = mio ? 0 : (d.nuovi || 0) + 1; bot.db.tocca('lettere', k) }
  const fa = t => Date.now() - t < 9e4 ? 'adesso' : durata(Date.now() - t) + ' fa', elenco = () => { pulisciVecchie(); return [...bot.db.tutti('lettere')].map(x => x[1]).filter(d => d.j && d.l?.length).sort((a, b) => b.l.at(-1).t - a.l.at(-1).t).slice(0, 30) }
  const chiE = d => { const n = bot.numero?.(d.j); return `*${taglia(d.nome || 'Senza nome', 30)}*${n ? ` +${n}` : ''}` }
  /** una riga su una chat privata, per chi la vuole mostrare altrove */
  bot.ultimaLettera = j => { const d = L(j), x = d?.l?.at(-1); return x ? `${x.io ? 'tu: ' : ''}«${taglia(x.x, 90)}», ${fa(x.t)}` : '' }
  const aperte = new Map(); let ordine = []
  /** risponde a nome del proprietario, e lo dice: chi legge sa che è una persona */
  const spedisci = async (m, d, testo) => {
    const t = testo.trim(); if (!t) stop(`Scrivi cosa rispondere: *${P()}rispondi 1 ciao, dimmi pure*`); if (t.length > 1500) stop('Troppo lungo: massimo 1.500 lettere.')
    ;(bot.capoScrive ??= new Set()).add(d.j); let r; try { r = await bot.manda(d.j, `💬 *${bot.cfg.creatore || 'Il proprietario'}:* ${t}`) } catch (e) { bot.log('errore', 'posta, risposta: ' + e.message); stop('⚠️ Non è partito: WhatsApp non me lo lascia mandare adesso.') } finally { bot.capoScrive.delete(d.j) }
    if (!r) stop('⚠️ Non è partito. Riprova tra un minuto.'); tieni(d.j, '', t, 1); aperte.set(d.j, Date.now() + 30 * 6e4); return m.rispondi(`✅ Mandato a ${chiE(d)}.\nPer mezz’ora ti giro subito quello che risponde.`)
  }
  /** messaggi privati di chiunque non sia il proprietario, anche se poi il bot non risponde */
  bot.postaPrivata = async m => {
    if (bot.isIo(m.chi) || Date.now() - Number(m.raw.messageTimestamp || Date.now() / 1000) * 1000 > 12 * 36e5) return
    /* confessioni, cotte e nomination sono segrete: di quelle non si dice nemmeno chi ha scritto */
    const t = m.testo || '', com = t.startsWith(P()) ? pulisci(t.slice(P().length).trim().split(/\s/)[0]) : '', c = com && bot.alias.get(com); if (c?.privato || ['nomina', 'nomino'].includes(com) || com && RISERVATI.test(com)) return
    const scritto = com ? P() + com : t || COSA[m.tipo] || ''; if (scritto) tieni(m.chat, m.nome, t && m.tipo ? `${COSA[m.tipo] || ''} ${t}`.trim() : scritto)
    if (bot.cfg.avvisaPosta === false) return
    const ora = Date.now(), v = visti.get(m.chat), viva = aperte.get(m.chat) > ora; if (v && !viva && ora - v.t < 30 * 6e4) { v.n++; return } visti.set(m.chat, { t: ora, n: 1 }); if (visti.size > 300) visti.delete(visti.keys().next().value)
    while (ore[0] < ora - 36e5) ore.shift(); if (ore.length >= (viva ? 60 : 15)) return; ore.push(ora)
    const n = bot.numero?.(m.chi), quale = [...bot.gruppi.values()].find(g => !bot.bacheca(g.id) && bot.parte(g.id, m.chi))?.subject?.normalize('NFKC'), auto = bot.cfg.archivia !== false
    const testo = `📥 *Mi ha scritto ${taglia(m.nome || 'qualcuno', 40)}*${n ? `\n+${n}` : ''}\n${quale ? `Sta in: ${taglia(quale, 40)}` : 'Non sta in nessun nostro gruppo.'}\n\n${com ? `Ha usato un comando: ${P()}${com}` : t ? `«${taglia(t.replace(/\s+/g, ' '), 200)}»` : 'Ha mandato una foto, un vocale o uno sticker.'}\n\nRispondi a questo messaggio con *rispondi* e il testo, e glielo mando.\nOppure con *archivia* per metterla via. Tutte: *${P()}posta*${auto ? '\n_Se te ne scordi ci penso io da solo._' : ''}`
    for (const num of bot.cfg.proprietari.slice(0, 1)) { const r = await bot.manda(num + '@s.whatsapp.net', testo).catch(() => null); if (r?.key?.id) { avvisi.set(r.key.id, m.chat); if (avvisi.size > 200) avvisi.delete(avvisi.keys().next().value) } }
  }
  bot.ogniMessaggio(async m => {
    if (m.gruppo || !m.owner || !m.testo) return; { const q = avvisi.get(m.cit?.raw?.key?.id), r = /^\W*(?:rispondi|digli|dille|scrivigli|scrivile)\b[\s:,]*([\s\S]*)$/i.exec(m.testo); if (q && r) { await spedisci(m, L(q) || { j: q, nome: '' }, r[1]).catch(e => { if (!e.perUtente && e.name !== 'ErroreUtente') throw e; return m.rispondi(e.message) }); return false } } const t = pulisci(m.testo).replace(/^\W+/, ''); if (!/^archivia(la|lo)?$/.test(t)) return; const j = avvisi.get(m.cit?.raw?.key?.id); if (!j) return
    try { await bot.archiviaChat(j); await m.rispondi('🗄️ Archiviata.') } catch (e) { bot.log('errore', 'posta: ' + e.message); await m.rispondi('⚠️ WhatsApp non me l’ha fatta archiviare adesso. Riprovo da solo più tardi.') } return false
  }, true)
  bot.cmd(['posta', 'messaggi', 'inbox'], { cat: 'proprietario', owner: 1, desc: 'Chi ha scritto in privato al bot, cosa ha scritto, e da quanto', uso: '2' }, m => {
    if (m.gruppo) stop('🤫 La posta te la faccio vedere solo in privato.')
    const l = elenco(), n = +m.arg[0], a = pulisci(m.arg[0] || ''); if (a === 'svuota') { for (const [k] of [...bot.db.tutti('lettere')]) bot.db.elimina('lettere', k); return m.rispondi('🧹 Posta svuotata.') }
    if (!l.length) return m.rispondi('📭 Nessuno ha scritto in privato al bot negli ultimi 7 giorni.\n\nVedo i messaggi da adesso in poi: quelli di prima non li avevo tenuti.')
    if (n) { const d = (ordine.length ? ordine.map(j => L(j)).filter(Boolean) : l)[n - 1]; if (!d) stop(`Non c’è. Guarda l’elenco: *${P()}posta*`); d.nuovi = 0; bot.db.tocca('lettere', bot.id(d.j)); return m.rispondi(`💌 ${chiE(d)}\n\n${d.l.map(x => `${x.io ? '➡️ Tu' : '⬅️'} (${fa(x.t)})\n${x.x}`).join('\n\n')}\n\nRispondi: *${P()}rispondi ${n} il tuo testo*`) }
    ordine = l.map(d => d.j); const nuovi = l.reduce((s, d) => s + (d.nuovi || 0), 0); return m.rispondi(`💌 *POSTA DEL BOT*\n${num(l.length)} chat negli ultimi 7 giorni${nuovi ? `, *${num(nuovi)}* messaggi nuovi` : ''}\n\n${l.slice(0, 20).map((d, i) => `*${i + 1}.* ${d.nuovi ? '🔵 ' : ''}${chiE(d)}\n     ${bot.ultimaLettera(d.j)}`).join('\n')}\n\nLeggi tutto: *${P()}posta 1*\nRispondi: *${P()}rispondi 1 ciao, dimmi pure*\nCancella tutto: *${P()}posta svuota*`)
  })
  bot.cmd(['rispondi', 'scrivigli'], { cat: 'proprietario', owner: 1, desc: 'Risponde a chi ha scritto in privato al bot', uso: '1 ciao, dimmi pure' }, m => {
    if (m.gruppo) stop('🤫 Questo si fa in privato con me.')
    const n = /^\d{1,2}$/.test(m.arg[0] || '') ? +m.arg[0] : 0, l = ordine.length ? ordine.map(j => L(j)).filter(Boolean) : elenco(), q = avvisi.get(m.cit?.raw?.key?.id), d = q ? L(q) || { j: q } : n ? l[n - 1] : null
    if (!d) stop(`A chi? Guarda i numeri con *${P()}posta*, poi *${P()}rispondi 1 ciao, dimmi pure*`); return spedisci(m, d, n && !q ? m.resto.replace(/^\s*\d{1,2}\s*/, '') : m.resto)
  })
  bot.cmd(['avvisami', 'avvisiprivati'], { cat: 'proprietario', owner: 1, desc: 'Ti dice quando qualcuno scrive in privato al bot: on oppure off', uso: 'off' }, m => { const a = pulisci(m.arg[0]); if (['on', 'off'].includes(a)) { bot.cfg.avvisaPosta = a === 'on'; bot.salvaCfg() } return m.rispondi(bot.cfg.avvisaPosta === false ? `🔕 Non ti avviso quando mi scrivono in privato.\nPer riaccendere: *${P()}avvisami on*` : `🔔 Ti avviso quando qualcuno mi scrive in privato, una volta ogni mezz’ora a persona. Rispondi *archivia* all’avviso e la metto via.\nPer spegnere: *${P()}avvisami off*`) })
}
