// Quando qualcuno scrive in privato al bot, il proprietario lo sa subito e può archiviare la chat rispondendo «archivia».
import { pulisci, taglia } from '../util.js'
export default bot => {
  const P = () => bot.cfg.prefisso, visti = new Map(), avvisi = new Map(), ore = []
  bot.attesaPosta = 6000
  /** messaggi privati di chiunque non sia il proprietario, anche se poi il bot non risponde */
  bot.postaPrivata = async m => {
    if (bot.cfg.avvisaPosta === false || bot.isIo(m.chi) || Date.now() - Number(m.raw.messageTimestamp || Date.now() / 1000) * 1000 > 12 * 36e5) return
    /* confessioni, cotte e nomination sono segrete: di quelle non si dice nemmeno chi ha scritto */
    const t = m.testo || '', com = t.startsWith(P()) ? pulisci(t.slice(P().length).trim().split(/\s/)[0]) : '', c = com && bot.alias.get(com); if (c?.privato || ['nomina', 'nomino'].includes(com)) return
    const ora = Date.now(), v = visti.get(m.chat); if (v && ora - v.t < 30 * 6e4) { v.n++; return } visti.set(m.chat, { t: ora, n: 1 }); if (visti.size > 300) visti.delete(visti.keys().next().value)
    while (ore[0] < ora - 36e5) ore.shift(); if (ore.length >= 15) return; ore.push(ora)
    const n = bot.numero?.(m.chi), quale = [...bot.gruppi.values()].find(g => !bot.bacheca(g.id) && bot.parte(g.id, m.chi))?.subject?.normalize('NFKC'), auto = bot.cfg.archivia !== false
    const testo = `📥 *Mi ha scritto ${taglia(m.nome || 'qualcuno', 40)}*${n ? `\n+${n}` : ''}\n${quale ? `Sta in: ${taglia(quale, 40)}` : 'Non sta in nessun nostro gruppo.'}\n\n${com ? `Ha usato un comando: ${P()}${com}` : t ? `«${taglia(t.replace(/\s+/g, ' '), 200)}»` : 'Ha mandato una foto, un vocale o uno sticker.'}\n\nRispondi *archivia* a questo messaggio per archiviare la chat.${auto ? '\n_Se te ne scordi ci penso io da solo._' : ''}`
    for (const num of bot.cfg.proprietari.slice(0, 1)) { const r = await bot.manda(num + '@s.whatsapp.net', testo).catch(() => null); if (r?.key?.id) { avvisi.set(r.key.id, m.chat); if (avvisi.size > 200) avvisi.delete(avvisi.keys().next().value) } }
  }
  bot.ogniMessaggio(async m => {
    if (m.gruppo || !m.owner || !m.testo) return; const t = pulisci(m.testo).replace(/^\W+/, ''); if (!/^archivia(la|lo)?$/.test(t)) return; const j = avvisi.get(m.cit?.raw?.key?.id); if (!j) return
    try { await bot.archiviaChat(j); await m.rispondi('🗄️ Archiviata.') } catch (e) { bot.log('errore', 'posta: ' + e.message); await m.rispondi('⚠️ WhatsApp non me l’ha fatta archiviare adesso. Riprovo da solo più tardi.') } return false
  }, true)
  bot.cmd(['avvisami', 'avvisiprivati'], { cat: 'proprietario', owner: 1, desc: 'Ti dice quando qualcuno scrive in privato al bot: on oppure off', uso: 'off' }, m => { const a = pulisci(m.arg[0]); if (['on', 'off'].includes(a)) { bot.cfg.avvisaPosta = a === 'on'; bot.salvaCfg() } return m.rispondi(bot.cfg.avvisaPosta === false ? `🔕 Non ti avviso quando mi scrivono in privato.\nPer riaccendere: *${P()}avvisami on*` : `🔔 Ti avviso quando qualcuno mi scrive in privato, una volta ogni mezz’ora a persona. Rispondi *archivia* all’avviso e la metto via.\nPer spegnere: *${P()}avvisami off*`) })
}
