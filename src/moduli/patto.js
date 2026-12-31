// Le regole per chi è admin: di notte non si accetta nessuno, nessuno viene tolto senza il permesso del proprietario. Il bot le ricorda, avvisa i nuovi admin e le fa rispettare.
import { stop } from '../core.js'
import { tag, pulisci, taglia } from '../util.js'
import { SINO } from './admin.js'
export default bot => {
  const P = () => bot.cfg.prefisso, A = { cat: 'admin', gruppo: 1 }, D = c => c.patto ??= { ogni: 2, ora: '21:00', g: '' }, chiuso = chat => !!bot.gruppi.get(chat)?.joinApprovalMode
  /** il gruppo è del proprietario? L'ha creato lui, o è quello di Cosenza e Rende. Negli altri comanda chi ci comanda già */
  bot.suo = chat => { const g = bot.gruppi.get(chat); return !!g && !bot.bacheca(chat) && ([g.owner, g.ownerPn, g.ownerLid].some(x => x && bot.isOwner(bot.id(x))) || bot.membri(chat).some(i => bot.isOwner(i) && !bot.isIo(i) && bot.parte(chat, i)?.admin === 'superadmin') || /cosenza rende/.test(pulisci(String(g.subject || '').normalize('NFKC')).replace(/[^a-z0-9]+/g, ' '))) }
  /** le regole valgono dove il proprietario le ha accese a mano, o da sole solo nei gruppi suoi. Mai per il fatto che il bot ci parla */
  bot.pattoAttivo = chat => { if (bot.bacheca(chat)) return false; const c = bot.chat(chat); return !c.spento && (c.patto?.on ?? bot.suo(chat)) }
  const capo = chat => bot.membri(chat).filter(i => bot.isOwner(i) && !bot.isIo(i)).sort((a, b) => bot.cfg.proprietari.indexOf(bot.numero(a)) - bot.cfg.proprietari.indexOf(bot.numero(b)))[0], nomeCapo = chat => { const i = capo(chat); return i ? tag(i) : `*${bot.cfg.creatore || 'il proprietario'}*` }
  const staff = chat => bot.admin(chat).filter(i => !bot.isIo(i) && !bot.isOwner(i))
  const testo = chat => `🛡️ *REGOLE PER GLI ADMIN*\n\n*1. Di notte non si accetta nessuno.*\nDi giorno si entra liberamente. La sera, quando il bot si spegne, per entrare serve l’approvazione: *le richieste non si toccano*. Se entra qualcuno che spamma, a bot spento nessuno lo ferma. Le guarda ${nomeCapo(chat)} il giorno dopo.\n\n*2. Nessuno toglie nessuno senza il permesso di ${nomeCapo(chat)}.*\nPrima lo si tagga qui e si spiega il perché. Decide lui.\n\n*3. Chi spamma link lo toglie il bot.*\nNon serve che lo faccia un admin.\n\n*4. Il gruppo non si chiude mai.*\nNiente «solo gli amministratori possono scrivere», nemmeno di notte: devono poter scrivere tutti. Se qualcuno lo chiude, il bot lo riapre. Può farlo solo ${nomeCapo(chat)}.\n\nValgono per tutti gli admin, vecchi e nuovi.`
  const ricorda = (chat, nuovi) => { const c = capo(chat), l = nuovi || staff(chat); return bot.manda(chat, `${testo(chat)}\n\n${nuovi ? `👑 Benvenuto tra gli admin: ${nuovi.map(tag).join(' ')}` : l.map(tag).join(' ')}`.trim(), { menziona: [...new Set([...(c ? [c] : []), ...l])], auto: true }) }

  bot.cmd(['regoleadmin', 'regolestaff'], { ...A, admin: 1, pausa: 20, desc: 'Le regole per gli admin, ricordate ogni tot giorni', uso: 'ogni 2 21:00 (oppure off)' }, async m => {
    const a = pulisci(m.resto); if (!a) { await ricorda(m.chat); return m.owner && !bot.pattoAttivo(m.chat) ? m.scrivi(`Per farle rispettare e ripeterle da solo: *${P()}regoleadmin on*`) : undefined }
    if (!m.owner) stop('🔒 Le regole degli admin le cambia solo il proprietario.'); const d = D(m.c); if (a === 'off') { d.on = false; return m.rispondi('🛡️ Regole degli admin spente in questo gruppo.') } if (a === 'on') { d.on = true; return m.rispondi(`🛡️ Accese: le ricordo ogni *${d.ogni}* giorni alle *${d.ora}*.`) }
    const n = /^ogni\s+(\d{1,2})\b/.exec(a)?.[1], h = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/.exec(m.resto); if (!n && !h || n && (+n < 1 || +n > 30)) stop(`Così: *${P()}regoleadmin ogni 2 21:00*, oppure *on* / *off*`); if (n) d.ogni = +n; if (h) d.ora = h[1].padStart(2, '0') + ':' + h[2]; d.on = true; return m.rispondi(`🛡️ Le ricordo ogni *${d.ogni}* ${d.ogni === 1 ? 'giorno' : 'giorni'} alle *${d.ora}*.`)
  })
  const giorni = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
  /* le regole sono cambiate: si ripetono alla prima occasione */
  const VERSIONE = 2
  bot.ricordaPatto = async () => { const l = bot.oraLocale(); for (const id of bot.gruppi.keys()) { if (!bot.pattoAttivo(id) || !staff(id).length) continue; const d = D(bot.chat(id)); if (d.v !== VERSIONE) { d.v = VERSIONE; d.g = ''; bot.db.tocca('chat', id) } const [h, mi] = d.ora.split(':').map(Number), ora = l.h * 60 + l.min, q = h * 60 + mi; if (ora < q || ora > q + 150 || bot.partite.has(id) || d.g && giorni(d.g, l.giorno) < d.ogni) continue; d.g = l.giorno; await ricorda(id) } }
  bot.ogniMinuto(() => bot.ricordaPatto())

  /* ---------- il gruppo resta aperto a tutti ---------- */
  const colpa = new Map(), prova = new Map(), detto = new Map()
  bot.sempreAperto = chat => !bot.bacheca(chat) && !bot.chat(chat).spento && (bot.chat(chat).patto?.aperto ?? bot.pattoAttivo(chat))
  /** chi l'ha chiuso, se WhatsApp lo dice: si segna in chiusoDa, così .aperto sa se può riaprire un admin o solo il proprietario. Poi, se non l'ha chiuso lui, si riapre dopo pochi secondi */
  bot.vistoChiuso = (chat, da) => {
    if (da) colpa.set(chat, bot.id(da)); const c = bot.chat(chat)
    /* chiuso a mano dal proprietario: resta chiuso finché non lo riapre lui (una sua chiusura a tempo già segnata resta a tempo) */
    if (da && bot.isOwner(da)) { if (c.chiusoDa !== 'proprietario' || !((c.chiusoFino || 0) > Date.now())) c.chiusoFino = SINO; c.chiusoDa = 'proprietario'; bot.db.tocca('chat', chat); return }
    if (da && bot.isIo(da)) {
      /* dal numero del bot arrivano anche le chiusure su comando (chiusoDa già segnato da .chiuso), l'antinuke e l'orario notturno: quelle non sono del proprietario. Senza segni è una chiusura a mano dal suo telefono, e vale come sua */
      if (!c.chiusoDa || ['notte', 'antinuke'].includes(c.chiusoDa)) { c.chiusoDa = c.notte?.dorme ? 'notte' : (c.chiusoFino || 0) > Date.now() && c.chiusoFino < SINO ? 'antinuke' : 'proprietario'; if (c.chiusoDa === 'proprietario') c.chiusoFino = SINO }
      bot.db.tocca('chat', chat); return
    }
    /* l'ha chiuso il proprietario: se un altro admin lo richiude, resta la sua chiusura */
    if (c.chiusoDa === 'proprietario' && (c.chiusoFino || 0) > Date.now()) return
    if (da) { c.chiusoDa = bot.id(da); delete c.chiusoFino; bot.db.tocca('chat', chat) }
    setTimeout(() => bot.riapriGruppo(chat).catch(e => bot.guasto('riapertura', e)), bot.attesaApri ?? 4000).unref?.()
  }
  bot.riapriGruppo = async chat => {
    const g = bot.gruppi.get(chat), c = bot.chat(chat), ora = Date.now(); if (!g?.announce || !bot.sempreAperto(chat) || (c.chiusoFino || 0) > ora || (prova.get(chat) || 0) > ora) return false; const a = colpa.get(chat); prova.set(chat, ora + 3e4)
    if (!bot.ioAdmin(chat)) { const l = bot.oraLocale(), d = D(c); if (d.avvisoChiuso !== l.giorno && l.h >= 8) { d.avvisoChiuso = l.giorno; bot.db.tocca('chat', chat); await bot.avvisaOwner(`🔒 *${g.subject}* è chiuso: scrivono solo gli admin. Io non sono admin e non posso riaprirlo.\nFammi admin, oppure aprilo tu dalle impostazioni del gruppo.`) } return false }
    try { await bot.sock.groupSettingUpdate(chat, 'not_announcement') } catch (e) { prova.set(chat, ora + 6e5); bot.log('errore', 'riapertura gruppo: ' + e.message); return false }
    g.announce = false; colpa.delete(chat); prova.delete(chat); delete c.chiusoFino; delete c.chiusoDa; bot.db.tocca('chat', chat); bot.log('gruppo', 'Riaperto ' + g.subject); if ((detto.get(chat) || 0) > ora) return true; detto.set(chat, ora + 6e5)
    const altri = a && !bot.isIo(a) && !bot.isOwner(a) ? a : null; await bot.manda(chat, altri ? `🔓 Riaperto: possono scrivere *tutti*.\n\n${tag(altri)}, il gruppo non si chiude mai ai soli admin, nemmeno di notte.` : '🔓 Il gruppo era rimasto chiuso ai soli admin. L’ho riaperto: possono scrivere *tutti*.', { menziona: altri ? [altri] : [], auto: true }); return true
  }
  bot.ogniMinuto(async () => { for (const [id, g] of bot.gruppi) if (g.announce) await bot.riapriGruppo(id) })
  bot.cmd(['sempreaperto', 'maichiuso'], { ...A, owner: 1, desc: 'Se qualcuno chiude il gruppo ai soli admin, il bot lo riapre', uso: 'on' }, async m => { const a = pulisci(m.arg[0]); if (['on', 'off'].includes(a)) { D(m.c).aperto = a === 'on'; if (a === 'on') { delete m.c.chiusoFino; delete m.c.chiusoDa; await bot.riapriGruppo(m.chat) } } return m.rispondi(bot.sempreAperto(m.chat) ? `🔓 Attivo: il gruppo resta aperto a tutti. Se qualcuno lo chiude, lo riapro.\nPer spegnerlo: *${P()}sempreaperto off*` : `🔒 Spento: se il gruppo viene chiuso, resta chiuso.\nPer accenderlo: *${P()}sempreaperto on*`) })

  /* ---------- togliere qualcuno: decide il proprietario ---------- */
  const concessi = new Map(), K = (c, i) => c + '|' + i
  /** vero se la richiesta è passata al proprietario, e quindi chi l'ha chiesta deve fermarsi qui */
  bot.chiedePermesso = async (chat, da, i, azione, motivo) => {
    if (!bot.pattoAttivo(chat) || bot.isOwner(da) || da === 'bot' || bot.isIo(da)) return false; const c = capo(chat), gia = bot.db.tutti('permesso').find(([, x]) => x.chat === chat && x.i === i && Date.now() - x.t < 864e5); if (gia) { await bot.manda(chat, `⏳ Per ${tag(i)} aspetto già la risposta di ${nomeCapo(chat)}.`, { menziona: [i, ...(c ? [c] : [])] }); return true }
    const r = await bot.manda(chat, `🙋 ${nomeCapo(chat)}, serve il tuo permesso.\n\n${tag(da)} vuole ${azione === 'ban' ? '*bandire*' : '*togliere*'} ${tag(i)}\n📝 ${motivo ? taglia(motivo, 200) : 'motivo non scritto'}\n\nRispondi *sì* o *no* a questo messaggio, oppure metti 👍 o 👎.${bot.isAdmin(chat, i) ? '' : `\nIntanto, se disturba: *${P()}muta* lo zittisce senza toglierlo.`}`, { menziona: [da, i, ...(c ? [c] : [])] }); if (r?.key?.id) bot.db.doc('permesso', r.key.id, { chat, da, i, azione, motivo: motivo || '', t: Date.now() }); return true
  }
  const decidi = async (idMsg, si) => {
    const x = bot.db.leggi('permesso', idMsg); if (!x) return false; bot.db.elimina('permesso', idMsg); if (Date.now() - x.t > 3 * 864e5) return false; if (!si) { await bot.manda(x.chat, `🕊️ ${tag(x.i)} resta. ${tag(x.da)}, la risposta è no.`, { menziona: [x.i, x.da] }); return true }
    concessi.set(K(x.chat, x.i), Date.now()); if (x.azione === 'ban') (bot.chat(x.chat).ban ??= {})[x.i] = { t: Date.now(), motivo: x.motivo }; let ok = true; if (bot.parte(x.chat, x.i)) ok = bot.ioAdmin(x.chat) && await bot.azione(x.chat, x.i, 'remove').then(() => true, () => false)
    await bot.manda(x.chat, ok ? `🚪 ${tag(x.i)} ${x.azione === 'ban' ? 'bandito/a' : 'tolto/a'}, col permesso di ${nomeCapo(x.chat)}.` : `✅ Permesso dato, ma WhatsApp non me lo lascia fare: ${tag(x.da)}, puoi toglierlo tu.`, { menziona: [x.i, x.da] }); return true
  }
  bot.ogniMessaggio(async m => { if (!m.gruppo || !m.owner || !m.cit?.io || !m.testo) return; const id = m.cit.raw?.key?.id; if (!id || !bot.db.leggi('permesso', id)) return; const t = pulisci(m.testo).replace(/[^a-z ]/g, '').trim(); if (/^(si+|ok|va bene|vai|certo|toglilo|toglila|fuori|permesso)\b/.test(t)) { await decidi(id, true); return false } if (/^(no+|resta|lascia|lascialo|lasciala)\b/.test(t)) { await decidi(id, false); return false } }, true)
  bot.su('reazione', async (m, id) => { if (!m.gruppo || !m.owner || !id || !bot.db.leggi('permesso', id)) return; const e = m.cont.reactionMessage.text; if (/👍|✅|👌/u.test(e)) await decidi(id, true); else if (/👎|❌|🚫|⛔/u.test(e)) await decidi(id, false) })
  bot.ogniMinuto(() => { for (const [k, x] of bot.db.tutti('permesso')) if (Date.now() - x.t > 3 * 864e5) bot.db.elimina('permesso', k); for (const [k, t] of concessi) if (Date.now() - t > 864e5) concessi.delete(k) })

  /* ---------- chi fa a mano: il bot lo vede e chiama il proprietario ---------- */
  const coda = new Map(); bot.attesaPatto = 6000
  const nota = (tipo, id, a, l, fai) => { const k = tipo + id + a, q = coda.get(k); if (q) { q.push(...l); return } coda.set(k, [...l]); setTimeout(() => { const v = [...new Set(coda.get(k))]; coda.delete(k); fai(v).catch(e => bot.guasto('regole admin', e)) }, bot.attesaPatto).unref?.() }
  bot.su('membri', async ({ id, author, participants, action }) => {
    if (!bot.pattoAttivo(id)) return; const a = author && bot.id(author), v = participants.map(p => bot.id(p.id)), c = capo(id), men = [a, ...(c ? [c] : [])].filter(Boolean)
    if (action === 'promote') { const n = v.filter(i => !bot.isIo(i) && !bot.isOwner(i)); if (n.length) nota('promote', id, 'x', n, l => ricorda(id, l)); return }
    if (action === 'remove' && a && !v.includes(a) && !bot.isIo(a) && !bot.isOwner(a)) { const n = v.filter(i => !(Date.now() - (concessi.get(K(id, i)) || 0) < 864e5) && !bot.isIo(i)); if (n.length) nota('remove', id, a, n, async l => { await bot.manda(id, `⚠️ ${tag(a)} ha tolto ${l.slice(0, 8).map(i => `*${bot.nome(i)}*`).join(', ')} senza il permesso di ${nomeCapo(id)}.\n\nLa regola è una: prima si tagga lui, poi decide lui.`, { menziona: men, auto: true }); }); return }
    if (action !== 'add' || !chiuso(id)) return
    /* chi accetta qualcuno a mano non viene più ripreso davanti a tutti */
    if (!a) nota('add', id, '', v, l => bot.avvisaOwner(`🌙 In *${bot.gruppi.get(id)?.subject}* l’approvazione era accesa, ma sono entrati lo stesso: ${l.slice(0, 15).map(i => bot.nome(i)).join(', ')}.\nQualcuno li ha accettati mentre non vedevo.`))
  })

  /* ---------- spengo la sera, riapro la mattina ---------- */
  bot.cmd(['spengo', 'vadoadormire'], { ...A, owner: 1, ioAdmin: 1, desc: 'Prima di spegnere il PC: per entrare serve l’approvazione' }, async m => { bot.sveglio?.(false) /* da qui il PC può dormire */; await bot.sock.groupJoinApprovalMode(m.chat, 'on'); const g = bot.gruppi.get(m.chat); if (g) g.joinApprovalMode = true; const l = staff(m.chat); await bot.manda(m.chat, `🌙 *Il bot va a dormire.*\nDa adesso per entrare serve l’approvazione, e *stanotte non si accetta nessuno*: se entra uno che spamma, nessuno lo ferma. Le richieste le guarda ${nomeCapo(m.chat)} domani.\n\n${l.map(tag).join(' ')}\n\nBuonanotte.`, { menziona: [...l, ...(capo(m.chat) ? [capo(m.chat)] : [])], auto: true }); bot.db.doc('sistema', 'movimenti', { g: '' }).g = bot.oraLocale().h < 7 ? bot.oraLocale(Date.now() - 864e5).giorno : bot.oraLocale().giorno; await bot.riepilogo(false, bot.db.leggi('sistema', 'movimenti').g) })
  bot.cmd(['riapro', 'sonosveglio'], { ...A, owner: 1, ioAdmin: 1, desc: 'La mattina: accetta chi aspetta e riapre l’ingresso' }, async m => {
    const l = await bot.sock.groupRequestParticipantsList(m.chat), ok = [], no = []; for (const x of l) { bot.collega(x.jid, x.phone_number); const i = bot.id(x.jid), n = bot.numero(x.jid); (m.c.ban?.[i] || bot.db.leggi('bandito', i) || n && !m.c.prefissi.some(p => n.startsWith(p)) ? no : ok).push(x.jid) }
    for (let k = 0; k < ok.length; k += 20) await bot.sock.groupRequestParticipantsUpdate(m.chat, ok.slice(k, k + 20), 'approve'); if (bot.cfg.tieniSveglio !== false) bot.sveglio?.(true); await bot.sock.groupJoinApprovalMode(m.chat, 'off'); const g = bot.gruppi.get(m.chat); if (g) g.joinApprovalMode = false
    return m.rispondi(`🌅 *Riaperto.* ${ok.length ? `Accettate *${ok.length}* persone.` : 'Non aspettava nessuno.'}${no.length ? `\n✋ Ne lascio *${no.length}* in attesa: numeri banditi o con prefisso straniero. Guardali tu.` : ''}`)
  })
  /* la mattina dice al proprietario, in privato, quanti aspettano */
  bot.guardaRichieste = async () => { const l = bot.oraLocale(); if (l.h < 8 || l.h >= 22) return; for (const id of bot.gruppi.keys()) { if (!bot.pattoAttivo(id) || !chiuso(id) || !bot.ioAdmin(id)) continue; const d = D(bot.chat(id)); if (d.visto === l.giorno) continue; d.visto = l.giorno; let n; try { n = (await bot.sock.groupRequestParticipantsList(id)).length } catch (e) { bot.log('errore', 'richieste: ' + e.message); continue } await bot.avvisaOwner(`🌅 In *${bot.gruppi.get(id).subject}* per entrare serve ancora l’approvazione${n ? ` e aspettano *${n}* ${n === 1 ? 'persona' : 'persone'}` : ', non aspetta nessuno'}.\n\nPer accettarle e riaprire scrivi *${P()}riapro*`) } }
  bot.ogniMinuto(() => bot.guardaRichieste())
}
