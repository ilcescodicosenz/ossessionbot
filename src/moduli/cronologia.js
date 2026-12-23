// Chi entra riceve gli ultimi messaggi del gruppo, con la funzione ufficiale di WhatsApp (la stessa di «Invia cronologia messaggi»).
import { pulisci } from '../util.js'
const MAX = 100
export default bot => {
  const P = () => bot.cfg.prefisso, vivi = new Map(), attesa = new Map(), puo = () => typeof bot.sock?.sendGroupHistory === 'function'
  bot.attesaCronologia = 6000
  const lista = chat => { let l = vivi.get(chat); if (!l) vivi.set(chat, l = [...(bot.db.leggi('cronologia', chat)?.l || [])].filter(x => Date.now() / 1000 - x.messageTimestamp < 3 * 86400)); return l }
  bot.ogniMessaggio(m => {
    if (!m.gruppo || !m.c.on.cronologia || bot.bacheca(m.chat) || m.u.noMem || m.testo.startsWith(P()) || bot.inviati.has(m.raw.key.id) || !(m.testo || m.tipo)) return
    const l = lista(m.chat); l.push(m.raw); if (l.length > MAX) l.splice(0, l.length - MAX)
    /* su disco (solo sul computer del proprietario) restano i messaggi di testo, così un riavvio non li perde */
    if (m.testo && !m.tipo) { const D = bot.db.doc('cronologia', m.chat, { l: [] }); D.l = [...D.l, { key: { ...m.raw.key }, messageTimestamp: Number(m.raw.messageTimestamp), pushName: m.raw.pushName, message: { conversation: m.testo } }].slice(-MAX) }
  })
  bot.su('eliminato', key => { const id = key?.id; for (const l of vivi.values()) { const i = l.findIndex(x => x.key.id === id); if (i >= 0) l.splice(i, 1) } for (const [c, D] of bot.db.tutti('cronologia')) if (D.l?.some(x => x.key.id === id)) { bot.db.doc('cronologia', c).l = D.l.filter(x => x.key.id !== id) } })
  bot.mandaCronologia = async (chat, ids) => {
    const c = bot.chat(chat), l = lista(chat); ids = ids.filter(i => bot.parte(chat, i)); if (!puo() || !ids.length || l.length < 3) return false; if (!bot.ioAdmin(chat)) await bot.gruppo(chat, true).catch(() => { })
    if (!bot.ioAdmin(chat)) return false; await bot.sock.sendGroupHistory(chat, ids.map(i => bot.jidMenzione(chat, i)), l.slice(), { limit: c.quanti || 50, timeLimitSeconds: 3 * 86400 }); bot.log('cronologia', `mandata a ${ids.length}`); return true
  }
  bot.su('entrato', (chat, id) => { const c = bot.chat(chat); if (!c.on.cronologia || bot.bacheca(chat) || !puo()) return; let q = attesa.get(chat); if (q) { q.add(id); return } q = new Set([id]); attesa.set(chat, q); setTimeout(() => { attesa.delete(chat); bot.mandaCronologia(chat, [...q]).catch(e => bot.guasto('cronologia', e)) }, bot.attesaCronologia).unref?.() })
  bot.cmd(['cronologia', 'storico'], { cat: 'admin', gruppo: 1, admin: 1, desc: 'Chi entra riceve gli ultimi messaggi: on, off o quanti', uso: '50' }, m => {
    const a = pulisci(m.arg[0]), n = Math.floor(+a); if (a === 'on' || a === 'off') m.c.on.cronologia = a === 'on'; else if (n >= 10) { m.c.on.cronologia = true; m.c.quanti = Math.min(100, n) }
    if (!m.c.on.cronologia) { vivi.delete(m.chat); bot.db.elimina('cronologia', m.chat); return m.rispondi(`📜 Spenta: chi entra non vede i messaggi di prima.\nPer accenderla: *${P()}cronologia 50* (da 10 a 100)`) }
    return m.rispondi(`📜 Accesa: chi entra riceve gli ultimi *${m.c.quanti || 50}* messaggi, al massimo di 3 giorni fa.\nMessi da parte finora: ${lista(m.chat).length}\n\nWhatsApp avvisa tutto il gruppo quando succede. Chi ha scritto *${P()}nonimparare* resta fuori.${bot.ioAdmin(m.chat) ? '' : '\n\n⚠️ Devo essere admin.'}${puo() ? '' : '\n\n⚠️ La versione di WhatsApp che uso adesso non sa ancora farlo: per ora mandala tu dal telefono, quando qualcuno entra.'}`)
  })
}
