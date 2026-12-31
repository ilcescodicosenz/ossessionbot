// Ossession Bot 7.15.0 — autore: Cesco.
// Economia di gruppo in italiano nazionale: raid contro un boss, proprietà,
// collezione di carte italiane e mercato tra persone con deposito a garanzia.
// Le gemme sono solo del gioco: non sono soldi veri e non si comprano.
// La collezione qui è nuova e separata dall'album già esistente: sta in
// u.collezione715 e non tocca le altre carte. I clan sono quelli esistenti
// (u.clan è la chiave, il clan si legge da bot.db.leggi('clan', chiave)).
import { stop } from '../core.js'
import { pulisci, num, taglia, scegli, tra, tag } from '../util.js'

/* ================= pezzi puri, provabili senza WhatsApp ================= */

/** seme deterministico da una stringa o un numero: stessa entrata, stesso numero */
export const seme715 = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0 }
/** un seme qualsiasi diventa una frazione tra 0 e 1 (un numero già tra 0 e 1 resta com'è) */
const frazione715 = s => (typeof s === 'number' && s >= 0 && s < 1) ? s : (seme715(s ?? Math.random()) % 100000) / 100000

/* ---------- raid boss ---------- */
export const RAID715 = Object.freeze({
  hpBase: 1200, hpPerPersona: 700, premioBase: 800, premioPerPersona: 350, premioMax: 4000,
  tettoGiorno: 1500, attesaMs: 20000, durataMs: 10 * 6e4, maxPartecipanti: 20, dannoMin: 60, dannoMax: 140,
})
export const BOSS715 = Object.freeze([
  { nome: 'Orco del Lungomare', emoji: '👹' }, { nome: 'Drago delle Nebbie', emoji: '🐲' },
  { nome: 'Gigante del Passo', emoji: '🧌' }, { nome: 'Strega del Faro Spento', emoji: '🧙' },
  { nome: 'Cinghiale Corazzato', emoji: '🐗' }, { nome: 'Re dei Gabbiani', emoji: '🪿' },
].map(Object.freeze))
/** vita del boss: cresce con chi entra, così in tanti non finisce in due colpi */
export const hpRaid715 = n => RAID715.hpBase + RAID715.hpPerPersona * (Math.max(1, Math.min(RAID715.maxPartecipanti, Math.floor(n) || 1)) - 1)
/** montepremi creato dal bot: da soli niente, in due si comincia a fare sul serio */
export const premioRaid715 = n => n < 2 ? 0 : Math.min(RAID715.premioMax, RAID715.premioBase + RAID715.premioPerPersona * (Math.floor(n) - 2))
/** danno di un colpo: base più una parte a caso. Con un seme è sempre lo stesso, per le prove */
export const dannoRaid715 = seme => RAID715.dannoMin + Math.floor(frazione715(seme) * (RAID715.dannoMax - RAID715.dannoMin + 1))
/**
 * Divide il montepremi in proporzione al danno. `danni` è una mappa id->danno
 * oppure una lista di {id, danno}. Regole anti-farm: un solo partecipante, o
 * nessuno che ha colpito, niente premio; se ha colpito una persona sola (anche
 * con altri entrati a guardare) va al massimo metà montepremi. La somma delle
 * quote è il montepremi (o la metà nel caso qui sopra), mai di più.
 */
export const dividiPremi715 = (danni, totale) => {
  const l = (Array.isArray(danni) ? danni : Object.entries(danni || {}).map(([id, danno]) => ({ id, danno })))
    .map(x => ({ id: x.id, danno: Math.max(0, Math.floor(x.danno) || 0) }))
  const colpitori = l.filter(x => x.danno > 0), somma = colpitori.reduce((a, x) => a + x.danno, 0)
  if (l.length < 2 || !colpitori.length || !(totale > 0)) return l.map(x => ({ id: x.id, danno: x.danno, premio: 0 }))
  const monte = colpitori.length === 1 ? Math.floor(totale / 2) : Math.floor(totale)
  const quote = l.map(x => { const esatta = monte * x.danno / somma; return { id: x.id, danno: x.danno, premio: Math.floor(esatta), resto: esatta - Math.floor(esatta) } })
  let avanza = monte - quote.reduce((a, x) => a + x.premio, 0)
  for (const q of [...quote].sort((a, b) => b.resto - a.resto || b.danno - a.danno)) { if (avanza <= 0) break; if (q.danno > 0) { q.premio++; avanza-- } }
  return quote.map(({ resto, ...x }) => x)
}

/* ---------- proprietà ---------- */
/* prezzi alti di proposito: sono traguardi, non compere da tutti i giorni.
   affitto = prezzo giornaliero consigliato, manutenzione = costo settimanale */
export const PROPRIETA715 = Object.freeze([
  { id: 'bicicletta', nome: '🚲 Bicicletta da città', tipo: 'oggetto', prezzo: 8000, affitto: 60, manutenzione: 40 },
  { id: 'pianoforte', nome: '🎹 Pianoforte a coda', tipo: 'oggetto', prezzo: 25000, affitto: 180, manutenzione: 120 },
  { id: 'barca', nome: '⛵ Barca a vela', tipo: 'oggetto', prezzo: 45000, affitto: 320, manutenzione: 260 },
  { id: 'officina', nome: '🔧 Officina attrezzata', tipo: 'oggetto', prezzo: 70000, affitto: 480, manutenzione: 350 },
  { id: 'utilitaria', nome: '🚗 Utilitaria', tipo: 'auto', prezzo: 60000, affitto: 350, manutenzione: 300 },
  { id: 'familiare', nome: '🚙 Auto familiare', tipo: 'auto', prezzo: 95000, affitto: 520, manutenzione: 450 },
  { id: 'epoca', nome: '🏎️ Auto d’epoca', tipo: 'auto', prezzo: 180000, affitto: 900, manutenzione: 800 },
  { id: 'sportiva', nome: '🏁 Auto sportiva', tipo: 'auto', prezzo: 220000, affitto: 1100, manutenzione: 1000 },
  { id: 'monolocale', nome: '🏠 Monolocale', tipo: 'casa', prezzo: 180000, affitto: 900, manutenzione: 700 },
  { id: 'bilocale', nome: '🏡 Bilocale con balcone', tipo: 'casa', prezzo: 320000, affitto: 1500, manutenzione: 1100 },
  { id: 'cascina', nome: '🌾 Cascina con orto', tipo: 'casa', prezzo: 450000, affitto: 2000, manutenzione: 1600 },
  { id: 'villa', nome: '🏖️ Villa sul mare', tipo: 'casa', prezzo: 850000, affitto: 3800, manutenzione: 2800 },
].map(Object.freeze))
export const MAX_PROPRIETA715 = 6
/** rivendita al bot: il 70% del prezzo di catalogo, il resto è il costo del giro */
export const valoreVendita715 = prezzo => Math.floor((prezzo || 0) * 0.7)
/** l'affitto giornaliero si fissa tra 10 gemme e il doppio del consigliato */
export const prezzoAffittoValido715 = (bene, prezzo) => Number.isInteger(prezzo) && prezzo >= 10 && prezzo <= (bene?.affitto || 0) * 2
/** cerca nel catalogo per id o per pezzo di nome; torna anche le alternative se è ambiguo */
export const proprietaCatalogo715 = cerca => {
  const q = pulisci(cerca).replace(/\s+/g, '-')
  if (!q) return { bene: null, alternative: [] }
  const esatta = PROPRIETA715.find(x => x.id === q)
  if (esatta) return { bene: esatta, alternative: [] }
  const l = PROPRIETA715.filter(x => x.id.startsWith(q) || pulisci(x.nome).includes(pulisci(cerca)))
  return l.length === 1 ? { bene: l[0], alternative: [] } : { bene: null, alternative: l }
}

/* ---------- collezione Italia ---------- */
export const RARITA715 = Object.freeze({
  comune: Object.freeze({ nome: 'Comune', emoji: '⚪', peso: 60, valore: 15 }),
  rara: Object.freeze({ nome: 'Rara', emoji: '🔵', peso: 25, valore: 40 }),
  epica: Object.freeze({ nome: 'Epica', emoji: '🟣', peso: 11, valore: 120 }),
  leggendaria: Object.freeze({ nome: 'Leggendaria', emoji: '🟡', peso: 4, valore: 300 }),
})
const carta = (id, nome, tipo, rarita, emoji, nota) => Object.freeze({ id, nome, tipo, rarita, emoji, nota, valore: RARITA715[rarita].valore })
export const CARTE_ITALIA715 = Object.freeze([
  carta('roma', 'Roma', 'città', 'comune', '🏛️', 'La capitale, tra cupole e sampietrini.'),
  carta('napoli', 'Napoli', 'città', 'comune', '🌋', 'Il golfo, il Vesuvio e le pizze vere.'),
  carta('torino', 'Torino', 'città', 'comune', '🏔️', 'Portici lunghissimi e le Alpi in fondo.'),
  carta('venezia', 'Venezia', 'città', 'rara', '🚣', 'Calli, canali e niente automobili.'),
  carta('firenze', 'Firenze', 'città', 'rara', '🌉', 'Il Duomo e il Ponte Vecchio sull’Arno.'),
  carta('palermo', 'Palermo', 'città', 'epica', '🍋', 'Mercati colorati e mare a due passi.'),
  carta('volpe', 'Volpe rossa', 'animali', 'comune', '🦊', 'Furba di nome e di fatto, gira di notte.'),
  carta('cinghiale', 'Cinghiale', 'animali', 'comune', '🐗', 'Testardo, forte e sempre affamato.'),
  carta('orso', 'Orso bruno', 'animali', 'comune', '🐻', 'Grande e tranquillo, finché lo lasci in pace.'),
  carta('tartaruga', 'Tartaruga marina', 'animali', 'rara', '🐢', 'Torna sempre sulla spiaggia dove è nata.'),
  carta('aquila', 'Aquila reale', 'animali', 'rara', '🦅', 'Vede una preda da chilometri di distanza.'),
  carta('lupo', 'Lupo appenninico', 'animali', 'epica', '🐺', 'Il signore dei boschi dell’Appennino.'),
  carta('pizzaiolo', 'Pizzaiolo', 'mestieri', 'comune', '🍕', 'Impasto, forno a legna e mano sicura.'),
  carta('pescatore', 'Pescatore', 'mestieri', 'comune', '🎣', 'Si alza prima del sole, conosce il mare.'),
  carta('pastore', 'Pastore', 'mestieri', 'comune', '🐑', 'Gregge, cane fedele e montagne.'),
  carta('gondoliere', 'Gondoliere', 'mestieri', 'rara', '🛶', 'Rema in piedi tra i canali di Venezia.'),
  carta('liutaio', 'Liutaio', 'mestieri', 'rara', '🎻', 'Costruisce violini a mano, uno alla volta.'),
  carta('vetraio', 'Mastro vetraio', 'mestieri', 'epica', '🔮', 'Soffia il vetro incandescente come una bolla.'),
  carta('lupoluna', 'Lupo della Luna Piena', 'leggende', 'comune', '🌕', 'Ulula solo quando la luna è tutta intera.'),
  carta('gigante', 'Gigante delle Dolomiti', 'leggende', 'rara', '⛰️', 'Dicono che le cime siano le sue spalle.'),
  carta('sirena', 'Sirena del Tirreno', 'leggende', 'epica', '🧜', 'Canta ai marinai nelle notti senza vento.'),
  carta('befana', 'Befana', 'leggende', 'leggendaria', '🧹', 'La notte dell’Epifania porta dolci e carbone.'),
  carta('fatamorgana', 'Fata Morgana', 'leggende', 'leggendaria', '✨', 'Fa vedere città sospese sopra il mare.'),
  carta('guardiano', 'Guardiano del Vesuvio', 'leggende', 'leggendaria', '🔥', 'Veglia sul vulcano e tiene lontani i guai.'),
])
export const COLLEZIONE715 = Object.freeze({ cartePerPacchetto: 3, prezzoPacchetto: 400, maxPacchettiGiorno: 11, premioCompletamento: 5000, attesaScambioMs: 10 * 6e4 })
/** pesca una carta: prima la rarità (pesata), poi la carta tra quelle di quella rarità */
export const pescaCollezione715 = seme => {
  const f = frazione715(seme), totale = Object.values(RARITA715).reduce((a, r) => a + r.peso, 0)
  let soglia = f * totale, rarita = 'comune'
  for (const [k, r] of Object.entries(RARITA715)) { if (soglia < r.peso) { rarita = k; break } soglia -= r.peso }
  const l = CARTE_ITALIA715.filter(c => c.rarita === rarita)
  return l[Math.floor(frazione715(seme === undefined ? undefined : String(seme) + '|carta') * l.length) % l.length]
}
/** cerca una carta per id o pezzo di nome; torna anche le alternative se è ambiguo */
export const cartaItalia715 = cerca => {
  const q = pulisci(cerca).replace(/\s+/g, '')
  if (!q) return { carta: null, alternative: [] }
  const esatta = CARTE_ITALIA715.find(c => c.id === q || pulisci(c.nome).replace(/\s+/g, '') === q)
  if (esatta) return { carta: esatta, alternative: [] }
  const l = CARTE_ITALIA715.filter(c => c.id.startsWith(q) || pulisci(c.nome).includes(pulisci(cerca)))
  return l.length === 1 ? { carta: l[0], alternative: [] } : { carta: null, alternative: l }
}

/* ---------- mercato ---------- */
export const MERCATO715 = Object.freeze({
  tassa: 0.05, confermaSopra: 5000, maxAnnunci: 5, maxOfferte: 10, durataAnnuncioMs: 7 * 864e5,
  attesaConfermaMs: 2 * 6e4, storicoMax: 30, prezzoMinCarta: 50, prezzoMinProprieta: 100,
})
/** tassa del mercato: il 5% sparisce dal gioco, così i giri infiniti non convengono */
export const tassaMercato715 = prezzo => Math.floor((prezzo || 0) * MERCATO715.tassa)

export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎'
  const oggi = () => bot.oraLocale().giorno
  const toccaUtente = id => bot.db.tocca('utente', id)
  /** la scheda di chi scrive è m.u; quella degli altri si prende dal bot */
  const U = (m, id) => { const u = (m && id === m.chi) ? m.u : bot.utente(id); if (!Number.isFinite(u.soldi)) u.soldi = 0; return u }
  const nomeClan = u => { const c = u?.clan && bot.db.leggi('clan', u.clan); return c?.nome || '' }
  const personaOpzionale = m => { try { return m.persona(false) } catch { return undefined } }
  /** importi scritti come viene: 5000, 5.000, 5k, 5,5k */
  const importo = s => {
    const t = pulisci(s).replace(/[💎\s]/gu, '')
    const k = /^(\d+(?:[.,]\d+)?)k$/.exec(t)
    if (k) return Math.floor(parseFloat(k[1].replace(',', '.')) * 1000)
    return /^\d{1,9}$/.test(t.replace(/\./g, '')) ? Math.floor(+t.replace(/\./g, '')) : NaN
  }
  const fraQuanto = ms => {
    if (ms <= 0) return 'scaduto'
    const min = Math.ceil(ms / 6e4)
    if (min < 60) return `${min} min`
    const ore = Math.floor(min / 60)
    if (ore < 48) return `${ore}h${min % 60 ? ' ' + (min % 60) + 'm' : ''}`
    return `${Math.floor(ore / 24)} giorni`
  }
  const barraHp = (hp, max) => { const k = max > 0 ? Math.max(0, Math.min(10, Math.round(hp / max * 10))) : 0; return '▰'.repeat(k) + '▱'.repeat(10 - k) }
  const annuncia = (chat, testo) => { if (chat && typeof bot.manda === 'function') Promise.resolve(bot.manda(chat, testo)).catch(() => {}) }

  /* schede nuove dentro l'utente, create solo quando servono */
  const beniDi = u => { const p = u.proprieta715 ??= {}; p.beni ??= {}; return p.beni }
  const collDi = u => { const c = u.collezione715 ??= {}; c.carte ??= {}; return c }
  const quanteCarte = c => Object.values(c.carte).filter(n => n > 0).length
  /** premio di completamento: una volta sola nella vita, poi resta la gloria */
  const completamento = (u, id) => {
    const c = collDi(u)
    if (c.premioCompletamento || quanteCarte(c) < CARTE_ITALIA715.length) return 0
    c.premioCompletamento = true; u.soldi += COLLEZIONE715.premioCompletamento; toccaUtente(id)
    return COLLEZIONE715.premioCompletamento
  }

  /* ================= 1) RAID BOSS ================= */
  const raidDi = chat => bot.db.leggi('raid715', chat)
  const statoRaid = r => {
    const l = Object.entries(r.partecipanti).sort((a, b) => b[1].danno - a[1].danno)
    return `${r.emoji} *${r.nome.toUpperCase()}*\n${barraHp(r.hp, r.hpMax)} *${num(Math.max(0, r.hp))}* / ${num(r.hpMax)} vita\n⏳ Scappa tra *${fraQuanto(r.scade - Date.now())}* · montepremi *${num(premioRaid715(l.length))}* ${d}${l.length < 2 ? ' (serve almeno un’altra persona per il premio)' : ''}\n\n${l.map(([i, x]) => `▸ ${tag(i)}${x.clan ? ` · 🏰 ${x.clan}` : ''} · *${num(x.danno)}* danni · ${x.colpi} colpi`).join('\n') || 'Nessuno è ancora entrato.'}\n\n*${P()}raidboss entra* per unirti · *${P()}raidboss attacca* per colpire (un colpo ogni 20 secondi)`
  }
  const entraRaid = (m, r) => {
    if (r.partecipanti[m.chi]) return false
    if (Object.keys(r.partecipanti).length >= RAID715.maxPartecipanti) stop(`👥 Il raid è pieno: massimo ${RAID715.maxPartecipanti} partecipanti.`)
    r.partecipanti[m.chi] = { danno: 0, colpi: 0, ultimo: 0, clan: nomeClan(m.u) }
    const nuovoMax = hpRaid715(Object.keys(r.partecipanti).length)
    r.hp += nuovoMax - r.hpMax; r.hpMax = nuovoMax
    bot.db.tocca('raid715', m.chat)
    return true
  }
  const chiudiRaid = (chat, r, vinto, m) => {
    bot.db.elimina('raid715', chat)
    if (!vinto) return `${r.emoji} *${r.nome}* è scappato con *${num(Math.max(0, r.hp))}* vita rimasta. Niente premi: la prossima volta colpite insieme.`
    const l = Object.entries(r.partecipanti)
    const quote = dividiPremi715(l.map(([id, x]) => ({ id, danno: x.danno })), premioRaid715(l.length))
    const righe = quote.sort((a, b) => b.danno - a.danno).map(q => {
      const u = U(m, q.id); let premio = q.premio, nota = ''
      if (bot.isIo(q.id)) { premio = 0; nota = ' (il bot non prende premi)' }
      else if (premio > 0) {
        if (u.raidPremi715?.giorno !== oggi()) u.raidPremi715 = { giorno: oggi(), creato: 0 }
        const spazio = Math.max(0, RAID715.tettoGiorno - (u.raidPremi715.creato || 0))
        if (premio > spazio) { premio = spazio; nota = ` (tetto giornaliero raid: ${num(RAID715.tettoGiorno)} ${d})` }
        u.raidPremi715.creato = (u.raidPremi715.creato || 0) + premio
        u.soldi += premio; if (Number.isFinite(u.xp)) u.xp += 20
        toccaUtente(q.id)
      }
      const clan = r.partecipanti[q.id]?.clan || nomeClan(u)
      return `▸ ${tag(q.id)}${clan ? ` · 🏰 ${clan}` : ''} · *${num(q.danno)}* danni · *+${num(premio)}* ${d}${nota}`
    })
    const punti = bot.puntoTorneo715?.(chat, 15, 'raid') || 0
    return `🏆 *${r.nome.toUpperCase()} È CADUTO!*\n\n${righe.join('\n')}\n\nPremi divisi in proporzione al danno.${punti ? ` Torneo gruppi: +${punti} punti.` : ''} Nuovo raid: *${P()}raidboss apri*`
  }
  bot.cmd(['raidboss'], { cat: 'giochi', gruppo: 1, pausa: 2, desc: 'Un boss da buttare giù insieme al gruppo: premi divisi per danno, clan in mostra', uso: 'apri · entra · attacca · stato' }, m => {
    const a = pulisci(m.arg[0] || 'stato')
    let r = raidDi(m.chat), prima = ''
    if (r && Date.now() >= r.scade) { prima = chiudiRaid(m.chat, r, false, m) + '\n\n'; r = null; if (a !== 'apri') return m.rispondi(prima.trim()) }
    if (a === 'apri') {
      if (r) stop(`⚔️ C’è già un raid aperto qui.\n\n${statoRaid(r)}`)
      const boss = scegli(BOSS715), ora = Date.now()
      r = bot.db.doc('raid715', m.chat, {})
      Object.assign(r, { nome: boss.nome, emoji: boss.emoji, hp: hpRaid715(1), hpMax: hpRaid715(1), aperto: ora, scade: ora + RAID715.durataMs, capo: m.chi, partecipanti: {} })
      entraRaid(m, r); bot.db.tocca('raid715', m.chat)
      return m.rispondi(`${prima}${r.emoji} *${r.nome.toUpperCase()}* è arrivato nel gruppo!\n${barraHp(r.hp, r.hpMax)} *${num(r.hp)}* vita · scappa tra *10 minuti*\n\nDa soli non si vince niente: servono almeno *2 persone* per il premio pieno, e la vita del boss cresce con chi entra.\n👉 *${P()}raidboss entra* per unirvi, poi *${P()}raidboss attacca* a turno (un colpo ogni 20 secondi).`, { menziona: [m.chi] })
    }
    if (!r) stop(`⚔️ Nessun raid aperto qui. Aprilo tu: *${P()}raidboss apri*`)
    if (a === 'entra' || a === 'unisciti') {
      const nuovo = entraRaid(m, r)
      return m.rispondi(`${nuovo ? `⚔️ ${tag(m.chi)}${nomeClan(m.u) ? ` (🏰 ${nomeClan(m.u)})` : ''} entra nel raid! La vita del boss sale a *${num(r.hpMax)}*.` : '⚔️ Sei già dentro.'}\n\n${statoRaid(r)}`, { menziona: [m.chi] })
    }
    if (a === 'stato' || a === '') return m.rispondi(statoRaid(r))
    if (a === 'attacca' || a === 'colpisci') {
      const entratoOra = entraRaid(m, r)
      const io = r.partecipanti[m.chi]
      const attesa = Number.isFinite(bot.attesaRaid715) && bot.attesaRaid715 >= 0 ? bot.attesaRaid715 : RAID715.attesaMs
      const manca = io.ultimo + attesa - Date.now()
      if (manca > 0) stop(`⏳ Fiato corto: puoi colpire di nuovo tra *${Math.ceil(manca / 1000)} secondi*.\n\n${statoRaid(r)}`)
      const danno = dannoRaid715(tra(0, 999999))
      io.ultimo = Date.now(); io.colpi++; io.danno += danno; io.clan = nomeClan(m.u) || io.clan
      r.hp -= danno; bot.db.tocca('raid715', m.chat)
      if (r.hp <= 0) return m.rispondi(`💥 ${tag(m.chi)} colpisce per *${num(danno)}* danni: colpo finale!\n\n${chiudiRaid(m.chat, r, true, m)}`, { menziona: Object.keys(r.partecipanti) })
      return m.rispondi(`${entratoOra ? `⚔️ ${tag(m.chi)} entra e colpisce subito!\n` : ''}💥 ${tag(m.chi)}${io.clan ? ` (🏰 ${io.clan})` : ''} colpisce *${r.nome}* per *${num(danno)}* danni${danno >= 125 ? ': colpo fortissimo!' : ''}\n${barraHp(r.hp, r.hpMax)} *${num(r.hp)}* / ${num(r.hpMax)} vita · scappa tra *${fraQuanto(r.scade - Date.now())}*`, { menziona: [m.chi] })
    }
    stop(`⚔️ Uso: *${P()}raidboss apri* · *entra* · *attacca* · *stato*`)
  })

  /* ================= 2) PROPRIETÀ ================= */
  const GIORNO = 864e5, SETTIMANA = 7 * GIORNO, MAX_GIORNI_AFFITTO = 7
  /** manutenzione settimanale: matura anche se non guardi, ma al massimo 4 settimane per volta */
  const maturaManutenzione = (u, id) => {
    let dovuto = 0, pagato = 0
    for (const [k, b] of Object.entries(beniDi(u))) {
      const cat = PROPRIETA715.find(x => x.id === b.catalogo || x.id === k); if (!cat) continue
      b.manutenzioneDa ??= b.dal || Date.now()
      const settimane = Math.floor((Date.now() - b.manutenzioneDa) / SETTIMANA)
      if (settimane > 0) { b.debito = (b.debito || 0) + Math.min(settimane, 4) * cat.manutenzione; b.manutenzioneDa += settimane * SETTIMANA }
      if (b.debito > 0) { const p = Math.min(b.debito, Math.max(0, u.soldi)); u.soldi -= p; b.debito -= p; dovuto += p + b.debito; pagato += p }
    }
    if (dovuto) toccaUtente(id)
    return { dovuto, pagato, resta: dovuto - pagato }
  }
  const giorniDovuti = b => {
    const a = b.affitto; if (!a?.inquilino) return 0
    const trascorsi = Math.floor((Date.now() - a.da) / GIORNO)
    return Math.max(0, Math.min(trascorsi, (a.pagati || 0) + MAX_GIORNI_AFFITTO) - (a.pagati || 0))
  }
  const rigaBene = (k, b) => {
    const cat = PROPRIETA715.find(x => x.id === k) || { nome: k, prezzo: 0 }
    const a = b.affitto
    return `▸ *${cat.nome}* · \`${k}\` · vale *${num(cat.prezzo)}* ${d} (rivendita ${num(valoreVendita715(cat.prezzo))})${b.debito ? `\n   🧾 Manutenzione da pagare: *${num(b.debito)}* ${d}` : ''}${a?.inquilino ? `\n   🔑 Affittato a ${bot.nome(a.inquilino)} a *${num(a.prezzo)}* ${d}/giorno · maturati da riscuotere: *${num(giorniDovuti(b) * a.prezzo)}* ${d}` : a?.prezzo ? `\n   🔑 In affitto a *${num(a.prezzo)}* ${d}/giorno: chi vuole lo prende con *${P()}proprieta prendi ${k}* e ti tagga` : ''}`
  }
  const beneDaArg = (m, da = 1) => {
    const cerca = m.arg.slice(da).filter(x => !x.startsWith('@') && !/^\d[\d.,]*k?$/i.test(x)).join(' ')
    const { bene, alternative } = proprietaCatalogo715(cerca)
    if (!bene) stop(alternative.length ? `🤔 Quale intendi? ${alternative.map(x => `\`${x.id}\``).join(' · ')}` : `🤔 Non lo trovo. Catalogo: *${P()}proprieta*`)
    return bene
  }
  const catalogoTesto = m => `🏠 *PROPRIETÀ* · hai *${num(m.u.soldi)}* ${d} in tasca\nGemme del gioco, prezzi alti: sono traguardi. Massimo *${MAX_PROPRIETA715}* beni, uno per modello. Rivendita al bot: *70%*. Manutenzione ogni settimana.\n\n${['casa', 'auto', 'oggetto'].map(tipo => `*${tipo === 'casa' ? '🏠 CASE' : tipo === 'auto' ? '🚗 AUTO' : '🎒 OGGETTI'}*\n${PROPRIETA715.filter(x => x.tipo === tipo).map(x => `▸ *${x.nome}* · \`${x.id}\` · *${num(x.prezzo)}* ${d}${beniDi(m.u)[x.id] ? ' · ✅ tuo' : ''}\n   affitto consigliato ${num(x.affitto)}/giorno · manutenzione ${num(x.manutenzione)}/settimana`).join('\n')}`).join('\n\n')}\n\n▸ *${P()}proprieta compra monolocale*\n▸ *${P()}proprieta mie* · *${P()}proprieta mostra @persona*\n▸ *${P()}proprieta affitta monolocale 900* (metti in affitto)\n▸ *${P()}proprieta affitti* · *${P()}proprieta prendi monolocale @proprietario*\n▸ *${P()}proprieta riscuoti* · *${P()}proprieta vendi monolocale*`

  bot.cmd(['proprieta'], { cat: 'soldi', pausa: 3, desc: 'Case, auto e oggetti da comprare, affittare e rivendere con le gemme del gioco', uso: 'compra monolocale · mie · affitta monolocale 900 · riscuoti' }, m => {
    const a = pulisci(m.arg[0] || 'catalogo')
    if (['catalogo', 'lista', ''].includes(a)) return m.rispondi(catalogoTesto(m))
    if (a === 'compra') {
      const cat = beneDaArg(m), beni = beniDi(m.u)
      if (beni[cat.id]) stop(`✅ *${cat.nome}* ce l’hai già. Uno per modello: guarda *${P()}proprieta mie*`)
      if (Object.keys(beni).length >= MAX_PROPRIETA715) stop(`🏠 Hai già *${MAX_PROPRIETA715}* beni, il massimo. Vendi qualcosa prima: *${P()}proprieta vendi <id>*`)
      const inMercato = mercato().annunci.some(x => x.venditore === m.chi && x.tipo === 'proprieta' && x.beneId === cat.id)
      const rilancioMio = mercato().annunci.some(x => x.tipo === 'proprieta' && x.beneId === cat.id && x.migliore?.da === m.chi)
      if (inMercato || rilancioMio) stop(`🏪 Hai già *${cat.nome}* in ballo al mercato: chiudi prima quell’affare con *${P()}mercatoserio lista*`)
      if (m.u.soldi < cat.prezzo) stop(`💸 *${cat.nome}* costa *${num(cat.prezzo)}* ${d}, in tasca hai *${num(m.u.soldi)}*. Le gemme in banca non contano: prelevale prima.`)
      m.u.soldi -= cat.prezzo
      beni[cat.id] = { catalogo: cat.id, dal: Date.now(), manutenzioneDa: Date.now(), debito: 0, affitto: null }
      toccaUtente(m.chi)
      return m.rispondi(`🎉 Comprato: *${cat.nome}* per *${num(cat.prezzo)}* ${d}\nTi restano *${num(m.u.soldi)}* ${d}. Manutenzione *${num(cat.manutenzione)}* ${d} a settimana.\nMettilo in affitto: *${P()}proprieta affitta ${cat.id} ${cat.affitto}*`)
    }
    if (a === 'mie' || a === 'mostra' || m.arg[0]?.startsWith('@')) {
      const chi = a === 'mie' ? m.chi : (personaOpzionale(m) || m.chi)
      const u = U(m, chi), beni = beniDi(u)
      let nota = ''
      if (chi === m.chi) { const man = maturaManutenzione(u, chi); if (man.dovuto) nota = `\n\n🧾 Manutenzione settimanale: pagati *${num(man.pagato)}* ${d}${man.resta ? `, restano da pagare *${num(man.resta)}* ${d} (finché c’è debito non puoi vendere né affittare quel bene)` : ''}` }
      const l = Object.entries(beni)
      const affittati = []
      for (const [id, altro] of bot.db.tutti('utente')) for (const [k, b] of Object.entries(altro?.proprieta715?.beni || {})) if (b.affitto?.inquilino === chi) affittati.push(`▸ *${PROPRIETA715.find(x => x.id === k)?.nome || k}* di ${bot.nome(id)} · ${num(b.affitto.prezzo)} ${d}/giorno`)
      return m.rispondi(`🏠 *PROPRIETÀ DI ${bot.nome(chi).toUpperCase()}* · ${l.length}/${MAX_PROPRIETA715}\n\n${l.length ? l.map(([k, b]) => rigaBene(k, b)).join('\n') : 'Nessun bene, per ora.'}${affittati.length ? `\n\n🔑 *In affitto da altri:*\n${affittati.join('\n')}` : ''}${nota}${chi === m.chi ? `\n\n*${P()}proprieta riscuoti* per incassare gli affitti maturati` : ''}`, { menziona: chi === m.chi ? [] : [chi] })
    }
    if (a === 'vendi') {
      const cat = beneDaArg(m), beni = beniDi(m.u), b = beni[cat.id]
      if (!b) stop(`🤔 *${cat.nome}* non è tuo. I tuoi beni: *${P()}proprieta mie*`)
      if (b.affitto?.inquilino) stop(`🔑 *${cat.nome}* è affittato a ${bot.nome(b.affitto.inquilino)}: prima chiudi l’affitto con *${P()}proprieta sfratta ${cat.id}*`)
      maturaManutenzione(m.u, m.chi)
      const lordo = valoreVendita715(cat.prezzo), netto = Math.max(0, lordo - (b.debito || 0))
      delete beni[cat.id]; m.u.soldi += netto; toccaUtente(m.chi)
      return m.rispondi(`💰 Venduto *${cat.nome}* al bot: *${num(lordo)}* ${d} (70% di ${num(cat.prezzo)})${b.debito ? ` meno *${num(Math.min(b.debito, lordo))}* di manutenzione arretrata` : ''}\nIncassi *${num(netto)}* ${d} · in tasca hai *${num(m.u.soldi)}* ${d}`)
    }
    if (a === 'affitta' || a === 'affittalo') {
      const cat = beneDaArg(m), b = beniDi(m.u)[cat.id]
      if (!b) stop(`🤔 *${cat.nome}* non è tuo. Compralo prima: *${P()}proprieta compra ${cat.id}*`)
      if (b.affitto?.inquilino) stop(`🔑 *${cat.nome}* è già affittato a ${bot.nome(b.affitto.inquilino)}.`)
      maturaManutenzione(m.u, m.chi)
      if (b.debito) stop(`🧾 Prima paga la manutenzione arretrata di *${cat.nome}*: *${num(b.debito)}* ${d}. Riscuoti o metti gemme in tasca e guarda *${P()}proprieta mie*`)
      const prezzo = importo(m.arg.filter(x => /^\d/.test(x)).at(-1))
      if (!prezzoAffittoValido715(cat, prezzo)) stop(`🔑 Dimmi il prezzo giornaliero, da 10 a *${num(cat.affitto * 2)}* ${d} (consigliato ${num(cat.affitto)}).\nEsempio: *${P()}proprieta affitta ${cat.id} ${cat.affitto}*`)
      b.affitto = { prezzo, inquilino: null, da: 0, pagati: 0 }; toccaUtente(m.chi)
      return m.rispondi(`🔑 *${cat.nome}* è in affitto a *${num(prezzo)}* ${d} al giorno.\nChi lo vuole scrive *${P()}proprieta prendi ${cat.id}* taggandoti: paga subito il primo giorno, senza aspettare la tua conferma.\nPer ritirarlo: *${P()}proprieta ritira ${cat.id}*`)
    }
    if (a === 'ritira') {
      const cat = beneDaArg(m), b = beniDi(m.u)[cat.id]
      if (!b?.affitto || b.affitto.inquilino) stop(`🔑 *${cat?.nome || 'Quel bene'}* non è in attesa di inquilino.`)
      b.affitto = null; toccaUtente(m.chi)
      return m.rispondi(`🔑 *${cat.nome}* ritirato dall’affitto.`)
    }
    if (a === 'affitti' || a === 'disponibili') {
      const l = []
      for (const [id, altro] of bot.db.tutti('utente')) for (const [k, b] of Object.entries(altro?.proprieta715?.beni || {}))
        if (b.affitto?.prezzo && !b.affitto.inquilino && id !== m.chi) l.push({ id, k, prezzo: b.affitto.prezzo })
      return m.rispondi(l.length ? `🔑 *IN AFFITTO ADESSO*\n\n${l.slice(0, 20).map(x => `▸ *${PROPRIETA715.find(c => c.id === x.k)?.nome || x.k}* di ${bot.nome(x.id)} · *${num(x.prezzo)}* ${d}/giorno\n   *${P()}proprieta prendi ${x.k}* e tagga ${tag(x.id)}`).join('\n')}\n\nIl primo giorno si paga subito. L’affitto matura ogni giorno e il proprietario lo riscuote: massimo ${MAX_GIORNI_AFFITTO} giorni maturati, poi l’affitto si chiude.` : `🔑 Nessun bene in affitto adesso.\nHai qualcosa tu? *${P()}proprieta affitta <id> <prezzo>*`)
    }
    if (a === 'prendi') {
      const proprietario = personaOpzionale(m)
      if (!proprietario) stop(`👤 Tagga il proprietario. Esempio: *${P()}proprieta prendi monolocale @persona*\nGli affitti liberi: *${P()}proprieta affitti*`)
      if (proprietario === m.chi || bot.isIo(proprietario)) stop('🔑 Non puoi prendere in affitto roba tua o del bot.')
      const cat = beneDaArg(m), uP = U(m, proprietario), b = beniDi(uP)[cat.id]
      if (!b?.affitto?.prezzo || b.affitto.inquilino) stop(`🔑 *${cat.nome}* di ${bot.nome(proprietario)} non è libero in affitto adesso. Guarda *${P()}proprieta affitti*`)
      let mieiAffitti = 0
      for (const [, altro] of bot.db.tutti('utente')) for (const x of Object.values(altro?.proprieta715?.beni || {})) if (x.affitto?.inquilino === m.chi) mieiAffitti++
      if (mieiAffitti >= 3) stop('🔑 Hai già 3 beni in affitto: lascia qualcosa prima.')
      if (m.u.soldi < b.affitto.prezzo) stop(`💸 Il primo giorno costa *${num(b.affitto.prezzo)}* ${d}, in tasca hai *${num(m.u.soldi)}*.`)
      m.u.soldi -= b.affitto.prezzo; uP.soldi += b.affitto.prezzo
      b.affitto = { prezzo: b.affitto.prezzo, inquilino: m.chi, da: Date.now(), pagati: 1 }
      toccaUtente(m.chi); toccaUtente(proprietario)
      return m.rispondi(`🔑 Fatto: *${cat.nome}* di ${tag(proprietario)} è tuo in affitto a *${num(b.affitto.prezzo)}* ${d} al giorno.\nPrimo giorno pagato subito. Gli altri maturano giorno per giorno e ${bot.nome(proprietario)} li riscuote dalla tua tasca: tienici abbastanza gemme, o l’affitto si chiude.\nPer lasciarlo: *${P()}proprieta lascia ${cat.id}* e tagga il proprietario.`, { menziona: [proprietario] })
    }
    if (a === 'lascia' || a === 'sfratta') {
      const proprietario = a === 'sfratta' ? m.chi : personaOpzionale(m)
      if (!proprietario) stop(`👤 Tagga il proprietario: *${P()}proprieta lascia <id> @persona*`)
      const cat = beneDaArg(m), uP = U(m, proprietario), b = beniDi(uP)[cat.id]
      if (!b?.affitto?.inquilino) stop(`🔑 *${cat.nome}* non è affittato adesso.`)
      if (a === 'lascia' && b.affitto.inquilino !== m.chi) stop('🔑 Non sei tu l’inquilino di quel bene.')
      const inquilino = b.affitto.inquilino
      b.affitto = null; toccaUtente(proprietario)
      return m.rispondi(a === 'sfratta' ? `🔑 Affitto di *${cat.nome}* chiuso: ${tag(inquilino)} deve lasciare il bene. Gli affitti maturati non riscossi sono persi: la prossima volta *${P()}proprieta riscuoti* prima.` : `🔑 Hai lasciato *${cat.nome}* di ${bot.nome(proprietario)}. Il giorno già pagato non si rimborsa.`, { menziona: [inquilino] })
    }
    if (a === 'riscuoti') {
      const beni = beniDi(m.u), solo = m.arg[1] ? beneDaArg(m).id : null
      let incassato = 0; const righe = []
      for (const [k, b] of Object.entries(beni)) {
        if (solo && k !== solo) continue
        const cat = PROPRIETA715.find(x => x.id === k)
        if (!b.affitto?.inquilino) continue
        const dovuti = giorniDovuti(b), inquilino = b.affitto.inquilino, uI = U(m, inquilino)
        const importoDovuto = dovuti * b.affitto.prezzo
        const preso = Math.min(importoDovuto, Math.max(0, uI.soldi))
        if (preso > 0) { uI.soldi -= preso; m.u.soldi += preso; incassato += preso; b.affitto.pagati += Math.floor(preso / b.affitto.prezzo); toccaUtente(inquilino) }
        const trascorsi = Math.floor((Date.now() - b.affitto.da) / GIORNO)
        if (preso < importoDovuto || trascorsi > (b.affitto.pagati || 0) + MAX_GIORNI_AFFITTO) {
          righe.push(`▸ *${cat?.nome || k}*: incassati *${num(preso)}* ${d} da ${bot.nome(inquilino)}, affitto chiuso (${preso < importoDovuto ? 'non aveva abbastanza gemme' : 'troppi giorni senza riscuotere'})`)
          b.affitto = null
        } else if (dovuti) righe.push(`▸ *${cat?.nome || k}*: *+${num(preso)}* ${d} da ${bot.nome(inquilino)} (${dovuti} ${dovuti === 1 ? 'giorno' : 'giorni'})`)
      }
      const man = maturaManutenzione(m.u, m.chi)
      toccaUtente(m.chi)
      return m.rispondi(`🧾 *RISCUOTI*\n\n${righe.length ? righe.join('\n') : 'Nessun affitto maturato da riscuotere.'}\n${man.dovuto ? `\n🧹 Manutenzione settimanale: pagati *${num(man.pagato)}* ${d}${man.resta ? `, restano *${num(man.resta)}* ${d} di debito` : ''}` : ''}\n\nIn tasca hai *${num(m.u.soldi)}* ${d}${incassato ? ` (incassati ${num(incassato)} di affitti)` : ''}`)
    }
    stop(`🏠 Uso: *${P()}proprieta* (catalogo) · *compra <id>* · *mie* · *mostra @persona* · *vendi <id>* · *affitta <id> <prezzo>* · *affitti* · *prendi <id> @persona* · *riscuoti*`)
  })

  /* ================= 3) COLLEZIONE ITALIA ================= */
  const rigaCarta = (c, n) => `${RARITA715[c.rarita].emoji} ${c.emoji} *${c.nome}* · ${c.tipo} · ${RARITA715[c.rarita].nome}${n ? ` ×${n}` : ''}`
  const cartaDaTesto = testo => {
    const { carta: c, alternative } = cartaItalia715(testo)
    if (!c) stop(alternative.length ? `🤔 Quale carta intendi? ${alternative.map(x => `*${x.nome}*`).join(' · ')}` : `🤔 Carta non trovata: «${taglia(testo, 30)}». Album: *${P()}collezioneitalia*`)
    return c
  }
  /** una proposta scaduta rende la carta in deposito a chi l'aveva offerta */
  const pulisciProposta = (uDest, idDest) => {
    const c = collDi(uDest), p = c.proposta
    if (!p || Date.now() < p.scade) return null
    delete c.proposta
    const uDa = bot.utente(p.da), cDa = collDi(uDa)
    cDa.carte[p.carta] = (cDa.carte[p.carta] || 0) + 1
    if (cDa.inviata?.a === idDest) delete cDa.inviata
    toccaUtente(p.da); toccaUtente(idDest)
    return p
  }
  bot.cmd(['collezioneitalia'], { cat: 'giochi', pausa: 3, desc: 'Collezione di carte italiane: pacchetti, album, doppioni e scambi', uso: 'pacchetto · album · doppioni · scambia roma @persona' }, m => {
    const a = pulisci(m.arg[0] || 'album'), c = collDi(m.u)
    pulisciProposta(m.u, m.chi)
    if (['album', ''].includes(a)) {
      const chi = personaOpzionale(m) || m.chi, u = U(m, chi), cc = collDi(u), avute = quanteCarte(cc)
      const gruppi = [...new Set(CARTE_ITALIA715.map(x => x.tipo))].map(tipo =>
        `*${tipo.toUpperCase()}*\n${CARTE_ITALIA715.filter(x => x.tipo === tipo).map(x => cc.carte[x.id] ? rigaCarta(x, cc.carte[x.id]) : `${RARITA715[x.rarita].emoji} ❔ *${x.nome}* · manca`).join('\n')}`).join('\n\n')
      const doppioni = CARTE_ITALIA715.reduce((s, x) => s + Math.max(0, (cc.carte[x.id] || 0) - 1), 0)
      return m.rispondi(`📖 *COLLEZIONE ITALIA DI ${bot.nome(chi).toUpperCase()}* · ${avute}/${CARTE_ITALIA715.length} (${Math.round(avute / CARTE_ITALIA715.length * 100)}%)\nCollezione nuova, separata dall’album delle altre carte.\n\n${gruppi}\n\n🎁 Doppioni: *${doppioni}*${chi === m.chi ? `\n▸ *${P()}collezioneitalia pacchetto* (primo del giorno gratis, poi ${COLLEZIONE715.prezzoPacchetto} ${d})\n▸ *${P()}collezioneitalia vendi doppioni* · *scambia <carta> @persona*` : ''}`, { menziona: chi === m.chi ? [] : [chi] })
    }
    if (a === 'pacchetto' || a === 'apri') {
      if (c.pacchetti?.giorno !== oggi()) c.pacchetti = { giorno: oggi(), n: 0 }
      if (c.pacchetti.n >= COLLEZIONE715.maxPacchettiGiorno) stop(`🎴 Per oggi basta pacchetti: massimo ${COLLEZIONE715.maxPacchettiGiorno} al giorno. Torna domani, il primo è gratis.`)
      const gratis = c.pacchetti.n === 0
      if (!gratis && m.u.soldi < COLLEZIONE715.prezzoPacchetto) stop(`💸 Il pacchetto costa *${COLLEZIONE715.prezzoPacchetto}* ${d}, in tasca hai *${num(m.u.soldi)}*. Il primo di domani è gratis.`)
      if (!gratis) m.u.soldi -= COLLEZIONE715.prezzoPacchetto
      c.pacchetti.n++
      const pescate = Array.from({ length: COLLEZIONE715.cartePerPacchetto }, () => pescaCollezione715(tra(0, 999999999)))
      const nuove = pescate.map(x => { const prima = c.carte[x.id] || 0; c.carte[x.id] = prima + 1; return prima === 0 })
      const premio = completamento(m.u, m.chi)
      toccaUtente(m.chi)
      return m.rispondi(`🎴 *PACCHETTO ${gratis ? 'GRATIS DEL GIORNO' : `· −${COLLEZIONE715.prezzoPacchetto} ${d}`}*\n\n${pescate.map((x, i) => `${rigaCarta(x)}${nuove[i] ? ' ✨ NUOVA!' : ' (doppione)'}\n   _${x.nota}_`).join('\n')}\n\nAlbum: *${quanteCarte(c)}/${CARTE_ITALIA715.length}*${premio ? `\n\n🏆 *COLLEZIONE COMPLETA!* Premio una volta sola: *+${num(premio)}* ${d}` : ''}\nAltro pacchetto: *${P()}collezioneitalia pacchetto* (${COLLEZIONE715.prezzoPacchetto} ${d}, massimo ${COLLEZIONE715.maxPacchettiGiorno} al giorno)`)
    }
    if (a === 'doppioni') {
      const l = CARTE_ITALIA715.filter(x => (c.carte[x.id] || 0) > 1)
      const totale = l.reduce((s, x) => s + (c.carte[x.id] - 1) * x.valore, 0)
      return m.rispondi(l.length ? `🎁 *I TUOI DOPPIONI*\n\n${l.map(x => `${rigaCarta(x, c.carte[x.id] - 1)} · valgono ${num((c.carte[x.id] - 1) * x.valore)} ${d}`).join('\n')}\n\nVendili tutti al bot: *${P()}collezioneitalia vendi doppioni* (+${num(totale)} ${d})\nOppure scambiali: *${P()}collezioneitalia scambia ${l[0].id} @persona*\nO mettili al mercato: *${P()}mercatoserio vendi carta ${l[0].nome} 200*` : '🎁 Nessun doppione. Apri un pacchetto: *' + P() + 'collezioneitalia pacchetto*')
    }
    if (a === 'vendi' || a === 'vendidoppioni') {
      const resto = m.arg.slice(1).join(' ').replace(/^doppioni\s+/i, '')
      const solo = resto && pulisci(resto) !== 'doppioni' ? cartaDaTesto(resto) : null
      const l = CARTE_ITALIA715.filter(x => (!solo || x.id === solo.id) && (c.carte[x.id] || 0) > 1)
      if (!l.length) stop(solo ? `🎁 Di *${solo.nome}* non hai doppioni: l’unica copia non si vende al bot.` : '🎁 Nessun doppione da vendere.')
      let totale = 0, quante = 0
      for (const x of l) { const n = c.carte[x.id] - 1; totale += n * x.valore; quante += n; c.carte[x.id] = 1 }
      m.u.soldi += totale; toccaUtente(m.chi)
      return m.rispondi(`💰 Venduti *${quante}* doppioni al bot: *+${num(totale)}* ${d}\nIn tasca hai *${num(m.u.soldi)}* ${d}. Le copie uniche restano nell’album.`)
    }
    if (a === 'scambia') {
      const dest = personaOpzionale(m)
      if (!dest) stop(`👤 Tagga la persona: *${P()}collezioneitalia scambia roma @persona* (puoi aggiungere la carta che vuoi in cambio)`)
      if (dest === m.chi || bot.isIo(dest)) stop('🔄 Lo scambio si fa con un’altra persona, non col bot.')
      const tokens = m.arg.slice(1), taglio = tokens.findIndex(x => x.startsWith('@'))
      const miaTesto = (taglio >= 0 ? tokens.slice(0, taglio) : tokens).join(' ')
      const suaTesto = taglio >= 0 ? tokens.slice(taglio + 1).join(' ') : ''
      const mia = cartaDaTesto(miaTesto), sua = suaTesto ? cartaDaTesto(suaTesto) : null
      if (!(c.carte[mia.id] > 0)) stop(`🎴 *${mia.nome}* non ce l’hai. Album: *${P()}collezioneitalia*`)
      if (c.inviata && Date.now() < c.inviata.scade) stop(`🔄 Hai già uno scambio in attesa con ${bot.nome(c.inviata.a)}. Annullalo con *${P()}collezioneitalia annulla*`)
      const uDest = U(m, dest), cDest = collDi(uDest)
      pulisciProposta(uDest, dest)
      if (cDest.proposta) stop(`🔄 ${bot.nome(dest)} ha già uno scambio in attesa. Riprova tra qualche minuto.`)
      if (sua && !(cDest.carte[sua.id] > 0)) stop(`🎴 ${bot.nome(dest)} non ha *${sua.nome}*. Chiedi un’altra carta o lascia scegliere a lui/lei.`)
      /* la carta offerta va in deposito: non si può vendere o promettere due volte */
      if (--c.carte[mia.id] <= 0) delete c.carte[mia.id]
      const scade = Date.now() + COLLEZIONE715.attesaScambioMs
      cDest.proposta = { da: m.chi, carta: mia.id, suaCarta: sua?.id || null, t: Date.now(), scade, chat: m.chat }
      c.inviata = { a: dest, scade }
      toccaUtente(m.chi); toccaUtente(dest)
      return m.rispondi(`🔄 ${tag(dest)}, ${tag(m.chi)} ti propone uno scambio:\n${rigaCarta(mia)}${sua ? `\n↔️ in cambio di ${rigaCarta(sua)}` : '\n↔️ in cambio di un tuo doppione (il meno prezioso), oppure scegli tu la carta'}\n\nLa carta offerta è in deposito da me: niente truffe.\n👉 *${P()}collezioneitalia accetta${sua ? '' : ' [tua carta]'}* · *${P()}collezioneitalia rifiuta* (10 minuti)`, { menziona: [dest, m.chi] })
    }
    if (a === 'accetta' || a === 'rifiuta') {
      const p = c.proposta
      if (!p) stop('🔄 Nessuno scambio in attesa per te.')
      const mia = CARTE_ITALIA715.find(x => x.id === p.carta)
      const uDa = U(m, p.da), cDa = collDi(uDa)
      if (a === 'rifiuta') {
        delete c.proposta; if (cDa.inviata?.a === m.chi) delete cDa.inviata
        cDa.carte[p.carta] = (cDa.carte[p.carta] || 0) + 1
        toccaUtente(m.chi); toccaUtente(p.da)
        return m.rispondi(`🔄 Scambio rifiutato: *${mia.nome}* torna a ${tag(p.da)}.`, { menziona: [p.da] })
      }
      const suaTesto = m.arg.slice(1).join(' ')
      /* senza carta nominata e senza carta chiesta: va il doppione meno prezioso, come dichiarato nella proposta */
      const sua = suaTesto ? cartaDaTesto(suaTesto) : (p.suaCarta ? CARTE_ITALIA715.find(x => x.id === p.suaCarta)
        : CARTE_ITALIA715.filter(x => (c.carte[x.id] || 0) > 1).sort((x, y) => x.valore - y.valore)[0] || null)
      if (!sua) stop(`🔄 Non hai doppioni da dare in cambio di *${mia.nome}*. Dimmi tu che carta dai: *${P()}collezioneitalia accetta <carta>* (anche una copia unica, ma poi ti mancherà) oppure rifiuta.`)
      if (p.suaCarta && sua.id !== p.suaCarta) stop(`🔄 La proposta era *${mia.nome}* in cambio di *${CARTE_ITALIA715.find(x => x.id === p.suaCarta).nome}*: accetta quella o rifiuta.`)
      if (!(c.carte[sua.id] > 0)) stop(`🎴 *${sua.nome}* non ce l’hai più: scambio impossibile. Rifiuta con *${P()}collezioneitalia rifiuta*`)
      /* trasferimento in un colpo solo, senza attese in mezzo */
      if (--c.carte[sua.id] <= 0) delete c.carte[sua.id]
      c.carte[p.carta] = (c.carte[p.carta] || 0) + 1
      cDa.carte[sua.id] = (cDa.carte[sua.id] || 0) + 1
      delete c.proposta; if (cDa.inviata?.a === m.chi) delete cDa.inviata
      const premioMio = completamento(m.u, m.chi), premioSuo = completamento(uDa, p.da)
      toccaUtente(m.chi); toccaUtente(p.da)
      return m.rispondi(`🔄 *SCAMBIO FATTO!*\n${tag(m.chi)} riceve ${rigaCarta(mia)}\n${tag(p.da)} riceve ${rigaCarta(sua)}${premioMio ? `\n🏆 ${bot.nome(m.chi)} completa la collezione: *+${num(premioMio)}* ${d}` : ''}${premioSuo ? `\n🏆 ${bot.nome(p.da)} completa la collezione: *+${num(premioSuo)}* ${d}` : ''}`, { menziona: [m.chi, p.da] })
    }
    if (a === 'annulla') {
      if (!c.inviata) stop('🔄 Non hai scambi in attesa da annullare.')
      const dest = c.inviata.a, uDest = U(m, dest), cDest = collDi(uDest)
      pulisciProposta(uDest, dest)
      if (cDest.proposta?.da === m.chi) {
        c.carte[cDest.proposta.carta] = (c.carte[cDest.proposta.carta] || 0) + 1
        delete cDest.proposta; toccaUtente(dest)
      }
      delete c.inviata; toccaUtente(m.chi)
      return m.rispondi('🔄 Scambio annullato: la carta in deposito è tornata nel tuo album.')
    }
    stop(`📖 Uso: *${P()}collezioneitalia* (album) · *pacchetto* · *doppioni* · *vendi doppioni* · *scambia <carta> @persona [carta sua]* · *accetta [carta]* · *rifiuta* · *annulla*`)
  })

  /* ================= 4) MERCATO SERIO ================= */
  const mercato = () => { const x = bot.db.doc('mercato715', 'bacheca', { seq: 0, annunci: [], storico: [] }); x.annunci ??= []; x.storico ??= []; x.seq ??= 0; return x }
  const toccaMercato = () => bot.db.tocca('mercato715', 'bacheca')
  const conferme = new Map() // chi -> {n, prezzo, codice, scade}: solo in memoria, dura 2 minuti
  const nomeBene = x => x.tipo === 'carta' ? rigaCarta(CARTE_ITALIA715.find(c => c.id === x.beneId) || { nome: x.nome, tipo: 'carta', rarita: 'comune', emoji: '🎴' }) : (PROPRIETA715.find(c => c.id === x.beneId)?.nome || x.nome)
  const rimborsaOfferte = (m, x, tranne) => {
    for (const o of x.offerte || []) if (o.da !== tranne) { const u = U(m, o.da); u.soldi += o.prezzo; toccaUtente(o.da) }
    x.offerte = []
  }
  const rendiBene = (m, x) => {
    const u = U(m, x.venditore)
    if (x.tipo === 'carta') { const c = collDi(u); c.carte[x.beneId] = (c.carte[x.beneId] || 0) + 1 }
    else { const beni = beniDi(u); if (!beni[x.beneId]) beni[x.beneId] = x.bene || { catalogo: x.beneId, dal: Date.now(), manutenzioneDa: Date.now(), debito: 0, affitto: null } }
    toccaUtente(x.venditore)
  }
  const daiBene = (m, x, compratore) => {
    const u = U(m, compratore)
    if (x.tipo === 'carta') { const c = collDi(u); c.carte[x.beneId] = (c.carte[x.beneId] || 0) + 1; return completamento(u, compratore) }
    const beni = beniDi(u)
    beni[x.beneId] = { ...(x.bene || { catalogo: x.beneId, dal: Date.now() }), affitto: null, debito: 0, manutenzioneDa: Date.now() }
    toccaUtente(compratore)
    return 0
  }
  const segnaStorico = (x, compratore, prezzo) => {
    const mk = mercato()
    mk.storico.push({ t: Date.now(), tipo: x.tipo, beneId: x.beneId, nome: x.nome, prezzo, venditore: x.venditore, compratore, modo: x.modo })
    if (mk.storico.length > MERCATO715.storicoMax) mk.storico.splice(0, mk.storico.length - MERCATO715.storicoMax)
  }
  /** chiude un affare: bene al compratore, gemme (meno la tassa) al venditore, offerte rimborsate */
  const chiudiAffare = (m, x, compratore, prezzo, gemmeGiaInDeposito) => {
    const mk = mercato(), i = mk.annunci.indexOf(x)
    if (i >= 0) mk.annunci.splice(i, 1)
    rimborsaOfferte(m, x, compratore)
    if (x.migliore && x.migliore.da !== compratore) { const u = U(m, x.migliore.da); u.soldi += x.migliore.prezzo; toccaUtente(x.migliore.da) }
    const uV = U(m, x.venditore), tassa = tassaMercato715(prezzo)
    if (!gemmeGiaInDeposito) { const uC = U(m, compratore); uC.soldi -= prezzo; toccaUtente(compratore) }
    uV.soldi += prezzo - tassa; toccaUtente(x.venditore)
    const premio = daiBene(m, x, compratore)
    segnaStorico(x, compratore, prezzo); toccaMercato()
    return { tassa, netto: prezzo - tassa, premio }
  }
  /** annunci e aste scaduti: bene indietro, gemme in deposito rimborsate, asta vinta assegnata */
  const controllaScadenze = m => {
    const mk = mercato(), ora = Date.now(), avvisi = []
    for (const x of [...mk.annunci]) {
      if (ora < x.scade) continue
      if (x.modo === 'asta' && x.migliore) {
        const { netto, tassa, premio } = chiudiAffare(m, x, x.migliore.da, x.migliore.prezzo, true)
        avvisi.push({ chat: x.chat, testo: `🔨 *ASTA CHIUSA* · annuncio ${x.n}\n${nomeBene(x)} va a ${tag(x.migliore.da)} per *${num(x.migliore.prezzo)}* ${d}\n${bot.nome(x.venditore)} incassa *${num(netto)}* ${d} (tassa mercato ${num(tassa)})${premio ? `\n🏆 Collezione completa: *+${num(premio)}* ${d}` : ''}` })
      } else {
        mk.annunci.splice(mk.annunci.indexOf(x), 1)
        rimborsaOfferte(m, x)
        if (x.migliore) { const u = U(m, x.migliore.da); u.soldi += x.migliore.prezzo; toccaUtente(x.migliore.da) }
        rendiBene(m, x); toccaMercato()
        avvisi.push({ chat: x.chat, testo: `🏪 Annuncio *${x.n}* scaduto: ${nomeBene(x)} torna a ${bot.nome(x.venditore)} e le offerte in deposito sono state rimborsate.` })
      }
    }
    return avvisi
  }
  const prezzoValido = (tipo, beneId, prezzo) => {
    if (!Number.isInteger(prezzo)) return 'Dimmi un prezzo in gemme intere.'
    if (tipo === 'carta') {
      const c = CARTE_ITALIA715.find(x => x.id === beneId)
      if (prezzo < MERCATO715.prezzoMinCarta) return `Prezzo minimo per una carta: *${MERCATO715.prezzoMinCarta}* ${d}.`
      if (prezzo > c.valore * 60) return `Troppo: per *${c.nome}* il tetto è *${num(c.valore * 60)}* ${d}.`
    } else {
      const cat = PROPRIETA715.find(x => x.id === beneId)
      if (prezzo < MERCATO715.prezzoMinProprieta) return `Prezzo minimo per una proprietà: *${MERCATO715.prezzoMinProprieta}* ${d}.`
      if (prezzo > cat.prezzo * 2) return `Troppo: per *${cat.nome}* il tetto è *${num(cat.prezzo * 2)}* ${d} (il doppio del catalogo).`
    }
    return ''
  }
  const haRilancioSu = (chi, beneId, escludiN) => mercato().annunci.some(x => x.n !== escludiN && x.tipo === 'proprieta' && x.beneId === beneId && x.migliore?.da === chi)
  const rigaAnnuncio = x => {
    const attuale = x.modo === 'asta' ? (x.migliore ? `offerta attuale *${num(x.migliore.prezzo)}* ${d} di ${bot.nome(x.migliore.da)}` : `base d’asta *${num(x.prezzo)}* ${d}`) : `*${num(x.prezzo)}* ${d}${x.offerte?.length ? ` · ${x.offerte.length} offerte (migliore ${num(Math.max(...x.offerte.map(o => o.prezzo)))})` : ''}`
    return `*${x.n}.* ${x.modo === 'asta' ? '🔨' : '🏷️'} ${nomeBene(x)}\n   ${attuale} · vende ${bot.nome(x.venditore)} · scade tra ${fraQuanto(x.scade - Date.now())}`
  }

  bot.cmd(['mercatoserio'], { cat: 'soldi', pausa: 3, desc: 'Mercato tra persone con deposito a garanzia: carte e proprietà, offerte e aste', uso: 'lista · vendi carta roma 200 · compra 3 · asta 3 500 60' }, m => {
    const avvisi = controllaScadenze(m).map(x => x.testo)
    const conAvvisi = testo => avvisi.length ? `${avvisi.join('\n\n')}\n\n${testo}` : testo
    const mk = mercato(), a = pulisci(m.arg[0] || 'lista')
    const annuncio = n => mk.annunci.find(x => x.n === n)
    const numeroDa = i => { const n = Math.floor(+m.arg[i]); if (!Number.isInteger(n) || n < 1) stop(`🔢 Dimmi il numero dell’annuncio. Lista: *${P()}mercatoserio lista*`); return n }

    if (['lista', ''].includes(a)) {
      const filtro = pulisci(m.arg[1] || '')
      const l = mk.annunci.filter(x => !filtro || (filtro.startsWith('cart') ? x.tipo === 'carta' : filtro.startsWith('prop') ? x.tipo === 'proprieta' : true))
      return m.rispondi(conAvvisi(l.length ? `🏪 *MERCATO SERIO*\nBene e gemme stanno in deposito da me finché l’affare non si chiude: niente truffe. Tassa del mercato: 5%.\n\n${l.slice(0, 20).map(rigaAnnuncio).join('\n')}\n\n▸ *${P()}mercatoserio compra <numero>*\n▸ *${P()}mercatoserio offerta <numero> <prezzo>*\n▸ *${P()}mercatoserio rilancia <numero> <prezzo>* (aste)\n▸ *${P()}mercatoserio vendi carta <nome> <prezzo>* · *vendi proprieta <id> <prezzo>*` : `🏪 *MERCATO SERIO* · nessun annuncio adesso.\n\nMetti in vendita una carta della collezione o una proprietà: il bene va in deposito da me finché non si vende o scade (7 giorni).\n▸ *${P()}mercatoserio vendi carta roma 200*\n▸ *${P()}mercatoserio vendi proprieta monolocale 150000*`))
    }
    if (a === 'storico') {
      const l = [...mk.storico].reverse()
      return m.rispondi(conAvvisi(l.length ? `🧾 *ULTIMI AFFARI DEL MERCATO* (ultimi ${MERCATO715.storicoMax})\n\n${l.slice(0, 15).map(x => `▸ ${x.tipo === 'carta' ? '🎴' : '🏠'} *${x.nome}* · *${num(x.prezzo)}* ${d} · ${bot.nome(x.venditore)} → ${bot.nome(x.compratore)}${x.modo === 'asta' ? ' · asta' : ''}`).join('\n')}` : '🧾 Nessun affare chiuso finora.'))
    }
    if (a === 'vendi') {
      const tipo = pulisci(m.arg[1] || '')
      if (!['carta', 'proprieta'].includes(tipo)) stop(`🏪 Cosa vendi?\n▸ *${P()}mercatoserio vendi carta roma 200*\n▸ *${P()}mercatoserio vendi proprieta monolocale 150000*`)
      if (mk.annunci.filter(x => x.venditore === m.chi).length >= MERCATO715.maxAnnunci) stop(`🏪 Hai già *${MERCATO715.maxAnnunci}* annunci attivi, il massimo.`)
      const prezzo = importo(m.arg.at(-1)), mezzo = m.arg.slice(2, -1).join(' ')
      let beneId, nome, bene = null
      if (tipo === 'carta') {
        const c = cartaDaTesto(mezzo), coll = collDi(m.u)
        if (!(coll.carte[c.id] > 0)) stop(`🎴 *${c.nome}* non ce l’hai nella collezione: non si vende roba che non si possiede.`)
        const guaio = prezzoValido(tipo, c.id, prezzo); if (guaio) stop(`🏪 ${guaio}`)
        if (--coll.carte[c.id] <= 0) delete coll.carte[c.id]
        beneId = c.id; nome = c.nome
      } else {
        const { bene: cat, alternative } = proprietaCatalogo715(mezzo)
        if (!cat) stop(alternative.length ? `🤔 Quale proprietà? ${alternative.map(x => `\`${x.id}\``).join(' · ')}` : `🤔 Proprietà non trovata. Le tue: *${P()}proprieta mie*`)
        const beni = beniDi(m.u), b = beni[cat.id]
        if (!b) stop(`🏠 *${cat.nome}* non è tuo: non si vende roba che non si possiede.`)
        if (b.affitto?.inquilino) stop(`🔑 *${cat.nome}* è affittato a ${bot.nome(b.affitto.inquilino)}: chiudi prima l’affitto.`)
        maturaManutenzione(m.u, m.chi)
        if (b.debito) stop(`🧾 *${cat.nome}* ha *${num(b.debito)}* ${d} di manutenzione arretrata: pagala prima di venderlo.`)
        const guaio = prezzoValido(tipo, cat.id, prezzo); if (guaio) stop(`🏪 ${guaio}`)
        bene = { ...b, affitto: null }; delete beni[cat.id]
        beneId = cat.id; nome = cat.nome.replace(/^\S+\s/, '')
      }
      const x = { n: ++mk.seq, tipo, beneId, nome, bene, venditore: m.chi, prezzo, modo: 'vendita', offerte: [], migliore: null, creato: Date.now(), scade: Date.now() + MERCATO715.durataAnnuncioMs, chat: m.chat }
      mk.annunci.push(x); toccaUtente(m.chi); toccaMercato()
      return m.rispondi(conAvvisi(`🏪 *ANNUNCIO ${x.n}* pubblicato\n${nomeBene(x)} · *${num(prezzo)}* ${d}\nIl bene è in deposito da me: non puoi venderlo due volte. Scade tra 7 giorni, poi torna a te.\n\n▸ Chi compra: *${P()}mercatoserio compra ${x.n}*\n▸ Farne un’asta: *${P()}mercatoserio asta ${x.n} ${prezzo} 60* (base e minuti)\n▸ Annullare: *${P()}mercatoserio annulla ${x.n}*`))
    }
    if (a === 'compra') {
      const x = annuncio(numeroDa(1))
      if (!x) stop('🏪 Annuncio non trovato o già chiuso. Lista: *' + P() + 'mercatoserio lista*')
      if (x.modo === 'asta') stop(`🔨 L’annuncio *${x.n}* è un’asta: rilancia con *${P()}mercatoserio rilancia ${x.n} <prezzo>*`)
      if (x.venditore === m.chi) stop('🏪 Non puoi comprare il tuo stesso annuncio.')
      if (x.tipo === 'proprieta') {
        const beni = beniDi(m.u)
        if (beni[x.beneId]) stop(`🏠 Hai già *${nomeBene(x)}*: uno per modello.`)
        if (Object.keys(beni).length >= MAX_PROPRIETA715) stop(`🏠 Hai già *${MAX_PROPRIETA715}* beni, il massimo.`)
        if (haRilancioSu(m.chi, x.beneId, x.n)) stop(`🔨 Sei già in testa a un’asta per *${nomeBene(x)}*: aspetta che si chiuda.`)
      }
      if (m.u.soldi < x.prezzo) stop(`💸 Costa *${num(x.prezzo)}* ${d}, in tasca hai *${num(m.u.soldi)}*.`)
      if (x.prezzo > MERCATO715.confermaSopra) {
        const codice = String(tra(100000, 999999))
        conferme.set(m.chi, { n: x.n, prezzo: x.prezzo, codice, scade: Date.now() + MERCATO715.attesaConfermaMs })
        return m.rispondi(conAvvisi(`⚠️ *ACQUISTO GROSSO*: ${nomeBene(x)} per *${num(x.prezzo)}* ${d} da ${bot.nome(x.venditore)}.\nPer confermare entro 2 minuti scrivi:\n*${P()}mercatoserio conferma ${codice}*\nSe non confermi, non succede niente.`))
      }
      const { netto, tassa, premio } = chiudiAffare(m, x, m.chi, x.prezzo, false)
      return m.rispondi(conAvvisi(`🤝 *AFFARE FATTO!*\n${nomeBene(x)} è tuo per *${num(x.prezzo)}* ${d}\n${bot.nome(x.venditore)} incassa *${num(netto)}* ${d} (tassa mercato ${num(tassa)}).${premio ? `\n🏆 Collezione completa: *+${num(premio)}* ${d}` : ''}`), { menziona: [x.venditore] })
    }
    if (a === 'conferma') {
      const attesa = conferme.get(m.chi)
      if (!attesa || Date.now() > attesa.scade) { conferme.delete(m.chi); stop(`⏳ Nessuna conferma in attesa (o è scaduta). Ricomincia da *${P()}mercatoserio compra <numero>*`) }
      if (String(m.arg[1] || '') !== attesa.codice) stop('🔢 Codice sbagliato: controlla il messaggio di conferma.')
      conferme.delete(m.chi)
      const x = annuncio(attesa.n)
      if (!x || x.modo !== 'vendita' || x.prezzo !== attesa.prezzo || x.venditore === m.chi) stop('🏪 L’annuncio è cambiato o non c’è più: niente acquisto, nessuna gemma mossa.')
      if (x.tipo === 'proprieta' && (beniDi(m.u)[x.beneId] || Object.keys(beniDi(m.u)).length >= MAX_PROPRIETA715 || haRilancioSu(m.chi, x.beneId, x.n))) stop('🏠 Non puoi prendere questa proprietà adesso (già tua, troppi beni o asta in corso): niente acquisto.')
      if (m.u.soldi < x.prezzo) stop(`💸 Non hai più abbastanza gemme in tasca (${num(m.u.soldi)} su ${num(x.prezzo)}): niente acquisto.`)
      const { netto, tassa, premio } = chiudiAffare(m, x, m.chi, x.prezzo, false)
      return m.rispondi(conAvvisi(`🤝 *AFFARE CONFERMATO!*\n${nomeBene(x)} è tuo per *${num(x.prezzo)}* ${d}\n${bot.nome(x.venditore)} incassa *${num(netto)}* ${d} (tassa mercato ${num(tassa)}).${premio ? `\n🏆 Collezione completa: *+${num(premio)}* ${d}` : ''}`), { menziona: [x.venditore] })
    }
    if (a === 'offerta') {
      const x = annuncio(numeroDa(1)), prezzo = importo(m.arg[2])
      if (!x) stop('🏪 Annuncio non trovato o già chiuso.')
      if (x.modo === 'asta') stop(`🔨 È un’asta: usa *${P()}mercatoserio rilancia ${x.n} <prezzo>*`)
      if (x.venditore === m.chi) stop('🏪 Non puoi fare offerte sul tuo annuncio.')
      if (x.tipo === 'proprieta' && (beniDi(m.u)[x.beneId] || Object.keys(beniDi(m.u)).length >= MAX_PROPRIETA715 || haRilancioSu(m.chi, x.beneId, x.n))) stop('🏠 Non puoi prendere questa proprietà (già tua, troppi beni o asta in corso).')
      if (!Number.isInteger(prezzo) || prezzo < Math.ceil(x.prezzo / 2) || prezzo >= x.prezzo) stop(`🏪 L’offerta va da *${num(Math.ceil(x.prezzo / 2))}* a *${num(x.prezzo - 1)}* ${d} (al prezzo pieno si compra diretto: *${P()}mercatoserio compra ${x.n}*)`)
      const vecchia = (x.offerte || []).find(o => o.da === m.chi)
      if (!vecchia && (x.offerte || []).length >= MERCATO715.maxOfferte) stop('🏪 Troppe offerte su questo annuncio.')
      if (m.u.soldi + (vecchia?.prezzo || 0) < prezzo) stop(`💸 In tasca hai *${num(m.u.soldi)}* ${d}: l’offerta va in deposito subito, servono gemme vere del gioco.`)
      if (vecchia) { m.u.soldi += vecchia.prezzo; x.offerte = x.offerte.filter(o => o !== vecchia) }
      m.u.soldi -= prezzo; x.offerte.push({ da: m.chi, prezzo, t: Date.now() })
      toccaUtente(m.chi); toccaMercato()
      return m.rispondi(conAvvisi(`🤝 Offerta di *${num(prezzo)}* ${d} per ${nomeBene(x)} (annuncio ${x.n}): gemme in deposito da me.\n${tag(x.venditore)}, per accettare: *${P()}mercatoserio accetta ${x.n}* (prende l’offerta migliore) oppure *accetta ${x.n} ${prezzo}*.\nSe l’annuncio scade o viene venduto ad altri, l’offerta ti viene rimborsata.`), { menziona: [x.venditore] })
    }
    if (a === 'accetta') {
      const inizio = pulisci(m.arg[1] || '') === 'offerta' ? 2 : 1
      const mieiConOfferte = mk.annunci.filter(x => x.venditore === m.chi && x.offerte?.length)
      const x = m.arg[inizio] ? annuncio(numeroDa(inizio)) : (mieiConOfferte.length === 1 ? mieiConOfferte[0] : null)
      if (!x && !m.arg[inizio]) stop(`🏪 Dimmi il numero dell’annuncio: *${P()}mercatoserio accetta <numero>*${mieiConOfferte.length ? `\nI tuoi annunci con offerte: ${mieiConOfferte.map(y => y.n).join(' · ')}` : ''}`)
      if (!x) stop('🏪 Annuncio non trovato o già chiuso.')
      if (x.venditore !== m.chi) stop('🏪 Solo chi vende può accettare un’offerta.')
      if (x.modo === 'asta') stop('🔨 Un’asta si chiude da sola alla scadenza: niente accettazioni a mano.')
      if (!x.offerte?.length) stop(`🏪 Nessuna offerta sull’annuncio *${x.n}*.`)
      const voluto = m.arg[inizio + 1] ? importo(m.arg[inizio + 1]) : null
      const scelta = voluto ? x.offerte.find(o => o.prezzo === voluto) : [...x.offerte].sort((p, q) => q.prezzo - p.prezzo)[0]
      if (!scelta) stop(`🏪 Nessuna offerta da *${num(voluto)}* ${d} su questo annuncio. Offerte: ${x.offerte.map(o => num(o.prezzo)).join(' · ')}`)
      if (x.tipo === 'proprieta') {
        const beniCompratore = beniDi(U(m, scelta.da))
        if (beniCompratore[x.beneId] || Object.keys(beniCompratore).length >= MAX_PROPRIETA715 || haRilancioSu(scelta.da, x.beneId, x.n)) stop('🏠 Chi ha offerto non può prendere questa proprietà adesso (già sua, troppi beni o asta in corso).')
      }
      const compratore = scelta.da, prezzo = scelta.prezzo
      const { netto, tassa, premio } = chiudiAffare(m, x, compratore, prezzo, true)
      return m.rispondi(conAvvisi(`🤝 *OFFERTA ACCETTATA!*\n${nomeBene(x)} va a ${tag(compratore)} per *${num(prezzo)}* ${d} (erano già in deposito)\nIncassi *${num(netto)}* ${d} (tassa mercato ${num(tassa)}). Le altre offerte sono state rimborsate.${premio ? `\n🏆 ${bot.nome(compratore)} completa la collezione: *+${num(premio)}* ${d}` : ''}`), { menziona: [compratore] })
    }
    if (a === 'asta') {
      const x = annuncio(numeroDa(1)), base = importo(m.arg[2]), minuti = Math.floor(+m.arg[3])
      if (!x) stop('🏪 Annuncio non trovato o già chiuso.')
      if (x.venditore !== m.chi) stop('🏪 Solo chi vende può farne un’asta.')
      if (x.modo === 'asta') stop(`🔨 L’annuncio *${x.n}* è già un’asta.`)
      const guaio = prezzoValido(x.tipo, x.beneId, base); if (guaio) stop(`🔨 ${guaio}`)
      if (!Number.isInteger(minuti) || minuti < 1 || minuti > 10080) stop(`🔨 Dimmi i minuti dell’asta, da 1 a 10080 (7 giorni). Esempio: *${P()}mercatoserio asta ${x.n} ${base || 500} 60*`)
      rimborsaOfferte(m, x)
      x.modo = 'asta'; x.prezzo = base; x.migliore = null; x.scade = Date.now() + minuti * 6e4
      toccaMercato()
      return m.rispondi(conAvvisi(`🔨 *ASTA APERTA* · annuncio ${x.n}\n${nomeBene(x)} · base *${num(base)}* ${d} · chiude tra *${minuti} minuti*\nLe offerte precedenti sono state rimborsate. Chi rilancia mette le gemme in deposito: chi viene superato le riavrà subito.\n👉 *${P()}mercatoserio rilancia ${x.n} <prezzo>*`))
    }
    if (a === 'rilancia') {
      const x = annuncio(numeroDa(1)), prezzo = importo(m.arg[2])
      if (!x) stop('🏪 Annuncio non trovato o già chiuso.')
      if (x.modo !== 'asta') stop(`🏪 L’annuncio *${x.n}* non è un’asta: compralo o fai un’offerta.`)
      if (x.venditore === m.chi) stop('🔨 Non puoi rilanciare sulla tua asta.')
      if (x.tipo === 'proprieta' && (beniDi(m.u)[x.beneId] || Object.keys(beniDi(m.u)).length >= MAX_PROPRIETA715)) stop('🏠 Non puoi prendere questa proprietà (già tua o troppi beni).')
      const minimo = x.migliore ? x.migliore.prezzo + Math.max(10, Math.ceil(x.migliore.prezzo * 0.05)) : x.prezzo
      if (!Number.isInteger(prezzo) || prezzo < minimo) stop(`🔨 Rilancio minimo: *${num(minimo)}* ${d}.`)
      const guaio = prezzoValido(x.tipo, x.beneId, prezzo); if (guaio) stop(`🔨 ${guaio}`)
      const miaVecchia = x.migliore?.da === m.chi ? x.migliore.prezzo : 0
      if (m.u.soldi + miaVecchia < prezzo) stop(`💸 In tasca hai *${num(m.u.soldi)}* ${d}: il rilancio va in deposito subito.`)
      const superato = x.migliore && x.migliore.da !== m.chi ? x.migliore : null
      if (superato) { const u = U(m, superato.da); u.soldi += superato.prezzo; toccaUtente(superato.da) }
      m.u.soldi -= prezzo - miaVecchia
      x.migliore = { da: m.chi, prezzo, t: Date.now() }
      if (x.scade - Date.now() < 2 * 6e4) x.scade = Date.now() + 2 * 6e4 // niente colpi all'ultimo secondo
      toccaUtente(m.chi); toccaMercato()
      return m.rispondi(conAvvisi(`🔨 Rilancio di *${num(prezzo)}* ${d} su ${nomeBene(x)} (annuncio ${x.n}): sei in testa.${superato ? `\n${tag(superato.da)} è stato superato e rimborsato.` : ''}\nL’asta chiude tra *${fraQuanto(x.scade - Date.now())}*.`), { menziona: superato ? [superato.da] : [] })
    }
    if (a === 'annulla') {
      const x = annuncio(numeroDa(1))
      if (!x) stop('🏪 Annuncio non trovato o già chiuso.')
      if (x.venditore !== m.chi) stop('🏪 Solo chi vende può annullare il suo annuncio.')
      if (x.modo === 'asta' && x.migliore) stop('🔨 Un’asta con rilanci non si annulla: chi ha messo le gemme in deposito va rispettato.')
      mk.annunci.splice(mk.annunci.indexOf(x), 1)
      rimborsaOfferte(m, x); rendiBene(m, x); toccaMercato()
      return m.rispondi(conAvvisi(`🏪 Annuncio *${x.n}* annullato: ${nomeBene(x)} torna a te e le offerte sono state rimborsate.`))
    }
    stop(`🏪 Uso: *${P()}mercatoserio lista* · *vendi carta <nome> <prezzo>* · *vendi proprieta <id> <prezzo>* · *compra <numero>* · *offerta <numero> <prezzo>* · *accetta <numero> [prezzo]* · *asta <numero> <base> <minuti>* · *rilancia <numero> <prezzo>* · *storico* · *annulla <numero>*`)
  })

  /* scadenze anche senza comandi: raid finiti, annunci e aste chiusi, scambi scaduti */
  if (typeof bot.ogniMinuto === 'function') bot.ogniMinuto(() => {
    for (const [chat, r] of bot.db.tutti('raid715')) if (r && Date.now() >= r.scade) annuncia(chat, chiudiRaid(chat, r, false, null))
    for (const avviso of controllaScadenze(null)) annuncia(avviso.chat, avviso.testo)
    for (const [id, u] of bot.db.tutti('utente')) {
      const p = u?.collezione715?.proposta
      if (p && Date.now() >= p.scade) { pulisciProposta(u, id); annuncia(p.chat, `🔄 Scambio scaduto: la carta in deposito è tornata a ${bot.nome(p.da)}.`) }
    }
    for (const [chi, attesa] of conferme) if (Date.now() > attesa.scade) conferme.delete(chi)
  })
}
