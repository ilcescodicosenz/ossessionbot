// Il gruppo del proprietario: chi chiede del bot riceve anche il link, alla luce del sole. Da solo ne parla soltanto nei gruppi dove un admin ha detto sì.
import { stop } from '../core.js'
import { pulisci, taglia, scegli, durata } from '../util.js'
import { sensata } from '../giudizio.js'
import { DELICATO } from './animatore.js'
const FUORI = [/cosangeles/, /cosenza\s+rende/, /\bcugins\b/], CODICE = /https?:\/\/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{15,30})/i
export default bot => {
  const P = () => bot.cfg.prefisso, D = () => bot.db.doc('sistema', 'casa', { link: '', nome: '', id: '' }), nome = c => bot.gruppi.get(c)?.subject || 'gruppo', netto = t => pulisci(String(t || '').normalize('NFKC')).replace(/[^a-z0-9]+/g, ' ').trim()
  /** gruppi dove il link non deve comparire mai: quelli scelti da lui, la community coi suoi sottogruppi, e il gruppo stesso */
  bot.casaVietata = c => { const g = bot.gruppi.get(c), su = g?.linkedParent && bot.gruppi.get(g.linkedParent); return !g || bot.bacheca(c) || c === D().id || [g.subject, su?.subject].some(x => FUORI.some(r => r.test(netto(x)))) || !!g.linkedParent && [...bot.gruppi.values()].some(x => x.linkedParent === g.linkedParent && /cosangeles/.test(netto(x.subject))) || bot.db.leggi('chat', c)?.ospita === 'no' }
  /** la riga da aggiungere quando qualcuno chiede del bot o di chi l'ha fatto */
  bot.rigaCasa = c => { const d = D(); return d.link && !bot.casaVietata(c) ? `\n\n🏠 Il suo gruppo${d.nome ? `, *${taglia(d.nome.replace(/[*_~]/g, ''), 40)}*` : ''}:\n${d.link}` : '' }
  bot.cmd(['miogruppo', 'mettilink'], { cat: 'proprietario', owner: 1, desc: 'Il link del tuo gruppo: il bot lo dà a chi chiede di lui o di te', uso: 'link' }, async m => {
    const d = D(), a = pulisci(m.arg[0] || ''); if (a === 'via') { Object.assign(d, { link: '', nome: '', id: '' }); bot.db.tocca('sistema', 'casa'); return m.rispondi('🏠 Tolto: non do più nessun link.') }
    const k = CODICE.exec(m.resto)?.[1]; if (m.resto && !k) stop(`Mandami il link così:\n*${P()}miogruppo https://chat.whatsapp.com/…*`)
    if (k) { let i; try { i = await bot.sock.groupGetInviteInfo(k) } catch { stop('🔗 WhatsApp dice che questo link non vale più. Controllalo e rimandamelo.') } Object.assign(d, { link: 'https://chat.whatsapp.com/' + k, nome: i.subject || '', id: i.id || '' }); bot.db.tocca('sistema', 'casa') }
    if (!d.link) return m.rispondi(`🏠 Non ho ancora il link del tuo gruppo.\nMandamelo così: *${P()}miogruppo link*`)
    const l = [...bot.gruppi.keys()].filter(c => !bot.bacheca(c)), si = l.filter(c => !bot.casaVietata(c) && bot.chat(c).ospita?.t), ok = l.filter(c => !bot.casaVietata(c) && !bot.chat(c).ospita?.t), no = l.filter(c => bot.casaVietata(c)), righe = x => x.slice(0, 25).map(c => `▸ ${nome(c)}`).join('\n')
    return m.rispondi(`🏠 *${d.nome || 'Il tuo gruppo'}*\n${d.link}\n\n${si.length ? `🗣️ *Lo nomino anche da solo* (un admin ha detto sì)\n${righe(si)}\n\n` : ''}${ok.length ? `💬 *Lo do a chi chiede di me o di te*\n${righe(ok)}\n\n` : ''}${no.length ? `🚫 *Qui mai*\n${righe(no)}\n\n` : ''}Dove sei admin puoi farmelo nominare da solo: *${P()}ospita on*\nPer toglierlo: *${P()}miogruppo via*`)
  })
  bot.cmd(['ospita', 'ospitalink'], { cat: 'admin', gruppo: 1, desc: 'Un admin decide se il bot può nominare ogni tanto il gruppo di chi l’ha fatto', uso: 'on' }, async m => {
    const a = pulisci(m.arg[0] || ''), c = m.c, vero = !!bot.parte(m.chat, m.chi)?.admin; if (!['on', 'off'].includes(a)) return m.rispondi(`🏠 ${c.ospita?.t ? 'Qui ogni tanto nomino il gruppo di chi mi ha fatto.' : 'Qui non lo nomino da solo.'}\nDecide un admin: *${P()}ospita on* oppure *off*`)
    if (a === 'off') { if (!m.vip) stop('🛡️ Lo decide un admin.'); c.ospita = 'no'; return m.rispondi('🏠 Va bene: qui quel link non lo metto più, nemmeno se me lo chiedono.') }
    if (!vero) stop(m.owner ? '🛡️ In questo gruppo non sei admin: il sì lo deve scrivere uno di loro, con lo stesso comando. Se no mi buttano fuori.' : '🛡️ Lo decide un admin.'); if (!D().link) stop(m.owner ? `Prima mandami il link: *${P()}miogruppo link*` : 'Per ora non c’è nessun gruppo da nominare.')
    c.ospita = { t: Date.now(), da: m.chi, ult: Date.now() - 2 * 864e5 }; if (bot.casaVietata(m.chat)) { delete c.ospita; stop('🏠 In questo gruppo il link non va messo.') } return m.rispondi(`🏠 Grazie! Ogni tanto, al massimo una volta ogni tre giorni, nominerò il gruppo di *${bot.cfg.creatore}*. Per smettere: *${P()}ospita off*`)
  })
  /** ogni tanto, dove hanno detto sì: aggancia il discorso e dice chiaro di chi è il gruppo */
  bot.giroCasa = async () => {
    const d = D(), l = bot.oraLocale(); if (!d.link || !bot.ai?.attiva || l.h < 11 || l.h >= 22) return 0
    for (const id of bot.gruppi.keys()) {
      const c = bot.db.leggi('chat', id), o = c?.ospita; if (!o?.t || bot.casaVietata(id) || !bot.daSolo(id, 'animatore') || bot.partite.has(id) || bot.zittoFino?.(id) > Date.now() || Date.now() - o.ult < (o.passo || 3 * 864e5)) continue
      const s = (bot.storico.get(id) || []).slice(-15); if (s.length < 8 || Date.now() - (bot.vivace?.(id) || 0) > 8 * 6e4 || s.some(x => DELICATO.test(x))) continue; o.ult = Date.now(); o.passo = (3 + Math.random() * 3) * 864e5; bot.db.tocca('chat', id)
      let t = ''; try { t = await bot.pensa(id, `Aggancia quello di cui stanno parlando e, con ironia su di te, di’ che ${bot.cfg.creatore}, quello che ti ha fatto, ha un gruppo suo${d.nome ? ` («${taglia(d.nome, 40)}»)` : ''} e che chi vuole può passare. Dillo chiaro che è il suo gruppo, senza insistere, massimo 25 parole. Il link lo aggiungo io: non scriverlo.`) } catch { /* sarà per un'altra volta */ }
      if (!t || !sensata(t) || !pulisci(t).includes(pulisci(bot.cfg.creatore).split(' ')[0])) { o.ult = Date.now() - (o.passo - 36e5); continue } await bot.dice(id, `${t}\n${d.link}`); return 1
    } return 0
  }
  bot.ogniMinuto(() => bot.giroCasa())
}
