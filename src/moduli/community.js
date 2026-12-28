import { stop } from '../core.js'
import { tag, pulisci, taglia, scegli, mescola, istante, quando, leggiDurata, durata, num, barra, caso } from '../util.js'
import { DOMANDE } from '../dati.js'
const maggiorenne = p => p?.eta >= 18
export default bot => {
  const P = () => bot.cfg.prefisso, prof = i => bot.db.leggi('utente', bot.id(i))?.profilo
  const codice = () => { let c; do { c = Array.from({ length: 4 }, () => scegli('ABCDEFGHJKLMNPQRSTUVWXYZ23456789')).join('') } while (bot.db.leggi('codice', c)); return c }
  const perCodice = c => bot.db.leggi('codice', String(c || '').toUpperCase())?.id
  const scheda = (i, p) => `🪪 *${p.nome}*${maggiorenne(p) ? `, ${p.eta} anni\n📍 ${p.zona || '—'}` : ''}\n✨ ${p.interessi?.join(', ') || '—'}${p.bio ? '\n💬 ' + p.bio : ''}${bot.extraProfilo?.(i) || ''}\n🔖 Codice: *${p.codice}*`

  bot.cmd(['iosono', 'presentati', 'reg', 'registrami', 'verify'], { cat: 'community', desc: 'Entra nel giro: quattro domande e hai il profilo', uso: 'Marco, 24, Rende, musica, palestra' }, async m => {
    if (!m.resto) return bot.guidaProfilo(m)
    const x = m.resto.split(',').map(s => s.trim()).filter(Boolean), eta = +x[1]
    if (x.length < 3 || !Number.isInteger(eta)) stop(`✍️ Scrivi così:\n*${P()}iosono Marco, 24, Rende, musica, palestra*\n\n(nome, età, zona, e poi quello che ti piace)\n\nOppure scrivi solo *${P()}iosono* e ti guido io.`)
    if (eta < 14 || eta > 99) stop('🔞 Per la scheda servono almeno 14 anni.')
    const nuovo = !m.u.profilo, c = m.u.profilo?.codice || codice()
    m.u.profilo = { ...m.u.profilo, nome: taglia(x[0].replace(/[@\n*_~]/g, ''), 24), eta, zona: taglia(x[2], 30), interessi: x.slice(3, 9).map(s => taglia(s.toLowerCase(), 24)), codice: c, bio: m.u.profilo?.bio || '' }
    bot.db.doc('codice', c).id = m.chi; if (nuovo) { m.u.soldi += 500; await bot.emetti('traguardo', m, 'presentato') }
    await m.rispondi(`${scheda(m.chi, m.u.profilo)}\n\n${nuovo ? '🎁 +500 💎 per esserti presentato!' : '✅ Scheda aggiornata.'}\n📸 Aggiungi Instagram e il resto: *${P()}modifica*${eta < 18 ? '\n🔒 Sei minorenne: età e zona restano nascoste.' : ''}`)
  })
  bot.cmd(['cancellascheda', 'unreg'], { cat: 'community', desc: 'Elimina la tua scheda e le tue cotte' }, m => { if (!m.u.profilo) stop('Non hai una scheda.'); bot.db.elimina('codice', m.u.profilo.codice); delete m.u.profilo; delete m.u.cotte; return m.rispondi('🗑️ Scheda cancellata del tutto.') })
  bot.cmd(['bioscheda', 'frase'], { cat: 'community', desc: 'La frase nella tua scheda', uso: 'amo il mare' }, m => { if (!m.u.profilo) stop(`Prima ${P()}iosono`); m.u.profilo.bio = taglia(m.resto, 120); return m.rispondi('✅ Aggiornata.') })
  bot.cmd(['profilo', 'scheda', 'userinfo', 'infoutente'], { cat: 'community', pausa: 4, desc: 'La tua scheda o quella di un altro', uso: '@persona' }, async m => {
    const i = m.persona(false) || m.chi, u = bot.utente(i), p = u.profilo, L = bot.livello(u.xp); bot.visita?.(m, i)
    const t = `${p ? scheda(i, p) : `🪪 *${bot.nome(i)}*\n(non si è ancora presentato/a)`}\n\n⭐ Livello *${L.n}* · ${L.titolo}\n${barra(L.fatti, L.serve)} ${num(L.fatti)}/${num(L.serve)}\n💬 Messaggi: *${num(u.msg)}*\n💎 Patrimonio: *${num(u.soldi + u.banca)}*${u.sposo ? `\n💍 Con: ${bot.nome(u.sposo)}` : ''}${u.clan ? `\n🏰 Clan: ${bot.db.leggi('clan', u.clan)?.nome}` : ''}${m.gruppo ? `\n⚠️ Avvertimenti: ${bot.membro(m.chat, i).warn.length}/${m.c.maxwarn}` : ''}${bot.linkProfilo?.(i) || ''}`
    const img = await bot.carta?.profilo(i, u, L, await bot.foto(i)).catch(() => null); const f = i === m.chi ? `${t}\n\n✏️ *${P()}modifica* per cambiarlo` : t; await m.rispondi(img ? { image: img, caption: f } : f)
  })
  bot.cmd(['trova', 'chi'], { cat: 'community', gruppo: 1, desc: 'Cerca persone per zona o interesse', uso: 'palestra' }, m => {
    const q = pulisci(m.resto); if (q.length < 3) stop(`Cosa cerchi? Esempio: *${P()}trova Rende*`)
    const l = bot.membri(m.chat).filter(i => i !== m.chi).map(i => [i, prof(i)]).filter(([, p]) => maggiorenne(p) && pulisci([p.zona, ...(p.interessi || [])].join(' ')).includes(q)).slice(0, 15)
    return m.rispondi(l.length ? `🔎 *${m.resto}*\n\n${l.map(([, p]) => `▸ *${p.nome}*, ${p.eta} · ${p.zona}\n   ${p.interessi.join(', ')} · codice ${p.codice}`).join('\n')}` : '🤷 Ancora nessuno. Invita gli altri a presentarsi!')
  })
  bot.cmd(['affini', 'affinita'], { cat: 'community', gruppo: 1, pausa: 15, desc: 'Chi del gruppo ha più cose in comune con te' }, m => {
    const io = m.u.profilo; if (!io) stop(`Prima ${P()}iosono`); if (!maggiorenne(io)) stop('Disponibile dai 18 anni.')
    const l = bot.membri(m.chat).filter(i => i !== m.chi && maggiorenne(prof(i))).map(i => { const p = prof(i), c = (p.interessi || []).filter(x => (io.interessi || []).some(y => pulisci(x) === pulisci(y))); return [p, c, c.length * 25 + (pulisci(p.zona) === pulisci(io.zona) ? 20 : 0) + Math.max(0, 15 - Math.abs(p.eta - io.eta) * 3)] }).filter(x => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 5)
    return m.rispondi(l.length ? '🤝 *CON CHI PUOI ANDARE D’ACCORDO*\n\n' + l.map(([p, c, v]) => `*${p.nome}*, ${p.eta} · ${p.zona}\n${barra(v, 100)} ${Math.min(99, v)}%${c.length ? '\n   In comune: ' + c.join(', ') : ''}`).join('\n\n') : '🤷 Per ora nessuno. Servono più schede!')
  })
  /* cotta segreta: si scopre solo se è ricambiata */
  bot.cmd(['cotta'], { cat: 'community', privato: 1, pausa: 5, desc: 'Cotta segreta (18+): lo scoprite solo se è ricambiata', uso: 'codice della sua scheda' }, async m => {
    if (!m.u.profilo) stop(`Prima crea la tua scheda con ${P()}iosono`); if (!maggiorenne(m.u.profilo)) stop('🔞 Solo per maggiorenni.')
    m.u.cotte ??= []
    if (!m.arg[0]) return m.rispondi(`💘 Le tue cotte segrete: ${m.u.cotte.map(i => prof(i)?.nome).filter(Boolean).join(', ') || 'nessuna'}\n\nPer aggiungere: *${P()}cotta CODICE* (il codice è nella scheda, ${P()}profilo @persona nel gruppo)\nPer toglierle: *${P()}cotta via*`)
    if (pulisci(m.arg[0]) === 'via') { m.u.cotte = []; return m.rispondi('💔 Dimenticate tutte.') }
    const i = perCodice(m.arg[0]); if (!i || !prof(i)) stop('Non trovo questo codice.'); if (i === m.chi) stop('😌 Volersi bene è importante, ma serve un’altra persona.'); if (!maggiorenne(prof(i))) stop('🔞 Non è possibile con questa persona.')
    if (!m.u.cotte.includes(i)) { if (m.u.cotte.length >= 3) stop(`Massimo 3. Svuota con ${P()}cotta via`); m.u.cotte.push(i) }
    const u = bot.utente(i)
    if (u.cotte?.includes(m.chi)) { u.cotte = u.cotte.filter(x => x !== m.chi); m.u.cotte = m.u.cotte.filter(x => x !== i); await m.rispondi(`💞 *È RICAMBIATA!* Anche *${u.profilo.nome}* aveva scelto te. Scrivetevi!`); return bot.manda(i, `💞 *È RICAMBIATA!* *${m.u.profilo.nome}* (codice ${m.u.profilo.codice}) ha scelto te, come tu avevi fatto. Scrivetevi!`) }
    await m.rispondi('🤫 Segnato. Se un giorno anche questa persona sceglie te, ve lo dico. Altrimenti non lo saprà nessuno.')
  })
  /* confessioni anonime, con approvazione */
  bot.cmd(['confessa', 'anonimo'], { cat: 'community', privato: 1, pausa: 300, desc: 'Messaggio anonimo al gruppo (prima lo approva il proprietario)', uso: 'testo' }, async m => {
    if (bot.db.leggi('muto_anonimo', m.chi)) stop('Non puoi più mandare confessioni.')
    const g = [...bot.gruppi.keys()].filter(id => bot.parte(id, m.chi) && bot.chat(id).on.confessioni); if (!g.length) stop('Nessun gruppo tuo ha le confessioni attive.')
    let t = m.resto, scelto = g[0]; if (g.length > 1) { const n = +m.arg[0]; if (!g[n - 1]) stop('In quale gruppo?\n' + g.map((x, i) => `${i + 1}. ${bot.gruppi.get(x).subject}`).join('\n') + `\n\nEsempio: *${P()}confessa 1 testo*`); scelto = g[n - 1]; t = t.replace(/^\d+\s*/, '') }
    if (t.length < 5 || t.length > 800) stop('Scrivi da 5 a 800 caratteri.')
    const n = bot.db.doc('conta', 'confessioni', { n: 0 }); const id = String(++n.n); bot.db.doc('confessione', id, { chat: scelto, da: m.chi, testo: t })
    await bot.avvisaOwner(`🎭 *Confessione ${id}* per ${bot.gruppi.get(scelto).subject}\n\n«${t}»\n\n✅ ${P()}approva ${id}\n🗑️ ${P()}scarta ${id}\n⛔ ${P()}scarta ${id} blocca`); await m.rispondi('🎭 Ricevuta. Se viene approvata appare nel gruppo senza il tuo nome.')
  })
  bot.cmd(['approva'], { cat: 'proprietario', owner: 1, desc: 'Pubblica una confessione', uso: '12' }, async m => { const c = bot.db.leggi('confessione', m.arg[0]); if (!c) stop('Non la trovo.'); bot.db.elimina('confessione', m.arg[0]); await bot.manda(c.chat, `🎭 *CONFESSIONE ANONIMA #${m.arg[0]}*\n\n«${c.testo.replace(/@/g, '@ ')}»`); await m.reagisci('✅') })
  bot.cmd(['scarta'], { cat: 'proprietario', owner: 1, desc: 'Butta una confessione ("blocca" ferma chi l’ha scritta)', uso: '12 blocca' }, async m => { const c = bot.db.leggi('confessione', m.arg[0]); if (!c) stop('Non la trovo.'); if (pulisci(m.arg[1]) === 'blocca') bot.db.doc('muto_anonimo', c.da).t = Date.now(); bot.db.elimina('confessione', m.arg[0]); await m.reagisci('🗑️') })

  /* uscite dal vivo */
  const ev = chat => bot.db.tutti('uscita').filter(([, e]) => e.chat === chat && e.t > Date.now() - 6 * 36e5).sort((a, b) => a[1].t - b[1].t)
  const cartello = (id, e) => `📅 *${e.titolo}*  (n. ${id})\n🕒 ${quando(e.t, bot.cfg.fuso)}\n📍 ${e.luogo}\n🙋 Vengono in *${e.si.length}*: ${e.si.map(i => bot.nome(i)).join(', ') || 'ancora nessuno'}`
  bot.cmd(['uscita', 'evento'], { cat: 'community', gruppo: 1, pausa: 20, desc: 'Organizza un’uscita', uso: 'Aperitivo | 28/12 19:00 | Piazza Kennedy' }, async m => {
    const x = m.resto.split('|').map(s => s.trim()), d = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\s+(?:ore\s*)?(\d{1,2})[:.](\d{2})$/.exec(x[1] || '')
    if (x.length < 3 || !d) stop(`Scrivi così:\n*${P()}uscita Aperitivo | 28/12 19:00 | Piazza Kennedy*`)
    const l = bot.oraLocale(); let a = d[3] ? +d[3] + (d[3].length === 2 ? 2000 : 0) : l.a, t = istante(a, +d[2], +d[1], +d[4], +d[5], bot.cfg.fuso); if (!d[3] && t < Date.now()) t = istante(++a, +d[2], +d[1], +d[4], +d[5], bot.cfg.fuso)
    if (!(t > Date.now()) || t > Date.now() + 366 * 864e5) stop('📆 La data non va bene.'); if (ev(m.chat).length >= 10) stop('Ci sono già 10 uscite in programma.')
    const n = bot.db.doc('conta', 'uscite', { n: 0 }), id = String(++n.n), e = bot.db.doc('uscita', id, { chat: m.chat, titolo: taglia(x[0], 60), luogo: taglia(x[2], 80), t, da: m.chi, si: [m.chi], avvisi: 0 })
    await m.scrivi(`${cartello(id, e)}\n\n👉 Vieni? Scrivi *${P()}vengo ${id}*`)
  })
  bot.cmd(['uscite', 'eventi'], { cat: 'community', gruppo: 1, desc: 'Le prossime uscite' }, m => { const l = ev(m.chat); return m.rispondi(l.length ? l.map(([i, e]) => cartello(i, e)).join('\n\n') + `\n\n👉 ${P()}vengo numero` : `Nessuna uscita in programma. Creane una con ${P()}uscita`) })
  const trovaEv = m => { const l = ev(m.chat), x = m.arg[0] ? l.find(([i]) => i === m.arg[0].replace('#', '')) : l.length === 1 && l[0]; if (!x) stop(`Quale? Guarda ${P()}uscite e scrivi il numero.`); bot.db.tocca('uscita', x[0]); return x }
  bot.cmd(['vengo', 'partecipo'], { cat: 'community', gruppo: 1, desc: 'Partecipi a un’uscita', uso: '3' }, async m => { const [i, e] = trovaEv(m); if (!e.si.includes(m.chi)) e.si.push(m.chi); await m.rispondi(`🎉 Ci sei! ${e.titolo}: siete in *${e.si.length}*.`) })
  bot.cmd(['nonvengo'], { cat: 'community', gruppo: 1, desc: 'Ti togli da un’uscita', uso: '3' }, async m => { const [i, e] = trovaEv(m); e.si = e.si.filter(x => x !== m.chi); await m.rispondi(`😢 Peccato. Restano in ${e.si.length}.`) })
  bot.cmd(['annullauscita'], { cat: 'community', gruppo: 1, desc: 'Annulla (chi l’ha creata o un admin)', uso: '3' }, async m => { const [i, e] = trovaEv(m); if (e.da !== m.chi && !m.vip) stop('La può annullare chi l’ha creata o un admin.'); bot.db.elimina('uscita', i); await m.scrivi({ text: `❌ *${e.titolo}* è annullata.\n${e.si.map(tag).join(' ')}` }) })

  /* compleanni */
  bot.cmd(['compleanno'], { cat: 'community', desc: 'Salva il tuo compleanno', uso: '15/08' }, m => { const x = /^(\d{1,2})[/.-](\d{1,2})$/.exec(m.arg[0] || ''); if (!x || Number.isNaN(istante(2024, +x[2], +x[1], 12, 0))) stop('Scrivi giorno e mese, esempio: 15/08'); m.u.nato = x[1].padStart(2, '0') + '/' + x[2].padStart(2, '0'); return m.rispondi('🎂 Segnato! Ti farò gli auguri.') })
  bot.cmd(['compleanni'], { cat: 'community', gruppo: 1, desc: 'I prossimi compleanni' }, m => { const l = bot.oraLocale(), oggi = l.m * 100 + l.g, x = bot.membri(m.chat).map(i => [i, bot.db.leggi('utente', i)?.nato]).filter(x => x[1]).map(([i, n]) => { const [g, me] = n.split('/').map(Number), v = me * 100 + g; return [i, n, v < oggi ? v + 1300 : v] }).sort((a, b) => a[2] - b[2]).slice(0, 10); return m.rispondi(x.length ? '🎂 *PROSSIMI COMPLEANNI*\n\n' + x.map(([i, n]) => `▸ ${n} · ${bot.nome(i)}`).join('\n') : `Nessuno l’ha salvato. Fallo tu: ${P()}compleanno 15/08`) })

  const fatti = (chat, cosa, g) => { const d = bot.db.doc('fatti', chat); if (d[cosa] === g) return true; d[cosa] = g; return false }
  bot.ogniMinuto(async () => {
    const l = bot.oraLocale(), ora = Date.now(), dm = String(l.g).padStart(2, '0') + '/' + String(l.m).padStart(2, '0')
    for (const id of bot.gruppi.keys()) {
      const c = bot.db.leggi('chat', id); if (!c || c.spento) continue
      if (c.on.compleanni && l.h >= 9 && l.h < 21 && !fatti(id, 'compleanni', l.giorno)) { const f = bot.membri(id).filter(i => bot.db.leggi('utente', i)?.nato === dm); if (f.length) { f.forEach(i => { bot.utente(i).soldi += 1000 }); await bot.manda(id, `🎂🎉 *TANTI AUGURI* ${f.map(tag).join(' ')}!\n\n🎁 Regalo del bot: 1.000 💎`, { menziona: f }) } }
      if (c.on.domanda && l.ora >= c.oraDomanda && l.h - +c.oraDomanda.slice(0, 2) < 2 && !fatti(id, 'domanda', l.giorno)) { const n = bot.db.doc('fatti', id); n.nd = ((n.nd ?? caso(DOMANDE.length)) + 1) % DOMANDE.length; await bot.manda(id, `💭 *DOMANDA DEL GIORNO*\n\n${DOMANDE[n.nd]}`) }
    }
    for (const [i, e] of bot.db.tutti('uscita')) {
      if (e.t < ora - 864e5) { bot.db.elimina('uscita', i); continue }
      const manca = e.t - ora, liv = manca < 0 ? 9 : manca < 2 * 36e5 ? 2 : manca < 864e5 ? 1 : 0
      if (liv > e.avvisi && liv < 9 && bot.gruppi.has(e.chat)) { e.avvisi = liv; bot.db.tocca('uscita', i); await bot.manda(e.chat, `⏰ *${e.titolo}* ${liv === 2 ? 'è tra poco' : 'si avvicina'}!\n🕒 ${quando(e.t, bot.cfg.fuso)}\n📍 ${e.luogo}\n\n${e.si.map(tag).join(' ')}`, { menziona: e.si }) }
    }
    for (const [i, p] of bot.db.tutti('promemoria')) if (p.t <= ora) { bot.db.elimina('promemoria', i); await bot.manda(p.chat, `⏰ ${tag(p.chi)} promemoria:\n*${p.testo}*`, { menziona: [p.chi] }) }
  })
  bot.cmd(['domanda', 'rompighiaccio'], { cat: 'community', pausa: 10, desc: 'Una domanda per rompere il ghiaccio' }, m => m.scrivi(`💭 ${bot.freschi(m.chat, 'domanda', DOMANDE)}`))
  bot.cmd(['oradomanda'], { cat: 'community', gruppo: 1, admin: 1, desc: 'Orario della domanda del giorno', uso: '18:00' }, m => { const x = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(m.arg[0] || ''); if (!x) stop('Esempio: 18:00'); m.c.oraDomanda = x[1].padStart(2, '0') + ':' + x[2]; m.c.on.domanda = true; return m.rispondi(`💭 Domanda del giorno alle *${m.c.oraDomanda}*.`) })
  bot.cmd(['promemoria', 'ricordami'], { cat: 'community', desc: 'Ti ricorda qualcosa', uso: '2h chiamare Luca' }, m => { const d = leggiDurata(m.arg[0]), t = m.arg.slice(1).join(' '); if (!d || !t) stop(`Esempio: *${P()}promemoria 2h chiamare Luca*`); if (bot.db.tutti('promemoria').filter(x => x[1].chi === m.chi).length >= 10) stop('Ne hai già 10.'); bot.db.doc('promemoria', Date.now() + '-' + caso(1e6), { chat: m.chat, chi: m.chi, t: Date.now() + d, testo: taglia(t, 300) }); return m.rispondi(`⏰ Ok, tra ${durata(d)}.`) })
  bot.cmd(['sondaggio', 'poll'], { cat: 'community', gruppo: 1, pausa: 15, desc: 'Sondaggio WhatsApp', uso: 'Dove andiamo? | Mare | Montagna' }, m => { const [q, ...o] = m.resto.split('|').map(s => s.trim()).filter(Boolean), v = [...new Set(o)].slice(0, 12); if (v.length < 2) stop(`Esempio: *${P()}sondaggio Dove andiamo? | Mare | Montagna*`); return m.scrivi({ poll: { name: taglia(q, 250), values: v.map(x => taglia(x, 100)), selectableCount: 1 } }) })
  bot.cmd(['afk', 'assente'], { cat: 'community', desc: 'Avvisa chi ti tagga che non ci sei', uso: 'sto studiando' }, m => { m.u.afk = { t: Date.now(), perche: taglia(m.resto, 100) }; return m.rispondi(`💤 ${m.nome} è assente${m.resto ? ': ' + m.u.afk.perche : ''}.`) })
  bot.ogniMessaggio(async m => {
    if (m.raw.key.fromMe) return
    if (m.u.afk && Date.now() - m.u.afk.t > 5000) { const t = Date.now() - m.u.afk.t; delete m.u.afk; await m.rispondi(`👋 Bentornato/a ${m.nome}! Sei mancato/a ${durata(t)}.`) }
    if (m.gruppo) for (const i of [...new Set([...m.citati, m.cit?.chi].filter(Boolean))].slice(0, 3)) { const a = i !== m.chi && bot.db.leggi('utente', i)?.afk; if (a) await m.rispondi(`💤 ${bot.nome(i)} è assente da ${durata(Date.now() - a.t)}${a.perche ? ': ' + a.perche : ''}.`) }
  })
}
