// Ossession Bot 7.14.0 — autore: Cesco.
// Novità originali: il cestino del gruppo, il fantacalcio simulato, memoria flash,
// scarica-colore contro il bot e l'impronta (hash) di un testo.
// Tutto in italiano nazionale. Le gemme sono solo del gioco: non sono soldi veri.
import { createHash } from 'node:crypto'
import { stop } from '../core.js'
import { tag, num, pulisci, mescola, scegli, tra, taglia } from '../util.js'

/* ---------- pezzi puri, provabili senza WhatsApp ---------- */
/** seme deterministico da una stringa: stessa stringa, stesso numero, sempre */
export const seme714 = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0 }
/** lunedì della settimana di una data «AAAA-MM-GG»: è l'identità della giornata */
export const settimana714 = giorno => { const t = Date.parse(giorno + 'T12:00:00Z'), w = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - w * 864e5).toISOString().slice(0, 10) }

/* I giocatori del fantacalcio sono inventati: soprannomi generici, nessun nome vero,
   nessun marchio, nessun dato reale. ruolo: P portiere, D difensore, C centrocampista, A attaccante. */
export const GIOCATORI714 = [
  { id: 1, nome: 'Falco', ruolo: 'P', costo: 8 }, { id: 2, nome: 'Saracinesca', ruolo: 'P', costo: 6 }, { id: 3, nome: 'Guanto', ruolo: 'P', costo: 4 },
  { id: 4, nome: 'Muro', ruolo: 'D', costo: 8 }, { id: 5, nome: 'Roccia', ruolo: 'D', costo: 7 }, { id: 6, nome: 'Torre', ruolo: 'D', costo: 5 }, { id: 7, nome: 'Staffa', ruolo: 'D', costo: 4 },
  { id: 8, nome: 'Regista', ruolo: 'C', costo: 9 }, { id: 9, nome: 'Motorino', ruolo: 'C', costo: 7 }, { id: 10, nome: 'Pennello', ruolo: 'C', costo: 6 }, { id: 11, nome: 'Corsa', ruolo: 'C', costo: 4 },
  { id: 12, nome: 'Freccia', ruolo: 'A', costo: 10 }, { id: 13, nome: 'Boa', ruolo:  'A', costo: 8 }, { id: 14, nome: 'Volpe', ruolo: 'A', costo: 6 }, { id: 15, nome: 'Scheggia', ruolo: 'A', costo: 5 },
]
const RUOLI = { P: '🧤 Portiere', D: '🛡️ Difensore', C: '🎯 Centrocampista', A: '⚽ Attaccante' }
/** voto simulato di un giocatore in una giornata di un gruppo: deterministico e uguale per tutti */
export const voto714 = (settimana, chat, id) => 4 + (seme714(`fanta714|${settimana}|${chat}|${id}`) % 12) / 2 // da 4 a 9,5 a mezzi punti
/** punti di una formazione: voti + bonus di ruolo + extra del capitano. Ritorna il dettaglio. */
export const puntiFormazione714 = (settimana, chat, scelte, capitano) => {
  const righe = scelte.map(id => {
    const g = GIOCATORI714.find(x => x.id === id), voto = voto714(settimana, chat, id)
    let bonus = voto >= 7 ? { P: 1, D: .5, C: 1, A: 1.5 }[g.ruolo] : voto <= 4.5 ? -.5 : 0
    if (id === capitano) bonus += Math.max(0, voto - 6)
    return { id, nome: g.nome, ruolo: g.ruolo, voto, bonus, punti: voto + bonus }
  })
  return { righe, totale: Math.round(righe.reduce((a, r) => a + r.punti, 0) * 10) / 10 }
}

export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', G = { cat: 'giochi', gruppo: 1 }
  const oggi = () => bot.oraLocale().giorno
  const salvaUtente = id => bot.db.tocca('utente', bot.id(id))
  const paga = (id, n) => { if (!n) return; bot.utente(id).soldi += n; salvaUtente(id) }
  /* tetto giornaliero ai premi creati dal nulla: oltre, si gioca per la gloria */
  const premioOggi = (m, chiave, tetto) => { const u = m.u, g = oggi(); if (u.g714?.giorno !== g) u.g714 = { giorno: g }; return (u.g714[chiave] || 0) < tetto }
  const segnaPremio = (m, chiave) => { const u = m.u; if (u.g714?.giorno !== oggi()) u.g714 = { giorno: oggi() }; u.g714[chiave] = (u.g714[chiave] || 0) + 1; salvaUtente(m.chi) }
  /* un solo conto alla rovescia per partita, sostituibile: la scadenza la sorveglia bot.partite */
  const fra = (g, sec, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { g.via(); bot.guasto('giochi714', e) }) }, sec * 1000); g.timer.unref?.() }
  const minuti = ms => Math.max(1, Math.ceil(ms / 6e4))

  /* ================= 1) IL CESTINO DEL GRUPPO =================
     Chi lascia un oggetto o delle gemme le mette davvero nel cestino del gruppo;
     chi prende, prende da lì. Le gemme non nascono dal nulla: passano da una tasca
     all'altra. Unico premio creato dal bot, dichiarato e limitato: +10 gemme a chi
     lascia un oggetto, al massimo 3 volte al giorno (30 gemme al giorno a testa). */
  const CESTO = { maxOggetti: 20, maxMiei: 3, premioOggetto: 10, premiGiorno: 3, preseGiorno: 3, gemmeMaxPresa: 100, gemmeMaxLascia: 500, cdLascia: 5 * 6e4, cdPrendi: 30 * 6e4, cdGemme: 60 * 6e4 }
  const cesto = chat => bot.db.doc('cestino714', chat, { oggetti: [], gemme: 0, seq: 0, diario: [], conta: {} })
  const conto = (c, id) => { const k = c.conta[id] ??= { lasciati: 0, presi: 0, date: 0, prese: 0, giorno: '', lasciatiOggi: 0, premiOggi: 0, presiOggi: 0, dateOggi: 0, gemmePreseOggi: 0, ultimoLascia: 0, ultimoPrendi: 0, ultimoGemme: 0 }; if (k.giorno !== oggi()) Object.assign(k, { giorno: oggi(), lasciatiOggi: 0, premiOggi: 0, presiOggi: 0, dateOggi: 0, gemmePreseOggi: 0 }); return k }
  const segnaDiario = (c, testo) => { c.diario.push(testo); if (c.diario.length > 12) c.diario.splice(0, c.diario.length - 12) }
  const listaCesto = (m, c) => `🧺 *CESTINO DEL GRUPPO*\n\n${c.oggetti.length ? c.oggetti.map((o, i) => `*${i + 1}.* ${o.nome} — lasciato da ${bot.nome(o.da)}`).join('\n') : 'Nessun oggetto, per ora.'}\n\n${d} Nel cestino: *${num(c.gemme)}* gemme lasciate dal gruppo\n\n▸ *${P()}cestino lascia <oggetto>* (es. *${P()}cestino lascia un ombrello rotto*)\n▸ *${P()}cestino lascia gemme 50*\n▸ *${P()}cestino prendi 2* · *${P()}cestino prendi gemme 50*\n▸ *${P()}cestino classifica* · *${P()}cestino diario*\n\nRegole oneste: non si prende roba propria, le gemme prese sono quelle lasciate dagli altri, e chi lascia un oggetto riceve +${CESTO.premioOggetto} ${d} dal bot (massimo ${CESTO.premiGiorno} volte al giorno).`

  bot.cmd(['cestino'], { ...G, pausa: 3, desc: 'Il cestino del gruppo: lascia o prendi oggetti e gemme', uso: 'lascia un ombrello · prendi 2 · lista · classifica' }, async m => {
    const c = cesto(m.chat), k = conto(c, m.chi), a = pulisci(m.arg[0] || 'lista'), resto = m.resto.replace(/^\S+\s*/, '')
    if (['lista', ''].includes(a)) return m.rispondi(listaCesto(m, c))
    if (a === 'diario') return m.rispondi(`📓 *DIARIO DEL CESTINO*\n\n${c.diario.length ? c.diario.slice(-8).join('\n') : 'Ancora niente da raccontare.'}`)
    if (a === 'classifica') {
      const l = Object.entries(c.conta).map(([i, x]) => [i, x.lasciati * 2 + x.presi + Math.floor(x.date / 50), x]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 8)
      return m.rispondi(`🏆 *CESTINO · CLASSIFICA*\n\n${l.length ? l.map(([i, p, x], n) => `${n + 1}. *${bot.nome(i)}* · ${p} punti (${x.lasciati} lasciati, ${x.presi} presi, ${num(x.date)} ${d} donate)`).join('\n') : 'Nessuno ha ancora lasciato niente.'}`)
    }
    if (a === 'lascia' || a === 'metti') {
      if (Date.now() - k.ultimoLascia < CESTO.cdLascia) stop(`🧺 Piano: puoi lasciare di nuovo tra ${minuti(CESTO.cdLascia - (Date.now() - k.ultimoLascia))} minuti.`)
      const gm = /(?:gemme\s+(\d{1,6})|(\d{1,6})\s+gemme)/.exec(pulisci(resto))
      if (gm) {
        const n = +(gm[1] || gm[2])
        if (n < 10 || n > CESTO.gemmeMaxLascia) stop(`🧺 Le gemme si lasciano da 10 a ${CESTO.gemmeMaxLascia} per volta.`)
        if (k.dateOggi + n > CESTO.gemmeMaxLascia) stop(`🧺 Oggi hai già lasciato ${num(k.dateOggi)} ${d}: il tetto è ${CESTO.gemmeMaxLascia} al giorno.`)
        if (m.u.soldi < n) stop(`💸 Hai ${num(m.u.soldi)} ${d}, non bastano.`)
        m.u.soldi -= n; salvaUtente(m.chi); c.gemme += n; k.date += n; k.dateOggi += n; k.ultimoLascia = Date.now()
        segnaDiario(c, `💎 ${m.nome} ha lasciato ${num(n)} gemme`)
        return m.rispondi(`🧺 *${m.nome}* ha lasciato *${num(n)}* ${d} nel cestino.\nOra dentro ce ne sono *${num(c.gemme)}*: chi ne ha bisogno le prenda con *${P()}cestino prendi gemme 50*`)
      }
      const nome = taglia(resto.replace(/[*_~`@\n]/g, ' ').replace(/\s+/g, ' ').trim(), 40)
      if (nome.length < 2) stop(`🧺 Cosa lasci? Esempio: *${P()}cestino lascia un ombrello rotto* oppure *${P()}cestino lascia gemme 50*`)
      if (/https?:|www\.|\d[\d\s.-]{7,}\d/.test(nome)) stop('🧺 Nel cestino niente link e niente numeri di telefono.')
      if (c.oggetti.length >= CESTO.maxOggetti) stop('🧺 Il cestino è pieno: prima qualcuno prenda qualcosa.')
      if (c.oggetti.filter(o => o.da === m.chi).length >= CESTO.maxMiei) stop(`🧺 Hai già ${CESTO.maxMiei} oggetti tuoi nel cestino: aspetta che li prendano.`)
      if (c.oggetti.some(o => pulisci(o.nome) === pulisci(nome))) stop('🧺 C’è già un oggetto uguale nel cestino.')
      c.oggetti.push({ id: ++c.seq, nome, da: m.chi, quando: Date.now() }); k.lasciati++; k.lasciatiOggi++; k.ultimoLascia = Date.now()
      segnaDiario(c, `🧺 ${m.nome} ha lasciato «${nome}»`)
      const premio = k.premiOggi < CESTO.premiGiorno ? CESTO.premioOggetto : 0
      if (premio) { k.premiOggi++; paga(m.chi, premio) }
      return m.rispondi(`🧺 *${m.nome}* ha lasciato nel cestino: *${nome}*${premio ? `\n+${premio} ${d} per la generosità (premio del bot, massimo ${CESTO.premiGiorno} al giorno)` : ''}\nChi lo vuole: *${P()}cestino prendi ${c.oggetti.length}*`)
    }
    if (a === 'prendi') {
      const gm = /(?:gemme(?:\s+(\d{1,6}))?|(\d{1,6})\s+gemme)/.exec(pulisci(resto))
      if (gm) {
        if (Date.now() - k.ultimoGemme < CESTO.cdGemme) stop(`🧺 Le gemme si prendono una volta all’ora: riprova tra ${minuti(CESTO.cdGemme - (Date.now() - k.ultimoGemme))} minuti.`)
        if (k.gemmePreseOggi >= CESTO.gemmeMaxPresa) stop(`🧺 Oggi hai già preso ${num(k.gemmePreseOggi)} ${d} dal cestino: il tetto è ${CESTO.gemmeMaxPresa} al giorno.`)
        /* disponibili solo le gemme degli altri: il proprio netto non si ritira */
        const disponibili = c.gemme - Math.max(0, k.date - k.prese)
        const n = Math.min(+(gm[1] || gm[2] || 50), CESTO.gemmeMaxPresa - k.gemmePreseOggi, disponibili)
        if (n < 1) stop(c.gemme ? '🧺 Le gemme nel cestino sono (quasi) tutte tue: non si ritira la propria roba. Aspetta che lasci qualcosa un altro.' : '🧺 Il cestino è vuoto di gemme. Qualcuno ne lasci: *' + P() + 'cestino lascia gemme 50*')
        c.gemme -= n; k.prese += n; k.gemmePreseOggi += n; k.ultimoGemme = Date.now(); paga(m.chi, n)
        segnaDiario(c, `💎 ${m.nome} ha preso ${num(n)} gemme`)
        return m.rispondi(`🧺 *${m.nome}* ha preso *${num(n)}* ${d} dal cestino. Ne restano *${num(c.gemme)}*.`)
      }
      if (Date.now() - k.ultimoPrendi < CESTO.cdPrendi) stop(`🧺 Puoi prendere un altro oggetto tra ${minuti(CESTO.cdPrendi - (Date.now() - k.ultimoPrendi))} minuti.`)
      if (k.presiOggi >= CESTO.presiGiorno) stop(`🧺 Oggi hai già preso ${CESTO.presiGiorno} oggetti: lascia qualcosa anche agli altri.`)
      const idx = /^\d+$/.test(pulisci(resto)) ? +pulisci(resto) - 1 : c.oggetti.findIndex(o => pulisci(o.nome).includes(pulisci(resto)) && pulisci(resto).length > 2)
      const o = c.oggetti[idx]
      if (!o) stop(`🧺 Non lo trovo. Guarda la lista: *${P()}cestino lista*`)
      if (o.da === m.chi) stop('🧺 Quello l’hai lasciato tu: non si riprende la propria roba.')
      c.oggetti.splice(idx, 1); k.presi++; k.presiOggi++; k.ultimoPrendi = Date.now()
      segnaDiario(c, `🎁 ${m.nome} ha preso «${o.nome}» di ${bot.nome(o.da)}`)
      return m.rispondi(`🎁 *${m.nome}* ha preso dal cestino: *${o.nome}* (lasciato da ${bot.nome(o.da)}). Buon uso!`)
    }
    return m.rispondi(listaCesto(m, c))
  })

  /* ================= 2) FANTACALCIO SIMULATO =================
     Simulazione dichiarata: giocatori inventati, voti calcolati da un seme
     (settimana + gruppo + giocatore), uguali per chiunque li schieri.
     Non sono risultati veri, non ci sono soldi veri: solo gemme del gioco.
     Iscrizione 100 gemme a testa nel montepremi del gruppo; a chiusura il
     montepremi si divide tra i primi (60/30/10): nessuna gemma dal nulla. */
  const FANTA = { iscrizione: 100, budget: 34, scelte: 5 }
  const fanta = chat => bot.db.doc('fanta714', chat, { sett: settimana714(oggi()), sq: {}, montepremi: 0, storia: {}, ultima: null })
  const chiudiFanta714 = async (chat, annuncia) => {
    const f = bot.db.leggi('fanta714', chat), sett = settimana714(oggi())
    if (!f || f.sett === sett) return null
    const l = Object.entries(f.sq).map(([i, s]) => ({ i, quando: s.quando, ...puntiFormazione714(f.sett, chat, s.scelte, s.capitano) }))
      .sort((a, b) => b.totale - a.totale || a.quando - b.quando || (a.i < b.i ? -1 : 1))
    const quote = l.length === 1 ? [1] : l.length === 2 ? [.7, .3] : [.6, .3, .1]
    let restano = f.montepremi
    l.forEach((r, n) => { r.premio = n < quote.length ? (n === quote.length - 1 ? restano : Math.floor(f.montepremi * quote[n])) : 0; restano -= r.premio; if (r.premio) paga(r.i, r.premio)
      const s = f.storia[r.i] ??= { punti: 0, vittorie: 0, giornate: 0 }; s.punti = Math.round((s.punti + r.totale) * 10) / 10; s.giornate++; if (n === 0 && l.length > 1) s.vittorie++ })
    f.ultima = { sett: f.sett, classifica: l.slice(0, 8).map(r => ({ i: r.i, totale: r.totale, premio: r.premio })) }
    const vecchia = f.sett; f.sett = sett; f.sq = {}; f.montepremi = 0; bot.db.tocca('fanta714', chat)
    if (annuncia && l.length && bot.daSolo?.(chat, 'giochi')) await bot.manda(chat, `⚽ *FANTACALCIO SIMULATO · GIORNATA CHIUSA* (${vecchia})\n\n${l.slice(0, 5).map((r, n) => `${['🥇', '🥈', '🥉'][n] || '▸'} ${tag(r.i)} · *${String(r.totale).replace('.', ',')}* punti${r.premio ? ` · +${num(r.premio)} ${d}` : ''}`).join('\n')}\n\nNuova giornata aperta: *${P()}fantacalcio lista*`, { menziona: l.slice(0, 5).map(r => r.i), auto: true }).catch(() => {})
    return l
  }
  bot.ogniMinuto(async () => { for (const [chat] of bot.db.tutti('fanta714')) await chiudiFanta714(chat, true) })
  const listaGiocatori = () => `⚽ *I GIOCATORI INVENTATI* (crediti, budget ${FANTA.budget})\n\n${['P', 'D', 'C', 'A'].map(r => `${RUOLI[r]}\n${GIOCATORI714.filter(g => g.ruolo === r).map(g => `*${g.id}.* ${g.nome} · ${g.costo}`).join('\n')}`).join('\n\n')}\n\nFormazione: 5 giocatori, esattamente 1 portiere e almeno 1 per ruolo, massimo ${FANTA.budget} crediti.\nEsempio: *${P()}fantacalcio formazione 1 4 8 10 12 capitano 12*`

  bot.cmd(['fantacalcio'], { ...G, pausa: 3, desc: 'Fantacalcio simulato del gruppo: formazione settimanale, montepremi in gemme', uso: 'lista · formazione 1 4 8 10 12 capitano 12 · classifica' }, async m => {
    await chiudiFanta714(m.chat, false)
    const f = fanta(m.chat), a = pulisci(m.arg[0] || '')
    if (a === 'lista' || a === 'giocatori') return m.rispondi(listaGiocatori())
    if (a === 'regole') return m.rispondi(`⚽ *FANTACALCIO SIMULATO · REGOLE*\n\nÈ una *simulazione*: giocatori inventati, voti calcolati dal bot con un seme (settimana + gruppo). Non sono risultati veri e non ci sono soldi veri, solo gemme del gioco.\n\n▸ Iscrizione: *${FANTA.iscrizione} ${d}*, vanno tutte nel montepremi del gruppo\n▸ Una formazione a testa per giornata (lunedì–sabato, domenica iscrizioni chiuse), definitiva\n▸ 5 giocatori: 1 portiere, almeno 1 per ruolo, budget ${FANTA.budget} crediti\n▸ Punti: voti simulati da 4 a 9,5, bonus di ruolo se il voto è almeno 7, il capitano aggiunge il suo voto sopra il 6\n▸ Chiusura automatica il lunedì: montepremi diviso 60/30/10 tra i primi tre (in due: 70/30; da solo: iscrizione restituita)\n\n${listaGiocatori()}`)
    if (a === 'classifica') {
      const st = Object.entries(f.storia).sort((x, y) => y[1].punti - x[1].punti).slice(0, 8)
      return m.rispondi(`🏆 *FANTACALCIO SIMULATO · CLASSIFICA DEL GRUPPO*\n\n${st.length ? st.map(([i, s], n) => `${n + 1}. *${bot.nome(i)}* · ${String(s.punti).replace('.', ',')} punti · ${s.vittorie} vittorie in ${s.giornate} giornate`).join('\n') : 'Nessuna giornata chiusa, ancora.'}${f.ultima ? `\n\n*Ultima giornata (${f.ultima.sett})*\n${f.ultima.classifica.map((r, n) => `${n + 1}. ${bot.nome(r.i)} · ${String(r.totale).replace('.', ',')}${r.premio ? ` · +${num(r.premio)} ${d}` : ''}`).join('\n')}` : ''}`)
    }
    if (a === 'formazione' || a === 'schiera') {
      if (new Date(Date.parse(oggi() + 'T12:00:00Z')).getUTCDay() === 0) stop('⚽ Domenica le iscrizioni sono chiuse: la giornata si sta giocando (in simulazione). Si riparte lunedì.')
      if (f.sq[m.chi]) stop('⚽ Hai già una formazione per questa giornata: una a testa, definitiva. La classifica lunedì.')
      const numeri = (m.resto.match(/\d{1,2}/g) || []).map(Number)
      const capMatch = /capitano\s*(\d{1,2})/.exec(pulisci(m.resto))
      const scelte = [...new Set(capMatch ? numeri.filter(n => n !== +capMatch[1] || numeri.filter(x => x === n).length > 1) : numeri)]
      if (scelte.length !== FANTA.scelte || scelte.some(id => !GIOCATORI714.some(g => g.id === id))) stop(`⚽ Servono ${FANTA.scelte} numeri di giocatori diversi. Esempio: *${P()}fantacalcio formazione 1 4 8 10 12 capitano 12*\nLa lista: *${P()}fantacalcio lista*`)
      const gs = scelte.map(id => GIOCATORI714.find(g => g.id === id)), costo = gs.reduce((x, g) => x + g.costo, 0)
      if (gs.filter(g => g.ruolo === 'P').length !== 1 || ['D', 'C', 'A'].some(r => !gs.some(g => g.ruolo === r))) stop('⚽ Formazione non valida: esattamente 1 portiere e almeno 1 difensore, 1 centrocampista e 1 attaccante.')
      if (costo > FANTA.budget) stop(`⚽ Troppo cara: ${costo} crediti su ${FANTA.budget}. Scegli qualcuno più economico.`)
      const capitano = capMatch && scelte.includes(+capMatch[1]) ? +capMatch[1] : gs.reduce((x, g) => g.costo > x.costo ? g : x).id
      if (m.u.soldi < FANTA.iscrizione) stop(`💸 L’iscrizione costa ${FANTA.iscrizione} ${d} e tu ne hai ${num(m.u.soldi)}.`)
      m.u.soldi -= FANTA.iscrizione; salvaUtente(m.chi); f.montepremi += FANTA.iscrizione
      f.sq[m.chi] = { scelte, capitano, quando: Date.now() }
      return m.rispondi(`⚽ *FORMAZIONE DI ${m.nome.toUpperCase()}* (${costo}/${FANTA.budget} crediti)\n\n${gs.map(g => `${RUOLI[g.ruolo]} *${g.nome}*${g.id === capitano ? ' 👑 capitano' : ''}`).join('\n')}\n\nIscrizione ${FANTA.iscrizione} ${d} nel montepremi (ora *${num(f.montepremi)} ${d}*, ${Object.keys(f.sq).length} squadre). Chiusura lunedì: in bocca al lupo, in simulazione!`)
    }
    const mia = f.sq[m.chi]
    return m.rispondi(`⚽ *FANTACALCIO SIMULATO* · giornata del ${f.sett}\n_Simulazione con giocatori inventati e gemme del gioco: niente risultati veri, niente soldi veri._\n\n👥 Squadre iscritte: *${Object.keys(f.sq).length}* · Montepremi: *${num(f.montepremi)} ${d}*\n${mia ? `✅ La tua formazione è dentro: ${mia.scelte.map(id => GIOCATORI714.find(g => g.id === id).nome).join(', ')} (capitano ${GIOCATORI714.find(g => g.id === mia.capitano).nome})` : `👉 Iscriviti con *${P()}fantacalcio formazione 1 4 8 10 12 capitano 12* (${FANTA.iscrizione} ${d})`}\n\n▸ *${P()}fantacalcio lista* · *${P()}fantacalcio regole* · *${P()}fantacalcio classifica*\nChiusura e premi: lunedì, in automatico.`)
  })

  /* ================= 3) MEMORIA FLASH =================
     Una fila di frutti per pochi secondi, poi il via: il primo che la riscrive
     con le iniziali vince. Premio limitato: una volta al giorno a testa. */
  const FRUTTI = [['🍎', 'm', 'mela'], ['🍐', 'p', 'pera'], ['🍋', 'l', 'limone'], ['🍇', 'u', 'uva'], ['🍓', 'f', 'fragola'], ['🥝', 'k', 'kiwi'], ['🍌', 'b', 'banana'], ['🍒', 'c', 'ciliegia']]
  bot.cmd(['memoriaflash', 'flashmemoria'], { ...G, pausa: 10, desc: 'Memoria flash: guarda i frutti, poi riscrivili con le iniziali', uso: '' }, async m => {
    const seq = Array.from({ length: 6 }, () => scegli(FRUTTI)), risposta = seq.map(x => x[1]).join('')
    const g = bot.gara(m, 90, () => g.via()); g.nome = 'memoriaflash'
    const fuori = new Set(); let aperto = false
    g.testo = async (x, t) => {
      const q = t.replace(/[\s,.-]/g, '')
      if (!aperto || !g.vivo() || fuori.has(x.chi) || q.length !== 6 || !/^[mplufkbc]+$/.test(q)) return
      if (q !== risposta) { fuori.add(x.chi); return x.reagisci('❌') }
      g.via()
      const premio = premioOggi(x, 'flash', 1) ? 100 : 0
      if (premio) { segnaPremio(x, 'flash'); paga(x.chi, premio); x.u.xp += 15 }
      await bot.emetti('vittoria', x)
      return x.rispondi(`🧠 *${x.nome}* se la ricordava tutta: ${seq.map(s => s[0]).join(' ')}${premio ? `\n+${premio} ${d}` : '\nPremio di oggi già preso: questa è per la gloria.'}`)
    }
    bot.dritta?.(m.chat, 'Memoria flash', `La fila è: *${risposta}*`)
    await m.scrivi(`🧠 *MEMORIA FLASH*\n\nGuardate bene, tra 12 secondi do il via e dovete riscriverla con le iniziali, senza risalire a rileggerla (onore vostro):\n\n${seq.map(s => s[0]).join(' ')}\n\n${FRUTTI.map(s => `${s[0]} = *${s[1]}*`).join(' · ')}\nEsempio di risposta: *mplufk* · un tentativo a testa, vince il primo giusto (+100 ${d}, una volta al giorno)`)
    fra(g, 12, async () => { aperto = true; await bot.manda(m.chat, '⏰ *VIA!* Scrivete le 6 iniziali, in fila.', { auto: true }); fra(g, 45, async () => { g.via(); await bot.manda(m.chat, `⌛ Nessuno. Era: ${seq.map(s => s[0]).join(' ')} (*${risposta}*)`, { auto: true }) }) })
  })

  /* ================= 4) SCARICA-COLORE CONTRO IL BOT =================
     Carte originali: 4 colori, numeri da 0 a 9. Si scarica una carta dello stesso
     colore o dello stesso numero di quella in cima; chi finisce le carte vince.
     Ingresso 50 gemme, premio 90, ma solo per le prime 2 vittorie del giorno:
     oltre, ingresso gratis e si gioca per la gloria (anti-farm dichiarato). */
  const COLORI = { rosso: '🟥', blu: '🟦', verde: '🟩', giallo: '🟨' }
  const cartaTesto = c => `${COLORI[c.colore]}${c.n}`
  bot.cmd(['scaricacarte', 'colorecarte'], { ...G, pausa: 10, desc: 'Scarica-colore contro il bot: stessa tinta o stesso numero', uso: '' }, async m => {
    const pagato = premioOggi(m, 'scarica', 2) ? 50 : 0
    if (pagato && m.u.soldi < pagato) stop(`💸 L’ingresso costa ${pagato} ${d} e tu ne hai ${num(m.u.soldi)}.`)
    const g = bot.gara(m, 600, () => { g.via(); return bot.manda(m.chat, `⌛ *Scarica-colore scaduto*: ${m.nome} ha lasciato il tavolo e perde l’ingresso.`, { auto: true }) })
    g.nome = 'scaricacarte'
    if (pagato) { m.u.soldi -= pagato; salvaUtente(m.chi) }
    let finita = false
    g.puntate = () => pagato && !finita ? [[m.chi, pagato]] : []
    let mazzo = mescola(Object.keys(COLORI).flatMap(colore => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ colore, n }))))
    const scarti = [], manoIo = mazzo.splice(0, 5), manoBot = mazzo.splice(0, 5)
    scarti.push(mazzo.pop())
    let turnoMio = true, pescato = false
    const cima = () => scarti.at(-1)
    const giocabile = c => c.colore === cima().colore || c.n === cima().n
    const pesca = mano => { if (!mazzo.length) { mazzo = mescola(scarti.splice(0, scarti.length - 1)); if (!mazzo.length) return null } const c = mazzo.pop(); mano.push(c); return c }
    const vista = () => `🃏 In cima: *${cartaTesto(cima())}* · Io ho ${manoBot.length} carte\nLa tua mano: ${manoIo.map((c, i) => `*${i + 1}* ${cartaTesto(c)}`).join('  ')}`
    const fine = async (vintoIo, nota = '') => {
      if (finita) return; finita = true; g.via()
      if (vintoIo) {
        const premio = pagato ? 90 : 0
        if (premio) { segnaPremio(m, 'scarica'); paga(m.chi, premio); m.u.xp += 20 }
        await bot.emetti('vittoria', m)
        return bot.manda(m.chat, `🏆 *${m.nome} ha scaricato tutto e vince!* ${nota}${premio ? `\n+${premio} ${d}` : '\nPremi di oggi finiti: gloria pura.'}\nRivincita: *${P()}scaricacarte*`, { menziona: [m.chi], auto: true })
      }
      return bot.manda(m.chat, `😎 *Vinco io allo scarica-colore.* ${nota}${pagato ? `\nIngresso perso: ${pagato} ${d}.` : ''}\nRivincita: *${P()}scaricacarte*`, { auto: true })
    }
    const turnoBot = async prima => {
      if (finita || !g.vivo()) return
      let idx = manoBot.findIndex(giocabile)
      if (idx < 0) { const c = pesca(manoBot); if (c && giocabile(c)) idx = manoBot.length - 1 }
      if (idx >= 0) { const [c] = manoBot.splice(idx, 1); scarti.push(c); prima += `\nIo scarico *${cartaTesto(c)}*.` } else prima += '\nIo pesco e passo.'
      if (!manoBot.length) return fine(false, prima)
      turnoMio = true; pescato = false
      await bot.manda(m.chat, `${prima}\n\n${vista()}\nTocca a te: scrivi il numero della carta, oppure *pesca*.`, { menziona: [m.chi], auto: true })
      fra(g, 60, () => fine(false, 'Tempo scaduto per la tua mossa.'))
    }
    g.testo = async (x, t) => {
      if (finita || !turnoMio || x.chi !== m.chi || !g.vivo()) return
      if (t === 'pesca' || t === 'passo') {
        if (pescato) return x.reagisci('🚫')
        pescato = true
        const c = pesca(manoIo)
        if (!c) return fine(manoIo.length <= manoBot.length, 'Mazzo finito: vince chi ha meno carte.')
        if (!giocabile(c)) { turnoMio = false; await x.rispondi(`Hai pescato ${cartaTesto(c)}: non si può scaricare, passo io.`); return fra(g, 2, () => turnoBot('')) }
        await x.rispondi(`Hai pescato ${cartaTesto(c)}: puoi scaricarla subito.\n${vista()}`)
        return fra(g, 60, () => fine(false, 'Tempo scaduto per la tua mossa.'))
      }
      if (!/^\d{1,2}$/.test(t)) return
      const idx = +t - 1, c = manoIo[idx]
      if (!c) return x.reagisci('🚫')
      if (!giocabile(c)) return x.rispondi(`🚫 ${cartaTesto(c)} non va bene: serve colore *${cima().colore}* o numero *${cima().n}*.`)
      manoIo.splice(idx, 1); scarti.push(c); turnoMio = false
      if (!manoIo.length) return fine(true)
      await x.rispondi(`Scarichi *${cartaTesto(c)}*. Ti restano ${manoIo.length} carte.`)
      fra(g, 2, () => turnoBot(''))
    }
    await m.scrivi(`🃏 *SCARICA-COLORE* contro di me\nStesso colore o stesso numero della carta in cima. Chi finisce le carte vince.${pagato ? `\nIngresso ${pagato} ${d}, premio 90 ${d} (prime 2 vittorie del giorno).` : '\nPremi di oggi già presi: ingresso gratis, si gioca per la gloria.'}\nHai 60 secondi a mossa.\n\n${vista()}\nInizi tu: scrivi il numero della carta, oppure *pesca*.`)
    fra(g, 60, () => fine(false, 'Tempo scaduto per la tua mossa.'))
  })

  /* ================= 5) IMPRONTA (HASH) =================
     Impronta SHA-256 di un testo: serve a verificare che un testo non sia cambiato.
     Non è una cifratura e non si può tornare indietro: non mandare password. */
  bot.cmd(['hash', 'impronta'], { cat: 'utilita', pausa: 3, desc: 'Impronta SHA-256 di un testo, o verifica di un’impronta', uso: 'testo · verifica <impronta> <testo>' }, async m => {
    const resto = m.resto.trim()
    if (!resto) stop(`🔏 Scrivi il testo: *${P()}hash ciao mondo*\nPer verificare: *${P()}hash verifica <impronta> ciao mondo*`)
    if (pulisci(m.arg[0]) === 'verifica') {
      const attesa = (m.arg[1] || '').toLowerCase(), testo = resto.replace(/^\S+\s+\S+\s*/, '')
      if (!/^[0-9a-f]{64}$/.test(attesa) || !testo) stop(`🔏 Uso: *${P()}hash verifica <impronta di 64 caratteri> <testo>*`)
      const vera = createHash('sha256').update(testo, 'utf8').digest('hex')
      return m.rispondi(vera === attesa ? '✅ *Corrisponde*: il testo è esattamente quello dell’impronta.' : '❌ *Non corrisponde*: il testo è diverso da quello dell’impronta.')
    }
    if (resto.length > 500) stop('🔏 Testo troppo lungo: massimo 500 caratteri.')
    const h = createHash('sha256').update(resto, 'utf8').digest('hex')
    return m.rispondi(`🔏 *IMPRONTA SHA-256*\n\n\`${h}\`\n\nBreve: \`${h.slice(0, 12)}…\`\nÈ un’impronta, non una cifratura: dal testo si arriva all’impronta, ma non il contrario. Non usarla per le password.`)
  })
}
