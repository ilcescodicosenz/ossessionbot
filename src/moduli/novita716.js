// Ossession Bot 7.16.0 — autore: Cesco.
// Ricerca comandi intelligente, primi passi per gruppi nuovi, reputazione
// positiva, missioni cooperative, presenze agli eventi, baratto con gemme in
// deposito, mini cruciverba, Scarabeo, anime/manga/podcast (solo info e
// consigli, niente download) e salute del bot. Italiano nazionale.
import { stop } from '../core.js'
import { pulisci, num, taglia, tag, durata, distanza, mescola } from '../util.js'

/* ================= pezzi puri ================= */

const SINONIMI716 = {
  sondaggio: ['votazione', 'vota', 'voto', 'domanda', 'scelta'],
  foto: ['immagine', 'sticker', 'adesivo'],
  canzone: ['musica', 'brano', 'audio', 'spotify', 'youtube'],
  gruppo: ['admin', 'regole', 'link', 'protezioni', 'sicurezza'],
  soldi: ['gemme', 'banca', 'prestito', 'regalo'],
  gioco: ['giocare', 'sfida', 'quiz', 'carte'],
  evento: ['uscita', 'presenze', 'appello', 'vengo'],
  aiuto: ['menu', 'comandi', 'cerca'],
}
const STOP716 = new Set('voglio vorrei fare faccio mi ci il lo la i gli le un uno una di a da in con su per che come dove quando comando comandi'.split(' '))
export const parole716 = t => [...new Set((pulisci(t).match(/[a-z0-9]+/g) || []).filter(x => x.length > 1 && !STOP716.has(x)))]
/** cerca comandi da una frase libera; comandi = [{nome, alias, desc, cat, uso}] */
export function cercaComandi716(comandi, frase, quanti = 8) {
  const parole = parole716(frase)
  const espanse = new Set(parole)
  for (const p of parole) for (const [k, v] of Object.entries(SINONIMI716)) if (p === k || v.includes(p)) { espanse.add(k); v.forEach(x => espanse.add(x)) }
  return [...comandi].map(c => {
    const nomi = [c.nome, ...(c.alias || [])].map(pulisci), desc = pulisci(c.desc || ''), cat = pulisci(c.cat || '')
    let punti = 0
    for (const p of espanse) {
      if (nomi.includes(p)) punti += 12
      else if (nomi.some(n => n.includes(p) || p.includes(n))) punti += 7
      else if (desc.split(/\s+/).includes(p)) punti += 4
      else if (desc.includes(p)) punti += 2
      if (cat === p) punti += 2
      if (nomi.some(n => Math.abs(n.length - p.length) <= 2 && distanza(n, p) <= 2)) punti += 3
    }
    return { c, punti }
  }).filter(x => x.punti > 0).sort((a, b) => b.punti - a.punti || a.c.nome.localeCompare(b.c.nome)).slice(0, quanti).map(x => x.c)
}

export const livelloReputazione716 = punti => punti >= 100 ? '🏆 pilastro del gruppo' : punti >= 50 ? '🌟 persona fidatissima' : punti >= 20 ? '💚 molto affidabile' : punti >= 5 ? '🙂 buona reputazione' : '🌱 appena iniziato'

export const CRUCIVERBA716 = [
  { risposta: 'SOLE', definizione: 'Brilla di giorno e scalda' },
  { risposta: 'LUNA', definizione: 'Si vede soprattutto di notte' },
  { risposta: 'MARE', definizione: 'Acqua salata a perdita d’occhio' },
  { risposta: 'PIZZA', definizione: 'Tonda, con pomodoro e mozzarella' },
  { risposta: 'LIBRO', definizione: 'Si legge pagina dopo pagina' },
  { risposta: 'TRENO', definizione: 'Viaggia sui binari' },
  { risposta: 'FIORE', definizione: 'Profuma e colora il giardino' },
  { risposta: 'AMICO', definizione: 'Persona a cui vuoi bene e di cui ti fidi' },
  { risposta: 'GATTO', definizione: 'Fa le fusa e dorme ovunque' },
  { risposta: 'CASA', definizione: 'Il posto dove torni la sera' },
]
export const mascheraCruciverba716 = (parola, indizi = 1) => [...parola].map((l, i) => i < indizi ? l : '▢').join(' ')

export const PUNTI_SCARABEO716 = Object.fromEntries('AEIOULNRST'.split('').map(l => [l, 1]).concat('CDMPV'.split('').map(l => [l, 2]), 'BF'.split('').map(l => [l, 4]), [['G', 5], ['H', 8], ['Q', 10], ['Z', 8]]))
export const puntiParola716 = parola => [...pulisci(parola).toUpperCase()].reduce((n, l) => n + (PUNTI_SCARABEO716[l] || 0), 0)
export const DIZIONARIO716 = new Set(('casa sole luna mare amore amico amica libro treno fiore gatto cane pizza pasta pane vino acqua terra cielo stella notte giorno tempo vita cuore mano occhi bocca naso piede testa porta finestra strada ponte fiume lago monte bosco prato rosa tulipano mela pera uva limone arancia banana fragola latte caffe the zucchero sale olio riso carne pesce pollo uovo formaggio scuola lavoro gioco musica canzone ballo festa compleanno regalo viaggio vacanza estate inverno primavera autunno pioggia neve vento fuoco aria luce ombra sogno storia parola lettera numero colore rosso blu verde giallo bianco nero rosa viola grigio oro argento ferro legno vetro carta penna matita tavolo sedia letto divano cucina bagno camera giardino balcone tetto muro scala chiave macchina moto bici autobus aereo nave barca cavallo uccello pesce lupo volpe orso leone tigre elefante scimmia coniglio topo rana serpente farfalla ape formica ragno albero foglia erba seme frutto radice ramo').split(' '))
export function parolaValida716(parola, lettere) {
  const p = pulisci(parola).replace(/[^a-z]/g, '')
  if (p.length < 3 || !DIZIONARIO716.has(p)) return { ok: false, motivo: 'non è nel dizionario del gioco' }
  const sacco = [...pulisci(lettere).replace(/[^a-z]/g, '')]
  for (const l of p) { const i = sacco.indexOf(l); if (i < 0) return { ok: false, motivo: `manca la lettera ${l.toUpperCase()}` }; sacco.splice(i, 1) }
  return { ok: true, parola: p, punti: puntiParola716(p) + (p.length >= 7 ? 20 : p.length >= 5 ? 5 : 0) }
}
export const lettereScarabeo716 = (seme = Math.random()) => {
  const vocali = 'AAEEIIOOU', consonanti = 'BCDFGLMNPRSTVZ'
  let x = Math.floor(Math.abs(Math.sin(Number(seme) || 1) * 100000)) + 7
  const rnd = n => { x = (x * 1103515245 + 12345) % 2147483648; return x % n }
  const l = []
  for (let i = 0; i < 3; i++) l.push(vocali[rnd(vocali.length)])
  for (let i = 0; i < 5; i++) l.push(consonanti[rnd(consonanti.length)])
  return mescola(l).join('')
}

export const CATALOGHI716 = {
  anime: [
    ['Frieren', 'fantasy calmo e commovente, sul tempo e sui ricordi'],
    ['Cowboy Bebop', 'fantascienza, musica jazz e cacciatori di taglie'],
    ['Fullmetal Alchemist: Brotherhood', 'avventura e alchimia, storia chiusa e solida'],
    ['Spy x Family', 'commedia familiare leggera, adatta a quasi tutti'],
    ['Vinland Saga', 'storico vichingo, duro e maturo'],
  ],
  manga: [
    ['Berserk', 'dark fantasy per adulti, disegni enormi'],
    ['One Piece', 'avventura lunghissima, amicizia e mare'],
    ['Frieren', 'fantasy lento e poetico'],
    ['20th Century Boys', 'thriller e mistero, da leggere con attenzione'],
    ['Yotsuba!', 'vita quotidiana dolce e divertente'],
  ],
  podcast: [
    ['Indagini', 'true crime italiano raccontato con calma'],
    ['Morgana', 'storie di donne fuori dagli schemi'],
    ['Daily Cogito', 'filosofia e attualità in parole semplici'],
    ['La Zanzara', 'talk radiofonico acceso e polemico'],
    ['Muschio Selvaggio', 'interviste lunghe e chiacchiere'],
  ],
}

/* ================= modulo ================= */
export default bot => {
  const P = () => bot.cfg.prefisso
  const oggi = () => bot.oraLocale().giorno
  const doc = (tipo, id, base = {}) => { const d = bot.db.doc(tipo, id, base); bot.db.tocca?.(tipo, id); return d }
  const pulitoTesto = (t, max = 160) => taglia(String(t || '').replace(/https?:\/\/\S+|www\.\S+|chat\.whatsapp\.com\/\S+/gi, '[link tolto]').replace(/[*_~`]/g, '').trim(), max)

  /* ---------- ricerca comandi intelligente (integra .cerca già presente) ---------- */
  bot.cmd(['checomando', 'cercacomando'], { cat: 'gruppo', pausa: 2, desc: 'Dimmi cosa vuoi fare e ti trovo il comando giusto', uso: 'voglio fare un sondaggio' }, m => {
    const q = m.resto.trim()
    if (q.length < 2) return m.rispondi(`🔎 Dimmi cosa vuoi fare, con parole tue.\nEsempio: *${P()}checomando voglio fare un sondaggio*\nOppure *${P()}checomando mandare una canzone* · *${P()}cerca foto* resta la ricerca breve.`)
    const visibili = [...bot.comandi.values()].filter(c => (m.owner || !c.owner) && (m.vip || !c.admin) && !bot.spentoOra?.(c))
    const trovati = cercaComandi716(visibili, q)
    if (!trovati.length) return m.rispondi(`🔎 Non ho trovato un comando per «${taglia(q, 60)}».\nProva con altre parole, oppure apri *${P()}menu*.`)
    return m.rispondi(`🔎 *Per «${taglia(q, 60)}» prova questi:*\n\n${trovati.map((c, i) => `${i + 1}. *${P()}${c.nome}*${c.uso ? ` _${c.uso}_` : ''}\n${c.desc}`).join('\n\n')}\n\nNon li eseguo da solo: scegli tu quello giusto.`)
  })

  /* ---------- primi passi gruppo nuovo ---------- */
  const passi = m => {
    const c = m.c, fatto = c.onboarding716 || {}
    return [
      ['Bot admin', bot.ioAdmin(m.chat), `fammi admin, così posso proteggere il gruppo`],
      ['Protezioni forti', !!(c.on.antilink && c.on.anticanali && c.on.antispam && !c.on.antiinsta), `${P()}proteggi — Instagram permesso, altri link bloccati, chi entra può scrivere subito`],
      ['Regole scritte', !!c.regole, `${P()}setregole …`],
      ['Benvenuto', !!(c.on.benvenuto && c.testoBenvenuto), `${P()}setbenvenuto Ciao {nome}!`],
      ['Presentazione/sponsor deciso', !!fatto.sponsor, `${P()}ospita on solo se un admin è d’accordo; si presenta una volta al giorno`],
      ['Comandi +18 decisi', !!fatto.hot, `spenti di base; solo gruppo maggiorenni: ${P()}hot on`],
    ]
  }
  bot.cmd(['primipassi', 'guidagruppo', 'onboarding'], { cat: 'admin', gruppo: 1, admin: 1, pausa: 3, desc: 'Guida admin per gruppi nuovi: protezioni, regole, benvenuto, sponsor e +18', uso: 'fatto sponsor · fatto hot' }, m => {
    const a = pulisci(m.arg[0]), b = pulisci(m.arg[1])
    if (a === 'fatto' && ['sponsor', 'hot'].includes(b)) {
      m.c.onboarding716 = { ...(m.c.onboarding716 || {}), [b]: true, da: m.chi, quando: Date.now() }
      bot.db.tocca?.('chat', m.chat)
      return m.rispondi(`✅ Segnato: decisione ${b === 'hot' ? 'comandi +18' : 'presentazione/sponsor'} presa dagli admin.\nGuida completa: *${P()}primipassi*`)
    }
    const l = passi(m), ok = l.filter(x => x[1]).length
    return m.scrivi(`🧭 *PRIMI PASSI DEL GRUPPO* · ${ok}/${l.length}\n\n${l.map(([nome, fatto, come]) => `${fatto ? '✅' : '⬜'} *${nome}*${fatto ? '' : `\n   ${come}`}`).join('\n')}\n\nNiente approvazione nuovi membri e niente quarantena imposte. Il link del gruppo resta prendibile da tutti con *${P()}link*.`)
  })

  /* ---------- reputazione positiva ---------- */
  const repDi = id => { const u = bot.utente(id); u.rep716 ??= { punti: 0, grazie: 0, da: {} }; u.rep716.da ??= {}; return u.rep716 }
  bot.cmd(['reputazione', 'fiducia'], { cat: 'classifiche', pausa: 3, desc: 'Reputazione positiva: ringrazia chi aiuta, classifica di fiducia', uso: '@persona · grazie @persona · classifica' }, m => {
    const a = pulisci(m.arg[0])
    if (a === 'classifica' || a === 'top') {
      if (!m.gruppo) return m.rispondi('🏆 La classifica reputazione si vede in un gruppo.')
      const l = bot.membri(m.chat).map(id => [id, repDi(id).punti || 0]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 10)
      return m.scrivi(l.length ? `💚 *REPUTAZIONE DEL GRUPPO*\n\n${l.map(([id, n], i) => `${i + 1}. *${bot.nome(id)}* — ${num(n)} punti · ${livelloReputazione716(n)}`).join('\n')}` : `💚 Ancora nessuna reputazione qui. Ringrazia chi aiuta: *${P()}reputazione grazie @persona*`)
    }
    if (a === 'grazie' || a === 'ringrazia' || a === '+1') {
      const id = m.persona(); if (bot.id(id) === bot.id(m.chi)) stop('💚 Non puoi ringraziarti da solo: la reputazione la danno gli altri.')
      const r = repDi(id), chiave = `${bot.id(m.chi)}|${oggi()}`
      if (r.da[chiave]) return m.rispondi(`💚 Hai già ringraziato ${tag(id)} oggi. Domani puoi rifarlo.`, { menziona: [id] })
      r.da[chiave] = 1; r.punti = (r.punti || 0) + 1; r.grazie = (r.grazie || 0) + 1
      bot.db.tocca?.('utente', bot.id(id))
      return m.scrivi(`💚 ${tag(m.chi)} ringrazia ${tag(id)}: reputazione *${num(r.punti)}* · ${livelloReputazione716(r.punti)}`, { menziona: [m.chi, id] })
    }
    const id = m.arg.length ? m.persona() : m.chi, r = repDi(id)
    return m.scrivi(`💚 *REPUTAZIONE* di ${tag(id)}\nPunti: *${num(r.punti || 0)}* · grazie ricevuti: *${num(r.grazie || 0)}*\nLivello: ${livelloReputazione716(r.punti || 0)}\n\nSolo punti positivi: niente voti negativi e niente diffamazione. Ringrazia con *${P()}reputazione grazie @persona* (una volta al giorno a persona).`, { menziona: [id] })
  })

  /* ---------- missioni cooperative (integra .missionegruppo) ---------- */
  const missione = chat => {
    const d = doc('missioni716', chat, {}), giorno = oggi()
    if (d.giorno !== giorno) Object.assign(d, { giorno, partecipanti: [], messaggi: [], premiati: [], completata: false })
    d.partecipanti ??= []; d.messaggi ??= []; d.premiati ??= []
    return d
  }
  const metaCoop = m => Math.max(3, Math.min(12, Math.ceil((bot.membri(m.chat).length || 6) / 2)))
  const statoCoop = m => { const d = missione(m.chat), meta = metaCoop(m); return { d, meta, fatti: new Set([...d.partecipanti, ...d.messaggi]).size } }
  const premiaCoop = async m => {
    const { d, meta, fatti } = statoCoop(m)
    if (fatti < meta || d.completata) return false
    d.completata = true
    for (const id of new Set([...d.partecipanti, ...d.messaggi])) if (!d.premiati.includes(id)) { bot.utente(id).soldi += 150; bot.db.tocca?.('utente', bot.id(id)); d.premiati.push(id) }
    bot.db.tocca?.('missioni716', m.chat)
    await m.scrivi(`🤝 *MISSIONE COOPERATIVA COMPLETATA!*\nSiete stati in *${fatti}* a partecipare oggi: +150 💎 a ognuno.\nDomani si riparte. La missione classica resta *${P()}missionegruppo*.`)
    return true
  }
  bot.ogniMessaggio?.(async m => {
    if (!m.gruppo || !m.testo || m.testo.startsWith(P())) return
    const d = missione(m.chat)
    if (!d.messaggi.includes(bot.id(m.chi))) { d.messaggi.push(bot.id(m.chi)); bot.db.tocca?.('missioni716', m.chat) }
  })
  bot.cmd(['missionicoop', 'missionicooperativa'], { cat: 'giochi', gruppo: 1, pausa: 3, desc: 'Missione cooperativa del giorno: partecipate in tanti, premio per tutti', uso: 'fatto' }, async m => {
    const a = pulisci(m.arg[0])
    if (['fatto', 'partecipo', 'ci', 'sono'].includes(a)) {
      const d = missione(m.chat)
      if (!d.partecipanti.includes(bot.id(m.chi))) d.partecipanti.push(bot.id(m.chi))
      bot.db.tocca?.('missioni716', m.chat)
      if (await premiaCoop(m)) return
    }
    const { d, meta, fatti } = statoCoop(m)
    return m.scrivi(`🤝 *MISSIONE COOPERATIVA DI OGGI*\nObiettivo: partecipare in *${meta}* persone diverse (scrivendo in gruppo o con *${P()}missionicoop fatto*).\n\nProgresso: *${fatti}/${meta}* ${d.completata ? '✅ completata' : ''}\nPremio: +150 💎 a chi partecipa, una volta al giorno.\nLa missione classica resta *${P()}missionegruppo*.`)
  })

  /* ---------- eventi con presenze (integra .evento/.uscita e .appello) ---------- */
  const eventi = chat => { const d = doc('eventi716', chat, { seq: 0, lista: [] }); d.lista ??= []; d.seq ??= 0; return d }
  const eventoDa = (m, n) => { const d = eventi(m.chat); const e = n ? d.lista.find(x => x.n === n) : [...d.lista].reverse().find(x => !x.chiuso); if (!e) stop(`📅 Nessun evento aperto. Creane uno: *${P()}presenzeevento crea Pizzata | sabato 21:00 | piazza*`); return [d, e] }
  const testoEvento = e => `📅 *EVENTO ${e.n}: ${e.titolo}*\n🕘 ${e.quando || 'quando da decidere'}${e.dove ? `\n📍 ${e.dove}` : ''}\n\n✅ Ci sono (${e.si.length}): ${e.si.map(id => bot.nome(id)).join(', ') || 'nessuno'}\n🤔 Forse (${e.forse.length}): ${e.forse.map(id => bot.nome(id)).join(', ') || 'nessuno'}\n❌ Non ci sono (${e.no.length}): ${e.no.map(id => bot.nome(id)).join(', ') || 'nessuno'}\n\nRispondi: *${P()}cisono* · *${P()}forsevento* · *${P()}noncisono*`
  bot.cmd(['presenzeevento'], { cat: 'community', gruppo: 1, pausa: 3, desc: 'Eventi con presenze: crea, lista, chiudi', uso: 'crea Pizzata | sabato 21:00 | piazza' }, m => {
    const a = pulisci(m.arg[0]), d = eventi(m.chat)
    if (a === 'crea' || a === 'nuovo') {
      const parti = m.resto.replace(/^\S+\s*/, '').split('|').map(x => pulitoTesto(x, 90))
      if (!parti[0]) stop(`📅 Dimmi il titolo. Esempio: *${P()}presenzeevento crea Pizzata | sabato 21:00 | piazza*`)
      const e = { n: ++d.seq, titolo: parti[0], quando: parti[1] || '', dove: parti[2] || '', da: bot.id(m.chi), si: [], forse: [], no: [], chiuso: false, t: Date.now() }
      d.lista.push(e); d.lista = d.lista.slice(-30); bot.db.tocca?.('eventi716', m.chat)
      return m.scrivi(testoEvento(e) + `\n\nL’uscita classica resta *${P()}uscita*; l’appello veloce resta *${P()}appello*.`)
    }
    if (a === 'chiudi' || a === 'fine') {
      if (!m.admin && !m.owner) stop('🛡️ Può chiudere l’evento solo un admin.')
      const [, e] = eventoDa(m, Math.floor(+m.arg[1]) || 0); e.chiuso = true; bot.db.tocca?.('eventi716', m.chat)
      return m.scrivi(`🔒 Evento chiuso.\n\n${testoEvento(e)}`)
    }
    if (a === 'lista' || !a) {
      const aperti = d.lista.filter(e => !e.chiuso)
      return m.scrivi(aperti.length ? `📅 *EVENTI APERTI*\n\n${aperti.map(e => `*${e.n}.* ${e.titolo}${e.quando ? ` · ${e.quando}` : ''} · ✅ ${e.si.length} 🤔 ${e.forse.length} ❌ ${e.no.length}`).join('\n')}\n\nDettaglio ultimo: *${P()}presenzeevento* · nuovo: *${P()}presenzeevento crea Titolo | quando | dove*` : `📅 Nessun evento aperto.\nCreane uno: *${P()}presenzeevento crea Pizzata | sabato 21:00 | piazza*`)
    }
    const [, e] = eventoDa(m, Math.floor(+a) || 0)
    return m.scrivi(testoEvento(e))
  })
  const rispostaEvento = (nome, campo, emoji) => bot.cmd([nome], { cat: 'community', gruppo: 1, pausa: 2, desc: `Presenze evento: ${emoji}`, uso: 'numero evento (facoltativo)' }, m => {
    const [, e] = eventoDa(m, Math.floor(+m.arg[0]) || 0), id = bot.id(m.chi)
    for (const k of ['si', 'forse', 'no']) e[k] = e[k].filter(x => x !== id)
    e[campo].push(id); bot.db.tocca?.('eventi716', m.chat)
    return m.scrivi(`${emoji} Segnato per *${e.titolo}*.\n\n${testoEvento(e)}`)
  })
  rispostaEvento('cisono', 'si', '✅ ci sono')
  rispostaEvento('forsevento', 'forse', '🤔 forse')
  rispostaEvento('noncisono', 'no', '❌ non ci sono')

  /* ---------- baratto sicuro con gemme in deposito ---------- */
  const baratti = () => { const d = doc('baratti716', 'tutti', { seq: 0, lista: [] }); d.lista ??= []; d.seq ??= 0; return d }
  const barattoDa = n => { const d = baratti(), b = d.lista.find(x => x.n === n); if (!b) stop('🔁 Baratto non trovato. Lista: .' + 'baratto lista'); return [d, b] }
  const testoBaratto = b => `🔁 *BARATTO ${b.n}* · ${b.stato}\n${bot.nome(b.da)} offre: *${b.mio}* + ${num(b.gemmeDa)} 💎 in deposito\n${bot.nome(b.a)} offre: *${b.suo}* + ${num(b.gemmeA)} 💎 in deposito\nConferme ricevute: ${b.conferme.length}/2`
  bot.cmd(['baratto', 'scambiosicuro'], { cat: 'soldi', gruppo: 1, pausa: 3, desc: 'Baratto con gemme in deposito garanzia e doppia conferma', uso: 'offri @persona 100 100 | mio oggetto | suo oggetto' }, m => {
    const a = pulisci(m.arg[0] || 'lista'), d = baratti()
    if (a === 'lista' || a === 'stato') {
      const miei = d.lista.filter(b => ['proposta', 'accettata'].includes(b.stato) && [b.da, b.a].includes(bot.id(m.chi)))
      const aperti = d.lista.filter(b => b.stato === 'proposta').slice(-10)
      return m.scrivi(`🔁 *BARATTI*\n${aperti.length ? aperti.map(testoBaratto).join('\n\n') : 'Nessuna proposta aperta.'}\n\n${miei.length ? `I tuoi aperti: ${miei.map(b => b.n).join(' · ')}\n` : ''}Proponi: *${P()}baratto offri @persona 100 100 | mio oggetto | suo oggetto*\nIl bot garantisce solo le gemme in deposito: gli oggetti sono dichiarati dalle persone. Il mercato carte/proprietà resta *${P()}mercatoserio*.`)
    }
    if (a === 'offri' || a === 'proponi') {
      const id = bot.id(m.persona()); if (id === bot.id(m.chi)) stop('🔁 Non puoi barattare con te stesso.')
      const numeri = m.arg.map(x => Math.floor(+String(x).replace(/[.,]/g, ''))).filter(x => Number.isFinite(x) && x > 0)
      const gemmeDa = Math.min(50000, numeri[0] || 0), gemmeA = Math.min(50000, numeri[1] ?? gemmeDa)
      const parti = m.resto.split('|').map(x => pulitoTesto(x, 90))
      const mio = parti[1] || 'oggetto da concordare', suo = parti[2] || 'oggetto da concordare'
      if ((bot.utente(m.chi).soldi || 0) < gemmeDa) stop(`💎 Non hai ${num(gemmeDa)} gemme da mettere in deposito.`)
      bot.utente(m.chi).soldi -= gemmeDa; bot.db.tocca?.('utente', bot.id(m.chi))
      const b = { n: ++d.seq, da: bot.id(m.chi), a: id, mio, suo, gemmeDa, gemmeA, stato: 'proposta', conferme: [], t: Date.now() }
      d.lista.push(b); d.lista = d.lista.slice(-100); bot.db.tocca?.('baratti716', 'tutti')
      return m.scrivi(`${testoBaratto(b)}\n\n${tag(id)}, per accettare metti in deposito ${num(gemmeA)} 💎: *${P()}baratto accetta ${b.n}*\nPer annullare prima dell’accettazione: *${P()}baratto annulla ${b.n}*`, { menziona: [id] })
    }
    const n = Math.floor(+m.arg[1]); if (!n) stop(`🔁 Dimmi il numero del baratto. Lista: *${P()}baratto lista*`)
    const [, b] = barattoDa(n)
    if (a === 'accetta') {
      if (bot.id(m.chi) !== b.a) stop('🔁 Può accettare solo la persona a cui è stato proposto.')
      if (b.stato !== 'proposta') stop('🔁 Questo baratto non è più in proposta.')
      if ((bot.utente(m.chi).soldi || 0) < b.gemmeA) stop(`💎 Non hai ${num(b.gemmeA)} gemme da mettere in deposito.`)
      bot.utente(m.chi).soldi -= b.gemmeA; bot.db.tocca?.('utente', bot.id(m.chi)); b.stato = 'accettata'; bot.db.tocca?.('baratti716', 'tutti')
      return m.scrivi(`${testoBaratto(b)}\n\nOra scambiatevi gli oggetti dichiarati. Quando ognuno ha ricevuto, conferma: *${P()}baratto conferma ${b.n}*\nLe gemme in deposito si scambiano solo con entrambe le conferme.`)
    }
    if (a === 'conferma' || a === 'ricevuto') {
      if (![b.da, b.a].includes(bot.id(m.chi))) stop('🔁 Può confermare solo chi partecipa al baratto.')
      if (b.stato !== 'accettata') stop('🔁 Prima il baratto deve essere accettato da entrambe le parti.')
      if (!b.conferme.includes(bot.id(m.chi))) b.conferme.push(bot.id(m.chi))
      if (b.conferme.length >= 2) {
        bot.utente(b.da).soldi += b.gemmeA; bot.utente(b.a).soldi += b.gemmeDa
        bot.db.tocca?.('utente', b.da); bot.db.tocca?.('utente', b.a); b.stato = 'chiuso'
        bot.db.tocca?.('baratti716', 'tutti')
        return m.scrivi(`✅ *Baratto ${b.n} chiuso.* Gemme in deposito scambiate: ${bot.nome(b.da)} riceve ${num(b.gemmeA)} 💎, ${bot.nome(b.a)} riceve ${num(b.gemmeDa)} 💎.`)
      }
      bot.db.tocca?.('baratti716', 'tutti')
      return m.scrivi(`${testoBaratto(b)}\n\nManca la conferma dell’altra persona: *${P()}baratto conferma ${b.n}*`)
    }
    if (a === 'annulla' || a === 'rifiuta') {
      if (![b.da, b.a].includes(bot.id(m.chi)) && !m.admin && !m.owner) stop('🔁 Può annullare solo chi partecipa, o un admin in caso di lite.')
      if (b.stato === 'proposta') { bot.utente(b.da).soldi += b.gemmeDa; bot.db.tocca?.('utente', b.da) }
      else if (b.stato === 'accettata') { bot.utente(b.da).soldi += b.gemmeDa; bot.utente(b.a).soldi += b.gemmeA; bot.db.tocca?.('utente', b.da); bot.db.tocca?.('utente', b.a) }
      else stop('🔁 Questo baratto è già chiuso.')
      b.stato = 'annullato'; bot.db.tocca?.('baratti716', 'tutti')
      return m.scrivi(`↩️ Baratto ${b.n} annullato: gemme in deposito restituite a chi le aveva messe.`)
    }
    return m.rispondi(`🔁 Uso: *${P()}baratto lista* · *offri @persona 100 100 | mio | suo* · *accetta N* · *conferma N* · *annulla N*`)
  })

  /* ---------- cruciverba e Scarabeo ---------- */
  const giochi716 = bot.giochi716 ??= new Map()
  bot.cmd(['cruciverba'], { cat: 'giochi', gruppo: 1, pausa: 2, desc: 'Mini cruciverba italiano di gruppo: definizioni e parole da indovinare', uso: 'parola · indizio · resa' }, m => {
    const a = pulisci(m.resto)
    let g = giochi716.get(m.chat + ':cruciverba')
    if (!g || a === 'nuovo' || a === 'inizia') {
      const scelte = mescola(CRUCIVERBA716).slice(0, 5)
      g = { voci: scelte, trovate: [], indizi: 1, punti: {} }
      giochi716.set(m.chat + ':cruciverba', g)
      return m.scrivi(`🧩 *MINI CRUCIVERBA*\n\n${g.voci.map((v, i) => `${i + 1}. ${v.definizione} (${v.risposta.length} lettere) ${mascheraCruciverba716(v.risposta, g.indizi)}`).join('\n')}\n\nRispondi con *${P()}cruciverba PAROLA*. Indizio: *${P()}cruciverba indizio* · resa: *${P()}cruciverba resa*`)
    }
    if (a === 'indizio' || a === 'aiuto') { g.indizi = Math.min(3, g.indizi + 1); return m.scrivi(`💡 Indizio in più:\n${g.voci.map((v, i) => `${i + 1}. ${g.trovate.includes(i) ? '✅ ' + v.risposta : mascheraCruciverba716(v.risposta, g.indizi)} — ${v.definizione}`).join('\n')}`) }
    if (a === 'resa' || a === 'fine') { giochi716.delete(m.chat + ':cruciverba'); return m.scrivi(`🏳️ Soluzioni: ${g.voci.map(v => v.risposta).join(' · ')}`) }
    const parola = pulisci(m.resto).replace(/[^a-z]/g, '').toUpperCase()
    const i = g.voci.findIndex((v, k) => v.risposta === parola && !g.trovate.includes(k))
    if (i < 0) return m.rispondi(`❌ «${taglia(m.resto, 30)}» non è una delle parole mancanti. Riprova o chiedi *${P()}cruciverba indizio*.`)
    g.trovate.push(i); g.punti[bot.id(m.chi)] = (g.punti[bot.id(m.chi)] || 0) + 20
    bot.utente(m.chi).soldi += 20; bot.db.tocca?.('utente', bot.id(m.chi))
    if (g.trovate.length === g.voci.length) { giochi716.delete(m.chat + ':cruciverba'); return m.scrivi(`🎉 *Cruciverba completato!* Ultima parola: *${parola}* (+20 💎 a ${bot.nome(m.chi)}).\nSoluzioni: ${g.voci.map(v => v.risposta).join(' · ')}`) }
    return m.scrivi(`✅ *${parola}* giusta (+20 💎). Mancano ${g.voci.length - g.trovate.length} parole:\n${g.voci.map((v, k) => `${k + 1}. ${g.trovate.includes(k) ? '✅ ' + v.risposta : mascheraCruciverba716(v.risposta, g.indizi) + ' — ' + v.definizione}`).join('\n')}`)
  })

  bot.cmd(['scarabeo'], { cat: 'giochi', gruppo: 1, pausa: 2, desc: 'Scarabeo italiano: lettere date, parola valida, punti per lettera', uso: 'parola · nuovo · resa' }, m => {
    const a = pulisci(m.resto)
    let g = giochi716.get(m.chat + ':scarabeo')
    if (!g || a === 'nuovo' || a === 'inizia') {
      g = { lettere: lettereScarabeo716(Date.now() + m.chat.length), giocate: [], punti: {} }
      giochi716.set(m.chat + ':scarabeo', g)
      return m.scrivi(`🔠 *SCARABEO*\nLettere: *${[...g.lettere].join(' ')}*\n\nScrivi una parola italiana usando solo queste lettere: *${P()}scarabeo casa*\nPunti per lettera, bonus per parole lunghe. Dizionario del gioco limitato e dichiarato. Resa: *${P()}scarabeo resa*`)
    }
    if (a === 'resa' || a === 'fine') { giochi716.delete(m.chat + ':scarabeo'); return m.scrivi(`🏳️ Scarabeo chiuso. Parole giocate: ${g.giocate.join(', ') || 'nessuna'}.`) }
    const v = parolaValida716(m.resto, g.lettere)
    if (!v.ok) return m.rispondi(`❌ «${taglia(m.resto, 30)}»: ${v.motivo}. Lettere: *${[...g.lettere].join(' ')}*`)
    if (g.giocate.includes(v.parola)) return m.rispondi(`🔁 «${v.parola}» è già stata giocata.`)
    g.giocate.push(v.parola); g.punti[bot.id(m.chi)] = (g.punti[bot.id(m.chi)] || 0) + v.punti
    const premio = Math.min(100, v.punti * 2); bot.utente(m.chi).soldi += premio; bot.db.tocca?.('utente', bot.id(m.chi))
    return m.scrivi(`✅ *${v.parola.toUpperCase()}* vale *${v.punti} punti* (+${premio} 💎 a ${bot.nome(m.chi)}).\nLettere: *${[...g.lettere].join(' ')}* · giocate: ${g.giocate.join(', ')}`)
  })

  /* ---------- anime / manga / podcast: solo info oneste ---------- */
  const catalogo = (nome, emoji, titolo) => bot.cmd([nome], { cat: 'utilita', pausa: 3, desc: `${titolo}: consigli e info, senza download`, uso: 'consiglio · nome titolo' }, m => {
    const lista = CATALOGHI716[nome], q = pulisci(m.resto)
    const trovato = q && lista.find(([t]) => pulisci(t).includes(q) || q.includes(pulisci(t)))
    if (trovato) return m.rispondi(`${emoji} *${trovato[0]}*\n${trovato[1]}.\n\nSolo info e consigli: niente download e niente link pirata. Per guardarlo/ascoltarlo usa le piattaforme ufficiali.`)
    if (q && !['consiglio', 'consigli', 'lista'].includes(q)) return m.rispondi(`${emoji} Non ho una scheda locale affidabile per «${taglia(m.resto, 60)}», quindi non invento trama o voti.\nConsigli sicuri: ${lista.map(x => x[0]).join(' · ')}\nCercalo sulle piattaforme ufficiali; qui niente download.`)
    return m.rispondi(`${emoji} *${titolo.toUpperCase()} — consigli*\n\n${lista.map(([t, d]) => `▸ *${t}* — ${d}`).join('\n')}\n\nScheda: *${P()}${nome} nome titolo*. Solo info: niente download e niente link pirata.`)
  })
  catalogo('anime', '🌸', 'Anime')
  catalogo('manga', '📚', 'Manga')
  catalogo('podcast', '🎙️', 'Podcast')

  /* ---------- salute bot (integra .collauda e .velocita) ---------- */
  bot.cmd(['salutebot', 'collaudaveloce'], { cat: 'proprietario', owner: 1, pausa: 5, desc: 'Salute del bot: moduli, errori, coda, IA, comandi lenti e consigli', uso: '' }, m => {
    const rotti = bot.moduliRotti || []
    const tempi = bot.tempi715 instanceof Map ? [...bot.tempi715.entries()].map(([nome, t]) => [nome, t.n ? Math.round(t.tot / t.n) : 0, t.max || 0]).sort((a, b) => b[1] - a[1]).slice(0, 5) : []
    const consigli = []
    if (rotti.length) consigli.push('controlla i moduli rotti con .modulistato')
    if ((bot.conta?.errori || 0) > 0) consigli.push('guarda gli errori recenti con .errori')
    if ((bot.inCoda || 0) > 20) consigli.push('coda alta: aspetta o riavvia con calma')
    if (!consigli.length) consigli.push('niente di urgente: continua a osservare .velocita e .collauda')
    return m.rispondi(`🩺 *SALUTE DEL BOT*\nVersione: *${bot.aggiornatore?.qui?.().versione || '7.16.0'}*\nAcceso da: ${durata(Date.now() - (bot.avvio || Date.now()))}\nGruppi conosciuti: *${bot.gruppi?.size || 0}* · comandi: *${bot.comandi.size}* · nomi/alias: *${bot.alias.size}*\nMessaggi: ${num(bot.conta?.messaggi || 0)} · comandi usati: ${num(bot.conta?.comandi || 0)} · errori: ${num(bot.conta?.errori || 0)} · in coda: ${bot.inCoda || 0}\nModuli rotti: *${rotti.length}*${rotti.length ? ` (${rotti.map(x => x.nome).join(', ')})` : ''}\nIA: ${bot.ai ? (bot.ai.attiva === false ? 'spenta' : 'presente, dettaglio con .statoia') : 'non configurata'}\n${tempi.length ? `Comandi più lenti in media: ${tempi.map(([n, media, max]) => `.${n} ${media}ms (max ${max}ms)`).join(' · ')}\n` : ''}\nConsigli: ${consigli.join('; ')}.\nControllo completo: *${P()}collauda* · tempi: *${P()}velocita* · moduli: *${P()}modulistato*`)
  })
}
