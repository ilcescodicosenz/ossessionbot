// Ossession Bot 7.15.0 — affidabilità: tempi dei comandi, controllo identità LID,
// registro admin esportabile, backup cifrato con ripristino confermato, pannello
// in file e stato dei moduli (safe-mode).
// Autore: Cesco. Italiano nazionale.
//
// Integrazione: carica.js importa questo modulo per ultimo (dopo economia715 e
// giochi715) dentro il safe-mode che riempie bot.moduliRotti. Essendo l'ultimo,
// qui si avvolgono i fai di TUTTI i comandi già registrati per misurarne i tempi
// in bot.tempi715, senza cambiare comportamento né errori.
// .velocita oggi è un alias di .ping (vecchi.js): come già fatto per .pannello
// in pannello714, l'alias viene spostato su questo comando; .ping resta com'è.
//
// Sicurezza, in breve:
// - backup e ripristino solo proprietario, solo in privato, password mai nei log
//   e mai ripetuta nelle risposte; il ripristino chiede un codice di conferma
//   valido 5 minuti prima di sostituire qualsiasi cosa.
// - nel backup NON entrano: tipo 'sistema' (configurazione e segreti), sessione
//   WhatsApp, chiavi di cfg. Entrano invece alias/numero (servono a ricollegare
//   LID e numeri dopo un ripristino): stanno solo dentro il file cifrato.
// - log esportato, pannello in file e risposte di stato mascherano numeri, link
//   e segreti; il pannello web vero resta solo su 127.0.0.1, qui si genera
//   soltanto una fotografia HTML statica da mandare come documento.
import { createCipheriv, createDecipheriv, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { stop } from '../core.js'
import { pulisci, num, taglia, durata } from '../util.js'

/* ---------- aiutanti puri, provabili con un bot finto ---------- */

const sicuro = (f, ripiego) => { try { const v = f(); return v === undefined || v === null ? ripiego : v } catch { return ripiego } }
const coppie = x => x instanceof Map ? [...x.entries()] : Array.isArray(x) ? x : x && typeof x === 'object' ? Object.entries(x) : []
const valori = x => x instanceof Map ? [...x.values()] : Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : []
export const escHtml715 = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** maschera link, numeri di telefono, codici WhatsApp e segreti in un testo da mostrare o esportare */
export const maschera715 = testo => String(testo ?? '')
  .replace(/\b(password|passwd|parola chiave|token|segreto|secret|api[_-]?key|chiave)\s*[:=]\s*\S+/gi, '$1=•••')
  .replace(/\bBearer\s+\S+/gi, 'Bearer •••')
  .replace(/(?:https?:\/\/|www\.)[^\s<>()[\]{}"']+/gi, '[link]')
  .replace(/\b(?:chat\.whatsapp\.com|wa\.me|whatsapp\.com\/channel)\/[^\s<>()[\]{}"']+/gi, '[link]')
  .replace(/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, '[email]')
  .replace(/\d{5,}@(?:lid|s\.whatsapp\.net|c\.us|g\.us)\b/gi, '•••')
  .replace(/@\d{6,}/g, '@•••')
  .replace(/\+?\d(?:[\s().-]*\d){8,}/g, x => /^\d{4}-\d{2}-\d{2}/.test(x) ? x : '•••')
  .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '•••')

/** normalizza un codice WhatsApp come fa il nucleo (bot.norma) e dice di che tipo è.
    Non espone niente: restituisce solo la forma normalizzata e la classificazione. */
export const normalizzaId715 = id => {
  const grezzo = String(id ?? '').trim()
  if (!grezzo) return { id: '', utente: '', server: '', tipo: 'vuoto' }
  const [u, s] = grezzo.split('@')
  const utente = (u || '').split(':')[0].split('_')[0]
  const server = s === 'c.us' ? 's.whatsapp.net' : (s || '')
  const tipo = server === 'lid' ? 'lid' : server === 's.whatsapp.net' ? 'numero' : server === 'g.us' ? 'gruppo' : 'altro'
  return { id: server ? utente + '@' + server : utente, utente, server, tipo }
}

/** conteggi identità dei partecipanti di un gruppo, senza esporre numeri:
    chi ha il LID, chi ha il numero noto, chi li ha collegati tutti e due. */
export const conteggiLid715 = (bot, partecipanti) => {
  const lista = Array.isArray(partecipanti) ? partecipanti : []
  let conLid = 0, conNumero = 0, collegati = 0, admin = 0
  for (const p of lista) {
    if (!p || typeof p !== 'object') continue
    if (p.admin) admin++
    const forme = [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(normalizzaId715)
    let lid = forme.some(f => f.tipo === 'lid')
    let numero = forme.some(f => f.tipo === 'numero')
    if (!numero && bot && typeof bot.numero === 'function') numero = forme.some(f => f.id && sicuro(() => bot.numero(f.id), ''))
    if (!lid && bot && typeof bot.id === 'function') lid = forme.some(f => f.id && normalizzaId715(sicuro(() => bot.id(f.id), '')).tipo === 'lid')
    if (lid) conLid++
    if (numero) conNumero++
    if (lid && numero) collegati++
  }
  const totale = lista.filter(p => p && typeof p === 'object').length
  return { totale, admin, conLid, conNumero, collegati, soloLid: conLid - collegati, senzaNumero: totale - conNumero, senzaCollegamento: totale - collegati }
}

const AZIONI715 = { warn: 'avvertimento', kick: 'rimozione', remove: 'rimozione', ban: 'ban', unban: 'ban tolto', mute: 'silenzio', smuta: 'silenzio tolto', unwarn: 'avvertimento tolto', promote: 'promozione ad admin', demote: 'admin tolto', chiusura: 'gruppo chiuso', apertura: 'gruppo aperto', protezione: 'protezione', appello: 'contestazione', filtro: 'filtro' }
const dataOra715 = (bot, t) => {
  const o = sicuro(() => bot.oraLocale(t), null)
  if (o && o.giorno) return `${o.giorno} ${o.ora || ''}`.trim()
  const d = new Date(t || 0)
  return Number.isNaN(d.getTime()) ? 'data ignota' : d.toISOString().slice(0, 16).replace('T', ' ')
}
const nomeSicuro715 = (bot, id) => {
  if (!id || id === 'bot' || sicuro(() => bot.isIo(id), false)) return maschera715(bot?.cfg?.nome || 'Ossession Bot')
  return maschera715(taglia(sicuro(() => bot.nome(id), '') || 'utente', 40)) || 'utente'
}

/** il registro admin come testo da esportare: nomi e azioni, mai numeri, link o segreti.
    chat può essere l'id del gruppo o l'oggetto gruppo; registro è m.c.registro. */
export const testoLog715 = (bot, chat, registro) => {
  const id = typeof chat === 'string' ? chat : chat?.id || ''
  const soggetto = maschera715(taglia((typeof chat === 'object' && chat?.subject) || sicuro(() => bot.gruppi.get(id)?.subject, '') || 'gruppo', 80))
  const righe = (Array.isArray(registro) ? registro : []).filter(r => r && typeof r === 'object')
  const testa = [
    'Registro admin — ' + soggetto,
    'Esportato il ' + dataOra715(bot, Date.now()) + ' · ' + righe.length + (righe.length === 1 ? ' azione' : ' azioni'),
    'Numeri di telefono, link e segreti sono mascherati.',
    '',
  ]
  if (!righe.length) return [...testa, 'Registro ancora vuoto.'].join('\n')
  return [...testa, ...righe.map(r => {
    const azione = AZIONI715[r.action] || maschera715(taglia(String(r.action || 'azione'), 30))
    const chi = nomeSicuro715(bot, r.a)
    const bersagli = (Array.isArray(r.v) ? r.v : []).filter(Boolean).slice(0, 5).map(v => nomeSicuro715(bot, v))
    const motivo = r.motivo ? ' — ' + maschera715(taglia(String(r.motivo), 200)) : ''
    return `${dataOra715(bot, r.t)} · ${chi} · ${azione}${bersagli.length ? ' → ' + bersagli.join(', ') : ''}${motivo}`
  })].join('\n')
}

/* ---------- backup cifrato: AES-256-GCM, chiave da password con scrypt ---------- */

export const FORMATO_BACKUP715 = 'ossession-backup'
const MAGIA715 = Buffer.from('OSSBK715', 'ascii') // 8 byte: firma del formato, anche dato autenticato
const SALT715 = 16, IV715 = 12, TAG715 = 16
const TESTA715 = MAGIA715.length + SALT715 + IV715 + TAG715
const MAX_BACKUP715 = 100 * 1024 * 1024
const chiave715 = (password, salt) => scryptSync(String(password), salt, 32, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })

/** cifra un oggetto in un Buffer .ossession-backup. La password non viene salvata da nessuna parte. */
export const cifraBackup715 = (oggetto, password) => {
  if (!oggetto || typeof oggetto !== 'object') throw Error('Backup: niente da cifrare.')
  if (typeof password !== 'string' || password.length < 8) throw Error('Backup: la password deve avere almeno 8 caratteri.')
  const salt = randomBytes(SALT715), iv = randomBytes(IV715)
  const cifra = createCipheriv('aes-256-gcm', chiave715(password, salt), iv)
  cifra.setAAD(MAGIA715)
  const corpo = Buffer.concat([cifra.update(Buffer.from(JSON.stringify(oggetto), 'utf8')), cifra.final()])
  return Buffer.concat([MAGIA715, salt, iv, cifra.getAuthTag(), corpo])
}

/** decifra un backup (Buffer, Uint8Array o stringa base64). Password sbagliata o file
    modificato danno lo stesso errore chiaro: il tag GCM verifica l'integrità. */
export const decifraBackup715 = (dati, password) => {
  if (typeof password !== 'string' || !password) throw Error('Ripristino: manca la password del backup.')
  let b
  if (Buffer.isBuffer(dati)) b = dati
  else if (dati instanceof Uint8Array) b = Buffer.from(dati)
  else if (typeof dati === 'string') {
    const s = dati.replace(/\s+/g, '')
    b = /^[A-Za-z0-9+/=]+$/.test(s) && s.length % 4 === 0 ? Buffer.from(s, 'base64') : Buffer.from(dati.trim(), 'utf8')
  } else throw Error('Ripristino: il file del backup non si legge.')
  if (b.length > MAX_BACKUP715) throw Error('Ripristino: file troppo grande, non sembra un backup del bot.')
  if (b.length <= TESTA715 || !b.subarray(0, MAGIA715.length).equals(MAGIA715))
    throw Error('Ripristino: questo non è un file .ossession-backup (o è rovinato).')
  const salt = b.subarray(MAGIA715.length, MAGIA715.length + SALT715)
  const iv = b.subarray(MAGIA715.length + SALT715, MAGIA715.length + SALT715 + IV715)
  const tag = b.subarray(MAGIA715.length + SALT715 + IV715, TESTA715)
  let chiaro
  try {
    const decifra = createDecipheriv('aes-256-gcm', chiave715(password, salt), iv)
    decifra.setAAD(MAGIA715)
    decifra.setAuthTag(tag)
    chiaro = Buffer.concat([decifra.update(b.subarray(TESTA715)), decifra.final()])
  } catch { throw Error('Ripristino: password sbagliata, oppure file rovinato o modificato. Non ho toccato niente.') }
  try { return JSON.parse(chiaro.toString('utf8')) } catch { throw Error('Ripristino: dentro il file non c’è un backup leggibile. Non ho toccato niente.') }
}

/** tipi dell'archivio che entrano nel backup. Fuori restano di proposito:
    'sistema' (configurazione e segreti), guasti/uso/conta (statistiche ed errori),
    segreta/massa/segno (stati temporanei). Sessione WhatsApp e chiavi di cfg non
    stanno nell'archivio e non vengono mai lette. alias/numero entrano perché senza
    di loro, dopo un ripristino, LID e numeri non si ricollegano: restano però solo
    dentro il file cifrato. */
export const TIPI_BACKUP715 = [
  'utente', 'chat', 'membro', 'clan', 'alias', 'numero', 'bandito', 'codice', 'permesso',
  'uscita', 'usciti', 'ombra', 'usciamo', 'programma', 'storie', 'saga', 'debito',
  'albumgruppo', 'segnalazione', 'scommesse', 'presenti', 'penitenza', 'isola',
  'campionato', 'busta', 'promemoria', 'partita', 'orari', 'diario', 'capodanno',
  'vita', 'scudo', 'rivista', 'ricordi', 'partitevere', 'movimenti', 'film',
  'cronologia', 'creatura', 'confessione', 'blocchi', 'reportsett', 'regali',
  'parolagiorno', 'mercato', 'legame', 'indole', 'gruppisett', 'fondo', 'faro',
  'fanta714', 'falo', 'derby', 'cuore', 'coppie', 'comune', 'clima', 'capsula',
  'calcio', 'bingo', 'anima', 'verbali', 'usati', 'sogno', 'sfocato', 'cestino714',
  'muto_anonimo', 'no_buio', 'raid715', 'mercato715', 'personaggi715', 'torneo715', 'missioni716', 'eventi716', 'baratti716', 'note717', 'stickerpack717',
]
const TIPI_SET715 = new Set(TIPI_BACKUP715)
const CHIAVI_VIETATE715 = new Set(['__proto__', 'constructor', 'prototype'])
const pulisciDoc715 = v => {
  if (Array.isArray(v)) return v.map(pulisciDoc715)
  if (v && typeof v === 'object') {
    const o = {}
    for (const [k, x] of Object.entries(v)) if (!CHIAVI_VIETATE715.has(k)) o[k] = pulisciDoc715(x)
    return o
  }
  return v
}
const versioneBot715 = bot => sicuro(() => bot.aggiornatore.qui().versione, '') || bot?.versione || bot?.cfg?.versione || ''

/** fotografia dell'archivio, solo tipi noti letti con bot.db.tutti (niente interni del db) */
export const snapshot715 = (bot, ora = Date.now()) => {
  const tipi = {}
  for (const tipo of TIPI_BACKUP715) {
    const righe = coppie(sicuro(() => bot.db.tutti(tipo), []))
      .filter(([id, doc]) => typeof id === 'string' && doc && typeof doc === 'object' && !Array.isArray(doc))
      .map(([id, doc]) => [id, pulisciDoc715(JSON.parse(JSON.stringify(doc)))])
    if (righe.length) tipi[tipo] = righe
  }
  return { formato: FORMATO_BACKUP715, versioneFormato: 1, creato: new Date(ora).toISOString(), versioneBot: versioneBot715(bot) || '7.15.0', tipi }
}

/** valida uno snapshot decifrato e lo normalizza: solo tipi noti, documenti puliti.
    Un backup costruito a mano non può infilare 'sistema' né chiavi pericolose. */
export const validaSnapshot715 = oggetto => {
  if (!oggetto || typeof oggetto !== 'object' || Array.isArray(oggetto)) throw Error('Ripristino: dentro il file non c’è un backup del bot.')
  if (oggetto.formato !== FORMATO_BACKUP715) throw Error('Ripristino: questo file non è un backup di Ossession Bot.')
  const grezzi = oggetto.tipi && typeof oggetto.tipi === 'object' ? oggetto.tipi : {}
  const tipi = {}, ignorati = []
  for (const [tipo, contenuto] of Object.entries(grezzi)) {
    if (!TIPI_SET715.has(tipo)) { ignorati.push(tipo); continue }
    const righe = coppie(contenuto)
      .filter(([id, doc]) => typeof id === 'string' && id && doc && typeof doc === 'object' && !Array.isArray(doc))
      .map(([id, doc]) => [id, pulisciDoc715(doc)])
    if (righe.length) tipi[tipo] = righe
  }
  if (!Object.keys(tipi).length) throw Error('Ripristino: il backup è vuoto, non c’è niente da ripristinare.')
  return { formato: FORMATO_BACKUP715, versioneFormato: oggetto.versioneFormato || 1, creato: String(oggetto.creato || ''), versioneBot: String(oggetto.versioneBot || ''), tipi, ignorati }
}

/** conteggi per tipo di uno snapshot (per riepiloghi e conferme) */
export const riepilogoBackup715 = snapshot => {
  const tipi = coppie(snapshot?.tipi).map(([tipo, righe]) => [tipo, Array.isArray(righe) ? righe.length : coppie(righe).length])
    .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  return { tipi, totale: tipi.reduce((n, [, x]) => n + x, 0) }
}

/** applica uno snapshot già validato: per ogni tipo presente cancella i documenti
    attuali e mette quelli del backup. I tipi assenti dal backup restano come sono. */
export const applicaSnapshot715 = (bot, snapshot) => {
  const pulito = validaSnapshot715(snapshot)
  for (const [tipo, righe] of Object.entries(pulito.tipi)) {
    for (const [id] of coppie(sicuro(() => bot.db.tutti(tipo), []))) bot.db.elimina(tipo, id)
    for (const [id, doc] of righe) {
      const d = bot.db.doc(tipo, id)
      for (const k of Object.keys(d)) delete d[k]
      Object.assign(d, pulisciDoc715(JSON.parse(JSON.stringify(doc))))
      bot.db.tocca?.(tipo, id)
    }
  }
  bot.db.salva?.()
  return riepilogoBackup715(pulito)
}

/* ---------- tempi dei comandi ---------- */

/** avvolge una sola volta il fai di tutti i comandi registrati e accumula in
    bot.tempi715: Map nome -> { n, tot, max, ultimo, chat: Map chat -> { n, tot, max } }.
    Comportamento, valori restituiti ed errori restano identici. */
export const avvolgiTempi715 = bot => {
  const tempi = bot.tempi715 instanceof Map ? bot.tempi715 : (bot.tempi715 = new Map())
  if (bot._tempi715Avvolti) return tempi
  bot._tempi715Avvolti = true
  const segna = (nome, chat, ms) => {
    let t = tempi.get(nome)
    if (!t) tempi.set(nome, t = { n: 0, tot: 0, max: 0, ultimo: 0, chat: new Map() })
    t.n++; t.tot += ms; t.max = Math.max(t.max, ms); t.ultimo = ms
    if (chat) {
      let c = t.chat.get(chat)
      if (!c) {
        if (t.chat.size >= 1000) t.chat.delete(t.chat.keys().next().value)
        t.chat.set(chat, c = { n: 0, tot: 0, max: 0 })
      }
      c.n++; c.tot += ms; c.max = Math.max(c.max, ms)
    }
  }
  for (const c of valori(bot.comandi)) {
    if (!c || typeof c.fai !== 'function' || c._tempi715) continue
    const fai = c.fai, nome = c.nome || 'comando'
    c._tempi715 = true
    c.fai = function (...argomenti) {
      const inizio = performance.now(), chat = argomenti[0]?.chat || ''
      const fine = () => { try { segna(nome, chat, Math.max(0, performance.now() - inizio)) } catch { /* misurare non deve rompere il comando */ } }
      let r
      try { r = fai.apply(this, argomenti) } catch (e) { fine(); throw e }
      if (r && typeof r.then === 'function') return r.then(v => { fine(); return v }, e => { fine(); throw e })
      fine()
      return r
    }
  }
  return tempi
}

const ms715 = ms => ms >= 10000 ? (ms / 1000).toFixed(1).replace('.', ',') + ' s' : Math.round(ms) + ' ms'
const etichettaChat715 = (bot, chat) => {
  const g = sicuro(() => bot.gruppi.get(chat), null)
  if (g?.subject) return maschera715(taglia(g.subject, 40))
  if (String(chat).endsWith('@g.us')) return 'un gruppo'
  return 'chat privata'
}
const moduliRotti715 = bot => (Array.isArray(bot?.moduliRotti) ? bot.moduliRotti : []).filter(x => x && typeof x === 'object')
const rigaModuli715 = bot => {
  const rotti = moduliRotti715(bot)
  return rotti.length
    ? `🧩 Moduli non caricati (safe-mode): *${rotti.length}* — ${rotti.slice(0, 5).map(x => maschera715(taglia(String(x.nome || 'modulo'), 30))).join(', ')}${rotti.length > 5 ? '…' : ''} · dettaglio: *${bot?.cfg?.prefisso || '.'}modulistato*`
    : '🧩 Moduli: tutti caricati.'
}

/** testo di .velocita: comandi lenti, tempi IA, coda, gruppi pesanti, moduli rotti */
export const testoVelocita715 = (bot, ora = Date.now()) => {
  const P = bot?.cfg?.prefisso || '.'
  const tempi = bot?.tempi715 instanceof Map ? [...bot.tempi715.entries()] : []
  const usati = tempi.filter(([, t]) => t && t.n > 0)
  const lenti = [...usati].sort((a, b) => b[1].tot / b[1].n - a[1].tot / a[1].n).slice(0, 10)
  const perChat = new Map()
  for (const [, t] of usati) for (const [chat, c] of coppie(t.chat)) {
    const x = perChat.get(chat) || { n: 0, tot: 0, max: 0 }
    x.n += c.n; x.tot += c.tot; x.max = Math.max(x.max, c.max); perChat.set(chat, x)
  }
  const pesanti = [...perChat.entries()].sort((a, b) => b[1].tot - a[1].tot).slice(0, 5)
  const tempiIa = coppie(bot?.ai?.tempi).filter(([, ms]) => Number.isFinite(+ms) && +ms > 0).sort((a, b) => b[1] - a[1])
  const scorta = sicuro(() => bot.ai.scorta(), null)
  return [
    `⚡ *VELOCITÀ DEL BOT*${versioneBot715(bot) ? ' · versione ' + versioneBot715(bot) : ''}`,
    `⏱️ Acceso da ${bot?.avvio ? durata(ora - bot.avvio) : 'poco'} · messaggi ${num(bot?.conta?.messaggi || 0)} · comandi ${num(bot?.conta?.comandi || 0)} · errori ${num(bot?.conta?.errori || 0)}`,
    `📬 In coda adesso: *${bot?.inCoda || 0}* · comandi registrati: ${bot?.comandi?.size ?? '—'} · gruppi: ${bot?.gruppi?.size ?? '—'}`,
    '',
    lenti.length ? '🐢 *Comandi più lenti* (media · massimo · volte)' : '🐢 Tempi dei comandi: ancora nessuna misura da quando sono acceso. Usa qualche comando e riprova.',
    ...lenti.map(([nome, t], i) => `${i + 1}. *${P}${nome}* · media ${ms715(t.tot / t.n)} · max ${ms715(t.max)} · ${num(t.n)} ${t.n === 1 ? 'volta' : 'volte'}`),
    ...(pesanti.length ? ['', '🏋️ *Chat più pesanti* (tempo totale dei comandi)', ...pesanti.map(([chat, c], i) => `${i + 1}. *${etichettaChat715(bot, chat)}* · ${ms715(c.tot)} in ${num(c.n)} comandi · max ${ms715(c.max)}`)] : []),
    '',
    tempiIa.length
      ? `🧠 *Tempi IA* (media recente per servizio)\n${tempiIa.map(([s, ms]) => `▸ ${maschera715(taglia(String(s), 30))}: ${ms715(+ms)}`).join('\n')}`
      : `🧠 IA: ${bot?.ai ? 'nessun tempo misurato da quando sono acceso' : 'non collegata'} · dettaglio: *${P}statoia*`,
    ...(scorta ? [`🧠 Scorta IA: *${scorta.vivi?.length || 0}* funzionanti su ${scorta.miei?.length || 0} con la chiave · ${scorta.rete?.length || 0} di riserva senza chiave${scorta.mancano?.length ? ` · ${scorta.mancano.length} da aggiungere` : ''}`] : []),
    rigaModuli715(bot),
  ].join('\n')
}

/** testo di .modulistato: safe-mode, moduli rotti in caricamento */
export const testoModuli715 = (bot, ora = Date.now()) => {
  const rotti = moduliRotti715(bot)
  if (!rotti.length) return `🧩 *MODULI*\n\n✅ Tutti i moduli si sono caricati. Comandi registrati: *${bot?.comandi?.size ?? '—'}*.`
  return [
    '🧩 *MODULI NON CARICATI* (safe-mode)',
    '',
    'Il bot è partito lo stesso: mancano solo i comandi di questi moduli.',
    ...rotti.slice(0, 20).map(x => `▸ *${maschera715(taglia(String(x.nome || 'modulo'), 40))}*${x.t ? ' · ' + dataOra715(bot, x.t) : ''}\n     ${maschera715(taglia(String(x.msg || 'errore senza dettaglio'), 160))}`),
    ...(rotti.length > 20 ? [`…e altri ${rotti.length - 20}.`] : []),
    '',
    `Comandi registrati lo stesso: *${bot?.comandi?.size ?? '—'}*. Di solito si sistema con un aggiornamento o riavviando dopo aver corretto il modulo.`,
  ].join('\n')
}

/** testo di .realme: stato misurato del bot + checklist Termux/Realme da verificare a mano.
    La batteria si mostra solo se il bot sa già leggerla: qui non si inventa niente. */
export const testoRealme715 = (bot, ora = Date.now()) => {
  const porta = bot?.cfg?.porta || 3330
  const batteria = bot?.batteria ?? bot?.livelloBatteria
  const nBatteria = typeof batteria === 'number' ? batteria : batteria && typeof batteria === 'object' ? +(batteria.livello ?? batteria.percentuale ?? batteria.percentage) : NaN
  return [
    '📱 *TELEFONO REALME + TERMUX*',
    '',
    '*Stato che vedo io*',
    `▸ Versione: ${versioneBot715(bot) || 'non disponibile'} · acceso da ${bot?.avvio ? durata(ora - bot.avvio) : 'poco'}`,
    `▸ Gruppi: ${bot?.gruppi?.size ?? '—'} · in coda: ${bot?.inCoda || 0} · errori da quando sono acceso: ${num(bot?.conta?.errori || 0)}`,
    `▸ ${rigaModuli715(bot).replace(/^🧩 /, '')}`,
    Number.isFinite(nBatteria) && nBatteria >= 0 && nBatteria <= 100
      ? `▸ Batteria: *${Math.round(nBatteria)}%*${batteria?.inCarica || batteria?.charging ? ' · in carica' : ''}`
      : '▸ Batteria: da qui non la leggo, controllala sul telefono.',
    '',
    '*Checklist da verificare a mano sul telefono*',
    '1. *Wake-lock*: già attivo da telefono.sh e da «ossession» (termux-wake-lock). Non chiudere Termux: premi solo Home.',
    '2. *Guardia e avvio da solo*: in Termux scrivi «ossession guardia» (controllo ogni 15 minuti + ripartenza all’accensione con Termux:Boot). Per verificare: «ossession stato». Se manca Termux:API: «ossession sveglia». Per togliere la guardia: «ossession senzaguardia».',
    '3. *Batteria senza ottimizzazione*: Impostazioni → Batteria (i nomi cambiano con la versione di Realme UI) → per Termux e Termux:Boot consenti attività in background, avvio automatico e nessuna ottimizzazione/restrizione. Blocca Termux nelle app recenti col lucchetto, così non viene chiuso.',
    '4. *Avvia*: in Termux scrivi «ossession». Se dice che è già acceso, è a posto. Pannello solo da quel telefono: http://localhost:' + porta,
    '5. *Se si è spento*: «ossession stato» dice guardia, cadute e ultime righe; «ossession registro» mostra il registro. Fai una foto a quelle righe prima di riavviare.',
  ].join('\n')
}

/** fotografia HTML statica per .pannellofile: gruppi, protezioni, errori, tempi.
    Niente segreti, niente numeri; non è il pannello web (quello resta su 127.0.0.1). */
export const htmlPannello715 = (bot, ora = Date.now()) => {
  const P = bot?.cfg?.prefisso || '.'
  const gruppi = valori(bot?.gruppi).filter(g => g && g.id)
  const scheda = id => sicuro(() => bot.db.leggi('chat', id), null) || {}
  const righeGruppi = gruppi.slice(0, 100).map(g => {
    const c = scheda(g.id), on = c.on && typeof c.on === 'object' ? Object.entries(c.on).filter(([, v]) => v).map(([k]) => k) : []
    const stato = [g.isCommunityAnnounce ? 'annunci community' : g.isCommunity ? 'community' : '', c.spento ? 'bot spento' : '', g.announce ? 'chiuso ai soli admin' : ''].filter(Boolean).join(' · ') || 'aperto'
    return `<tr><td>${escHtml715(maschera715(taglia(g.subject || 'senza nome', 80)))}</td><td>${g.participants?.length ?? '—'}</td><td>${on.length} accese${on.length ? ': ' + escHtml715(on.slice(0, 14).join(', ')) : ''}</td><td>${escHtml715(stato)}</td></tr>`
  }).join('\n')
  const errori = (Array.isArray(bot?.registro) ? bot.registro : []).filter(r => r?.tipo === 'errore').slice(0, 20)
  const rotti = moduliRotti715(bot)
  const lenti = (bot?.tempi715 instanceof Map ? [...bot.tempi715.entries()] : []).filter(([, t]) => t?.n > 0)
    .sort((a, b) => b[1].tot / b[1].n - a[1].tot / a[1].n).slice(0, 10)
  const sezione = (titolo, corpo) => `<h2>${escHtml715(titolo)}</h2>\n${corpo}`
  return `<!DOCTYPE html>
<html lang="it">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pannello Ossession Bot — fotografia</title>
<style>body{font-family:system-ui,Arial,sans-serif;margin:24px;line-height:1.45;color:#1c1c1c}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}h1{font-size:22px}h2{font-size:17px;margin-top:28px}.nota{background:#fff7e0;border:1px solid #e3c878;padding:10px 12px;border-radius:8px}</style>
</head>
<body>
<h1>Ossession Bot — fotografia del pannello</h1>
<p>Generata il ${escHtml715(dataOra715(bot, ora))}${versioneBot715(bot) ? ' · versione ' + escHtml715(versioneBot715(bot)) : ''} · acceso da ${escHtml715(bot?.avvio ? durata(ora - bot.avvio) : 'poco')} · gruppi ${gruppi.length} · comandi registrati ${bot?.comandi?.size ?? '—'} · in coda ${bot?.inCoda || 0} · messaggi ${num(bot?.conta?.messaggi || 0)} · comandi eseguiti ${num(bot?.conta?.comandi || 0)} · errori ${num(bot?.conta?.errori || 0)}</p>
<p class="nota">Questa è solo una fotografia statica, senza segreti e senza numeri di telefono. Il pannello web vero si apre soltanto dal dispositivo dove gira il bot, su 127.0.0.1:${escHtml715(String(bot?.cfg?.porta || 3330))}: non esporlo su internet.</p>
${sezione('Gruppi e protezioni', gruppi.length ? `<table><tr><th>Gruppo</th><th>Membri</th><th>Protezioni</th><th>Stato</th></tr>\n${righeGruppi}\n</table>${gruppi.length > 100 ? `<p>…e altri ${gruppi.length - 100} gruppi non elencati.</p>` : ''}` : '<p>Nessun gruppo.</p>')}
${sezione('Moduli non caricati (safe-mode)', rotti.length ? '<ul>' + rotti.slice(0, 20).map(x => `<li><strong>${escHtml715(maschera715(taglia(String(x.nome || 'modulo'), 40)))}</strong>: ${escHtml715(maschera715(taglia(String(x.msg || ''), 160)))}</li>`).join('') + '</ul>' : '<p>Tutti i moduli si sono caricati.</p>')}
${sezione('Errori recenti', errori.length ? '<ul>' + errori.map(r => `<li>${escHtml715(dataOra715(bot, r.t))} · ${escHtml715(maschera715(taglia(String(r.testo || ''), 200)))}</li>`).join('') + '</ul>' : '<p>Nessun errore nel registro recente.</p>')}
${sezione('Comandi più lenti', lenti.length ? '<ol>' + lenti.map(([nome, t]) => `<li>${escHtml715(P + nome)} · media ${escHtml715(ms715(t.tot / t.n))} · max ${escHtml715(ms715(t.max))} · ${num(t.n)} volte</li>`).join('') + '</ol>' : '<p>Ancora nessuna misura.</p>')}
<p>Autore: Cesco.</p>
</body>
</html>`
}

/* ---------- il modulo ---------- */

export default function affidabilita715(bot) {
  const P = () => bot.cfg?.prefisso || '.'
  const O = { cat: 'proprietario', owner: 1 }
  const giornoFile = () => sicuro(() => bot.oraLocale().giorno, new Date().toISOString().slice(0, 10))

  /* registra un comando liberando prima gli alias già presi da altri comandi
     (es. .velocita era di .ping): il vecchio comando resta col suo nome principale.
     Se invece il nome è già un comando principale di qualcun altro, non si tocca
     niente e si usa il nome con 715, per non rompere il caricamento. */
  const cmd715 = (nomi, opz, fai) => {
    const lista = [nomi].flat().filter(Boolean)
    const liberi = []
    for (const nome of lista) {
      const preso = bot.alias?.get?.(nome)
      if (preso && bot.comandi?.get?.(nome) === preso) continue // nome principale di un altro comando
      if (preso) {
        bot.alias.delete(nome)
        if (Array.isArray(preso.alias)) preso.alias = preso.alias.filter(a => a !== nome)
      }
      liberi.push(nome)
    }
    if (!liberi.length) liberi.push(lista[0] + '715')
    bot.cmd(liberi, opz, fai)
    return liberi[0]
  }
  const soloPrivatoProprietario = (m, cosa) => {
    if (!m.owner) stop('🔒 Questo comando è solo per il proprietario del bot.')
    if (m.gruppo) stop(`🔒 *${cosa}* si fa solo in privato, mai in un gruppo: qui la password la leggerebbero tutti. Se l’hai appena scritta in gruppo, cambiala e usane una nuova in privato.`)
  }
  const mandaDocumento = async (m, contenuto, ripiegoTesto) => {
    try {
      const r = await m.scrivi(contenuto)
      if (r) return r
    } catch { /* sotto va il testo */ }
    return m.rispondi(ripiegoTesto)
  }

  /* ===== .velocita — tempi comandi, IA, coda, gruppi pesanti, moduli rotti ===== */
  cmd715(['velocita'], { ...O, pausa: 5, desc: 'Tempi dei comandi più lenti, tempi IA, coda, gruppi pesanti e moduli rotti' },
    m => m.rispondi(testoVelocita715(bot)))

  /* ===== .realme — checklist Termux/Realme e stato del bot ===== */
  cmd715(['realme'], { ...O, pausa: 5, desc: 'Checklist Termux/Realme (wake-lock, guardia, batteria, avvio) e stato del bot' },
    m => m.rispondi(testoRealme715(bot)))

  /* ===== .modulistato — safe-mode ===== */
  cmd715(['modulistato'], { ...O, pausa: 5, desc: 'Moduli non caricati in safe-mode e perché' },
    m => m.rispondi(testoModuli715(bot)))

  /* ===== .controllalid — identità LID/numero del gruppo, solo conteggi ===== */
  cmd715(['controllalid'], { cat: 'admin', gruppo: 1, admin: 1, pausa: 5, desc: 'Quanti partecipanti hanno LID e numero collegati (solo conteggi, niente numeri)' }, async m => {
    if (!m.vip) stop('🛡️ Questo comando è solo per gli admin.')
    let g = bot.gruppi?.get?.(m.chat)
    if (!g?.participants?.length && typeof bot.gruppo === 'function') { try { g = await bot.gruppo(m.chat, true) || g } catch { /* sotto: conteggi su quello che c'è */ } }
    const c = conteggiLid715(bot, g?.participants || [])
    if (!c.totale) stop('👥 Non riesco a leggere i partecipanti di questo gruppo in questo momento. Riprova tra poco.')
    return m.rispondi([
      '🪪 *IDENTITÀ NEL GRUPPO* (solo conteggi, niente numeri)',
      '',
      `👥 Partecipanti: *${num(c.totale)}* · admin: ${num(c.admin)}`,
      `🔗 LID e numero collegati: *${num(c.collegati)}*`,
      `🆔 Con LID: ${num(c.conLid)} · con numero noto: ${num(c.conNumero)}`,
      `❔ Solo LID, numero non collegato: *${num(c.soloLid)}* · senza numero noto: ${num(c.senzaNumero)}`,
      '',
      c.senzaCollegamento
        ? 'Chi non è collegato funziona lo stesso (tag, warn e protezioni usano il LID), ma il nome può risultare generico finché WhatsApp non mi dice il collegamento: di solito si sistema quando la persona scrive nel gruppo o quando rileggo i partecipanti.'
        : '✅ Tutti collegati: per ognuno so unire LID e numero.',
    ].join('\n'))
  })

  /* ===== .logadminesporta — registro admin come documento di testo mascherato ===== */
  cmd715(['logadminesporta'], { cat: 'admin', gruppo: 1, admin: 1, pausa: 10, desc: 'Esporta il registro admin come documento di testo, con numeri e link mascherati' }, async m => {
    if (!m.vip) stop('🛡️ Questo comando è solo per gli admin.')
    const registro = m.c?.registro || sicuro(() => bot.chat(m.chat)?.registro, []) || []
    const testo = testoLog715(bot, m.chat, registro)
    return mandaDocumento(m, {
      document: Buffer.from(testo, 'utf8'),
      mimetype: 'text/plain',
      fileName: `logadmin-${giornoFile()}.txt`,
      caption: `🧾 Registro admin esportato: ${registro.length} ${registro.length === 1 ? 'azione' : 'azioni'}, numeri e link mascherati.`,
      riserva: taglia(testo, 3500),
    }, taglia(testo, 3500))
  })

  /* ===== .backupcifrato — snapshot cifrato, solo proprietario in privato ===== */
  cmd715(['backupcifrato'], { ...O, pausa: 10, desc: 'Backup cifrato dei dati del bot (solo in privato, con password)', uso: 'password' }, async m => {
    soloPrivatoProprietario(m, P() + 'backupcifrato')
    const password = String(m.resto || '').trim()
    if (password.length < 8) stop(`🔐 Scrivi una password di almeno 8 caratteri, solo qui in privato:\n*${P()}backupcifrato una-password-lunga*\nNon la salvo e non la ripeto: senza password il backup non si riapre.`)
    if (password.length > 200) stop('🔐 Password troppo lunga: massimo 200 caratteri.')
    const snapshot = snapshot715(bot)
    const riepilogo = riepilogoBackup715(snapshot)
    if (!riepilogo.totale) stop('💾 Non c’è ancora niente da salvare.')
    const file = cifraBackup715(snapshot, password)
    if (file.length > 95 * 1024 * 1024) stop('💾 Il backup è troppo grande per mandarlo come documento su WhatsApp.')
    const tipi = riepilogo.tipi.slice(0, 8).map(([t, n]) => `${t} ${num(n)}`).join(' · ')
    return m.rispondi({
      document: file,
      mimetype: 'application/octet-stream',
      fileName: `ossession-backup-${giornoFile()}.ossession-backup`,
      caption: [
        `💾 *Backup cifrato* · ${num(riepilogo.totale)} documenti (${tipi}${riepilogo.tipi.length > 8 ? '…' : ''})`,
        'AES-256-GCM con password (scrypt): senza password non si riapre, e io non la conservo.',
        'Dentro: dati dei gruppi e delle persone, compresi alias/numero per ricollegare LID e numeri — solo dentro questo file cifrato.',
        'Fuori: configurazione e segreti (tipo sistema), sessione WhatsApp, chiavi.',
        `Per ripristinare, in privato: rispondi a questo documento con *${P()}ripristinacifrato password*.`,
        'Conserva file e password separati.',
      ].join('\n'),
      riserva: '💾 Il documento del backup non è partito: riprova tra un minuto, sempre in privato. Non ho salvato la password da nessuna parte.',
    })
  })

  /* ===== .ripristinacifrato — decifra, riepilogo, conferma entro 5 minuti ===== */
  const inAttesa = new Map() // chi -> { codice, snapshot, scade, tentativi }
  const codiceConferma = () => {
    const lettere = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    return [...randomBytes(6)].map(b => lettere[b % lettere.length]).join('')
  }
  cmd715(['ripristinacifrato'], { ...O, desc: 'Ripristina un backup cifrato (solo in privato, rispondendo al documento)', uso: 'password' }, async m => {
    soloPrivatoProprietario(m, P() + 'ripristinacifrato')
    const resto = String(m.resto || '').trim()
    const prima = pulisci(m.arg?.[0] || '')
    if (prima === 'annulla') {
      inAttesa.delete(m.chi)
      return m.rispondi('🗑️ Ripristino annullato: non ho toccato niente.')
    }
    if (prima === 'conferma') {
      const attesa = inAttesa.get(m.chi)
      if (!attesa || attesa.scade < Date.now()) {
        inAttesa.delete(m.chi)
        stop(`⌛ Nessun ripristino in attesa, o il codice è scaduto (vale 5 minuti). Ricomincia rispondendo al documento con *${P()}ripristinacifrato password*.`)
      }
      const dato = String(m.arg?.[1] || '').trim().toUpperCase()
      const uguale = dato.length === attesa.codice.length && timingSafeEqual(Buffer.from(dato), Buffer.from(attesa.codice))
      if (!uguale) {
        if (++attesa.tentativi >= 5) {
          inAttesa.delete(m.chi)
          stop('⛔ Troppi codici sbagliati: ripristino annullato. Ricomincia dal documento.')
        }
        stop('❌ Codice di conferma sbagliato. Controlla il messaggio di riepilogo e riprova.')
      }
      inAttesa.delete(m.chi)
      const fatto = applicaSnapshot715(bot, attesa.snapshot)
      bot.log?.('backup', `ripristino applicato: ${fatto.totale} documenti in ${fatto.tipi.length} tipi`)
      return m.rispondi([
        `✅ *Ripristino fatto*: ${num(fatto.totale)} documenti sostituiti (${fatto.tipi.slice(0, 8).map(([t, n]) => `${t} ${num(n)}`).join(' · ')}${fatto.tipi.length > 8 ? '…' : ''}).`,
        'I tipi che non erano nel backup sono rimasti come erano; configurazione, segreti e sessione WhatsApp non sono stati toccati.',
        'Consiglio un riavvio del bot, così tutto riparte dai dati ripristinati.',
      ].join('\n'))
    }
    const password = resto
    if (!password) stop(`💾 Rispondi al documento .ossession-backup scrivendo:\n*${P()}ripristinacifrato password*\nPrima ti mostro il riepilogo e ti chiedo un codice di conferma: non sostituisco niente subito.`)
    const media = await m.media()
    if (!media?.dati) stop(`💾 Non vedo il documento: rispondi al file .ossession-backup con *${P()}ripristinacifrato password*, oppure mandalo con quel comando come didascalia.`)
    if (media.tipo && media.tipo !== 'documentMessage') stop('💾 Quello non è un documento: serve il file .ossession-backup.')
    if (media.dati.length > MAX_BACKUP715) stop('💾 File troppo grande, non sembra un backup del bot.')
    let snapshot
    try { snapshot = validaSnapshot715(decifraBackup715(media.dati, password)) }
    catch (e) { stop('🔐 ' + e.message) }
    const riepilogo = riepilogoBackup715(snapshot)
    const codice = codiceConferma()
    inAttesa.set(m.chi, { codice, snapshot, scade: Date.now() + 5 * 6e4, tentativi: 0 })
    return m.rispondi([
      '💾 *Backup letto e decifrato* — non ho ancora toccato niente.',
      snapshot.creato ? `Creato: ${maschera715(taglia(snapshot.creato.replace('T', ' ').slice(0, 16), 20))}${snapshot.versioneBot ? ' · versione ' + maschera715(taglia(snapshot.versioneBot, 20)) : ''}` : '',
      `Documenti: *${num(riepilogo.totale)}* (${riepilogo.tipi.slice(0, 10).map(([t, n]) => `${t} ${num(n)}`).join(' · ')}${riepilogo.tipi.length > 10 ? '…' : ''})`,
      snapshot.ignorati.length ? `Tipi non riconosciuti o vietati, ignorati: ${snapshot.ignorati.map(t => maschera715(taglia(String(t), 30))).join(', ')}` : '',
      '',
      '⚠️ Confermando, i tipi presenti nel backup *sostituiscono* quelli attuali. Gli altri tipi, la configurazione e la sessione WhatsApp restano come sono.',
      `Per applicare, entro 5 minuti: *${P()}ripristinacifrato conferma ${codice}*`,
      `Per annullare: *${P()}ripristinacifrato annulla*`,
    ].filter(Boolean).join('\n'))
  })

  /* ===== .pannellofile — fotografia HTML come documento ===== */
  cmd715(['pannellofile'], { ...O, pausa: 5, desc: 'Fotografia HTML del pannello (gruppi, protezioni, errori) come documento, senza segreti' }, async m => {
    const html = htmlPannello715(bot)
    const ripiego = '🖥️ Non sono riuscito a mandare il file HTML. Il pannello web vero si apre solo dal dispositivo del bot, su 127.0.0.1:' + (bot.cfg?.porta || 3330) + '.\n\n' + testoVelocita715(bot)
    try {
      const r = await m.rispondi({
        document: Buffer.from(html, 'utf8'),
        mimetype: 'text/html',
        fileName: `pannello-ossession-${giornoFile()}.html`,
        caption: '🖥️ Fotografia statica del pannello: gruppi, protezioni, errori e comandi lenti. Niente segreti e niente numeri. Il pannello web vero resta solo su 127.0.0.1:' + (bot.cfg?.porta || 3330) + ', sul dispositivo del bot.',
        riserva: ripiego,
      })
      if (r) return r
    } catch { /* sotto va il testo */ }
    return m.rispondi(ripiego)
  })

  /* per ultimo: misura i tempi di tutti i comandi registrati finora, compresi questi */
  avvolgiTempi715(bot)
}
