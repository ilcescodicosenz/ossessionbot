// Chi arriva, chi se ne va, e la voce del gruppo: errori e idee arrivano al proprietario, la risposta torna a chi ha scritto.
import { stop } from '../core.js'
import { tag, scegli, num, taglia, durata, pulisci } from '../util.js'
const ARRIVO = ['Da oggi il gruppo ha una scusa in meno per annoiarsi.', 'Mettiti comodo/a: qui si parte dal meteo e si finisce a parlare di ex.', 'Regola non scritta: chi entra e non saluta offre il primo giro.', 'Ti stavamo aspettando, qualcuno anche con troppa curiosità.', 'Non mordiamo. Quasi nessuno, almeno.', 'Un consiglio: rompi tu il ghiaccio, gli altri fanno finta di essere timidi.', 'Sei nel posto giusto. Quello sbagliato era il gruppo del condominio.']
const ADDIO = ['La porta resta aperta, il suo posto sul divano no.', 'Meno uno a dividere il conto.', 'È uscito/a a comprare le sigarette. Così ha detto.', 'Ha scelto il silenzio. Rispettiamo.', 'Ci mancherà. A qualcuno anche davvero.', 'Tornerà: tornano sempre.', 'Un minuto di silenzio. Facciamo dieci secondi.']
const DOMANDE = ['Racconta: di dove sei e cosa fai il venerdì sera?', 'Prima domanda di rito: mare o montagna?', 'Presentati con una cosa che nessuno indovinerebbe di te.', 'Dicci subito: spritz, birra o amaro?', 'Che cosa ti porta da queste parti?']
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', code = new Map()
  bot.attesaSaluti = 7000
  /* tiene l'elenco dei presenti: quando si riaccende saluta tutti quelli arrivati nel frattempo */
  let pronto = false; const elenco = chat => bot.membri(chat).filter(i => !bot.isIo(i))
  bot.presenti = () => { if (!pronto) return; for (const [id, g] of bot.gruppi) if (!bot.bacheca(id) && g.participants?.length > 1) { const D = bot.db.doc('presenti', id), l = elenco(id); if (l.length !== D.l?.length || l.some((x, i) => x !== D.l[i])) D.l = l } }
  bot.recupera = async () => { for (const id of [...bot.gruppi.keys()]) { const l = bot.db.leggi('presenti', id)?.l; if (!l || bot.bacheca(id)) continue; const c = new Set(l.map(x => bot.id(x))), n = elenco(id).filter(x => !c.has(x)); if (n.length && n.length < Math.max(60, l.length)) await bot.emetti('membri', { id, participants: n.map(x => ({ id: x })), action: 'add' }) } pronto = true; bot.presenti() }
  /* WhatsApp non segnala tutti gli ingressi e le uscite (per esempio dalla community): ogni tanto rilegge l'elenco e si accorge da solo */
  let rivede = false
  bot.rivedi = async id => { if (!pronto || rivede) return; rivede = true; try { const L = id ? [id] : [...bot.gruppi.keys()].filter(x => !bot.bacheca(x) && !bot.chat(x).spento && (bot.chat(x).on.benvenuto || bot.chat(x).on.addio)).slice(0, 8)
    for (const x of L) { const vecchi = bot.db.leggi('presenti', x)?.l; if (!vecchi) continue; const g = await bot.gruppo(x, true).catch(() => null), ora = g && elenco(x); if (!ora || ora.length < vecchi.length * .7) continue /* lettura a metà: non fidarsi */; const V = new Set(vecchi.map(y => bot.id(y))), O = new Set(ora), n = ora.filter(y => !V.has(y)), u = [...V].filter(y => !O.has(y)); if (n.length && n.length < 60) await bot.emetti('membri', { id: x, participants: n.map(y => ({ id: y })), action: 'add' }); if (u.length && u.length < 60) await bot.emetti('membri', { id: x, participants: u.map(y => ({ id: y })), action: 'remove' }) } } finally { rivede = false } }
  let ultimo = 0; bot.ogniMinuto(() => { if (Date.now() - ultimo < 40000) return; ultimo = Date.now(); return bot.rivedi() })
  bot.ogniMessaggio(m => { if (m.gruppo && !m.raw.key.fromMe && !bot.parte(m.chat, m.chi) && Date.now() - (bot.visto?.get(m.chi) || 0) > 6e4) { (bot.visto ??= new Map()).set(m.chi, Date.now()); if (bot.visto.size > 500) bot.visto.clear(); bot.rivedi(m.chat).catch(() => { }) } })
  bot.su('collegato', () => bot.recupera()); bot.su('membri', () => bot.presenti()); bot.ogniMinuto(() => bot.presenti())
  const metti = (t, id, chat) => { const g = bot.gruppi.get(chat), u = bot.db.leggi('utente', id), mb = bot.db.leggi('membro', chat + '|' + id); return t.replaceAll('{nome}', tag(id)).replaceAll('{gruppo}', g?.subject || '').replaceAll('{numero}', num(g?.participants?.length || 0)).replaceAll('{regole}', bot.chat(chat).regole || '').replaceAll('{messaggi}', num(mb?.msg || 0)).replaceAll('{tempo}', mb?.entrato ? durata(Date.now() - mb.entrato) : 'un po’').replaceAll('{p}', P()) }
  /* chi entra o esce insieme viene salutato insieme: un messaggio solo */
  const inCoda = (tipo, chat, id, fai) => { const k = tipo + chat; let q = code.get(k); if (q) { if (!q.includes(id)) q.push(id); return }
    /* il primo viene salutato subito; se nei secondi dopo ne arrivano altri, escono in un messaggio solo */
    q = []; code.set(k, q); const via = async l => { try { await fai(chat, l) } catch (e) { bot.guasto(tipo, e) } }; setTimeout(() => { code.delete(k); if (q.length) via(q) }, bot.attesaSaluti).unref?.(); return via([id]) }
  const foto = i => Promise.race([bot.foto(i).catch(() => null), new Promise(r => setTimeout(() => r(null), bot.attesaFoto ?? 2500).unref?.())])
  const manda = async (chat, ids, t, carta) => { const img = await carta?.catch(e => { bot.log('errore', 'saluto: ' + e.message); return null }); await bot.manda(chat, img ? { image: img, caption: t, mentions: ids.map(i => bot.jidMenzione(chat, i)) } : t, { menziona: ids, auto: true, urgente: true }) }
  const inizio = c => `\n\n*Per cominciare*\n🪪 *${P()}iosono* · quattro domande e hai il profilo\n📸 *${P()}setig nome* · il tuo Instagram, col link\n🎲 *${P()}menu* · tutto quello che si può fare${c.regole ? `\n📜 *${P()}regole* · due minuti, poi sei a posto` : ''}`
  /* con la verifica d'ingresso il benvenuto è già partito all'arrivo: dopo la risposta giusta non si ripete */
  bot.su('entrato', (chat, id) => { const mb = bot.membro(chat, id); if (mb.giaAccolto) { delete mb.giaAccolto; return } return bot.accogli(chat, id) })
  bot.accogli = (chat, id) => { const c = bot.chat(chat); if (!c.on.benvenuto || bot.bacheca(chat)) return; bot.membro(chat, id).salutato = 0; const g = bot.oraLocale().giorno; if (c.arrivi?.g !== g) c.arrivi = { g, n: 0 }; const mb = bot.membro(chat, id); if (Date.now() - (mb.accolto || 0) < 9e4) return; mb.accolto = Date.now(); c.arrivi.n++
    return inCoda('benvenuto', chat, id, async (chat, ids) => {
      ids = ids.filter(i => bot.parte(chat, i)); if (!ids.length) return; const G = bot.gruppi.get(chat), n = G?.participants?.length || 0
      if (ids.length > 1) return manda(chat, ids, `👋 *Benvenuti* ${ids.map(tag).join(' ')}!\nSiete arrivati in ${ids.length}: ora siamo *${num(n)}*.\n\n💬 ${scegli(DOMANDE)}${inizio(c)}`)
      const t = c.testoBenvenuto ? metti(c.testoBenvenuto, ids[0], chat) : `👋 *Benvenuto/a* ${tag(ids[0])}!\n${scegli(ARRIVO)}\n\n💬 ${scegli(DOMANDE)}${inizio(c)}`
      return manda(chat, ids, t, foto(ids[0]).then(f => bot.carta?.saluto(ids[0], G, f, { su: 'Benvenuto/a', celle: [[num(n), 'persone qui'], [num(c.arrivi.n), 'arrivi di oggi']] })))
    }) }
  bot.su('uscito', (chat, id) => { const c = bot.chat(chat); if (!c.on.addio || bot.bacheca(chat) || bot.isIo(id)) return; const mu = bot.membro(chat, id); if (Date.now() - (mu.salutato || 0) < 9e4) return; mu.salutato = Date.now(); mu.accolto = 0
    return inCoda('addio', chat, id, async (chat, ids) => {
      ids = ids.filter(i => !bot.parte(chat, i)); if (!ids.length) return; const G = bot.gruppi.get(chat), n = G?.participants?.length || 0
      if (ids.length > 1) return manda(chat, ids, `👋 Ci salutano in ${ids.length}: ${ids.slice(0, 20).map(tag).join(' ')}\nRestiamo in *${num(n)}*, i migliori.`)
      const mb = bot.db.leggi('membro', chat + '|' + ids[0]), t = c.testoAddio ? metti(c.testoAddio, ids[0], chat) : `👋 ${tag(ids[0])} ha lasciato il gruppo.\n${scegli(ADDIO)}`
      return manda(chat, ids, t, foto(ids[0]).then(f => bot.carta?.saluto(ids[0], G, f, { su: 'Ci saluta', tinta: '#ff9d3c', celle: [[num(mb?.msg || 0), 'messaggi scritti'], [mb?.entrato ? durata(Date.now() - mb.entrato).split(' ')[0] : num(n), mb?.entrato ? 'nel gruppo' : 'persone qui']] })))
    }) })

  /* ---------- errori e idee ---------- */
  const T = { errore: ['🛠️', 'Errore'], idea: ['💡', 'Idea'] }, tutte = () => [...bot.db.tutti('segnalazione')].sort((a, b) => a[1].t - b[1].t), corto = v => `${T[v.tipo][0]} ${v.cmd ? `*${P()}${v.cmd}* · ` : ''}${v.testo}`
  const nuova = tipo => async m => {
    if (tipo === 'idea' && m.resto.trim().length < 4) return bot.chiediIdea(m)
    let r = m.resto.trim(), cmd = ''; const w = r.split(/\s+/)[0] || '', c = bot.alias.get(pulisci(w).replace(/^\W+/, '')); if (c && (w.startsWith(P()) || tipo === 'errore') && (!c.owner || m.owner)) { cmd = c.nome; r = r.slice(w.length).trim() }
    if (r.length < 4) stop(tipo === 'errore' ? `Scrivi il comando e vicino cosa non va o come lo correggeresti:\n*${P()}errore ${P()}quiz la risposta giusta era Roma*` : `Scrivi cosa vorresti:\n*${P()}idea un gioco sulle canzoni italiane*`)
    if (tutte().filter(([, v]) => v.da === m.chi && !v.ok).length >= 5) stop('Ne hai già 5 in attesa: diamo tempo di guardarle.'); const s = bot.db.doc('sistema', 'segnalazioni', { n: 0 }), n = ++s.n; bot.db.doc('segnalazione', String(n), { t: Date.now(), tipo, cmd, testo: taglia(r, 400), da: m.chi, chat: m.gruppo ? m.chat : '' })
    await bot.avvisaOwner(`${T[tipo][0]} *${T[tipo][1]} n. ${n}*${cmd ? ` su *${P()}${cmd}*` : ''}\nDa: ${m.nome}${m.gruppo ? ' · ' + (bot.gruppi.get(m.chat)?.subject || '') : ''}\n\n${taglia(r, 400)}\n\nQuando è a posto: *${P()}fatto ${n} risposta*\nTutte: *${P()}segnalazioni*`)
    if (tipo === 'idea') return bot.ideaSalvata(m, n, r)
    return m.rispondi(`${T[tipo][0]} Ricevuto, è la numero *${n}*. ${tipo === 'errore' ? 'Appena è sistemato te lo dico qui.' : 'Se la realizziamo il merito è tuo, e anche le gemme.'}`)
  }
  bot.nuovaIdea = nuova('idea')
  bot.cmd(['errore', 'bug', 'correzione'], { cat: 'gruppo', pausa: 30, desc: 'Segnala un comando che non va o una correzione', uso: '.quiz la risposta giusta era Roma' }, nuova('errore'))
  bot.cmd(['idea', 'suggerimento'], { cat: 'gruppo', pausa: 30, desc: 'Proponi una funzione nuova per il bot', uso: 'un gioco sulle canzoni italiane' }, nuova('idea'))
  bot.cmd(['miglioralo', 'aiutaci'], { cat: 'gruppo', pausa: 60, desc: 'Come proporre funzioni e segnalare errori' }, m => m.scrivi(`🧪 *QUESTO BOT LO COSTRUITE ANCHE VOI*\n\n💡 *Vuoi una funzione nuova?*\n${P()}idea un gioco sulle canzoni italiane\n\n🛠️ *Un comando sbaglia?* Scrivi il comando e vicino l’errore o la correzione:\n${P()}errore ${P()}quiz la risposta giusta era Roma\n\nLe leggiamo tutte. Quando la tua viene sistemata il bot lo dice qui e prendi *500* ${d}`))
  bot.cmd(['segnalazioni'], { cat: 'proprietario', owner: 1, desc: 'Errori e idee arrivati dal gruppo' }, m => { const l = tutte().filter(([, v]) => !v.ok); return m.rispondi(l.length ? `📬 *DA GUARDARE* (${l.length})\n\n${l.slice(0, 25).map(([n, v]) => `*${n}.* ${corto(v)}\n     ${bot.nome(v.da)}, ${durata(Date.now() - v.t)} fa`).join('\n')}\n\n*${P()}fatto numero risposta* · *${P()}scartala numero*` : '📬 Niente in sospeso.') })
  const chiudi = ok => async m => { const v = bot.db.leggi('segnalazione', m.arg[0] || ''); if (!v || v.ok) stop(`Quale? Guarda *${P()}segnalazioni*`); const doc = bot.db.doc('segnalazione', m.arg[0]); doc.ok = ok ? 1 : 2; if (ok) { bot.utente(v.da).soldi += 500; if (v.chat && bot.gruppi.has(v.chat)) if (v.tipo === 'idea') await bot.ideaFatta(v.chat, v, m.arg[1] ? m.resto.slice(m.arg[0].length).trim() : ''); else await bot.manda(v.chat, `✅ *${v.tipo === 'idea' ? 'Idea realizzata' : 'Errore sistemato'}* grazie a ${tag(v.da)}\n${corto(v)}${m.arg[1] ? `\n\n💬 ${m.resto.slice(m.arg[0].length).trim()}` : ''}\n\n+500 ${d}. Ne hai un’altra? *${P()}idea* o *${P()}errore*`, { menziona: [v.da] }) } return m.rispondi(ok ? `✅ Chiusa la ${m.arg[0]}${v.chat ? ', l’ho detto nel gruppo' : ''}.` : `🗑️ Scartata la ${m.arg[0]}, senza dire niente a nessuno.`) }
  bot.cmd(['fatto', 'risolto'], { cat: 'proprietario', owner: 1, desc: 'Chiude una segnalazione e ringrazia nel gruppo', uso: '3 ora funziona' }, chiudi(true))
  bot.cmd(['scartala'], { cat: 'proprietario', owner: 1, desc: 'Chiude una segnalazione in silenzio', uso: '3' }, chiudi(false))
}
