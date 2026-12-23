import { stop } from '../core.js'
import { tag, num, pulisci, attendi, tra } from '../util.js'
export default bot => {
  const O = { cat: 'proprietario', owner: 1 }, P = () => bot.cfg.prefisso
  const lista = () => [...bot.gruppi.values()].sort((a, b) => (b.participants?.length || 0) - (a.participants?.length || 0))
  const quale = m => { const n = +m.arg[0]; const g = lista()[n - 1]; if (n && !g) stop('Numero sbagliato.'); if (g) return g.id; if (m.gruppo) return m.chat; stop(`Quale gruppo? Guarda ${P()}gruppi e scrivi il numero.`) }
  bot.cmd(['gruppi', 'listagruppi'], { ...O, desc: 'I gruppi dove c’è il bot' }, m => m.rispondi('👥 *GRUPPI*\n\n' + (lista().map((g, i) => `${i + 1}. *${g.subject}* · ${g.participants?.length || '?'}${bot.ioAdmin(g.id) ? ' 🛡️' : ''}${bot.chat(g.id).spento ? ' 💤' : ''}`).join('\n') || 'Nessuno.') + '\n\n🛡️ = sono admin · 💤 = bot spento'))
  bot.cmd(['entra', 'join'], { ...O, desc: 'Fa entrare il bot in un gruppo', uso: 'link' }, async m => { const c = /chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{15,})/.exec(m.resto)?.[1]; if (!c) stop('Mandami il link del gruppo.'); await bot.sock.groupAcceptInvite(c); await m.rispondi('✅ Entrato (o in attesa che un admin mi accetti).') })
  bot.cmd(['lascia', 'addiobot'], { ...O, desc: 'Il bot esce dal gruppo', uso: '2 conferma' }, async m => { if (!/conferma/i.test(m.resto)) stop(`Per sicurezza scrivi: *${P()}lascia ${m.arg[0] || ''} conferma*`); const id = quale(m); await bot.manda(id, '👋 Vi saluto, è stato un piacere!'); await bot.sock.groupLeave(id); bot.gruppi.delete(id) })
  bot.cmd(['spegni', 'banchat'], { ...O, desc: 'Spegne il bot in un gruppo', uso: '2' }, m => { bot.chat(quale(m)).spento = true; return m.rispondi(`💤 Spento qui. Per riaccenderlo: ${P()}accendi`) })
  bot.cmd(['accendi', 'unbanchat'], { ...O, desc: 'Riaccende il bot in un gruppo', uso: '2' }, m => { bot.chat(quale(m)).spento = false; return m.rispondi('⚡ Acceso!') })
  bot.cmd(['banuser'], { ...O, desc: 'Il bot ignora questa persona ovunque e non la fa entrare', uso: '@persona' }, m => { const i = m.persona(); if (bot.isOwner(i) || bot.isIo(i)) stop('No, meglio di no.'); bot.db.doc('bandito', i).t = Date.now(); return m.rispondi(`⛔ ${tag(i)} bandito dal bot.`, { menziona: [i] }) })
  bot.cmd(['unbanuser'], { ...O, desc: 'Toglie il ban dal bot', uso: '@persona' }, m => { bot.db.elimina('bandito', m.persona()); return m.rispondi('✅ Fatto.') })
  bot.cmd(['banlist'], { ...O, desc: 'Chi è bandito dal bot' }, m => m.rispondi(bot.db.tutti('bandito').map(([i]) => '⛔ ' + bot.nome(i)).join('\n') || 'Nessuno.'))
  bot.cmd(['addmoney', 'daigemme'], { ...O, desc: 'Regala gemme', uso: '@persona 1000' }, m => { const i = m.persona(false) || m.chi, n = Math.floor(+m.arg.filter(a => !a.startsWith('@')).at(-1)); if (!Number.isSafeInteger(n) || !n) stop('Quante?'); const u = bot.utente(i); u.soldi = Math.max(0, u.soldi + n); return m.rispondi(`💎 ${tag(i)} ora ha ${num(u.soldi)} in tasca.`, { menziona: [i] }) })
  bot.cmd(['addowner'], { ...O, desc: 'Aggiunge un proprietario', uso: '@persona' }, m => { const n = bot.numero(m.persona()); if (!n) stop('Non conosco il suo numero: scrivilo per intero, es. 393331234567'); if (!bot.cfg.proprietari.includes(n)) bot.cfg.proprietari.push(n); bot.salvaCfg(); return m.rispondi('👑 Aggiunto. Ora ha tutti i poteri sul bot.') })
  bot.cmd(['delowner'], { ...O, desc: 'Toglie un proprietario', uso: '@persona' }, m => { const n = bot.numero(m.persona()); if (n === bot.cfg.proprietari[0] || bot.cfg.fondatori.includes(n)) stop('👑 Il fondatore non si tocca.'); bot.cfg.proprietari = bot.cfg.proprietari.filter(x => x !== n); bot.salvaCfg(); return m.rispondi('✅ Tolto.') })
  bot.cmd(['prefisso'], { ...O, desc: 'Cambia il simbolo dei comandi', uso: '!' }, m => { const p = m.arg[0]; if (!/^[.!/#$+\-*?&]$/.test(p || '')) stop('Scegli uno tra: . ! / # $ + - * ? &'); bot.cfg.prefisso = p; bot.salvaCfg(); return m.rispondi(`✅ Ora i comandi iniziano con *${p}* (esempio ${p}menu)`) })
  bot.cmd(['nomebot', 'impostanome'], { ...O, desc: 'Cambia il nome del bot', uso: 'Ossession Bot' }, async m => { if (!m.resto) stop('Scrivi il nome.'); bot.cfg.nome = m.resto.slice(0, 25); bot.salvaCfg(); await bot.sock.updateProfileName(bot.cfg.nome).catch(() => { }); await m.reagisci('✅') })
  bot.cmd(['fotobot'], { ...O, desc: 'Cambia la foto del bot (con una foto)' }, async m => { const f = await m.media(); if (f?.tipo !== 'imageMessage') stop('Manda una foto con il comando.'); await bot.sock.updateProfilePicture(bot.sock.user.id, f.dati); await m.reagisci('✅') })
  bot.cmd(['annuncio'], { ...O, pausa: 600, desc: 'Un messaggio nei tuoi gruppi dove il bot è admin', uso: 'testo' }, async m => { const l = lista().filter(g => bot.ioAdmin(g.id) && !bot.chat(g.id).spento && bot.isAdmin(g.id, m.chi)).slice(0, 15); if (!m.resto) stop('Scrivi il testo.'); if (!l.length) stop('Nessun gruppo dove siamo admin tutti e due.'); await m.rispondi(`📣 Lo mando in ${l.length} gruppi, con calma per non farmi bloccare.`); for (const g of l) { await bot.manda(g.id, `📣 ${m.resto}`); await attendi(bot.pausa[0] ? tra(4000, 9000) : 0) } })
  bot.cmd(['backup'], { ...O, desc: 'Salva subito una copia dei dati sul computer' }, m => { bot.db.backup(bot.oraLocale().giorno); return m.rispondi('💾 Copia salvata nella cartella dati/backup.') })
  bot.cmd(['azzera'], { ...O, desc: 'Riporta a zero soldi, messaggi o bestemmie di una persona', uso: '@persona soldi' }, m => { const i = m.persona(), u = bot.utente(i), c = pulisci(m.arg.at(-1)); if (c === 'soldi') u.soldi = u.banca = 0; else if (c === 'bestemmie') u.bestemmie = 0; else if (c === 'messaggi') { u.msg = 0; if (m.gruppo) bot.membro(m.chat, i).msg = 0 } else stop('Cosa azzero: soldi, messaggi o bestemmie?'); return m.rispondi('🧽 Azzerato.') })
  bot.cmd(['riavvia', 'restart'], { ...O, desc: 'Riavvia il bot e ti avvisa quando è tornato' }, async m => { await m.rispondi('🔄 Mi riavvio, torno tra qualche secondo.'); bot.db.doc('sistema', 'riavvio', { chat: m.pv || m.chat, t: Date.now() }); bot.db.salva(); setTimeout(() => bot.esci(77), 1500) })
  bot.su('collegato', async () => { const r = bot.db.leggi('sistema', 'riavvio'); if (!r) return; bot.db.elimina('sistema', 'riavvio'); if (bot.bacheca(r.chat)) return; const s = Math.round((Date.now() - r.t) / 1000); if (s < 900) await bot.manda(r.chat, `✅ Sono tornato! Riavvio fatto in ${s} secondi.`) })
  bot.cmd(['privato'], { ...O, desc: 'Il bot risponde in privato anche agli altri: on oppure off', uso: 'off' }, m => { const a = pulisci(m.arg[0]); if (['on', 'off'].includes(a)) { bot.cfg.privatoAltri = a === 'on'; bot.salvaCfg() } return m.rispondi(bot.cfg.privatoAltri ? `🔓 In privato rispondo anche agli altri. Funzionano al buio, bluff, tabù, spia, uno, cotte e confessioni.\n\nPiù sicuro contro i blocchi: *${P()}privato off*` : `🔒 In privato scrivo solo a te. Restano spenti i giochi segreti (al buio, bluff, tabù, spia, uno, cotte, confessioni).\n\nPer riaccenderli: *${P()}privato on*`) })
  bot.cmd(['telegram'], { ...O, desc: 'Avvisi su Telegram se il bot si scollega', uso: 'codice di BotFather' }, async m => { const T = bot.telegram; if (!T) stop('Non disponibile qui.'); if (!m.arg[0]) return m.rispondi(bot.cfg.telegram.chat ? '✅ Telegram è agganciato: se mi scollego ti avviso lì.' : `📡 Se mi scollego ti avviso su Telegram e mi ricolleghi da lì.\n\n1. Su Telegram apri @BotFather e scrivi /newbot\n2. Copia il codice che ti dà\n3. Mandamelo qui: *${P()}telegram codice*`); let l; try { l = await T.imposta(m.arg[0]) } catch (e) { stop('⚠️ ' + e.message) } return m.rispondi(`📡 Quasi fatto: apri questo link e premi Avvia\n${l}\n\n🔐 Poi cancella il messaggio col codice.`) })
  /* .ds: svuota ciò che si accumula e rifà le chiavi del gruppo. Non tocca il collegamento, i soldi, i profili */
  bot.svuota = async chats => {
    const r = { chiavi: 0, attese: 0, memoria: 0, partite: 0 }, ora = Date.now()
    r.memoria += bot.inviati.size; bot.inviati.clear(); r.attese += bot.cd.size + bot.flood.size + (bot.scelte?.size || 0) + (bot.raffica?.size || 0); bot.cd.clear(); bot.flood.clear(); bot.scelte?.clear(); bot.raffica?.clear(); bot.detti?.clear()
    for (const [c, s] of bot.storico) if (s.length > 60) { r.memoria += s.length - 60; bot.storico.set(c, s.slice(-60)) }
    for (const [c, g] of bot.partite) if (!bot.gruppi.has(c) || g.timer?._destroyed) { clearTimeout(g.timer); bot.partite.delete(c); r.partite++ }
    const k = bot.sock?.authState?.keys; if (k?.set) for (const c of chats) try { await k.set({ 'sender-key-memory': { [c]: null } }); r.chiavi++ } catch (e) { bot.log('errore', 'ds: ' + e.message) }
    bot.registro = bot.registro.filter(x => ora - x.t < 2 * 864e5); bot.db.salva(); return r
  }
  bot.cmd(['ds', 'dsowner', 'sessioni'], { ...O, pausa: 5, desc: 'Svuota le sessioni accumulate, senza scollegare il bot' }, async m => {
    const p = Math.round(process.memoryUsage().rss / 1048576), l = m.gruppo && pulisci(m.arg[0]) !== 'tutto' ? [m.chat] : [...bot.gruppi.keys()], r = await bot.svuota(l); globalThis.gc?.()
    return m.rispondi(`🧹 *SESSIONI PULITE*\n\n🔑 Chiavi rifatte in ${r.chiavi} ${r.chiavi === 1 ? 'gruppo' : 'gruppi'}\n💬 Messaggi tolti dalla memoria: ${r.memoria}\n⏳ Attese azzerate: ${r.attese}\n🎮 Partite bloccate chiuse: ${r.partite}\n🖥️ Memoria usata: ${p} MB\n\nIl bot è rimasto collegato. Utile se qualcuno vede «In attesa del messaggio».`)
  })
  bot.cmd(['riparami', 'errori'], { ...O, desc: 'Gli errori del bot, e come farli arrivare a chi lo cura', uso: 'codice GitHub' }, async m => {
    const S = bot.segnala; if (m.arg[0]) { if (!S) stop('Non disponibile qui.'); if (m.gruppo) { await bot.sock.sendMessage(m.chat, { delete: m.raw.key }).catch(() => { }); stop('🔐 Mai nel gruppo: annulla quel codice su GitHub, creane un altro e mandamelo in privato.') } try { await S.imposta(m.arg[0]) } catch (e) { stop('⚠️ ' + e.message) } return m.rispondi('🔧 Fatto: da adesso ogni errore del bot arriva da solo su GitHub, senza nomi, numeri o messaggi.\n\n🔐 Ora cancella il messaggio col codice.') }
    const l = [...bot.db.tutti('guasti')].map(x => x[1]).filter(x => Date.now() - x.t < 7 * 864e5).sort((a, b) => b.t - a.t).slice(0, 12); return m.rispondi(`🔧 *ERRORI DEGLI ULTIMI 7 GIORNI*\n\n${l.length ? l.map(x => `▸ *${x.dove}* ×${x.n}\n${x.msg.slice(0, 120)}`).join('\n') : 'Nessuno. Tutto liscio.'}\n\n${S?.attiva ? '🟢 Arrivano da soli su GitHub.' : '⚪ Non arrivano ancora da soli su GitHub.'}`)
  })
  let occupato = false
  bot.cmd(['aggiorna', 'update', 'aggiornabot'], { ...O, desc: 'Scarica da GitHub la versione nuova e riavvia' }, async m => {
    if (!bot.aggiornatore) stop('Non disponibile qui.'); if (occupato) stop('⏳ Sto già aggiornando.'); occupato = true
    try {
      const v = await bot.aggiornatore.cerca(); if (!v.cambiati.length) return await m.rispondi(`✅ Hai già tutto, anche l’ultima modifica (*${v.nome || v.versione}*).`)
      await m.rispondi(`⬇️ Trovata *${v.nome || v.versione}*: ${v.cambiati.length === 1 ? '1 file cambiato' : v.cambiati.length + ' file cambiati'}. La provo e la installo…`); await bot.aggiornatore.installa(v)
      await m.rispondi(`✨ Installata la *${v.versione}*!${v.novita ? '\n\n' + v.novita : ''}\n\n🔄 Mi riavvio.`); bot.db.doc('sistema', 'riavvio', { chat: m.pv || m.chat, t: Date.now() }); bot.db.salva(); setTimeout(() => bot.esci(77), 1500)
    } catch (e) { bot.log('errore', 'aggiorna: ' + e.message); await m.rispondi(`⚠️ Aggiornamento non fatto: ${e.message.slice(0, 200)}\n\nIl bot continua con la versione di prima.`) } finally { occupato = false }
  })
  /* da solo, una volta al giorno tra le 4 e le 7: meno riavvii, meno sospetti; di notte non scrive, il resoconto arriva la mattina */
  bot.autoAggiorna = async () => {
    const l = bot.oraLocale(), s = bot.db.doc('sistema', 'auto')
    if (s.avviso && l.h >= 9 && l.h < 23) { const t = s.avviso; delete s.avviso; await bot.avvisaOwner(t) }
    if (!bot.aggiornatore || !bot.cfg.autoAggiorna || occupato || bot.partite.size || bot.buio?.coppie.size || s.giorno === l.giorno || l.h < 4 || l.h > 6) return
    s.giorno = l.giorno; await bot.svuota([]).catch(() => { }); occupato = true; let v
    try {
      v = await bot.aggiornatore.cerca(); if (!v.cambiati.length || [s.ko, bot.aggiornatore.salta()].includes(v.id)) return
      await bot.aggiornatore.installa(v); bot.log('aggiorna', 'Installata da sola la ' + v.nome)
      s.avviso = `✨ Mi sono aggiornato da solo: *${v.nome}*.${v.novita ? '\n\n' + v.novita : ''}\n\nSe qualcosa non va: *${P()}tornaindietro*`; bot.db.salva(); setTimeout(() => bot.esci(77), 1500)
    } catch (e) { if (v) s.ko = v.id; bot.log('errore', 'aggiornamento automatico: ' + e.message) } finally { occupato = false }
  }
  bot.esci ??= c => process.exit(c); bot.ogniMinuto(() => bot.autoAggiorna())
  bot.cmd(['autoaggiorna'], { ...O, desc: 'Accende o spegne l’aggiornamento automatico', uso: 'off' }, m => { const a = pulisci(m.arg[0]); if (['on', 'off'].includes(a)) { bot.cfg.autoAggiorna = a === 'on'; bot.salvaCfg() } return m.rispondi(`${bot.cfg.autoAggiorna ? '🟢 Controllo ogni notte e mi aggiorno da solo.' : '🔴 Aggiornamento automatico spento.'}\nSubito: *${P()}aggiorna*`) })
  bot.cmd(['tornaindietro'], { ...O, desc: 'Rimette la versione di prima dell’ultimo aggiornamento' }, async m => { try { bot.aggiornatore.indietro() } catch (e) { stop('⚠️ ' + e.message) } await m.rispondi('⏪ Rimessa la versione di prima. Mi riavvio.'); bot.db.doc('sistema', 'riavvio', { chat: m.pv || m.chat, t: Date.now() }); bot.db.salva(); setTimeout(() => bot.esci(77), 1500) })
  bot.cmd(['diagnosi', 'controllo'], { ...O, pausa: 10, desc: 'Controlla da solo cosa non va' }, m => {
    const g = [...bot.gruppi.values()], no = g.filter(x => !bot.ioAdmin(x.id)), er = bot.registro.filter(r => r.tipo === 'errore' && Date.now() - r.t < 864e5), mb = Math.round(process.memoryUsage().rss / 1048576)
    return m.rispondi(`🩺 *DIAGNOSI*\n\n🟢 Collegato a WhatsApp\n${mb < 700 ? '🟢' : '🟠'} Memoria: ${mb} MB${mb < 700 ? '' : ' (conviene riavviare)'}\n${bot.inCoda < 20 ? '🟢' : '🟠'} Messaggi in attesa: ${bot.inCoda}\n${no.length ? '🟠' : '🟢'} Admin in ${g.length - no.length} gruppi su ${g.length}${no.length ? '\n     Manca in: ' + no.slice(0, 5).map(x => x.subject).join(', ') : ''}\n${bot.ai?.attiva ? '🟢 IA collegata' : '⚪ IA non collegata'}\n${bot.cfg.youtube ? '🟢 YouTube collegato' : '⚪ YouTube non collegato'}\n${er.length ? '🟠' : '🟢'} Errori nelle ultime 24 ore: ${er.length}${er.length ? '\n     Ultimo: ' + er[0].testo.slice(0, 150) : ''}`)
  })
}
