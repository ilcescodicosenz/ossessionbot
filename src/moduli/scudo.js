// Chi prova a toccare il capo non viene cacciato: il comando gli torna indietro e il bot cambia carattere. E chiunque può mettersi uno scudo contro gli scherzi.
import { tag, scegli, pulisci, durata, attendi } from '../util.js'
import { stop } from '../core.js'
const OSTILI = new Set(['kick', 'ban', 'muta', 'warn', 'retrocedi', 'tempban', 'silenzia', 'blocca']), COSA = { kick: 'cacciare', ban: 'bannare', muta: 'zittire', warn: 'ammonire', retrocedi: 'togliere da admin' }
const TITOLI = ['Colpo di Stato fallito', 'Accesso negato', 'Bersaglio sbagliato', 'Operazione respinta', 'Bel tentativo']
const PENE = ['Per dieci minuti ti tengo d’occhio.', 'Il tuo tentativo finisce negli archivi del gruppo.', 'La sicurezza ha preso nota di nome, ora e faccia.', 'Da adesso cammini accompagnato.']
export default bot => {
  const P = () => bot.cfg.prefisso, X = c => bot.db.doc('scudo', c, { g: '', t: {}, sorv: {} }), salva = c => bot.db.tocca('scudo', c), foto = i => Promise.race([bot.foto(i).catch(() => null), attendi(bot.attesaFoto ?? 3000).then(() => null)]), chiesto = new Map()
  const oggi = c => { const x = X(c), g = bot.oraLocale().giorno; if (x.g !== g) { Object.assign(x, { g, t: {} }); salva(c) } return x }
  /** se è in guardia, l'IA parla da guardia del corpo: è il cambio di carattere */
  bot.inGuardia = c => { const s = bot.db.leggi('scudo', c)?.sorv || {}, l = Object.entries(s).filter(([, t]) => t > Date.now()).map(([i]) => i); return l }
  const scena = async (chat, chi, titolo, riga1, testo) => { const nome = bot.nome(chi); let img = null; try { img = await bot.carta?.scudo({ foto: await foto(chi), id: chi, nome, titolo, righe: [`${nome} ${riga1}`, scegli(PENE)] }) } catch (e) { bot.log('errore', 'scudo: ' + e.message) } return bot.manda(chat, img ? { image: img, caption: testo } : testo, { menziona: [chi] }) }
  const allerta = (chat, chi) => { const x = X(chat); x.sorv[chi] = Date.now() + 6e5; for (const [i, t] of Object.entries(x.sorv)) if (t < Date.now()) delete x.sorv[i]; salva(chat) }
  const riferisci = async (chat, chi, cosa, n) => { const grado = bot.isAdmin(chat, chi) ? 'admin' : 'membro', num = bot.cfg.proprietari[0]; if (!num) return; const chiedo = grado === 'admin'; if (chiedo) chiesto.set(num, { chat, chi, t: Date.now() }); await bot.manda(num + '@s.whatsapp.net', `🛡️ *${bot.nome(chi)}* (${grado}) ha provato a ${cosa} te in *${bot.gruppi.get(chat)?.subject || 'un gruppo'}*.\nL’ho fermato. Oggi è la volta numero ${n}.${chiedo ? '\n\nVuoi che gli tolga i poteri da admin? Rispondi *togli* oppure *lascia*.' : ''}`).catch(() => { }) }
  /* ---------- gli scherzi sul capo: decide lui dal privato. Se non risponde, decide il caso ---------- */
  const SC = () => bot.db.doc('sistema', 'scherzi', { modo: 'chiedi', chi: {} }), DELICATI = /^(gay|lesbica|bisex|sexy|pene|tette|culo|figa|ditalino|sega|pompino|lecca|scopa|threesome|criminale|alcolizzato|insulta)$/; let attesa = null, ultima = 0
  const vai = async (m, c, passa, perche) => {
    m.scherzoDeciso = true; if (!passa) { m.testo = m.testo.replace(/@\d+/g, ' ').replace(/\s+/g, ' ').trim(); m.citati = [m.chi]; m.cit = undefined; m.persona = () => m.chi; await m.reagisci('🪞') } if (perche) await m.rispondi(perche)
    return bot.contesto.run({ chat: m.chat }, () => bot.esegui(m))
  }
  const NO = () => scegli(['🪞 Il capo ha detto no: te lo tieni tu.', '🪞 Permesso negato. E siccome era pronto, lo provo su di te.', '🪞 Ha riso, poi ha detto no. Tocca a te.', '🪞 Ritorno al mittente, con tanti saluti.']), SI = () => scegli(['✅ Il capo ha detto sì. Pazzo.', '✅ Permesso concesso, approfittane.', '✅ Oggi è di buon umore: si può.']), SORTE = si => si ? scegli(['🎲 Stavolta passa. Non farci l’abitudine.', '🎲 Ti è andata bene: passa.']) : scegli(['🪞 Stavolta rimbalza: te lo tieni tu.', '🪞 Sfortuna: torna indietro.'])
  /* quello che hanno scritto loro: senza il suo sì non passa mai */
  const loro = m => String(m.resto || '').replace(/@\d+/g, ' ').replace(/\s+/g, ' ').trim(), duro = (m, c) => DELICATI.test(c.nome) || loro(m).length > 2
  const aCaso = (m, c) => { const si = !duro(m, c) && Math.random() < .5; return vai(m, c, si, SORTE(si)) }
  const sulCapo = async (m, c) => {
    const S = SC(), suo = S.chi[m.chi], modo = suo || S.modo; if (modo === 'sempre') { m.scherzoDeciso = true; return false } if (modo === 'mai') { await vai(m, c, false, NO()); return true }
    const n = bot.cfg.proprietari[0], ora = Date.now(); if (modo === 'caso' || !n || attesa || ora - ultima < (bot.pausaScherzi ?? 12e4)) { await aCaso(m, c); return true }
    ultima = ora; const x = attesa = { m, c, t: ora, id: '' }; await m.reagisci('👀'); const chi = bot.nome(m.chi), t = `😈 *${chi}* vuole farti *${P()}${c.nome}* in *${bot.gruppi.get(m.chat)?.subject || 'un gruppo'}*.\n${c.desc}${loro(m) ? `\n✍️ Ha scritto: «${loro(m).slice(0, 200)}»` : ''}\n\n▸ *sì*: te lo fa\n▸ *no*: gli torna indietro\n\nSe non rispondi entro un minuto e mezzo ${duro(m, c) ? 'gli torna indietro' : 'decido a caso'}.\nPer non chiedertelo più con ${chi}: *sì sempre* o *no mai*`, dove = n + '@s.whatsapp.net'
    x.timer = setTimeout(() => { if (attesa !== x) return; attesa = null; aCaso(m, c).catch(e => bot.guasto('scherzo', e, true)) }, bot.attesaScherzo ?? 9e4); x.timer.unref?.()
    try { if (!(bot.db.leggi('sistema', 'tasti')?.visti && await bot.tasti?.(dove, t, [{ fa: 'scherzo si', t: '✅ Sì, fallo' }, { fa: 'scherzo no', t: '🪞 No, rimbalza' }]))) x.id = (await bot.manda(dove, t))?.key?.id || '' } catch (e) { bot.log('errore', 'scherzo: ' + e.message) }
    return true
  }
  const decidi = async (m, t) => { const x = attesa, si = /^si\b/.test(t); if (!x) return false; attesa = null; clearTimeout(x.timer); const S = SC(), chi = bot.nome(x.m.chi); if (/\b(sempre|mai)$/.test(t)) { S.chi[x.m.chi] = si ? 'sempre' : 'mai'; bot.db.tocca('sistema', 'scherzi') } await m.rispondi(si ? `✅ Va bene, *${chi}* te lo fa.` : `🪞 Rimandato a *${chi}*.`); void vai(x.m, x.c, si, si ? SI() : NO()).catch(e => bot.guasto('scherzo', e, true)); return true }
  /** la risposta del capo in privato. Con la regia aperta «sì» è per la regia, a meno che risponda proprio al messaggio dello scherzo */
  bot.rispostaScherzo = async m => { if (m.gruppo || !m.owner || !attesa) return false; const t = pulisci(m.testo).replace(/[.!,]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!/^(si( sempre)?|no( sempre| mai)?)$/.test(t)) return false; if (bot.regiaAperta?.(m) && !(attesa.id && m.cit?.raw?.key?.id === attesa.id)) return false; return decidi(m, t) }
  bot.cmd(['scherzo'], { cat: 'proprietario', owner: 1, desc: 'Risponde allo scherzo in attesa: sì te lo fa, no gli torna indietro', uso: 'no' }, async m => { const t = pulisci(m.resto).trim(); if (!/^(si( sempre)?|no( sempre| mai)?)$/.test(t)) stop(`*${P()}scherzo si* oppure *${P()}scherzo no*`); if (!await decidi(m, t)) stop('😌 Non c’è nessuno scherzo in attesa: forse è passato troppo tempo.') })
  const MODI = { chiedi: 'te lo chiedo ogni volta in privato', caso: 'decide il caso: a volte passa, a volte rimbalza', mai: 'rimbalzano sempre', sempre: 'passano sempre' }
  bot.cmd(['scherzi', 'scherzisudime'], { cat: 'proprietario', owner: 1, desc: 'Cosa succede quando ti fanno uno scherzo: chiedi, caso, mai, sempre', uso: '@persona mai' }, m => {
    const S = SC(), i = m.persona(false), a = pulisci(m.resto.replace(/@\d+/g, '')).trim(); if (a && !Object.hasOwn(MODI, a)) stop(`Scrivi *chiedi*, *caso*, *mai* o *sempre*. Per una persona sola: *${P()}scherzi @persona mai*`)
    if (a) { if (i && !bot.isOwner(i) && !bot.isIo(i)) { if (a === 'chiedi') delete S.chi[i]; else S.chi[i] = a } else S.modo = a; bot.db.tocca('sistema', 'scherzi') } const l = Object.entries(S.chi)
    return m.rispondi(`😈 *GLI SCHERZI SU DI TE*\nAdesso: *${MODI[S.modo]}*.${l.length ? `\n\n*Con loro invece*\n${l.map(([k, v]) => `▸ ${bot.nome(k)}: ${MODI[v]}`).join('\n')}` : ''}\n\n▸ *${P()}scherzi chiedi*\n▸ *${P()}scherzi caso*\n▸ *${P()}scherzi mai*\n▸ *${P()}scherzi sempre*\nPer una persona sola: *${P()}scherzi @persona mai*`)
  })
  /** ferma o rimanda indietro un comando prima che parta. vero = già gestito */
  bot.scudo = async (m, c) => {
    if (m.scherzoDeciso) return false; if (!m.gruppo || m.owner || !m.citati && !m.cit) return false; let i = null; try { i = m.persona(false) } catch { return false } if (!i || i === m.chi) return false
    if (bot.isOwner(i) && OSTILI.has(c.nome)) {
      if (c.admin && !m.vip) return false; const x = oggi(m.chat), n = x.t[m.chi] = (x.t[m.chi] || 0) + 1; salva(m.chat); allerta(m.chat, m.chi); const cosa = COSA[c.nome] || 'colpire'
      if (n <= 3) await scena(m.chat, m.chi, n > 1 ? `${TITOLI[0]}, di nuovo` : scegli(TITOLI), `voleva ${cosa} il capo`, `🛡️ ${tag(m.chi)}, volevi *${cosa}* il capo. Comando annullato.\n\n${['Per dieci minuti divento la sua guardia del corpo, quindi scegli bene le parole.', 'Secondo tentativo. Ho avvisato lui, e ho messo gli occhiali scuri.', 'Terzo tentativo. Da adesso non ti rispondo nemmeno.'][n - 1]}`); else await m.reagisci('🕶️')
      if (n <= 3) await riferisci(m.chat, m.chi, cosa, n); return true
    }
    /* scherzi e percentuali: contro il capo, o contro chi ha lo scudo, tornano a chi li ha lanciati */
    if (!['divertimento', 'relazioni'].includes(c.cat) || c.nome === 'creacoppia') return false; const prot = bot.isOwner(i) ? 'capo' : (bot.db.leggi('membro', m.chat + '|' + i)?.scudo || 0) > Date.now() ? 'scudo' : ''; if (!prot || m.citati.filter(y => !bot.isIo(y)).length > 1 || c.cat === 'relazioni' && prot === 'capo') return false
    if (prot === 'capo') return sulCapo(m, c)
    if (prot === 'scudo') { const s = bot.membro(m.chat, i); s.parati = (s.parati || 0) + 1 } await m.reagisci('🪞'); m.citati = [m.chi]; m.cit = undefined; m.resto = m.resto.replace(/@\d+/g, '').trim(); m.arg = m.arg.filter(a => !/^@\d+$/.test(a)); m.persona = () => m.chi; if (!bot.cd.get('sp' + m.chat + m.chi)) { bot.cd.set('sp' + m.chat + m.chi, Date.now() + 6e5); await m.rispondi('🪞 Ha lo scudo alzato: lo scherzo torna a te.') } return false
  }
  /* la guardia si fa sentire: una reazione ogni tanto a chi è sorvegliato */
  bot.ogniMessaggio(m => { if (!m.gruppo || m.raw.key.fromMe) return; const s = bot.db.leggi('scudo', m.chat)?.sorv; if (!(s?.[m.chi] > Date.now())) return; const k = 'oc' + m.chat + m.chi; if ((bot.cd.get(k) || 0) > Date.now()) return; bot.cd.set(k, Date.now() + 12e4); return void m.reagisci('🕶️') })
  /* anche quando lo fanno da WhatsApp, senza passare dal bot: si rimette a posto quello che si può */
  bot.su('membri', async ev => {
    const c = ev.id, a = ev.author && bot.id(ev.author), l = (ev.participants || []).map(p => bot.id(p.id || p.phoneNumber || p)).filter(i => bot.isOwner(i)); if (!l.length || !a || l.includes(a) || bot.isIo(a) || bot.isOwner(a) || bot.bacheca(c) || !['demote', 'remove'].includes(ev.action)) return
    const x = oggi(c), n = x.t[a] = (x.t[a] || 0) + 1; salva(c); allerta(c, a); const via = ev.action === 'remove'; let ok = false; if (bot.ioAdmin(c)) try { if (via) { await bot.azione(c, l[0], 'add') } await bot.azione(c, l[0], 'promote'); ok = true } catch (e) { bot.log('errore', 'scudo: ' + e.message) }
    if (via && !ok && bot.ioAdmin(c)) try { const k = await bot.sock.groupInviteCode(c); await bot.manda(bot.cfg.proprietari[0] + '@s.whatsapp.net', `🛡️ *${bot.nome(a)}* ti ha tolto da *${bot.gruppi.get(c)?.subject}*. WhatsApp non mi fa rimetterti da solo, rientra da qui:\nhttps://chat.whatsapp.com/${k}\n\nAppena entri ti ridò i poteri.`); x.torna = Date.now() + 864e5; salva(c) } catch { /* riferisco sotto */ }
    await scena(c, a, TITOLI[0], via ? 'ha tolto il capo dal gruppo' : 'ha tolto i poteri al capo', `🛡️ ${tag(a)} ha ${via ? 'tolto il capo dal gruppo' : 'tolto i poteri al capo'}.\n${ok ? 'Durata del colpo di Stato: pochi secondi. È già tutto come prima.' : 'Sto rimediando. Intanto ti tengo d’occhio.'}`); await riferisci(c, a, via ? 'togliere dal gruppo' : 'togliere i poteri a', n)
  })
  bot.su('entrato', async (c, i) => { const x = bot.db.leggi('scudo', c); if (bot.isOwner(i) && x?.torna > Date.now() && bot.ioAdmin(c)) { x.torna = 0; salva(c); await bot.azione(c, i, 'promote').catch(() => { }) } })
  /* il proprietario decide in privato cosa fare di quell'admin */
  bot.ogniMessaggio(async m => { if (m.gruppo || !m.owner || !m.testo) return; const n = bot.cfg.proprietari[0], q = chiesto.get(n), t = pulisci(m.testo).trim(); if (!q || Date.now() - q.t > 36e5 || !/^(togli|lascia)$/.test(t)) return; chiesto.delete(n); if (t === 'lascia') { await m.rispondi('👌 Resta admin.'); return false } try { await bot.azione(q.chat, q.chi, 'demote'); await m.rispondi(`📉 Fatto: *${bot.nome(q.chi)}* non è più admin.`) } catch { await m.rispondi('⚠️ Non ci riesco: o non sono admin, o quella persona ha creato il gruppo.') } return false }, true)

  bot.cmd(['scudo', 'proteggimi'], { cat: 'divertimento', gruppo: 1, pausa: 10, desc: 'Per 3 ore gli scherzi su di te tornano a chi li fa' }, m => {
    const x = bot.membro(m.chat, m.chi), ora = Date.now(); if (x.scudo > ora) return m.rispondi(`🛡️ Scudo già alzato, ancora per *${durata(x.scudo - ora)}*.\nScherzi rimandati al mittente: *${x.parati || 0}*`); if (ora - (x.scudoT || 0) < 20 * 36e5) stop(`🛡️ Uno scudo al giorno. Il prossimo tra ${durata(x.scudoT + 20 * 36e5 - ora)}.\nSe non vuoi mai essere tirato in mezzo: *${P()}nontaggarmi*`)
    Object.assign(x, { scudo: ora + 3 * 36e5, scudoT: ora, parati: 0 }); bot.db.tocca('membro', m.chat + '|' + m.chi); return m.rispondi('🛡️ *Scudo alzato per 3 ore.*\nChi prova a farti uno scherzo col bot se lo prende lui.')
  })
}
