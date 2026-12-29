// Il gruppo del proprietario: chi chiede del bot riceve anche il link, alla luce del sole. Da solo ne parla soltanto nei gruppi dove un admin ha detto sì.
import { stop, rifiuto } from '../core.js'
import { pulisci, taglia, scegli, tag } from '../util.js'
import { sensata } from '../giudizio.js'
import { DELICATO } from './animatore.js'
const FUORI = [/cosangeles/, /cosenza\s+rende/, /\bcugins\b/], CODICE = /https?:\/\/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{15,30})/i
export default bot => {
  const P = () => bot.cfg.prefisso, D = () => bot.db.doc('sistema', 'casa', { link: '', nome: '', id: '' }), nome = c => bot.gruppi.get(c)?.subject || 'gruppo', netto = t => pulisci(String(t || '').normalize('NFKC')).replace(/[^a-z0-9]+/g, ' ').trim()
  /** gruppi dove il link non deve comparire mai: quelli scelti da lui, la community coi suoi sottogruppi, e il gruppo stesso */
  bot.casaVietata = c => { const g = bot.gruppi.get(c), su = g?.linkedParent && bot.gruppi.get(g.linkedParent); return !g || bot.bacheca(c) || c === D().id || [g.subject, su?.subject].some(x => FUORI.some(r => r.test(netto(x)))) || !!g.linkedParent && [...bot.gruppi.values()].some(x => x.linkedParent === g.linkedParent && /cosangeles/.test(netto(x.subject))) || bot.db.leggi('chat', c)?.ospita === 'no' || !!bot.db.leggi('chat', c)?.ragazzi }
  /** la riga da aggiungere quando qualcuno chiede del bot o di chi l'ha fatto */
  bot.rigaCasa = c => { const d = D(); return d.link && !bot.casaVietata(c) ? `\n\n🏠 Il suo gruppo${d.nome ? `, *${taglia(d.nome.replace(/[*_~]/g, ''), 40)}*` : ''}:\n${d.link}` : '' }
  bot.cmd(['miogruppo', 'mettilink'], { cat: 'proprietario', owner: 1, desc: 'Il link del tuo gruppo: il bot lo dà a chi chiede di lui o di te', uso: 'link' }, async m => {
    const d = D(), a = pulisci(m.arg[0] || ''); if (a === 'via') { Object.assign(d, { link: '', nome: '', id: '' }); bot.db.tocca('sistema', 'casa'); return m.rispondi('🏠 Tolto: non do più nessun link.') }
    if (/^(anteprima|prova|vedi)$/.test(a)) { if (!d.link) stop(`Prima mandami il link: *${P()}miogruppo link*`); return bot.anteprimaCasa(m) }
    const k = CODICE.exec(m.resto)?.[1]; if (m.resto && !k) stop(`Mandami il link così:\n*${P()}miogruppo https://chat.whatsapp.com/…*`)
    if (k) { let i; try { i = await bot.sock.groupGetInviteInfo(k) } catch { stop('🔗 WhatsApp dice che questo link non vale più. Controllalo e rimandamelo.') } Object.assign(d, { link: 'https://chat.whatsapp.com/' + k, nome: i.subject || '', id: i.id || '' }); bot.db.tocca('sistema', 'casa') }
    if (!d.link) return m.rispondi(`🏠 Non ho ancora il link del tuo gruppo.\nMandamelo così: *${P()}miogruppo link*`)
    const l = [...bot.gruppi.keys()].filter(c => !bot.bacheca(c)), si = l.filter(c => !bot.casaVietata(c) && bot.chat(c).ospita?.t), ok = l.filter(c => !bot.casaVietata(c) && !bot.chat(c).ospita?.t), no = l.filter(c => bot.casaVietata(c)), righe = x => x.slice(0, 25).map(c => `▸ ${nome(c)}`).join('\n')
    return m.rispondi(`🏠 *${d.nome || 'Il tuo gruppo'}*\n${d.link}\n\n${si.length ? `🗣️ *Mi presento due volte al giorno*\n${righe(si)}\n\n` : ''}${ok.length ? `💬 *Lo do a chi chiede di me o di te*\n${righe(ok)}\n\n` : ''}${no.length ? `🚫 *Qui mai*\n${righe(no)}\n\n` : ''}Per farlo partire in tutti: *${P()}ospitatutti*\nPer vedere il messaggio: *${P()}miogruppo anteprima*\nPer toglierlo: *${P()}miogruppo via*`)
  })
  /* i gruppi dove il proprietario è admin davvero, e quindi può dire sì lui */
  const mieiAdmin = () => [...bot.gruppi.keys()].filter(c => !bot.casaVietata(c) && !bot.chat(c).sospeso && bot.membri(c).some(i => bot.isOwner(i) && !bot.isIo(i) && bot.parte(c, i)?.admin)), accendi = (c, da, tutti) => { bot.chat(c).ospita = { t: Date.now(), da, g: '', fatte: [], n: 0, ...(tutti ? { tag: 1 } : {}) }; bot.db.tocca('chat', c) }
  const chiedi = async c => { const k = await bot.manda(c, `🙋 Una domanda per gli *admin*.\n\nPosso presentarmi qui due volte al giorno, col link del gruppo di *${bot.cfg.creatore}*, quello che mi ha fatto?\n\n▸ *sì*: un admin scriva *${P()}ospita on*\n▸ *sì, anche col tag a tutti* una volta al giorno: *${P()}ospita on tag*\n▸ *no*: *${P()}ospita off*, e non ne parlo più`, { auto: true }); if (!k?.key?.id) throw Error(bot.chat(c).sospeso ? 'gruppo sospeso da WhatsApp' : 'non è partito'); bot.chat(c).ospitaChiesto = Date.now(); bot.db.tocca('chat', c) }, chiesto = c => Date.now() - (bot.chat(c).ospitaChiesto || 0) < 30 * 864e5
  /* un comando solo: dove è admin si presenta subito, dove non lo è chiede agli admin di lì. Un gruppo alla volta, con calma */
  let giro = false
  bot.cmd(['ospitatutti'], { cat: 'proprietario', owner: 1, desc: 'Parte subito la presentazione col tuo link dove sei admin, e chiede il permesso negli altri gruppi' }, async m => {
    if (!D().link) stop(`Prima mandami il link: *${P()}miogruppo link*`); if (giro) stop('🏠 Lo sto già facendo, un gruppo alla volta.')
    const l = mieiAdmin(), altri = [...bot.gruppi.keys()].filter(c => !bot.casaVietata(c) && !l.includes(c) && !bot.chat(c).ospita?.t && !bot.chat(c).spento && !bot.chat(c).sospeso && !bot.gruppi.get(c).announce), no = [...bot.gruppi.keys()].filter(c => !bot.bacheca(c) && bot.casaVietata(c)), subito = l.filter(c => !(Date.now() - (bot.chat(c).ospita?.ok || 0) < 4 * 36e5)), gia = l.filter(c => !subito.includes(c)), nuovi = altri.filter(c => !chiesto(c)), h = bot.oraLocale().h, ora = h >= 9 && h < 23, righe = x => x.slice(0, 25).map(c => `▸ ${nome(c)}`).join('\n')
    l.filter(c => !bot.chat(c).ospita?.t).forEach(c => accendi(c, m.chi, true)); for (const c of l) if (bot.chat(c).ospita.tag === undefined) bot.chat(c).ospita.tag = 1; if (ora && subito.length + nuovi.length) { giro = true; bot.giroOspita = (async () => { const fatti = [], male = []; try { for (const [f, x] of [...subito.map(c => [bot.presentaCasa, c]), ...nuovi.map(c => [chiedi, c])]) { try { await f(x); fatti.push(`${f === chiedi ? '🙋 chiesto in' : '✅'} ${nome(x)}`) } catch (e) { male.push(`❌ ${nome(x)}: ${rifiuto(e) ? 'WhatsApp non me lo permette' : e.message}`); bot.log('errore', `presentazione in ${nome(x)}: ${e.message}`) } await new Promise(z => setTimeout(z, bot.passoOspita ?? 20000)) } } finally { giro = false } await m.rispondi(`🏠 *HO FINITO*\n\n${[...fatti, ...male].join('\n')}${male.length ? `\n\nPer riprovare quelli rimasti: *${P()}ospitatutti*` : ''}`) })() }
    return m.rispondi(`${l.length ? `🏠 *${ora ? 'Mi presento adesso col tag a tutti, poi due volte al giorno (il tag una volta sola)' : 'Da domattina, due volte al giorno'}:*\n${righe(ora ? subito : l) || '▸ nessuno di nuovo'}${ora && gia.length ? `\n\n✅ *Già mandato da poco*\n${righe(gia)}` : ''}${ora && subito.length ? '\n\nQuando ho finito ti scrivo com’è andata.' : ''}` : '🏠 Non sei admin in nessuno dei gruppi dove posso mettere il link.'}${nuovi.length ? `\n\n🙋 *Qui non sei admin: ${ora ? 'chiedo adesso ai loro' : 'riscrivimi il comando domattina e chiedo ai loro'}*\n${righe(nuovi)}\nAppena uno scrive *${P()}ospita on*, comincio.` : ''}${altri.length > nuovi.length ? `\n\n⏳ *Aspetto la risposta*\n${righe(altri.filter(chiesto))}` : ''}${no.length ? `\n\n🚫 *Qui mai*\n${righe(no)}` : ''}`)
  })
  bot.cmd(['ospitachiedi'], { cat: 'proprietario', owner: 1, gruppo: 1, desc: 'Il bot chiede agli admin di quel gruppo se può presentarsi col tuo link' }, async m => {
    if (!D().link) stop(`Prima mandami il link: *${P()}miogruppo link*`); if (bot.casaVietata(m.chat)) stop('🏠 In questo gruppo il link non va messo, oppure un admin ha già detto no.'); if (m.c.ospita?.t) stop('🏠 Qui hanno già detto sì.'); if (chiesto(m.chat)) stop('🏠 Gliel’ho già chiesto da poco. Se insisto si scocciano.')
    await chiedi(m.chat); return m.lontano ? m.rispondi(`🙋 Chiesto in *${nome(m.chat)}*.`) : undefined
  })
  bot.cmd(['ospita', 'ospitalink'], { cat: 'admin', gruppo: 1, desc: 'Un admin decide se il bot può presentarsi col link del gruppo di chi l’ha fatto', uso: 'on' }, async m => {
    const a = pulisci(m.arg[0] || ''), conTag = /^(tag|tutti)$/.test(pulisci(m.arg[1] || '')), c = m.c, vero = !!bot.parte(m.chat, m.chi)?.admin; if (!['on', 'off'].includes(a)) return m.rispondi(`🏠 ${c.ospita?.t ? 'Qui mi presento due volte al giorno, col link del gruppo di chi mi ha fatto.' : 'Qui non mi presento da solo col link.'}\nDecide un admin: *${P()}ospita on* oppure *off*`)
    if (a === 'off') { if (!m.vip) stop('🛡️ Lo decide un admin.'); c.ospita = 'no'; return m.rispondi('🏠 Va bene: qui quel link non lo metto più, nemmeno se me lo chiedono.') }
    if (!vero) stop(m.owner ? `🛡️ In questo gruppo non sei admin: il sì lo deve scrivere uno di loro. Se vuoi glielo chiedo io: *${P()}ospitachiedi*` : '🛡️ Lo decide un admin.'); if (!D().link) stop(m.owner ? `Prima mandami il link: *${P()}miogruppo link*` : 'Per ora non c’è nessun gruppo da nominare.')
    const no = c.ospita === 'no'; if (no) delete c.ospita; if (bot.casaVietata(m.chat)) { if (no) c.ospita = 'no'; stop('🏠 In questo gruppo il link non va messo.') } accendi(m.chat, m.chi, conTag); await m.rispondi(`🏠 Grazie! Mi presenterò qui *due volte al giorno*, col link del gruppo di *${bot.cfg.creatore}*${conTag ? ', una delle due col tag a tutti' : ''}. Per smettere: *${P()}ospita off*`); await bot.presentaCasa(m.chat)
  })
  /** la presentazione: parole sempre nuove, chi l'ha fatto, il link col suo riquadro */
  const FRASI = ['Per chi è arrivato da poco: io sono il bot, quello che non dorme mai.', 'Mi presento, che la buona educazione è rimasta solo a me.', 'Pausa pubblicitaria, dichiarata e senza vergogna.', 'Qualcuno chiedeva chi comanda qui: non io, ma ci provo.', 'Io sono il bot. Voi siete il motivo per cui ho bisogno di ferie.', 'Due parole su di me, poi vi restituisco la chat.']
  const componi = async (id, prova) => {
    const d = D(); let t = ''
    /* l'IA ha pochi secondi: se tarda parte una frase pronta, il messaggio non deve aspettare lei */
    if (id && bot.ai?.attiva) try { let h; t = await Promise.race([bot.pensa(id, `Presentati al gruppo in una o due frasi, massimo 25 parole: sei ${bot.cfg.nome}, un bot, e sai fare giochi, quiz, scherzi e chiacchiere. Fallo in un modo mai visto, ironico su di te, agganciandoti all’aria che tira in chat se si può. Non dire chi ti ha fatto e non mettere link: li aggiungo io sotto.`), new Promise(z => { h = setTimeout(() => z(''), bot.attesaCasa ?? 7000) })]).finally(() => clearTimeout(h)) } catch { /* sotto c'è la riserva */ }
    if (!t || !sensata(t) || bot.unico !== false && bot.giaUsata?.(t)) t = scegli(FRASI.filter(f => bot.unico === false || !bot.giaUsata?.(f))) || ''; t ||= scegli(FRASI); if (!prova) bot.segnaUsata?.(t)
    const io = id && bot.membri(id).find(i => bot.isOwner(i) && !bot.isIo(i)), { instagram: ig, tiktok: tk } = bot.cfg
    return { io, testo: `🤖 ${t}\n\n👑 Mi ha fatto *${bot.cfg.creatore}*${io ? ' ' + tag(io) : ''}, e questo è il suo gruppo${d.nome ? `, *${taglia(d.nome.replace(/[*_~]/g, ''), 40)}*` : ''}:\n${d.link}${ig ? `\n\n📸 instagram.com/${ig}` : ''}${tk ? `\n🎵 tiktok.com/@${tk}` : ''}\n\nCosa so fare: *${P()}menu*` }
  }
  bot.presentaCasa = async id => { if (!D().link || bot.casaVietata(id)) return false; const x = await componi(id); if (!x) return false; 
    /* tag a tutti: solo dove un admin l'ha voluto, e una volta al giorno. Chi ha chiesto di non essere taggato resta fuori */
    const o = bot.chat(id).ospita, g = bot.oraLocale().giorno, tutti = o?.tag && o.tagG !== g, gente = tutti ? bot.membri(id).filter(i => !bot.isIo(i) && !bot.db.leggi('utente', i)?.noTag) : []
    await bot.manda(id, x.testo, { menziona: [...new Set([...(x.io ? [x.io] : []), ...gente])], auto: true, preciso: true }).then(k => { if (!k?.key?.id) throw Error(bot.chat(id).sospeso ? 'gruppo sospeso da WhatsApp' : 'non è partito') }); if (o) { if (tutti) o.tagG = g; o.ok = o.ult = Date.now(); o.n = 0; bot.db.tocca('chat', id) } return true }
  /** la stessa cosa, ma solo per lui: per vedere com'è prima che parta */
  bot.anteprimaCasa = async m => { const id = [...bot.gruppi.keys()].find(c => !bot.casaVietata(c) && bot.chat(c).ospita?.t) || [...bot.gruppi.keys()].find(c => !bot.casaVietata(c)), x = await componi(id, true); await m.rispondi('👀 Ecco come si vede nei gruppi. La prima frase cambia ogni volta.'); return m.rispondi(x.testo, { menziona: x.io ? [x.io] : [] }) }
  bot.ogniMessaggio(m => { const o = m.gruppo && !m.raw.key.fromMe && m.c.ospita; if (o?.t) o.n = (o.n || 0) + 1 })
  /* due momenti al giorno, diversi in ogni gruppo e ogni giorno: tra le undici e mezza e le due e mezza, e tra le sei e mezza e le nove e mezza di sera */
  const sorte = s => { let h = 7; for (const x of s) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h % 180 }
  bot.giroCasa = async () => {
    const l = bot.oraLocale(), min = l.h * 60 + l.min; if (!D().link) return 0
    for (const id of bot.gruppi.keys()) {
      const o = bot.db.leggi('chat', id)?.ospita; if (!o?.t || bot.casaVietata(id) || !bot.daSolo(id, 'ia')) continue; if (o.g !== l.giorno) { o.g = l.giorno; o.fatte = []; bot.db.tocca('chat', id) }
      const k = [690, 1110].findIndex((da, i) => { const q = da + sorte(l.giorno + id + i); return !o.fatte.includes(i) && min >= q && min < q + 150 }); if (k < 0 || bot.partite.has(id) || bot.zittoFino?.(id) > Date.now() || (o.n || 0) < 10 || Date.now() - (o.ult || 0) < 4 * 36e5 || (bot.storico.get(id) || []).slice(-12).some(x => DELICATO.test(x))) continue
      o.fatte.push(k); o.ult = Date.now(); o.n = 0; bot.db.tocca('chat', id); try { if (await bot.presentaCasa(id)) return 1 } catch (e) { bot.log('errore', `presentazione in ${nome(id)}: ${e.message}`) }
    } return 0
  }
  bot.ogniMinuto(() => bot.giroCasa())
}
