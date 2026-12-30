// Contro chi entra apposta per far chiudere il gruppo: mette porcherie, segnala e se ne va. Fermare le segnalazioni non si può; togliere il materiale da segnalare sì.
import { stop } from '../core.js'
import { pulisci, durata, taglia } from '../util.js'
const PROT = ['antilink', 'antitelegram', 'antiadulti', 'antispam', 'antitrava', 'antinuke', 'antitagall'], GIORNO = 864e5, MEDIA = new Set(['imageMessage', 'videoMessage', 'documentMessage', 'stickerMessage', 'ptvMessage', 'groupInviteMessage', 'contactMessage', 'contactsArrayMessage'])
const LINK = /(?:https?:\/\/|www\.|wa\.me\/|t\.me\/)\S+/i
export default bot => {
  const P = () => bot.cfg.prefisso, salva = c => bot.db.tocca('chat', c), attivo = c => { const x = bot.db.leggi('chat', c); return !!x?.blindato && !x.spento && bot.ioAdmin(c) }
  const acceso = m => m.c.blindato, detto = new Map(), ondate = new Map()
  bot.cmd(['blindato', 'blinda', 'bunker', 'antisegnalazioni'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Difende il gruppo da chi entra per farlo chiudere', uso: 'on' }, async m => {
    const a = pulisci(m.arg[0] || ''), c = m.c; if (!['on', 'off'].includes(a)) return m.rispondi(`🧱 Gruppo blindato: *${acceso(m) ? 'acceso' : 'spento'}*\n\n*${P()}blindato on* · *${P()}blindato off*`)
    if (a === 'off') { const b = c.blindato; if (!b) stop('🧱 Era già spento.'); for (const [k, v] of Object.entries(b.prima || {})) c.on[k] = v; if (b.porta && bot.ioAdmin(m.chat)) await porta(m.chat, false).catch(() => { }); delete c.blindato; salva(m.chat); return m.rispondi('🧱 Spento: le protezioni sono tornate com’erano prima.') }
    if (!bot.ioAdmin(m.chat)) stop('🧱 Prima fammi *admin*, se no non posso cancellare niente.'); if (!c.blindato) { c.blindato = { t: Date.now(), da: m.chi, prima: Object.fromEntries(PROT.map(k => [k, !!c.on[k]])) }; for (const k of PROT) c.on[k] = true; copia(m.chat); salva(m.chat) }
    return m.rispondi(`🧱 *GRUPPO BLINDATO*\n\n👶 Chi è entrato da meno di un giorno può scrivere e mandare vocali, ma *niente foto, video, sticker, file e link*\n🌊 Se entrano in 5 in tre minuti, per un’ora si entra solo con l’*approvazione*\n🔗 Il link lo dà solo un admin\n🚫 Via link di altri gruppi, siti per adulti, spam e messaggi blocca-telefono\n💾 Nome e descrizione salvati: se il gruppo viene sospeso avviso subito il capo\n\nPer far mandare link a qualcuno: *${P()}whitelist @persona*\nPer spegnere: *${P()}blindato off*`)
  })
  const porta = async (id, su) => { await bot.sock.groupJoinApprovalMode(id, su ? 'on' : 'off'); const g = bot.gruppi.get(id); if (g) g.joinApprovalMode = su }
  const copia = id => { const g = bot.gruppi.get(id), c = bot.chat(id); if (g?.subject) c.copia = { nome: g.subject, desc: taglia(g.desc || c.copia?.desc || '', 2000) } }

  /* il primo giorno: si parla, ma non si manda niente che poi possa essere segnalato */
  bot.ogniMessaggio(async m => {
    if (!m.gruppo || m.raw.key.fromMe || !acceso(m) || m.vip || m.c.esenti?.includes(m.chi) || !m.mb.entrato || Date.now() - m.mb.entrato > GIORNO || !bot.ioAdmin(m.chat)) return
    const chiavi = Object.keys(m.raw.message || {}).concat(Object.keys(m.cont || {})); if (!(chiavi.some(k => MEDIA.has(k) || k.startsWith('viewOnce')) || LINK.test(m.testo || ''))) return
    await bot.cancella(m); bot.conta.bloccati++; const k = m.chat + m.chi; if (Date.now() - (detto.get(k) || 0) > 36e5) { detto.set(k, Date.now()); if (detto.size > 500) detto.delete(detto.keys().next().value); await bot.manda(m.chat, `👋 ${m.tag}, qui il primo giorno si può scrivere e mandare vocali. Foto, video, sticker e link dopo: mancano *${durata(m.mb.entrato + GIORNO - Date.now())}*.`, { menziona: [m.chi] }) } return false
  }, true)
  const l = bot.comandi.get('link'), f = l.fai; l.fai = m => { if (m.c.blindato && !m.vip) stop('🔗 Qui il link lo dà solo un admin: chiedilo a uno di loro.'); return f(m) }

  /* tanti ingressi insieme: si chiude la porta, non il gruppo, e il link resta quello */
  bot.su('membri', async ({ id, author, participants, action }) => {
    if (action !== 'add' || !attivo(id)) return; const a = author && bot.id(author), n = participants.map(p => bot.id(p.id)).filter(i => !bot.isIo(i) && (!a || i === a)); if (!n.length) return
    const b = bot.chat(id).blindato, o = (ondate.get(id) || []).filter(x => Date.now() - x < 18e4); n.forEach(() => o.push(Date.now())); ondate.set(id, o); if (o.length < 5 || b.porta || bot.gruppi.get(id)?.joinApprovalMode) return
    b.porta = Date.now() + 36e5; salva(id); ondate.delete(id); try { await porta(id, true) } catch (e) { delete b.porta; return bot.log('errore', 'blindato: ' + e.message) }
    await bot.manda(id, `🌊 Sono entrate *${o.length} persone in tre minuti*. Per un’ora chi vuole entrare deve essere accettato da un admin: *${P()}richieste*`)
  })
  bot.ogniMinuto(async () => {
    const h = bot.oraLocale(); for (const [id, c] of bot.db.tutti('chat')) {
      if (c.blindato?.porta && c.blindato.porta < Date.now() && bot.gruppi.has(id)) { delete c.blindato.porta; salva(id); if (bot.ioAdmin(id)) await porta(id, false).then(() => bot.manda(id, '🚪 Passata un’ora: si entra di nuovo dal link, senza approvazione.'), e => bot.log('errore', 'blindato: ' + e.message)) }
      if (c.copia && h.min === 7 && !c.sospeso && bot.gruppi.has(id)) { const p = JSON.stringify(c.copia); copia(id); if (JSON.stringify(c.copia) !== p) salva(id) }
      /* sospeso da WhatsApp: si dice una volta sola, con quello che serve per ripartire */
      if (c.sospeso && !c.sospDetto && (c.copia || bot.suo?.(id))) { c.sospDetto = Date.now(); salva(id); const g = bot.gruppi.get(id), x = c.copia || { nome: g?.subject || 'un gruppo', desc: g?.desc || '' }; await bot.avvisaOwner(`🚨 *WhatsApp ha sospeso «${x.nome}»*\n\n1. Apri il gruppo dal telefono di un admin: se c’è *Richiedi revisione*, toccalo\n2. Aspetta la risposta: mandarla tante volte non serve\n3. Non rifare subito dieci gruppi uguali: è facile che chiudano anche quelli${x.desc ? `\n\n💾 *La descrizione, da ricopiare se lo rifai:*\n${x.desc}` : ''}`) } else if (!c.sospeso && c.sospDetto) { delete c.sospDetto; salva(id) }
    }
  })
}
