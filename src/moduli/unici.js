// Le cose che gli altri bot non hanno: il giornale del gruppo, il tuo riassunto, la conquista delle zone, il boss, la spia.
import { CITTA } from '../domande.js'
import { stop } from '../core.js'
import { tag, tra, caso, scegli, mescola, num, pulisci, barra, taglia, durata, leggiDurata, istante, quando, vuole } from '../util.js'
import { createHash, randomUUID } from 'node:crypto'
const ZONE = { corso: ['Corso Mazzini', 260], centrostorico: ['Centro Storico', 220], castello: ['Castello Svevo', 240], rende: ['Rende', 280], unical: ['Unical', 300], arcavacata: ['Arcavacata', 200], quattromiglia: ['Quattromiglia', 180], castrolibero: ['Castrolibero', 190], montalto: ['Montalto Uffugo', 170], marano: ['Marano Principato', 160], camigliatello: ['Camigliatello', 230], paola: ['Paola', 210], rossano: ['Rossano', 200], scalea: ['Scalea', 190] }
const BOSS = [['🐉', 'Drago del Crati'], ['🐺', 'Lupo della Sila'], ['👻', 'Fantasma di Alarico'], ['🌶️', 'Signore della Nduja'], ['🦑', 'Kraken di Paola'], ['🤖', 'Bot Ribelle']]
const SPIA = 'pizzeria|ospedale|scuola|spiaggia|aeroporto|discoteca|supermercato|cinema|palestra|treno|stadio|chiesa|matrimonio|campeggio|barbiere|montagna|ristorante|banca|museo|circo'.split('|')
const TUTTE = { ...ZONE, ...CITTA }
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', U = { cat: 'unici', gruppo: 1 }
  /* ---------- si tengono solo conteggi, mai i messaggi ---------- */
  bot.ogniMessaggio(m => {
    if (!m.gruppo || m.testo.startsWith(P())) return
    const x = m.mb, o = x.ore ??= Array(24).fill(0); o[bot.oraLocale().h]++
    if (m.cit && m.cit.chi !== m.chi && !m.cit.io) { const a = x.amici ??= {}; a[m.cit.chi] = (a[m.cit.chi] || 0) + 1; const k = Object.keys(a); if (k.length > 60) delete a[k.sort((p, q) => a[p] - a[q])[0]] }
    const em = m.testo.match(/\p{Extended_Pictographic}/gu); if (em) { const e = x.emoji ??= {}; for (const c of em.slice(0, 5)) e[c] = (e[c] || 0) + 1; const k = Object.keys(e); if (k.length > 60) delete e[k.sort((p, q) => e[p] - e[q])[0]] }
    if (m.tipo === 'audioMessage') x.vocali = (x.vocali || 0) + 1; if (m.tipo === 'stickerMessage') x.sticker = (x.sticker || 0) + 1
  })
  const primo = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0]
  const del = c => bot.membri(c).filter(i => !bot.isIo(i)).map(i => [i, bot.db.leggi('membro', c + '|' + i)]).filter(x => x[1])
  /* ---------- wrapped ---------- */
  bot.cmd(['wrapped', 'ilmiogruppo'], { ...U, pausa: 15, desc: 'Il tuo riassunto nel gruppo, in una bella immagine', uso: '@persona' }, async m => {
    const i = m.persona(false) || m.chi, x = bot.db.leggi('membro', m.chat + '|' + i); if (!x || x.msg < 5) stop('📊 Troppo pochi messaggi: scrivi un po’ e riprova.')
    const pos = del(m.chat).sort((a, b) => b[1].msg - a[1].msg).findIndex(y => y[0] === i) + 1, ore = x.ore || Array(24).fill(0), h = ore.indexOf(Math.max(...ore)), am = primo(x.amici), em = primo(x.emoji)
    const tipo = h >= 23 || h < 5 ? 'Creatura della notte' : h < 9 ? 'Gallo del mattino' : (x.vocali || 0) > x.msg / 5 ? 'Podcaster' : (x.sticker || 0) > x.msg / 4 ? 'Re degli sticker' : pos <= 3 ? 'Anima del gruppo' : h < 14 ? 'Da pausa caffè' : 'Da aperitivo'
    const dati = [['Messaggi', num(x.msg)], ['Posizione', 'n. ' + pos], ['Ora preferita', String(h).padStart(2, '0') + ':00'], ['Risponde di più a', am ? taglia(bot.nome(am[0]), 16) : 'a tutti e a nessuno']]
    const t = `✨ *${bot.nome(i)}* in questo gruppo\n\n🏷️ *${tipo}*\n${dati.map(([k, v]) => `▸ ${k}: *${v}*`).join('\n')}${em ? `\n▸ Emoji del cuore: ${em[0]}` : ''}\n▸ Vocali: *${x.vocali || 0}* · Sticker: *${x.sticker || 0}*`
    const img = await bot.carta?.wrapped(i, tipo, dati, ore).catch(() => null); await m.rispondi(img ? { image: img, caption: t } : t)
  })
  /* ---------- il giornale ---------- */
  bot.cmd(['giornale', 'gazzetta'], { ...U, pausa: 60, desc: 'La prima pagina del giornale del gruppo, con le notizie di oggi' }, async m => {
    const g = bot.oraLocale().giorno, l = del(m.chat).filter(x => x[1].giorno === g && x[1].oggi).sort((a, b) => b[1].oggi - a[1].oggi); if (!l.length) stop('📰 Oggi non è successo niente: scrivete qualcosa!')
    const n = i => taglia(bot.nome(i), 18), u = i => bot.db.leggi('utente', i) || {}, ids = bot.membri(m.chat).filter(i => !bot.isIo(i)), ricco = [...ids].sort((a, b) => ((u(b).soldi || 0) + (u(b).banca || 0)) - ((u(a).soldi || 0) + (u(a).banca || 0)))[0], cella = ids.find(i => u(i).cella > Date.now()), sposi = ids.find(i => u(i).sposo && Date.now() - u(i).sposatoIl < 864e5), tag1 = ids.filter(i => u(i).taglia > 0).sort((a, b) => u(b).taglia - u(a).taglia)[0], ev = bot.db.tutti('uscita').map(x => x[1]).filter(e => e.chat === m.chat && e.t > Date.now()).sort((a, b) => a.t - b.t)[0], zone = Object.entries(m.c.zone || {})
    const tot = l.reduce((a, x) => a + x[1].oggi, 0), top = l[0], titolo = scegli([`${n(top[0])} non si ferma più`, `Tutti parlano, ma ${n(top[0])} di più`, `${n(top[0])} prende il gruppo`])
    const pezzi = [[titolo, `${num(top[1].oggi)} messaggi in un giorno solo. In totale il gruppo ne ha scritti ${num(tot)}, in ${l.length} persone.`]]
    if (sposi) pezzi.push(['Fiori d’arancio', `${n(sposi)} e ${n(u(sposi).sposo)} hanno detto sì. Lacrime tra gli invitati.`]); if (cella) pezzi.push(['Cronaca nera', `${n(cella)} è dietro le sbarre. I legali parlano di equivoco.`]); if (ev) pezzi.push(['Appuntamenti', `${ev.titolo}, ${quando(ev.t, bot.cfg.fuso)}, ${ev.luogo}. Già in ${ev.si.length}.`])
    if (tag1) pezzi.push(['Ricercato', `${num(u(tag1).taglia)} gemme per chi trova ${n(tag1)}.`]); if (zone.length) { const [z, v] = scegli(zone); pezzi.push(['Territorio', `${TUTTE[z][0]} è in mano a ${n(v.di)}. La popolazione osserva.`]) } if (ricco) pezzi.push(['Economia', `${n(ricco)} guida la classifica dei ricchi con ${num((u(ricco).soldi || 0) + (u(ricco).banca || 0))} gemme.`]); pezzi.push(['Meteo del gruppo', scegli(['Sereno, con possibili litigi in serata.', 'Pioggia di sticker nel pomeriggio.', 'Vocali da sette minuti in arrivo da sud.'])])
    const usa = pezzi.slice(0, 5), nome = bot.gruppi.get(m.chat)?.subject || 'gruppo', img = await bot.carta?.giornale(nome, new Date().toLocaleDateString('it-IT', { timeZone: bot.cfg.fuso, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), usa).catch(() => null)
    await m.scrivi(img ? { image: img, caption: '📰 Edizione straordinaria!' } : `📰 *LA GAZZETTA DI ${nome.toUpperCase()}*\n\n${usa.map(([a, b]) => `*${a}*\n${b}`).join('\n\n')}`)
  })
  /* ---------- conquista delle zone ---------- */
  /* chi è di casa ha anche i posti di Cosenza, gli altri solo le città d'Italia */
  const ZONE_QUI = c => bot.luogo?.(c).casa ? { ...CITTA, ...ZONE } : CITTA
  const zone = c => c.zone ??= {}
  const incassa = (z, v) => { const o = Math.min(24, Math.floor((Date.now() - v.dal) / 36e5)); if (o < 1) return 0; v.dal = Date.now(); return Math.floor(o * TUTTE[z][1] / 12) }
  bot.cmd(['conquista', 'mappa'], { ...U, desc: 'Conquista le città d’Italia: rendono gemme ogni ora', uso: 'napoli 500' }, async m => {
    const Z = zone(m.c), a = pulisci(m.arg[0]), n = i => bot.nome(i)
    if (!a) return m.rispondi(`🗺️ *LA MAPPA*\n\n${Object.entries(ZONE_QUI(m.chat)).map(([k, [t, r]]) => `${Z[k] ? '🚩' : '⬜'} *${t}* · ${r} ${d} ogni 12 ore\n     ${Z[k] ? `${n(Z[k].di)} · 🛡️ ${num(Z[k].difesa)}` : 'libera'} · ${P()}conquista ${k} 500`).join('\n')}\n\nLe truppe si pagano. *${P()}conquista incassa* per ritirare.`)
    if (a === 'incassa') { let s = 0; for (const [k, v] of Object.entries(Z)) if (v.di === m.chi) s += incassa(k, v); if (!s) stop('Ancora niente da incassare: torna tra un’ora.'); m.u.soldi += s; return m.rispondi(`💰 Le tue zone hanno reso *${num(s)}* ${d}`) }
    if (!Object.hasOwn(TUTTE, a)) stop(`Zona non trovata. Guarda *${P()}mappa*`); const q = bot.punta(m, m.arg[1], 20000), v = Z[a], nome = TUTTE[a][0]
    if (v?.di === m.chi) { m.u.soldi -= q; v.difesa = Math.min(50000, v.difesa + q); return m.rispondi(`🛡️ *${nome}* rinforzata: difesa ${num(v.difesa)}`) }
    if (Object.values(Z).filter(x => x.di === m.chi).length >= 4) stop('Hai già 4 zone: lascia qualcosa agli altri!'); if (!v && q < 200) stop(`Per una zona libera servono almeno 200 ${d}`); if (m.u.cd.conquista > Date.now()) stop(`⏳ Truppe stanche: riprova tra ${durata(m.u.cd.conquista - Date.now())}.`)
    m.u.cd.conquista = Date.now() + 6e5; m.u.soldi -= q
    if (!v) { Z[a] = { di: m.chi, difesa: q, dal: Date.now() }; return m.scrivi(`🚩 ${m.tag} conquista *${nome}*!`, { menziona: [m.chi] }) }
    const forza = q * tra(70, 130) / 100; if (forza > v.difesa) { const ex = v.di; bot.utente(ex).soldi += incassa(a, v); Z[a] = { di: m.chi, difesa: Math.max(100, Math.floor(forza - v.difesa / 2)), dal: Date.now() }; await m.scrivi(`⚔️🚩 ${m.tag} strappa *${nome}* a ${tag(ex)}!`, { menziona: [m.chi, ex] }); return bot.emetti('vittoria', m) }
    v.difesa = Math.max(50, Math.floor(v.difesa - q * .6)); return m.scrivi(`🛡️ ${tag(v.di)} difende *${nome}* dall’attacco di ${m.tag}! Difesa rimasta: ${num(v.difesa)}`, { menziona: [v.di, m.chi] })
  })
  /* ---------- boss: si abbatte scrivendo tutti insieme ---------- */
  bot.cmd(['boss'], { ...U, desc: 'Un mostro attacca il gruppo: si batte scrivendo tutti insieme' }, m => {
    let b = m.c.boss; if (b && b.fine < Date.now()) b = m.c.boss = null
    if (!b) { if (m.c.bossDopo > Date.now()) stop(`😴 Il prossimo boss arriva tra ${durata(m.c.bossDopo - Date.now())}.`); const [e, n] = scegli(BOSS), att = Math.max(3, bot.attivi(m).length), v = Math.min(6000, 400 + att * 60); b = m.c.boss = { e, n, v, max: v, fine: Date.now() + 2 * 36e5, col: {} }; return m.scrivi(`${e} *${n.toUpperCase()}* attacca il gruppo!\n\n❤️ ${num(v)}\n⏱️ 2 ore\n\nOgni vostro messaggio lo colpisce. *${P()}attacca* fa molto più male. Il premio si divide tra chi combatte!`) }
    return m.rispondi(`${b.e} *${b.n}*\n❤️ ${barra(b.v, b.max)} ${num(b.v)}/${num(b.max)}\n⏱️ ${durata(b.fine - Date.now())}\n\n${Object.entries(b.col).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([i, n]) => `⚔️ ${bot.nome(i)} · ${num(n)}`).join('\n') || 'Nessuno lo ha ancora colpito.'}`)
  })
  const colpisci = async (m, n) => { const b = m.c.boss; if (!b || b.fine < Date.now()) return; b.v -= n; b.col[m.chi] = (b.col[m.chi] || 0) + n; if (b.v > 0) return; m.c.boss = null; m.c.bossDopo = Date.now() + 6 * 36e5; const l = Object.entries(b.col).sort((x, y) => y[1] - x[1]), tot = l.reduce((a, x) => a + x[1], 0), pre = 1000 + l.length * 500; for (const [i, q] of l) bot.utente(i).soldi += Math.floor(pre * q / tot) + 100; await m.scrivi(`🎉 ${b.e} *${b.n} è sconfitto!*\n\n${l.slice(0, 8).map(([i, q], k) => `${['🥇', '🥈', '🥉'][k] || '▸'} ${tag(i)} +${num(Math.floor(pre * q / tot) + 100)} ${d}`).join('\n')}`, { menziona: l.map(x => x[0]) }) }
  const ucol = new Map(); bot.ogniMessaggio(async m => { if (!m.gruppo || !m.c.boss || m.testo.startsWith(P())) return; const k = m.chat + m.chi; if (Date.now() - (ucol.get(k) || 0) < 3000) return; ucol.set(k, Date.now()); if (ucol.size > 3000) ucol.clear(); await colpisci(m, tra(5, 12)) })
  bot.cmd(['attacca'], { ...U, pausa: 45, desc: 'Colpo forte al boss (ogni 45 secondi)' }, async m => { const b = m.c.boss; if (!b || b.fine < Date.now()) stop(`Nessun boss. Evocalo con *${P()}boss*`); const c = caso(100) < 15, n = tra(40, 90) * (c ? 3 : 1); await m.rispondi(`${c ? '💥 *COLPO CRITICO!*' : '⚔️'} −${n} a ${b.n} (❤️ ${num(Math.max(0, b.v - n))})`); await colpisci(m, n) })
  /* ---------- la spia ---------- */
  bot.cmd(['spia'], { ...U, pausa: 10, desc: 'Uno di voi non sa la parola segreta: scopritelo! (da 3 a 12 persone)' }, async m => {
    if (bot.partite.has(m.chat)) stop('🎮 C’è già una partita in corso.')
    const g = { da: m.chi, g: [m.chi], tipo: 'spia', nome: 'spia', fase: 'iscrizioni', apre: () => g.fase === 'iscrizioni' }; bot.partite.set(m.chat, g); const vivo = () => bot.partite.get(m.chat) === g, dopo = (s, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (vivo()) Promise.resolve(f()).catch(e => { bot.partite.delete(m.chat); bot.guasto('spia', e) }) }, s * 1000); g.timer.unref?.() }
    g.testo = async (x, t) => { if (g.fase === 'iscrizioni' && vuole(t) && !g.g.includes(x.chi) && g.g.length < 12) { g.g.push(x.chi); await x.reagisci('🕵️') } if (g.fase === 'voto' && g.g.includes(x.chi) && !g.voti.has(x.chi)) { const v = x.citati.find(i => g.g.includes(i)); if (v && v !== x.chi) { g.voti.set(x.chi, v); await x.reagisci('🗳️'); if (g.voti.size === g.g.length) await g.conta() } } }
    g.conta = async () => { if (!vivo()) return; bot.partite.delete(m.chat); clearTimeout(g.timer); const c = {}; for (const v of g.voti.values()) c[v] = (c[v] || 0) + 1; const o = Object.entries(c).sort((a, b) => b[1] - a[1]), presa = o[0]?.[0] === g.spia && o[0][1] > (o[1]?.[1] || 0), vinc = presa ? g.g.filter(i => i !== g.spia) : [g.spia]; vinc.forEach(i => { bot.utente(i).soldi += presa ? 250 : 800 }); await bot.manda(m.chat, `${presa ? '🎉 *Spia scoperta!*' : '😈 *La spia l’ha fatta franca!*'}\n\nEra ${tag(g.spia)} · la parola era *${g.parola}*\n+${presa ? 250 : 800} ${d} a ${vinc.map(tag).join(' ')}`, { menziona: [g.spia, ...vinc] }) }
    dopo(bot.ENTRATA, async () => {
      if (g.g.length < 3) { bot.partite.delete(m.chat); return bot.manda(m.chat, '🕵️ Servono almeno 3 persone. Sarà per la prossima.') }
      g.spia = scegli(g.g); g.parola = scegli(SPIA); g.fase = 'discussione'; if (g.g.some(i => bot.isOwner(i))) bot.dritta(m.chat, 'La spia', bot.isOwner(g.spia) ? `La spia sei tu. La parola è *${g.parola}*` : `La spia è *${bot.nome(g.spia)}*`); let ko = 0; for (const i of g.g) try { await bot.manda(i, i === g.spia ? '🕵️ *SEI LA SPIA!* Non sai la parola: fai finta di niente e cerca di capirla.' : `🤫 La parola segreta è *${g.parola}*. Uno di voi è la spia e non la sa.`) } catch { ko++ }
      await bot.manda(m.chat, `🕵️ *SI GIOCA!* Vi ho scritto in privato.${ko ? '\n⚠️ A qualcuno non sono riuscito a scrivere.' : ''}\n\nA turno dite *una parola sola* collegata al segreto, senza farlo capire alla spia. Tra 3 minuti si vota.\n\n${g.g.map(tag).join(' → ')}`, { menziona: g.g })
      dopo(180, async () => { g.fase = 'voto'; g.voti = new Map(); await bot.manda(m.chat, `🗳️ *SI VOTA!* Taggate chi è la spia secondo voi. 60 secondi!\n\n${g.g.map(tag).join(' ')}`, { menziona: g.g }); dopo(60, g.conta) })
    })
    g.annuncio = (await m.scrivi(`🕵️ *LA SPIA*\n${m.nome} vuole giocare! Chi c’è scriva *io* entro ${bot.ENTRATA} secondi.\n\nVi mando la parola segreta in privato.`))?.key?.id; bot.richiamo(m.chat, g, () => g.g, '🕵️')
  })
  /* ---------- asta ---------- */
  bot.cmd(['asta'], { ...U, pausa: 120, desc: 'Asta di un oggetto misterioso: si rilancia scrivendo un numero' }, async m => {
    if (bot.partite.has(m.chat)) stop('🎮 C’è già una partita in corso.'); const g = { da: m.chi, off: 100, chi: null }, v = scegli([0, 150, 400, 700, 1000, 1500, 2500, 5000]); bot.partite.set(m.chat, g); bot.dritta(m.chat, 'Asta', v ? `Dentro ci sono *${num(v)}* 💎: non offrire di più.` : 'Dentro non c’è niente: non offrire.')
    const fine = async () => { if (bot.partite.get(m.chat) !== g) return; bot.partite.delete(m.chat); if (!g.chi) return bot.manda(m.chat, '🔨 Nessuna offerta. Asta chiusa.'); const u = bot.utente(g.chi); if (u.soldi < g.off) return bot.manda(m.chat, `🔨 ${tag(g.chi)} ha finito i soldi. Asta annullata!`, { menziona: [g.chi] }); u.soldi += v - g.off; await bot.manda(m.chat, `🔨 *AGGIUDICATO* a ${tag(g.chi)} per ${num(g.off)} ${d}!\n\n📦 Dentro c’era: ${v ? `*${num(v)}* ${d}` : '*un calzino spaiato*'}\n${v > g.off ? '🤑 Affarone!' : '😬 Meglio la prossima.'}`, { menziona: [g.chi] }) }
    const via = () => { clearTimeout(g.timer); g.timer = setTimeout(() => fine().catch(() => { }), 25000); g.timer.unref?.() }
    g.testo = async (x, t) => { if (!/^\d{2,6}$/.test(t)) return; const n = +t; if (n < g.off + 10 || x.chi === g.chi) return x.reagisci('🚫'); if (x.u.soldi < n) return x.reagisci('💸'); g.off = n; g.chi = x.chi; via(); await x.reagisci('🔨') }; via()
    await m.scrivi(`🔨 *ASTA!* Una scatola misteriosa 📦\nSi parte da 110 ${d}. Rilanciate scrivendo un numero: chi resta primo per 25 secondi vince.`)
  })
  /* ---------- piccole cose ---------- */
  const perc = (...x) => createHash('md5').update(x.join('|') + bot.oraLocale().giorno).digest().readUInt16BE(0)
  bot.cmd(['aura'], { cat: 'divertimento', pausa: 4, desc: 'Quanta aura hai oggi', uso: '@persona' }, m => { const i = m.persona(false) || m.chi, n = perc(i, 'aura') % 20001 - 8000; return m.rispondi(`🌀 Aura di ${tag(i)}: *${n > 0 ? '+' : ''}${num(n)}*\n${n > 8000 ? 'Presenza divina.' : n > 2000 ? 'Si sente quando entra.' : n > 0 ? 'Nella media, con ottimismo.' : n > -3000 ? 'In rosso. Recuperabile.' : 'Debito d’aura.'}`, { menziona: [i] }) })
  bot.cmd(['capsula'], { ...U, desc: 'Capsula del tempo: il messaggio riappare nel gruppo quando vuoi', uso: '30g Ci vediamo tra un mese!' }, async m => { const t = leggiDurata(m.arg[0]), x = m.arg.slice(1).join(' '); if (!t || t < 36e5 || x.length < 3) stop(`Esempio: *${P()}capsula 30g Ci vediamo tra un mese!* (da 1h a 365g)`); if (bot.db.tutti('capsula').filter(c => c[1].chi === m.chi).length >= 5) stop('Ne hai già 5 sepolte.'); bot.db.doc('capsula', randomUUID(), { chat: m.chat, chi: m.chi, testo: taglia(x, 500), t: Date.now() + t, dal: Date.now() }); await bot.cancella(m).catch(() => { }); await m.scrivi(`⏳ ${m.tag} ha sepolto una capsula del tempo. Si apre tra ${durata(t)}.`, { menziona: [m.chi] }) })
  bot.cmd(['countdown', 'contoallarovescia'], { cat: 'community', desc: 'Quanto manca a una data', uso: '31/12 Capodanno' }, m => { const x = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}))?\s*(.*)/.exec(m.resto); if (!x) stop(`Esempio: *${P()}countdown 31/12 Capodanno*`); const a = bot.oraLocale().a; let t = istante(+(x[3] || a), +x[2], +x[1], 0, 0, bot.cfg.fuso); if (!x[3] && t < Date.now()) t = istante(a + 1, +x[2], +x[1], 0, 0, bot.cfg.fuso); if (!(t > Date.now())) stop('Data non valida o già passata.'); return m.rispondi(`⏳ A *${taglia(x[4] || x[1] + '/' + x[2], 60)}* mancano *${durata(t - Date.now())}*`) })
  bot.cmd(['cambio', 'valuta'], { cat: 'utilita', pausa: 5, desc: 'Converte le valute', uso: '100 usd eur' }, async m => { const n = parseFloat(String(m.arg[0] || '').replace(',', '.')), a = (m.arg[1] || '').toUpperCase(), b = (m.arg[2] || 'EUR').toUpperCase(); if (!(n > 0) || !/^[A-Z]{3}$/.test(a) || !/^[A-Z]{3}$/.test(b) || a === b) stop(`Esempio: *${P()}cambio 100 usd eur*`); const r = await bot.prendi(`https://api.frankfurter.dev/v1/latest?base=${a}&symbols=${b}`), k = r?.rates?.[b]; if (!k) stop('Non conosco questa valuta.'); return m.rispondi(`💱 ${n.toLocaleString('it-IT')} ${a} = *${(n * k).toLocaleString('it-IT', { maximumFractionDigits: 2 })} ${b}*\n_Cambio della BCE del ${r.date.split('-').reverse().join('/')}_`) })
  bot.ogniMinuto(async () => { for (const [i, c] of bot.db.tutti('capsula')) if (c.t <= Date.now()) { bot.db.elimina('capsula', i); if (bot.gruppi.has(c.chat)) await bot.manda(c.chat, `⏳ *CAPSULA DEL TEMPO*\nSepolta ${durata(Date.now() - c.dal)} fa da ${tag(c.chi)}:\n\n«${c.testo}»`, { menziona: [c.chi] }) } })
  /* ---------- musica libera, intera ---------- */
  const GEN = { rock: 'rock', jazz: 'jazz', techno: 'techno', house: 'house', ambient: 'ambient', elettronica: 'electronic', hiphop: '"hip hop"', chill: 'chillout', dub: 'dub', pop: 'pop' }
  bot.cmd(['radio', 'musicalibera'], { cat: 'utilita', pausa: 20, desc: 'Manda un brano intero a sorpresa, di artisti che lo regalano', uso: 'jazz' }, async m => {
    const g = pulisci(m.arg[0]) || 'chill'; if (!Object.hasOwn(GEN, g)) stop(`🎧 Generi: ${Object.keys(GEN).join(', ')}`); await m.reagisci('🎧')
    const q = await bot.prendi('https://archive.org/advancedsearch.php?q=' + encodeURIComponent(`collection:netlabels AND mediatype:audio AND licenseurl:*creativecommons* AND subject:${GEN[g]}`) + '&fl[]=identifier&rows=80&sort[]=' + encodeURIComponent('downloads desc') + '&output=json')
    for (const { identifier } of mescola(q?.response?.docs || []).slice(0, 4)) { const x = await bot.prendi('https://archive.org/metadata/' + encodeURIComponent(identifier)), f = mescola((x?.files || []).filter(f => /\.mp3$/i.test(f.name) && +f.size > 1e6 && +f.size < 16e6 && !/64Kb/i.test(f.format)))[0]; if (!f) continue; const r = await fetch(`https://archive.org/download/${encodeURIComponent(identifier)}/${f.name.split('/').map(encodeURIComponent).join('/')}`, { signal: AbortSignal.timeout(90000) }); if (!r.ok) continue; const md = x.metadata || {}; await m.rispondi(`🎧 *${taglia(f.title || f.name.replace(/\.mp3$/i, ''), 80)}*\n👤 ${taglia([f.artist || f.creator || md.creator].flat()[0] || 'Artista indipendente', 80)}\n📜 Licenza libera: ${md.licenseurl || 'Creative Commons'}`); return m.scrivi({ audio: Buffer.from(await r.arrayBuffer()), mimetype: 'audio/mpeg' }) }
    stop('🎧 Non trovo niente ora, riprova tra poco.')
  })
}
