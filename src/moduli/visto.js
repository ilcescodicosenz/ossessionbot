// Chi ha letto i messaggi del bot: le spunte blu, dette al proprietario in privato. Sono le stesse informazioni che WhatsApp dà a chi manda il messaggio.
import { stop } from '../core.js'
import { durata, pulisci, taglia } from '../util.js'
export default bot => {
  const P = () => bot.cfg.prefisso, M = new Map(), O = { cat: 'proprietario', owner: 1 }; let ultimi = []
  const manda = bot.manda.bind(bot); bot.manda = async (chat, x, o = {}) => {
    const r = await manda(chat, x, o), id = r?.key?.id, c = typeof x === 'string' ? { text: x } : x || {}; if (!id || c.react || c.delete || c.edit || bot.isOwner(bot.id(chat))) return r
    const t = String(c.text ?? c.caption ?? c.poll?.name ?? (c.sticker ? 'uno sticker' : c.audio ? 'un audio' : 'una figura')).replace(/\s+/g, ' ').trim(), g = chat.endsWith('@g.us')
    /* quelli che contano: avvisi a tutti e inviti. Di questi il conto arriva da solo dopo un'ora */
    M.set(id, { chat, t: Date.now(), x: taglia(t, 90), letti: new Map(), arrivati: new Set(), conta: g && ((c.mentions?.length || o.menziona?.length || 0) > 7 || /chat\.whatsapp\.com\//.test(t)) }); if (M.size > 600) M.delete(M.keys().next().value); return r
  }
  /** le ricevute di WhatsApp, così come arrivano */
  bot.ricevute = l => { for (const { key, receipt } of l || []) { const x = M.get(key?.id); if (!x || !receipt) continue; const i = bot.id(receipt.userJid || x.chat); if (bot.isIo(i)) continue; if (receipt.readTimestamp || receipt.playedTimestamp) { x.letti.set(i, Date.now()); x.arrivati.delete(i) } else if (!x.letti.has(i)) x.arrivati.add(i) } }
  const dove = x => x.chat.endsWith('@g.us') ? (bot.gruppi.get(x.chat)?.subject || 'gruppo').normalize('NFKC') : bot.nome(bot.id(x.chat)), tutti = x => x.chat.endsWith('@g.us') ? bot.membri(x.chat).filter(i => !bot.isIo(i)) : [bot.id(x.chat)], fa = t => durata(Math.max(1000, Date.now() - t))
  const conto = x => { const n = tutti(x).length; return `👁️ *${x.letti.size}* su *${n}*${n ? ` (${Math.round(x.letti.size / n * 100)}%)` : ''}` }
  const nomi = (l, max = 60) => l.length ? l.slice(0, max).map(i => bot.nome(i)).join(', ') + (l.length > max ? ` e altri ${l.length - max}` : '') : 'nessuno'
  const scheda = x => { const t = tutti(x), letti = [...x.letti.keys()], solo = t.filter(i => x.arrivati.has(i) && !x.letti.has(i)), niente = t.filter(i => !x.letti.has(i) && !x.arrivati.has(i)); return `👁️ *CHI HA VISTO*\n${dove(x)}, ${fa(x.t)} fa\n«${x.x}»\n\n${conto(x)}\n\n🔵 *Letto:* ${nomi(letti)}\n\n✔️ *Arrivato, non ancora letto:* ${nomi(solo)}\n\n⚪ *Non ancora arrivato:* ${nomi(niente, 25)}` }
  bot.cmd(['visto', 'visualizzazioni', 'chihavisto'], { ...O, desc: 'Chi ha letto un messaggio del bot: rispondi a quel messaggio, oppure scrivilo in privato per l’elenco', uso: '1' }, async m => {
    const a = pulisci(m.arg[0] || ''); if (a === 'auto') { const v = pulisci(m.arg[1] || ''); if (!['on', 'off'].includes(v)) stop(`Così: *${P()}visto auto on* oppure *off*`); bot.cfg.vistoAuto = v === 'on'; bot.salvaCfg(); return m.rispondi(v === 'on' ? '👁️ Dopo un’ora ti dico da solo chi ha letto gli avvisi.' : '👁️ Non te lo dico più da solo.') }
    const cit = m.cit?.raw?.key?.id, x = cit && M.get(cit); if (cit && !x) stop('Di questo messaggio non ho le letture: tengo solo quelli mandati da me da quando sono acceso.')
    if (x) { if (!m.gruppo) return m.rispondi(scheda(x)); await bot.avvisaOwner(scheda(x)); return m.reagisci('👁️') }
    if (m.gruppo) stop(`👁️ Rispondi a un mio messaggio con *${P()}visto*: ti scrivo in privato chi l’ha letto.`)
    const n = +a; if (n) { const y = M.get(ultimi[n - 1]); if (!y) stop(`Non c’è. Guarda l’elenco: *${P()}visto*`); return m.rispondi(scheda(y)) }
    ultimi = [...M].reverse().slice(0, 15).map(y => y[0]); if (!ultimi.length) return m.rispondi('👁️ Non ho ancora mandato niente da quando sono acceso.')
    return m.rispondi(`👁️ *I MIEI ULTIMI MESSAGGI*\n\n${ultimi.map((id, i) => { const y = M.get(id); return `*${i + 1}.* ${taglia(dove(y), 25)}, ${fa(y.t)} fa\n     «${taglia(y.x, 50)}»\n     ${conto(y)}` }).join('\n')}\n\nChi sono: *${P()}visto 1*`)
  })
  bot.giroVisti = async () => { if (bot.cfg.vistoAuto === false) return; for (const x of M.values()) if (x.conta && !x.detto && Date.now() - x.t > 36e5) { x.detto = 1; if (x.letti.size) await bot.avvisaOwner(scheda(x)) } }
  bot.ogniMinuto(() => bot.giroVisti())
}
