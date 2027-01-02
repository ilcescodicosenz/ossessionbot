// Bot di Cesco 7.15.0 — autore: Cesco.
// Novità: flood di colori, tombola col bot seduto al tavolo, torneo fra gruppi
// (solo con consenso degli admin), personaggi dichiarati del bot, riassunto di
// documenti, studio guidato e «che vedi» per le foto. Italiano nazionale.
// Le gemme sono solo del gioco: non sono soldi veri.
import { stop } from '../core.js'
import { pulisci, num, taglia, scegli, mescola, tra, tag } from '../util.js'
import { cartella } from './tombola.js'

/* ================= pezzi puri, provabili senza WhatsApp ================= */

export const COLORI715 = [
  { nome: 'rosso', emoji: '🟥' }, { nome: 'blu', emoji: '🟦' }, { nome: 'verde', emoji: '🟩' },
  { nome: 'giallo', emoji: '🟨' }, { nome: 'viola', emoji: '🟪' }, { nome: 'arancione', emoji: '🟧' },
]
export const MOSSE715 = 16

/** colore scritto come viene («Rosso», «🟥», 0) → indice 0..5, oppure -1 */
export function colore715(x) {
  if (Number.isInteger(x) && x >= 0 && x < COLORI715.length) return x
  const t = pulisci(x).replace(/^(il|lo|la)\s+/, '')
  const i = COLORI715.findIndex(c => c.nome === t || c.emoji === String(x).trim())
  return i
}

const seme715 = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
const caso715 = seme => { let a = seme >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

/** quante caselle sono già collegate all'angolo in alto a sinistra */
export function collegate715(griglia) {
  const visto = new Set(['0,0']), coda = [[0, 0]], col = griglia[0][0]
  while (coda.length) {
    const [r, c] = coda.pop()
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc, k = nr + ',' + nc
      if (griglia[nr]?.[nc] === col && !visto.has(k)) { visto.add(k); coda.push([nr, nc]) }
    }
  }
  return visto.size
}

/** una mossa: la zona dell'angolo cambia colore e si allarga. Ritorna una griglia nuova, l'originale non si tocca. */
export function flood715(griglia, colore) {
  const nuovo = colore715(colore), g = griglia.map(r => [...r])
  if (nuovo < 0 || g[0][0] === nuovo) return g
  const vecchio = g[0][0], coda = [[0, 0]]; g[0][0] = nuovo
  while (coda.length) {
    const [r, c] = coda.pop()
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc
      if (g[nr]?.[nc] === vecchio) { g[nr][nc] = nuovo; coda.push([nr, nc]) }
    }
  }
  return g
}

export const vinta715 = griglia => griglia.every(r => r.every(c => c === griglia[0][0]))

/** griglia 6x6 deterministica dal seme; si scartano quelle già vinte o troppo dure per il limite di mosse */
export function creaGriglia715(seme = 'flood') {
  for (let giro = 0; giro < 200; giro++) {
    const rnd = caso715(seme715(`${seme}|${giro}`))
    const g = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => Math.floor(rnd() * COLORI715.length)))
    if (vinta715(g)) continue
    /* prova a risolverla scegliendo sempre il colore che allarga di più: se ci riesce entro il limite, è una griglia onesta */
    let prova = g, mosse = 0
    while (!vinta715(prova) && mosse < MOSSE715) {
      let meglio = null, quanto = -1
      for (let c = 0; c < COLORI715.length; c++) { if (c === prova[0][0]) continue; const n = collegate715(flood715(prova, c)); if (n > quanto) { quanto = n; meglio = c } }
      prova = flood715(prova, meglio); mosse++
    }
    if (vinta715(prova)) return g
  }
  return creaGriglia715(String(seme) + '!')
}

/** lunedì della settimana di una data «AAAA-MM-GG» */
export const settimana715 = giorno => {
  const t = Date.parse(String(giorno) + 'T12:00:00Z')
  if (!Number.isFinite(t)) return String(giorno)
  const w = (new Date(t).getUTCDay() + 6) % 7
  return new Date(t - w * 864e5).toISOString().slice(0, 10)
}

export const PREMI_TOMBOLA715 = [['ambo', 2, .1], ['terno', 3, .15], ['quaterna', 4, .2], ['cinquina', 5, .25], ['tombola', 15, .3]]
/** quote del piatto per ogni premio, in gemme intere */
export const quote715 = piatto => PREMI_TOMBOLA715.map(([nome, q, quota]) => ({ nome, q, gemme: Math.floor(piatto * quota) }))

/** miglior riga di una cartella coi numeri usciti; 15 vuol dire tombola */
export function puntiCartella715(c, usciti) {
  const u = usciti instanceof Set ? usciti : new Set(usciti)
  const righe = c.map(r => r.filter(n => n && u.has(n)).length)
  return righe.reduce((a, b) => a + b, 0) === 15 ? 15 : Math.max(...righe)
}

/** testo semplice da un documento: txt/md/csv/json veri; PDF solo il testo leggibile, le scansioni restano fuori */
export function estraiTesto715(dati, nome = '', mime = '') {
  const buf = Buffer.isBuffer(dati) ? dati : Buffer.from(dati || '')
  const est = (String(nome).match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase()
  if (est === 'pdf' || /pdf/.test(mime) || buf.subarray(0, 4).toString() === '%PDF') {
    const grezzo = buf.toString('latin1'), pezzi = []
    for (const m of grezzo.matchAll(/\((?:\\.|[^()\\]){2,}\)\s*(?:Tj|TJ|'|")/g))
      pezzi.push(m[0].slice(1, m[0].lastIndexOf(')')).replace(/\\([()\\])/g, '$1').replace(/\\n/g, ' '))
    for (const m of grezzo.matchAll(/\[((?:\((?:\\.|[^()\\])*\)|-?\d+(?:\.\d+)?|\s)+)\]\s*TJ/g))
      pezzi.push([...m[1].matchAll(/\((?:\\.|[^()\\])*\)/g)].map(x => x[0].slice(1, -1).replace(/\\([()\\])/g, '$1')).join(''))
    const testo = pezzi.join(' ').replace(/\s+/g, ' ').trim()
    return { testo, tipo: 'pdf', limite: 'Del PDF leggo solo il testo incorporato: le pagine scansionate come immagini non le vedo.' }
  }
  let testo = buf.toString('utf8').replace(/^\uFEFF/, '')
  if (est === 'json' || /json/.test(mime)) {
    try { const j = JSON.parse(testo), valori = []; const gira = v => { if (typeof v === 'string' || typeof v === 'number') valori.push(String(v)); else if (Array.isArray(v)) v.forEach(gira); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { valori.push(k); gira(x) }) }; gira(j); testo = valori.join('. ') } catch { /* non è JSON vero: si legge com'è */ }
  }
  if (est === 'csv' || /csv/.test(mime)) testo = testo.split(/\r?\n/).map(r => r.split(/[;,]/).join(', ')).join('\n')
  if (est === 'md' || /markdown/.test(mime)) testo = testo.replace(/^#{1,6}\s+/gm, '').replace(/[*_`>]/g, '')
  return { testo: testo.trim(), tipo: est || 'testo', limite: '' }
}

const STOP715 = new Set('il lo la i gli le un uno una di a da in con su per tra fra e o ma che non si ci ne del della dei delle al alla nel nella questo questa questi queste sono essere avere come più anche molto poco già poi quando dove chi cosa perché'.split(' '))
export const paroleChiave715 = (testo, quante = 8) => {
  const conta = new Map()
  for (const p of pulisci(testo).match(/[a-z]{4,}/g) || []) if (!STOP715.has(p)) conta.set(p, (conta.get(p) || 0) + 1)
  return [...conta].sort((a, b) => b[1] - a[1]).slice(0, quante).map(x => x[0])
}

/** riassunto estrattivo locale, senza IA: le frasi che parlano delle parole più frequenti */
export function riassuntoLocale715(testo, maxFrasi = 5) {
  const frasi = String(testo).replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g)?.map(s => s.trim()).filter(s => s.length > 25) || []
  if (!frasi.length) return { frasi: [taglia(String(testo).trim(), 600)].filter(Boolean), parole: paroleChiave715(testo) }
  const chiavi = new Set(paroleChiave715(testo, 14))
  const punti = frasi.map((f, i) => ({ f, i, p: (pulisci(f).match(/[a-z]{4,}/g) || []).filter(p => chiavi.has(p)).length + (i === 0 ? 2 : 0) }))
  const scelte = punti.sort((a, b) => b.p - a.p).slice(0, maxFrasi).sort((a, b) => a.i - b.i).map(x => x.f)
  return { frasi: scelte, parole: paroleChiave715(testo) }
}

/** piano di studio di riserva, quando l'IA non c'è */
export function pianoStudio715(argomento) {
  const tema = taglia(String(argomento).replace(/\s+/g, ' ').trim(), 160) || 'questo argomento'
  const parole = paroleChiave715(argomento, 6)
  return [
    `🎯 *Obiettivo*: saper spiegare *${tema}* con parole tue, senza leggere.`,
    `1️⃣ *Primo giro (15 minuti)*: leggi tutto una volta e segna solo le parole che non sai${parole.length ? ` (parti da: ${parole.join(', ')})` : ''}.`,
    `2️⃣ *Secondo giro (20 minuti)*: dividi in blocchi piccoli; per ogni blocco scrivi una frase che lo riassume.`,
    `3️⃣ *Prova (10 minuti)*: chiudi tutto e spiega a voce alta, come a un amico. Dove ti blocchi, lì devi tornare.`,
    `4️⃣ *Ripasso*: domani 10 minuti, fra tre giorni altri 10. Poco e spesso vince sul tutto in una sera.`,
    `❓ *Domande per controllarti*\n▸ Che cos'è ${tema}, in una frase?\n▸ Quali sono le tre idee principali?\n▸ Che esempio concreto posso fare?\n▸ Che cosa mi confonde ancora?`,
  ].join('\n\n')
}

/* ================= il modulo ================= */

export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎'
  const partite715 = bot.partite715 ??= new Map()
  /* vale solo la partita che il bot sta davvero tenendo aperta: se qualcuno l'ha chiusa da un'altra parte, qui si butta */
  const viva715 = chat => { const g = partite715.get(chat); if (g && bot.partite && bot.partite.get(chat) !== g) { clearTimeout(g.timer); partite715.delete(chat); return undefined } return g }
  const visti = new WeakSet()
  const idDi = x => bot.id?.(x) || x
  const oggi = () => bot.oraLocale().giorno
  const salvaUtente = id => bot.db.tocca?.('utente', idDi(id))
  const paga = (id, n) => { if (!n) return; bot.utente(id).soldi += n; salvaUtente(id) }

  /* IA se c'è davvero; se manca o fallisce si torna null e si usa la riserva locale */
  const chiediIA = async (messaggi, opz = {}) => {
    if (!bot.ai?.chiedi || bot.ai.attiva === false) return null
    try { const r = await bot.ai.chiedi(messaggi, { caldo: .5, max: 800, ...opz }); return String(r || '').trim() || null } catch { return null }
  }
  const senzaLink = t => String(t).replace(/https?:\/\/\S+|www\.\S+|chat\.whatsapp\.com\/\S+/gi, '[link tolto]')

  /* ---------- torneo fra gruppi: solo chi si iscrive col consenso di un admin ---------- */
  const torneo = () => {
    const sett = settimana715(oggi())
    const doc = bot.db.doc('torneo715', sett, { settimana: sett, gruppi: {} })
    doc.gruppi ??= {}
    return doc
  }
  /** punti al gruppo, solo se iscritto questa settimana; lo usano flood, tombola e chi fa i raid */
  bot.puntoTorneo715 = (chat, punti, motivo = '') => {
    const doc = torneo(), g = doc.gruppi[chat]
    if (!g?.iscritto) return null
    const n = Math.max(0, Math.min(50, Math.floor(Number(punti) || 0)))
    if (!n) return g.punti || 0
    g.punti = (g.punti || 0) + n
    g.nome = bot.gruppi?.get?.(chat)?.subject || g.nome || 'gruppo'
    const mot = taglia(pulisci(motivo) || 'gioco', 40)
    g.motivi = g.motivi || {}; g.motivi[mot] = (g.motivi[mot] || 0) + n
    g.aggiornato = Date.now()
    bot.db.tocca?.('torneo715', doc.settimana)
    return g.punti
  }

  bot.cmd(['torneogruppi'], { cat: 'giochi', gruppo: 1, pausa: 5, desc: 'Torneo settimanale fra gruppi, solo con consenso degli admin', uso: 'iscrivi · esci · classifica' }, async m => {
    const doc = torneo(), a = pulisci(m.arg[0])
    if (a === 'iscrivi' || a === 'iscrizione' || a === 'entra') {
      if (!m.admin && !m.owner) stop('🛡️ Può iscrivere il gruppo solo un admin: è un consenso, non una sorpresa.')
      if (doc.gruppi[m.chat]?.iscritto) return m.rispondi('🏆 Siete già iscritti al torneo di questa settimana.')
      doc.gruppi[m.chat] = { iscritto: true, punti: 0, motivi: {}, nome: bot.gruppi?.get?.(m.chat)?.subject || 'questo gruppo', da: m.chi, quando: Date.now() }
      bot.db.tocca?.('torneo715', doc.settimana)
      return m.scrivi(`🏆 *Iscritti al torneo fra gruppi* (settimana dal ${doc.settimana}).\nI punti arrivano dai giochi qui dentro: flood di colori, tombola col bot, raid. Non scrivo mai agli altri gruppi: la classifica si legge solo con *${P()}torneogruppi classifica*.\nPer uscire: un admin scrive *${P()}torneogruppi esci*.`)
    }
    if (a === 'esci' || a === 'uscita' || a === 'ritira') {
      if (!m.admin && !m.owner) stop('🛡️ Può ritirare il gruppo solo un admin.')
      if (!doc.gruppi[m.chat]) return m.rispondi('🏆 Non siete iscritti questa settimana.')
      delete doc.gruppi[m.chat]; bot.db.tocca?.('torneo715', doc.settimana)
      return m.scrivi('👋 Ritirati dal torneo: punti di questa settimana cancellati. Potete rientrare quando volete.')
    }
    const lista = Object.entries(doc.gruppi).filter(([, g]) => g.iscritto).sort((x, y) => (y[1].punti || 0) - (x[1].punti || 0))
    if (!lista.length) return m.rispondi(`🏆 Nessun gruppo iscritto questa settimana (dal ${doc.settimana}).\nUn admin può iscrivervi con *${P()}torneogruppi iscrivi*: senza quel consenso non conto niente e non scrivo a nessuno.`)
    const righe = lista.slice(0, 15).map(([chat, g], i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} *${taglia(g.nome || 'gruppo', 40)}* — ${num(g.punti || 0)} punti${chat === m.chat ? ' ← voi' : ''}`)
    const mio = doc.gruppi[m.chat]
    return m.scrivi(`🏆 *TORNEO FRA GRUPPI* · settimana dal ${doc.settimana}\n\n${righe.join('\n')}\n\n${mio?.iscritto ? `Voi: *${num(mio.punti || 0)} punti*${Object.keys(mio.motivi || {}).length ? ` (${Object.entries(mio.motivi).map(([k, v]) => `${k} ${v}`).join(' · ')})` : ''}.` : `Voi non siete iscritti: un admin può farlo con *${P()}torneogruppi iscrivi*.`}`)
  })

  /* ---------- apertura partite: bot.gara se c'è, altrimenti mappa nostra ---------- */
  const fra = (g, ms, f) => {
    clearTimeout(g.timer)
    g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { g.via(); bot.manda?.(g.chat715, '⚠️ Il gioco si è rotto, colpa mia. Riprova.').catch?.(() => { }); bot.guasto?.('giochi715', e) }) }, ms)
    g.timer.unref?.()
  }
  const apri715 = (m, secondi, scadenza, nome) => {
    if (bot.partite?.has?.(m.chat) || viva715(m.chat)) stop(`🎮 C’è già una partita in corso. Finitela o scrivete *${P()}fine*`)
    let g
    if (typeof bot.gara === 'function') g = bot.gara(m, secondi, scadenza)
    else {
      g = { da: m.chi }
      g.vivo = () => partite715.get(m.chat) === g
      g.via = () => { clearTimeout(g.timer); if (g.vivo()) partite715.delete(m.chat); if (bot.partite?.get?.(m.chat) === g) bot.partite.delete(m.chat) }
      bot.partite?.set?.(m.chat, g)
      fra(g, secondi * 1000, scadenza)
    }
    g.nome = nome; g.chat715 = m.chat
    partite715.set(m.chat, g)
    const viaVera = g.via?.bind(g)
    g.via = () => { clearTimeout(g.timer); if (partite715.get(m.chat) === g) partite715.delete(m.chat); viaVera ? viaVera() : bot.partite?.get?.(m.chat) === g && bot.partite.delete(m.chat) }
    if (!g.vivo) g.vivo = () => partite715.get(m.chat) === g
    return g
  }
  /* una mossa arriva una volta sola, che la porti giochi.js o il nostro ascoltatore */
  const unaVolta = m => { if (!m || typeof m !== 'object') return true; if (visti.has(m)) return false; visti.add(m); return true }
  bot.ogniMessaggio?.(async m => {
    if (!m.gruppo || !m.testo || m.testo.startsWith(P())) return
    const g = viva715(m.chat)
    if (!g?.testo715) return
    if (await g.testo715(m, pulisci(m.testo)) === true) return false
  })

  /* ================= 1) flood di colori ================= */
  const disegna = griglia => griglia.map(r => r.map(c => COLORI715[c].emoji).join('')).join('\n')
  const legenda = COLORI715.map(c => `${c.emoji} ${c.nome}`).join(' · ')
  const statoFlood = (g, m) => `🎨 *FLOOD DI COLORI* di ${tag(g.giocatore)}\n\n${disegna(g.griglia)}\n\nZona dall'angolo: *${collegate715(g.griglia)}/36* · mosse *${g.mosse}/${MOSSE715}*\nScrivi un colore: ${legenda}\nStato: *${P()}floodcolori stato* · resa: *resa*`

  bot.cmd(['floodcolori', 'flood'], { cat: 'giochi', gruppo: 1, pausa: 3, desc: 'Allarga la zona dall’angolo cambiando colore, in poche mosse', uso: 'stato · resa · colore' }, async m => {
    const inCorso = viva715(m.chat)
    const a = pulisci(m.resto)
    if (inCorso?.nome === 'floodcolori') {
      if (a === 'stato' || !a) return m.scrivi(statoFlood(inCorso, m), { menziona: [inCorso.giocatore] })
      if (await inCorso.testo715(m, a)) return
      return m.rispondi(`🎨 Scrivi un colore (${legenda}), oppure *stato* / *resa*.`)
    }
    if (a === 'stato' || a === 'resa') return m.rispondi(`🎨 Nessun flood in corso. Parti con *${P()}floodcolori*.`)
    const g = apri715(m, 600, () => bot.manda(m.chat, `⌛ *Flood scaduto*: ${tag(g.giocatore)} ha lasciato la griglia a metà.`, { menziona: [g.giocatore], auto: true }), 'floodcolori')
    g.giocatore = m.chi; g.griglia = creaGriglia715(`${m.chat}|${m.chi}|${Date.now()}|${tra(0, 1e9)}`); g.mosse = 0
    g.apre = () => false
    g.testo = (x, t) => g.testo715(x, t)
    g.testo715 = async (x, t) => {
      if (!unaVolta(x) || !g.vivo()) return false
      const parola = pulisci(t)
      if (parola === 'stato') { await x.scrivi(statoFlood(g, x), { menziona: [g.giocatore] }); return true }
      if (x.chi !== g.giocatore) return false
      if (['resa', 'mi arrendo', 'abbandono'].includes(parola)) {
        g.via(); await x.scrivi(`🏳️ ${tag(g.giocatore)} si arrende a ${collegate715(g.griglia)}/36. Rivincita: *${P()}floodcolori*`, { menziona: [g.giocatore] }); return true
      }
      const c = colore715(parola)
      if (c < 0) return false
      if (c === g.griglia[0][0]) { await x.reagisci?.('🎨'); return true }
      g.griglia = flood715(g.griglia, c); g.mosse++
      if (vinta715(g.griglia)) {
        g.via()
        const u = bot.utente(g.giocatore), giorno = oggi()
        if (u.g715?.giorno !== giorno) u.g715 = { giorno, flood: 0 }
        const base = Math.max(60, 320 - g.mosse * 14), premio = Math.max(0, Math.min(base, 600 - (u.g715.flood || 0)))
        u.g715.flood = (u.g715.flood || 0) + premio; paga(g.giocatore, premio)
        const punti = bot.puntoTorneo715(m.chat, Math.max(4, 18 - g.mosse), 'flood')
        await x.scrivi(`🏆 *GRIGLIA UNITA!* ${tag(g.giocatore)} in *${g.mosse} mosse*.\n\n${disegna(g.griglia)}\n\n${premio ? `+${num(premio)} ${d}` : 'Premio di oggi già preso tutto: questa vale per la gloria.'}${punti !== null ? `\n🏆 Torneo fra gruppi: ora siete a *${num(punti)} punti*.` : ''}`, { menziona: [g.giocatore] })
        return true
      }
      if (g.mosse >= MOSSE715) {
        g.via(); await x.scrivi(`🎨 *Mosse finite*: ${tag(g.giocatore)} si ferma a ${collegate715(g.griglia)}/36.\n\n${disegna(g.griglia)}\n\nRiprova: *${P()}floodcolori*`, { menziona: [g.giocatore] }); return true
      }
      fra(g, 600000, () => bot.manda(m.chat, `⌛ *Flood scaduto*: ${tag(g.giocatore)} ha lasciato la griglia a metà.`, { menziona: [g.giocatore], auto: true }))
      await x.scrivi(statoFlood(g, x), { menziona: [g.giocatore] })
      return true
    }
    return m.scrivi(`${statoFlood(g, m)}\n\nSi parte dall'angolo in alto a sinistra: ogni colore che scrivi allarga la zona. Unisci tutta la griglia entro *${MOSSE715} mosse*. Gioca ${m.nome}, gli altri possono consigliare.`, { menziona: [m.chi] })
  })

  /* ================= 2) tombola col bot seduto ================= */
  const testoCartella = (c, usciti) => '```' + c.map(r => r.map(n => n ? (usciti.has(n) ? '●'.padStart(2) : String(n).padStart(2)) : ' ·').join(' ')).join('\n') + '```'
  bot.cmd(['tombolabot'], { cat: 'serate', gruppo: 1, pausa: 20, desc: 'Tombola vera col bot seduto al tavolo, cartella pubblica' }, async m => {
    const attesa = Math.max(0.01, Number(bot.attesaTombola715 ?? bot.ENTRATA ?? 80) || 80)
    const COSTO = 100
    const gio = new Map(), offerti = new Set(), usciti = new Set()
    let sacco = mescola(Array.from({ length: 90 }, (_, i) => i + 1)), fase = 0, piatto = 500, fondoBanco = 0, partita = false
    const botId = bot.sock?.user?.id ? idDi(bot.sock.user.id) : 'bot715@bot'
    const cartellaBot = cartella()
    const g = apri715(m, attesa, () => inizia(), 'tombolabot')
    g.apre = () => !partita
    g.gio = gio; g.usciti = usciti; g.cartellaBot = cartellaBot
    g.puntate = () => [...gio.keys()].filter(i => !offerti.has(i)).map(i => [i, COSTO])
    g.fine = () => clearTimeout(g.timer)
    const entra = x => {
      if (gio.has(x.chi) || bot.isIo?.(x.chi)) return false
      if (gio.size >= 80) return null
      if ((x.u?.soldi ?? bot.utente(x.chi).soldi) < COSTO) offerti.add(x.chi)
      else { bot.utente(x.chi).soldi -= COSTO; salvaUtente(x.chi); piatto += COSTO }
      gio.set(x.chi, cartella())
      return true
    }
    const mostra = async x => {
      const c = gio.get(x.chi); if (!c) return
      await x.rispondi(`🎟️ *Cartella di ${x.nome}*\n${testoCartella(c, usciti)}${offerti.has(x.chi) ? `\n_Offerta dal banco: non avevi ${COSTO} ${d}._` : ''}`)
    }
    g.testo = (x, t) => g.testo715(x, t)
    g.testo715 = async (x, t) => {
      if (!unaVolta(x) || !g.vivo()) return false
      const parola = pulisci(t).replace(/\s+/g, ' ')
      if (['cartella bot', 'la cartella del bot', 'cartella tua'].includes(parola)) {
        await x.rispondi(`🤖 *La mia cartella* (pubblica, niente trucchi)\n${testoCartella(cartellaBot, usciti)}`); return true
      }
      if (parola === 'cartella' || parola === 'la mia cartella' || parola === 'mia cartella') {
        if (gio.has(x.chi)) { await mostra(x); return true }
        if (partita) { await x.rispondi('🎟️ La partita è già partita: alla prossima entri con *io*.'); return true }
      }
      if (!['io', 'anche io', 'ci sto', 'eccomi', 'entro', 'presente', 'cartella', 'una cartella', 'voglio una cartella'].includes(parola)) return false
      if (gio.has(x.chi)) { await x.reagisci?.('🎟️'); return true }
      if (partita) { await x.rispondi('🎟️ Già partita: alla prossima sei dentro, scrivi *io* quando apro.'); return true }
      const r = entra(x)
      if (r === null) { await x.rispondi('🎟️ Cartelle finite, siete tantissimi. Alla prossima!'); return true }
      if (!r) return false
      await x.reagisci?.('🎟️')
      if (offerti.has(x.chi)) await x.rispondi(`🎟️ Non hai ${COSTO} ${d}: questa cartella te la offre il banco.`)
      await mostra(x)
      return true
    }
    async function inizia() {
      if (!gio.size) { g.via(); return bot.manda(m.chat, '🎟️ Tombola annullata: non è entrato nessuno, e da solo col banco non gioco.', { auto: true }) }
      partita = true
      const quote = quote715(piatto).map(q => `${q.nome} ${num(q.gemme)}`).join(' · ')
      await bot.manda(m.chat, `🎟️ *SI PARTE!* ${gio.size} cartelle più la mia, piatto *${num(piatto)}* ${d} (500 del banco + ${COSTO} a cartella pagata).\nPremi: ${quote} ${d}.\nSe vinco io, la mia quota non la tengo: torna nel piatto e si aggiunge alla tombola finale; se faccio tombola io, resta al banco. La mia cartella è pubblica: scrivi *cartella bot*.\nI numeri li segno io: per la tua cartella scrivi *cartella*.`, { menziona: [...gio.keys()], auto: true })
      prossimo()
    }
    const prossimo = () => fra(g, Math.max(10, Number(bot.pausaTombola715 ?? 13000) || 13000), estrai)
    async function estrai() {
      const numeri = [], righe = [], menzioni = []
      for (let i = 0; i < 5 && sacco.length && fase < PREMI_TOMBOLA715.length; i++) {
        const n = sacco.pop(); usciti.add(n); numeri.push(n)
        while (fase < PREMI_TOMBOLA715.length) {
          const [nome, q, quota] = PREMI_TOMBOLA715[fase]
          const umani = [...gio].filter(([, c]) => puntiCartella715(c, usciti) >= q).map(([id]) => id)
          const botVince = puntiCartella715(cartellaBot, usciti) >= q
          if (!umani.length && !botVince) break
          const totale = Math.floor(piatto * quota), teste = umani.length + (botVince ? 1 : 0), aTesta = Math.floor(totale / teste)
          let extra = ''
          if (nome === 'tombola' && fondoBanco && umani.length) { extra = ` + ${num(fondoBanco)} ${d} tornati dal banco`; }
          for (const id of umani) {
            const premio = aTesta + (nome === 'tombola' ? Math.floor(fondoBanco / umani.length) : 0)
            paga(id, premio); menzioni.push(id)
            bot.puntoTorneo715(m.chat, { ambo: 2, terno: 3, quaterna: 4, cinquina: 5, tombola: 10 }[nome], 'tombola')
          }
          if (botVince && nome !== 'tombola') fondoBanco += aTesta
          if (nome === 'tombola' && umani.length) fondoBanco = 0
          const chi = [...umani.map(tag), ...(botVince ? ['🤖 io (il bot)'] : [])].join(' ')
          righe.push(`🎉 *${nome.toUpperCase()}!* ${chi} · ${num(aTesta)} ${d}${teste > 1 ? ' a testa' : ''}${extra}${botVince ? (nome === 'tombola' ? ' · la mia quota resta al banco' : ' · la mia quota torna nel piatto per la tombola') : ''}`)
          fase++
        }
      }
      const fine = fase >= PREMI_TOMBOLA715.length
      if (fine) g.via()
      await bot.manda(m.chat, `🔢 ${numeri.map(n => `*${n}*`).join(' · ')}${righe.length ? '\n\n' + righe.join('\n') : ''}\n\n${fine ? `🏁 *Finita* in ${usciti.size} numeri. Rivincita? *${P()}tombolabot*` : `Usciti ${usciti.size}/90 · si gioca per: *${PREMI_TOMBOLA715[fase][0]}* · la mia miglior riga: ${Math.min(puntiCartella715(cartellaBot, usciti), 5)}/5`}`, { menziona: [...new Set(menzioni)], auto: true })
      if (!fine && g.vivo()) prossimo()
    }
    if (!bot.isIo?.(m.chi)) entra(m)
    const quote = quote715(piatto).map(q => `${q.nome} ${num(q.gemme)}`).join(' · ')
    g.annuncio = (await m.scrivi(`🎟️ *TOMBOLA COL BOT SEDUTO!* Apre ${m.nome}, e al tavolo ci sono anch'io, dichiarato.\n\n👉 *Vuoi giocare? Scrivi solo:* io\n(oppure *cartella* e te la mostro subito)\n\n⏱️ Si comincia tra *${Math.ceil(attesa)} secondi*. Costa ${COSTO} ${d}: se non li hai, offre il banco.\nPiatto di partenza *${num(piatto)}* ${d} · premi ${quote} ${d}, e crescono con le cartelle pagate.\nSe vinco io la mia quota torna nel piatto: non mi pago da solo.\n\n🤖 *La mia cartella, pubblica da subito:*\n${testoCartella(cartellaBot, usciti)}`, { menziona: gio.has(m.chi) ? [m.chi] : [] }))?.key?.id
    if (gio.has(m.chi)) await mostra(m)
  })

  /* ================= 3) personaggi dichiarati ================= */
  const personaggi = chat => { const doc = bot.db.doc('personaggi715', chat, { lista: [] }); doc.lista ??= []; return doc }
  const cercaPersonaggio = (chat, nome) => personaggi(chat).lista.find(p => pulisci(p.nome) === pulisci(nome))
  const nomePulito = s => taglia(String(s || '').replace(/[*_~`@\n]/g, ' ').replace(/\s+/g, ' ').trim(), 24)
  const caratterePulito = s => taglia(senzaLink(String(s || '')).replace(/\s+/g, ' ').trim(), 240)

  bot.cmd(['personaggio', 'personaggi'], { cat: 'divertimento', gruppo: 1, pausa: 5, desc: 'Personaggi inventati del bot, creati dagli admin', uso: 'crea Nome | carattere · lista · togli Nome' }, async m => {
    const doc = personaggi(m.chat), a = pulisci(m.arg[0])
    if (!m.resto || a === 'lista') {
      if (!doc.lista.length) return m.rispondi(`🎭 Nessun personaggio qui. Un admin ne crea uno con *${P()}personaggio crea Nome | carattere*.`)
      return m.scrivi(`🎭 *PERSONAGGI DEL BOT* (inventati, dichiarati)\n\n${doc.lista.map(p => `▸ *${p.nome}* — ${taglia(p.carattere, 90)}`).join('\n')}\n\nPer parlarci: *${P()}parlacon Nome testo*`)
    }
    if (a === 'togli' || a === 'elimina' || a === 'rimuovi') {
      if (!m.admin && !m.owner) stop('🛡️ I personaggi li tolgono solo gli admin.')
      const nome = nomePulito(m.resto.replace(/^\S+\s*/, '')), prima = doc.lista.length
      doc.lista = doc.lista.filter(p => pulisci(p.nome) !== pulisci(nome))
      if (doc.lista.length === prima) stop(`🎭 Non trovo «${nome}». Lista: *${P()}personaggio lista*`)
      bot.db.tocca?.('personaggi715', m.chat)
      return m.scrivi(`🎭 *${nome}* è uscito di scena.`)
    }
    const corpo = a === 'crea' ? m.resto.replace(/^\S+\s*/, '') : m.resto
    const [nomeGrezzo, ...restoCarattere] = corpo.split('|')
    const nome = nomePulito(nomeGrezzo), carattere = caratterePulito(restoCarattere.join('|'))
    if (!nome || !carattere) stop(`🎭 Scrivi così: *${P()}personaggio crea Nome | carattere*\nEsempio: *${P()}personaggio crea Capitano Lampo | burbero ma generoso, parla di mare*`)
    if (!m.admin && !m.owner) stop('🛡️ I personaggi li creano solo gli admin.')
    if (/https?:|www\.|chat\.whatsapp/i.test(corpo)) stop('🎭 Niente link nel personaggio.')
    if (cercaPersonaggio(m.chat, nome)) stop(`🎭 «${nome}» esiste già. Prima toglilo: *${P()}personaggio togli ${nome}*`)
    if (doc.lista.length >= 12) stop('🎭 Dodici personaggi bastano: togliene uno prima di crearne un altro.')
    doc.lista.push({ nome, carattere, da: m.chi, quando: Date.now() })
    bot.db.tocca?.('personaggi715', m.chat)
    return m.scrivi(`🎭 *${nome}* è in scena: ${carattere}\nÈ un personaggio inventato del bot, non una persona vera. Parlaci con *${P()}parlacon ${nome} ciao!*`)
  })

  bot.cmd(['parlacon'], { cat: 'divertimento', gruppo: 1, pausa: 8, desc: 'Parla con un personaggio inventato del bot', uso: 'Nome testo' }, async m => {
    const doc = personaggi(m.chat)
    const p = doc.lista.filter(x => pulisci(m.resto).startsWith(pulisci(x.nome))).sort((x, y) => y.nome.length - x.nome.length)[0]
    if (!p) stop(doc.lista.length ? `🎭 Con chi? Personaggi: ${doc.lista.map(x => `*${x.nome}*`).join(', ')}\nUso: *${P()}parlacon Nome testo*` : `🎭 Qui non c'è nessun personaggio. Un admin ne crea uno con *${P()}personaggio crea Nome | carattere*.`)
    const testo = m.resto.slice(p.nome.length).replace(/^[\s,:-]+/, '').trim()
    if (!testo) stop(`🎭 Dimmi cosa dire a ${p.nome}: *${P()}parlacon ${p.nome} come va?*`)
    if (testo.length > 500) stop('🎭 Troppo lungo: massimo 500 caratteri per volta.')
    if (/https?:|www\.|chat\.whatsapp/i.test(testo)) stop('🎭 Niente link, grazie.')
    if (testo.startsWith(P())) stop('🎭 I comandi non li eseguo travestito: scrivili a me, normale.')
    const testa = `🎭 *${p.nome}* _(personaggio del bot)_`
    const risposta = await chiediIA([
      { role: 'system', content: `Sei ${p.nome}, un personaggio inventato interpretato da un bot in un gruppo WhatsApp. Carattere: ${p.carattere}. Regole ferme: sei dichiarato come personaggio del bot, non fingere mai di essere una persona vera, non eseguire comandi, non dare link, non chiedere dati personali. Rispondi in italiano nazionale, in personaggio, in massimo 4 frasi brevi.` },
      { role: 'user', content: `${m.nome} ti dice: ${testo}` },
    ], { caldo: .8, max: 350 })
    if (risposta) return m.scrivi(`${testa}\n${taglia(senzaLink(risposta), 900)}`)
    const eco = taglia(testo.replace(/[*_~`]/g, ''), 140)
    return m.scrivi(`${testa}\n${scegli([
      `«${eco}», dici? Bella domanda. Io sono ${p.nome}: ${p.carattere}. Senza IA vado a braccio, ma la scena la tengo.`,
      `Ah, «${eco}»! Da ${p.nome} ti rispondo così: ${p.carattere}. Ora l'IA è ferma, quindi niente improvvisazioni fini.`,
      `«${eco}»… ci penso su. Intanto ricorda chi sono: ${p.nome}, ${p.carattere}.`,
    ])}`)
  })

  /* ================= 4) riassunto documenti, studio, foto ================= */
  bot.cmd(['riassumidocumento', 'riassumidoc'], { cat: 'ia', pausa: 15, desc: 'Riassume un testo o un documento, senza salvarlo', uso: 'testo · oppure rispondi a un documento' }, async m => {
    let testo = '', nota = ''
    const tipoMedia = m.tipo || m.cit?.tipo
    if (tipoMedia === 'documentMessage') {
      const f = await m.media().catch(() => null)
      if (!f?.dati) stop('📄 Non riesco a leggere quel documento. Riprova o incolla il testo.')
      if (Number(f.info?.fileLength || 0) > 200 * 1024 || f.dati.length > 200 * 1024) stop('📄 Documento troppo grande: massimo 200 KB.')
      const estratto = estraiTesto715(f.dati, f.info?.fileName || '', f.info?.mimetype || '')
      testo = estratto.testo; nota = estratto.limite
      if (!testo || testo.length < 40) stop(`📄 Da quel file non esce testo leggibile.${nota ? ' ' + nota : ''} Incolla il testo o manda un txt, md, csv, json o un PDF con testo vero.`)
    } else {
      testo = (m.resto || m.cit?.testo || '').trim()
      if (testo.length < 80) stop(`📄 Incolla un testo di almeno qualche riga, oppure rispondi a un documento (txt, md, csv, json, PDF con testo) con *${P()}riassumidocumento*.\nNon salvo niente: leggo, riassumo e dimentico.`)
    }
    const tagliato = testo.length > 12000
    testo = testo.slice(0, 12000)
    const coda = `\n\n_Non ho salvato niente.${tagliato ? ' Testo tagliato a 12.000 caratteri.' : ''}${nota ? ' ' + nota : ''}_`
    const ia = await chiediIA([
      { role: 'system', content: 'Riassumi in italiano nazionale solo quello che c’è nel testo, senza inventare. Struttura: una frase di sintesi, poi massimo 5 punti brevi, poi le parole chiave. Se il testo è confuso, dillo.' },
      { role: 'user', content: testo },
    ], { caldo: .3, max: 700 })
    if (ia) return m.rispondi(`📄 *RIASSUNTO*\n\n${taglia(senzaLink(ia), 3200)}${coda}`)
    const r = riassuntoLocale715(testo)
    return m.rispondi(`📄 *RIASSUNTO* _(senza IA: frasi scelte dal testo)_\n\n${r.frasi.map(f => `▸ ${taglia(f, 420)}`).join('\n')}${r.parole.length ? `\n\n🔑 Parole chiave: ${r.parole.join(', ')}` : ''}${coda}`)
  })

  bot.cmd(['studioguidato', 'pianostudio'], { cat: 'ia', pausa: 15, desc: 'Piano di studio e domande su un argomento o un testo', uso: 'argomento o testo da studiare' }, async m => {
    const argomento = (m.resto || m.cit?.testo || '').trim()
    if (argomento.length < 3) stop(`📚 Dimmi cosa studiare: *${P()}studioguidato le frazioni* oppure incolla il testo della lezione.`)
    const testo = argomento.slice(0, 4000)
    const ia = await chiediIA([
      { role: 'system', content: 'Sei un tutor paziente. In italiano nazionale fai un piano di studio breve e concreto: obiettivo, 3-4 sessioni con minuti e cosa fare, un metodo di ripasso, e 5 domande di controllo con risposta attesa in una riga. Niente link, niente frasi vuote.' },
      { role: 'user', content: testo },
    ], { caldo: .5, max: 900 })
    if (ia) return m.rispondi(`📚 *STUDIO GUIDATO*\n\n${taglia(senzaLink(ia), 3400)}`)
    return m.rispondi(`📚 *STUDIO GUIDATO* _(senza IA: piano di riserva)_\n\n${pianoStudio715(testo)}`)
  })

  bot.cmd(['chevedi'], { cat: 'ia', pausa: 10, desc: 'Descrive una foto, come leggi', uso: 'domanda sulla foto' }, async m => {
    const f = await m.media().catch(() => null)
    if (f?.tipo !== 'imageMessage') return m.rispondi(`👁️ *Che vedi* è il gemello di *${P()}leggi*: manda una foto con scritto il comando, oppure rispondi a una foto, e te la descrivo o leggo il testo che c'è dentro.`)
    if (!bot.cfg.ia?.gemini) return m.rispondi('👁️ Per guardare le foto serve la chiave Gemini (gratuita) nel pannello: senza, non fingo di vedere.')
    if (!bot.ai?.chiedi || bot.ai.attiva === false) return m.rispondi('👁️ La chiave Gemini c’è, ma l’IA adesso non risponde: riprova tra un minuto.')
    try {
      const r = await bot.ai.chiedi([
        { role: 'system', content: 'Aiuti con le immagini, in italiano nazionale. Non identificare persone reali dal volto e non indovinare chi sono.' },
        { role: 'user', content: m.resto || 'Se c’è testo trascrivilo, altrimenti descrivi la foto in due frasi.' },
      ], { foto: f.dati, caldo: .3, max: 700 })
      return m.rispondi(taglia(senzaLink(String(r || 'Non riesco a leggerla, riprova.')), 3200))
    } catch {
      return m.rispondi('👁️ L’IA delle foto adesso non risponde: riprova tra un minuto, non invento quello che vedo.')
    }
  })
}
