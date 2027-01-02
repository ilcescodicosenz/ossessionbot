// Bot di Cesco 7.17.1 — autore: Cesco.
// Punti 4-12 della proposta 7.17: diagnostica errori proprietario,
// trasparenza regole bot, badge positivi, pet leggero collegato a
// mascotte/bestie, lupus una-notte/caos con bot dichiarati, carta
// divertente pulita, note/recap admin, stickerpack personali e
// riassunto link sicuro. Esclusi di proposito: .guida <comando>,
// .lite e .antinuke ripristina. Italiano nazionale.
import { createHash } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { stop } from '../core.js'
import { pulisci, num, taglia, tag, durata, mescola, scegli } from '../util.js'

/* ================= pezzi puri ================= */

export const maschera717 = t => String(t ?? '')
  .replace(/(github_pat_|ghp_|gsk_|AIza|sk-or-|nvapi-|rqsty-sk-|sk-)[\w+/=-]+/g, '[chiave]')
  .replace(/[\w.+-]+@[\w.-]+/g, '[contatto]')
  .replace(/https?:\/\/[^\s)'"]+/g, u => { try { return new URL(u).origin } catch { return '[link]' } })
  .replace(/\+?\d[\d\s.-]{5,}\d/g, '[numero]')
  .replace(/[«"“][^»"”\n]{12,}[»"”]/g, '[testo]')
  .slice(0, 500)

export const fingerprint717 = x => createHash('sha1')
  .update(`${x?.dove || ''}|${maschera717(x?.msg || '').replace(/\d+/g, '#')}|${maschera717(x?.riga || '').replace(/:\d+:\d+/, '')}`)
  .digest('hex').slice(0, 10)

export const BADGE717 = [
  ['🌱', 'Primo passo', u => (u.xp || 0) >= 10 || (u.msg || 0) >= 10, '10 XP o 10 messaggi'],
  ['⭐', 'Presenza viva', u => (u.xp || 0) >= 500, '500 XP'],
  ['🌟', 'Veterano gentile', u => (u.xp || 0) >= 2000, '2.000 XP'],
  ['💚', 'Persona fidata', u => (u.rep716?.punti || 0) >= 5, '5 punti reputazione'],
  ['🤝', 'Pilastro del gruppo', u => (u.rep716?.punti || 0) >= 25, '25 punti reputazione'],
  ['🐾', 'Amico degli animali', u => !!u.pet, 'un pet/mascotte'],
  ['🦁', 'Collezionista di bestie', u => Object.keys(u.bestie || u.catturate || {}).length >= 5, '5 bestie diverse'],
  ['🏆', 'Coppa in bacheca', u => (u.coppe || 0) >= 1, 'una coppa vinta'],
  ['🏟️', 'Medaglia palestra', u => (u.medaglie || 0) >= 1, 'una medaglia delle palestre'],
  ['❤️', 'Profilo apprezzato', u => (u.like?.n || 0) >= 10, '10 mi piace al profilo'],
  ['🔐', 'Cassaforte', u => !!u.pinbanca || !!u.badgeCassaforte, 'PIN banca impostato'],
  ['🎴', 'Album in crescita', u => Object.keys(u.collezione715 || u.album || {}).length >= 8, '8 carte in album/collezione'],
  ['🌙', 'Costanza pet', u => (u.pet717?.fila || 0) >= 3, '3 giorni di fila di cura pet'],
]
export const badgeDi717 = u => BADGE717.filter(([, , ok]) => { try { return !!ok(u || {}) } catch { return false } })

export const RUOLI_LUPUS717 = {
  lupo: ['🐺', 'Lupo', 'Di notte scegli chi colpire. Di giorno fai finta di niente.'],
  veggente: ['🔮', 'Veggente', 'Di notte scopri se una persona è il lupo.'],
  guardia: ['🛡️', 'Guardia', 'Di notte proteggi una persona: se il lupo la sceglie, si salva.'],
  sindaco: ['🎩', 'Sindaco', 'Di giorno il tuo voto vale doppio.'],
  paesano: ['👨‍🌾', 'Paesano', 'Di notte dormi. Di giorno discuti e voti.'],
}
export const mazzoLupus717 = (n, caos = false) => {
  const r = ['lupo', 'veggente']
  if (n >= 6 || caos) r.push('guardia')
  if (caos && n >= 7) r.push('sindaco')
  while (r.length < n) r.push('paesano')
  return r.slice(0, n)
}
export const vincitoreVoti717 = voti => {
  const c = {}
  for (const [v, peso] of voti) if (v && v !== '0') c[v] = (c[v] || 0) + (peso || 1)
  const o = Object.entries(c).sort((a, b) => b[1] - a[1])
  return o.length && o[0][1] > (o[1]?.[1] || 0) ? o[0][0] : null
}

export const CARTE717 = [
  ['Il gruppo deve scegliere il nome di una barca. Quale vince?', ['La lenta ma sicura', 'Quella che fa finta di saper nuotare', 'Il frigorifero galleggiante', 'La barca che arriva quando vuole']],
  ['Completa: il lunedì mattina vorrei…', ['un caffè grande come una piscina', 'che la sveglia chiedesse scusa', 'un letto con le ruote', 'il pulsante “ancora cinque minuti” infinito']],
  ['Il superpotere più inutile ma divertente?', ['Far sparire i calzini singoli', 'Sapere sempre dove sono le chiavi', 'Rendere croccante qualsiasi cosa', 'Far arrivare il corriere quando sei in bagno']],
  ['La vacanza perfetta del gruppo sarebbe…', ['mare, pizza e zero sveglie', 'montagna e cioccolata calda', 'città nuova ogni giorno', 'divano, film e telefono lontano']],
  ['Se il bot avesse un animale, sarebbe…', ['un gufo che giudica in silenzio', 'un cane che porta le notifiche', 'un gatto che dorme sui comandi', 'una tartaruga velocissima nei quiz']],
  ['La frase da mettere sulla maglietta del gruppo?', ['Ci vediamo tra cinque minuti (forse)', 'Abbiamo letto le regole. Quasi.', 'Campioni di vocali lunghi', 'Qui si ride, poi si decide']],
]

const HOST_VIETATI717 = /(^|\.)(localhost|local|internal|intranet|home|lan)$/i
const CONTENUTI_VIETATI717 = /(porn|xxx|adult|erotic|hentai|onlyfans|torrent|pirate|pirata|streaming-gratis|film-gratis|download-gratis)/i
export const ipPrivato717 = ip => {
  const s = String(ip || '').toLowerCase()
  if (isIP(s) === 4) {
    const [a, b] = s.split('.').map(Number)
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  }
  if (isIP(s) === 6) return s === '::1' || s === '::' || s.startsWith('fe80:') || s.startsWith('fc') || s.startsWith('fd') || s.startsWith('::ffff:127.') || s.startsWith('::ffff:10.') || s.startsWith('::ffff:192.168.')
  return true
}
export function validaUrl717(raw) {
  let u
  try { u = new URL(String(raw || '').trim()) } catch { return { ok: false, motivo: 'link non valido' } }
  if (!['http:', 'https:'].includes(u.protocol)) return { ok: false, motivo: 'solo link http o https' }
  if (u.username || u.password) return { ok: false, motivo: 'link con credenziali non ammesso' }
  const host = u.hostname.toLowerCase()
  if (!host || HOST_VIETATI717.test(host) || !host.includes('.')) return { ok: false, motivo: 'host interno o non pubblico' }
  if (isIP(host) && ipPrivato717(host)) return { ok: false, motivo: 'indirizzo interno o privato' }
  if (CONTENUTI_VIETATI717.test(host + u.pathname)) return { ok: false, motivo: 'contenuto adulto o pirata non ammesso' }
  return { ok: true, url: u }
}
const entita717 = t => String(t || '')
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, +n || 32)))
export function testoDaHtml717(html) {
  const s = String(html || '')
  const titolo = entita717((s.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
  const desc = entita717((s.match(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]+content=["']([^"']+)["']/i)?.[1] || '')).replace(/\s+/g, ' ').trim()
  const corpo = entita717(s
    .replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ').trim()
  return { titolo: taglia(titolo, 160), desc: taglia(desc, 320), corpo }
}
export function riassumiTesto717(testo, maxFrasi = 4) {
  const frasi = String(testo || '').replace(/\s+/g, ' ').match(/[^.!?]{35,320}[.!?]/g)?.map(x => x.trim()) || []
  if (!frasi.length) return taglia(String(testo || '').trim(), 700)
  const freq = {}
  for (const p of pulisci(testo).match(/[a-z]{4,}/g) || []) freq[p] = (freq[p] || 0) + 1
  return frasi.map((f, i) => ({ f, i, punti: (pulisci(f).match(/[a-z]{4,}/g) || []).reduce((n, p) => n + Math.min(4, freq[p] || 0), 0) / Math.max(8, f.length / 12) }))
    .sort((a, b) => b.punti - a.punti).slice(0, maxFrasi).sort((a, b) => a.i - b.i).map(x => x.f).join(' ')
}

/* ================= modulo ================= */
export default bot => {
  const P = () => bot.cfg.prefisso
  const oggi = () => bot.oraLocale().giorno
  const ieri = () => bot.oraLocale(Date.now() - 864e5).giorno
  const doc = (tipo, id, base = {}) => { const d = bot.db.doc(tipo, id, base); bot.db.tocca?.(tipo, id); return d }
  const pulitoTesto = (t, max = 240) => taglia(String(t || '').replace(/https?:\/\/\S+|www\.\S+|chat\.whatsapp\.com\/\S+/gi, '[link tolto]').replace(/[*_~`]/g, '').trim(), max)
  const nomePack = t => pulisci(t).replace(/[^a-z0-9-]/g, '').slice(0, 24)

  /* ---------- 4. .errori proprietario: integra quello esistente ---------- */
  const cmdErrori = bot.comandi.get('errori')
  if (cmdErrori && !cmdErrori._717) {
    const originale = cmdErrori.fai
    cmdErrori._717 = true
    cmdErrori.desc = 'Errori proprietario: elenco, diagnostica per comando, report avvio e comandi lenti'
    cmdErrori.uso = 'diagnostica · avvio · lenti · comando play · copia'
    cmdErrori.fai = async m => {
      const a = pulisci(m.arg[0])
      if (!['diagnostica', 'avvio', 'lenti', 'comando', 'ultimo'].includes(a)) return originale(m)
      const guasti = [...bot.db.tutti('guasti')].map(([, x]) => x).filter(Boolean).sort((x, y) => (y.t || 0) - (x.t || 0))
      const tempi = bot.tempi715 instanceof Map
        ? [...bot.tempi715.entries()].map(([nome, t]) => ({ nome, n: t.n || 0, media: t.n ? Math.round(t.tot / t.n) : 0, max: t.max || 0, ultimo: t.ultimo || 0 })).sort((x, y) => y.media - x.media)
        : []
      if (a === 'lenti') {
        return m.rispondi(tempi.length
          ? `🐢 *COMANDI PIÙ LENTI*\n\n${tempi.slice(0, 10).map((t, i) => `${i + 1}. *${P()}${t.nome}* · media ${t.media}ms · max ${t.max}ms · usi ${t.n}`).join('\n')}\n\nDettaglio tempi: *${P()}velocita* · salute: *${P()}salutebot*`
          : `🐢 Ancora nessun tempo misurato. Usa qualche comando e riprova; salute generale: *${P()}salutebot*`)
      }
      if (a === 'avvio') {
        const rotti = bot.moduliRotti || []
        return m.rispondi(`🚀 *REPORT AVVIO*\nVersione: *${bot.aggiornatore?.qui?.().versione || '7.17.1'}*\nAcceso da: ${durata(Date.now() - (bot.avvio || Date.now()))}\nComandi: *${bot.comandi.size}* · nomi/alias: *${bot.alias.size}* · gruppi: *${bot.gruppi?.size || 0}*\nMessaggi: ${num(bot.conta?.messaggi || 0)} · comandi usati: ${num(bot.conta?.comandi || 0)} · errori da avvio: ${num(bot.conta?.errori || 0)} · in coda: ${bot.inCoda || 0}\nModuli rotti: *${rotti.length}*${rotti.length ? ` (${rotti.map(x => maschera717(x.nome)).join(', ')})` : ''}\nIA: ${bot.ai ? (bot.ai.attiva === false ? 'spenta' : 'presente') : 'non configurata'}\n\nNiente segreti, numeri o testi delle persone in questo report.`)
      }
      const cercato = a === 'comando' ? pulisci(m.arg[1]).replace(/^\./, '') : ''
      const lista = cercato ? guasti.filter(x => pulisci(x.cmd || x.dove) === cercato || pulisci(x.dove).includes(cercato)) : guasti
      const perComando = new Map()
      for (const x of lista) {
        const k = x.cmd || x.dove || 'altro'
        if (!perComando.has(k)) perComando.set(k, x)
      }
      const righe = [...perComando.entries()].slice(0, 10).map(([k, x]) => {
        const fp = x.id4 || fingerprint717(x).slice(0, 4)
        return `▸ *${fp}* ${x.cmd ? P() + x.cmd : k} · ${x.n || 1} volte · ultimo ${x.t ? bot.oraLocale(x.t).giorno + ' ' + bot.oraLocale(x.t).ora : '—'}\n  ${taglia(maschera717(x.msg || ''), 140)}`
      })
      return m.rispondi(`🔧 *DIAGNOSTICA ERRORI${cercato ? ' · ' + P() + cercato : ''}*\n\n${righe.length ? righe.join('\n') : '🟢 Nessun errore registrato per questa ricerca.'}\n\nUltimo errore per comando, messaggio mascherato e fingerprint corto. Elenco classico: *${P()}errori* · copia tecnica: *${P()}errori copia* · lenti: *${P()}errori lenti* · avvio: *${P()}errori avvio*`)
    }
  }

  /* ---------- 5. .regolebot trasparenza ---------- */
  bot.cmd(['regolebot', 'trasparenza', 'comeFunziona'.toLowerCase()], { cat: 'gruppo', pausa: 4, desc: 'Trasparenza: autore, IA gratuita, dati, sponsor, hot, link e crediti', uso: '' }, m => m.rispondi(
    `📜 *REGOLE DEL BOT*\n\n` +
    `👑 Autore: *Cesco*. Crediti idee: Manuel, Arianne, Carola, Chri e Loki.\n` +
    `🧠 IA: uso IA gratuite quando disponibili, in rotazione. Se mi chiedi se sono una persona, ti dico che sono un bot con IA. Le chiavi IA si mandano solo in privato, mai nel gruppo.\n` +
    `💾 Dati: salvo ciò che serve per giochi, profili, protezioni e ricordi del gruppo. Backup cifrato senza sessione WhatsApp e senza chiavi IA. Chi non vuole essere ricordato può usare i comandi di opt-out previsti, per esempio *${P()}ricordo no* e *${P()}nontaggarmi*.\n` +
    `📣 Presentazione/sponsor: al massimo *una volta al giorno*, solo dove Cesco è admin o un admin ha detto sì con *${P()}ospita on*. Eccezioni e opt-out restano rispettati.\n` +
    `🔗 Link: con *${P()}proteggi*, Instagram si può mandare e gli altri link sono bloccati. Il link di questo gruppo resta prendibile da tutti con *${P()}link*. Niente approvazione nuovi membri e niente quarantena imposte; verifica/captcha spenta di base e riaccendibile da un admin.\n` +
    `🔞 Hot: spento finché un admin non lo accende in un gruppo di maggiorenni. Fuori minori, età sconosciuta e chi dice no con *${P()}hotconsenso off*. Nei gruppi ragazzi/scuola non si accende.\n` +
    `🎵 Musica: *${P()}play* cerca l’audio intero, non anteprime da 30 secondi; se nessuna fonte lo dà davvero, lo dico e lascio i link.\n` +
    `🏦 Banca: PIN sopra soglia, nessun limite giornaliero di invio saldo permettendo.\n\n` +
    `Regole di questo gruppo: *${P()}regole* · menu: *${P()}menu* · aiuto comandi: *${P()}checomando voglio fare un sondaggio*`
  ))

  /* ---------- 6. .badge positivi ---------- */
  bot.cmd(['badge', 'traguardi'], { cat: 'classifiche', pausa: 3, desc: 'Badge positivi del profilo: traguardi raggiunti e prossimi obiettivi', uso: '@persona' }, m => {
    const id = m.arg.length ? m.persona(false) || m.chi : m.chi
    const u = bot.utente(id), presi = badgeDi717(u), mancanti = BADGE717.filter(b => !presi.includes(b)).slice(0, 4)
    return m.scrivi(`🏅 *BADGE* di ${tag(id)}\n\n${presi.length ? presi.map(([e, nome]) => `${e} *${nome}*`).join('\n') : '🌱 Ancora nessun badge: il primo arriva giocando e partecipando.'}\n\n${mancanti.length ? `Prossimi obiettivi:\n${mancanti.map(([e, nome, , come]) => `▸ ${e} ${nome} — ${come}`).join('\n')}\n\n` : ''}Solo traguardi positivi, niente classifiche umilianti. Profilo: *${P()}profilo* · reputazione: *${P()}reputazione*`, { menziona: [id] })
  })

  /* ---------- 7. .pet leggero, collegato a mascotte/bestie ---------- */
  const EMO_PET717 = { gatto: '🐱', cane: '🐶', coniglio: '🐰', drago: '🐲', volpe: '🦊', pinguino: '🐧' }
  bot.cmd(['pet', 'miopet'], { cat: 'giochi', pausa: 3, desc: 'Pet leggero: cura giornaliera, streak e stato, collegato a mascotte e bestie', uso: 'cura · gioca · riposa' }, m => {
    const u = m.u, x = u.pet
    if (!x) return m.rispondi(`🐾 Non hai ancora un pet.\nAdottalo con *${P()}mascotte gatto Micio* (anche cane, coniglio, drago, volpe, pinguino).\nLe bestie da catturare restano *${P()}esplora* e *${P()}bestie*.`)
    u.pet717 ??= { fila: 0, ultimo: '', cure: 0 }
    const a = pulisci(m.arg[0])
    const livello = 1 + Math.floor((x.xp || 0) / 100)
    const fame = Math.min(100, Math.floor((Date.now() - (x.cibo || Date.now())) / 36e5 * 4))
    if (['cura', 'gioca', 'riposa', 'coccola'].includes(a)) {
      if (u.pet717.ultimo === oggi()) return m.rispondi(`${EMO_PET717[x.t] || '🐾'} *${x.n}* è già stato curato oggi. Streak: *${u.pet717.fila || 0}* giorni. Domani si continua, senza farm.`)
      u.pet717.fila = u.pet717.ultimo === ieri() ? (u.pet717.fila || 0) + 1 : 1
      u.pet717.ultimo = oggi(); u.pet717.cure = (u.pet717.cure || 0) + 1
      x.xp = (x.xp || 0) + 10; u.xp = (u.xp || 0) + 5
      bot.db.tocca?.('utente', bot.id(m.chi))
      const azione = a === 'gioca' ? 'gioca contento' : a === 'riposa' ? 'riposa tranquillo' : a === 'coccola' ? 'fa le fusa di gioia' : 'sta benissimo'
      return m.rispondi(`${EMO_PET717[x.t] || '🐾'} *${x.n}* ${azione}.\nStreak cura: *${u.pet717.fila}* ${u.pet717.fila === 1 ? 'giorno' : 'giorni'} · livello pet *${1 + Math.floor((x.xp || 0) / 100)}* · +5 XP a te.\nCibo vero: *${P()}mascotte cibo* · bestie: *${P()}bestie*`)
    }
    const bestie = Object.keys(u.bestie || u.catturate || {}).length
    return m.rispondi(`${EMO_PET717[x.t] || '🐾'} *PET: ${x.n}* · livello *${livello}*\n🍖 Fame: ${fame}/100${fame > 80 ? ' — ha tantissima fame: ' + P() + 'mascotte cibo' : ''}\n🔥 Streak cura: *${u.pet717.fila || 0}* giorni · cure totali: ${num(u.pet717.cure || 0)}\n🦁 Bestie diverse in collezione: *${bestie}*\n\nOggi: *${P()}pet cura* · *${P()}pet gioca* · *${P()}pet riposa*\nUna cura al giorno, niente farm. Mascotte classica: *${P()}mascotte*`)
  })

  /* ---------- 8. Lupus una-notte / caos con bot dichiarati ---------- */
  const partiteLupus717 = new Map()
  bot.cmd(['lupusextra', 'lupusunnotte', 'lupuscaos'], { cat: 'serate', pausa: 15, desc: 'Lupus una-notte/caos con bot dichiarati: ruoli semplici, timeout e pareggi chiari', uso: 'caos · in privato: numero scelta' }, m => {
    if (!m.gruppo) {
      const p = [...partiteLupus717.values()].filter(x => x.g.vivo() && x.ha(m.chi)).at(-1)
      if (!p) stop(`🐺 Adesso non sei in nessuna partita lupus extra. Si comincia nel gruppo con *${P()}lupusextra*.`)
      return p.vai(m, /^\d{1,2}$/.test(m.arg[0] || '') ? +m.arg[0] : 0)
    }
    const caos = pulisci(m.resto).includes('caos') || m.usato === 'lupuscaos'
    return bot.tavolo(m, {
      nome: 'lupusextra', min: 1, max: 8, emo: '🐺', sec: bot.ENTRATA,
      testo: `🐺 *LUPUS ${caos ? 'CAOS' : 'UNA-NOTTE'}*\nUna notte, un giorno, un voto. Se siete in pochi riempio con bot dichiarati (Bot-Luna, Bot-Rocco…) fino a 7.\n\nRuoli: lupo, veggente${caos ? ', guardia e sindaco (voto doppio)' : ', guardia'}, paesani.\nDi notte scegli in privato con *${P()}lupusextra numero*. Di giorno votate qui col numero, *0* per nessuno.\nPareggio: nessuno fuori. Timeout: si va avanti senza la scelta mancante.\nIl lupus classico resta *${P()}lupus*; quello con bot lungo resta *${P()}lupusia*.`,
    }, async g => {
      const umani = [...g.p.keys()], totale = Math.max(7, umani.length)
      const nomiBot = ['Bot-Luna', 'Bot-Rocco', 'Bot-Nina', 'Bot-Ugo', 'Bot-Sara', 'Bot-Elio', 'Bot-Mia']
      const bots = nomiBot.slice(0, totale - umani.length).map((nome, k) => ({ id: `bot-lupus717-${k + 1}`, nome }))
      const io = mescola([...umani, ...bots.map(b => b.id)])
      const R = new Map(io.map((i, k) => [i, mescola(mazzoLupus717(io.length, caos))[k]]))
      // mazzo rimescolato una volta sola, in modo coerente
      const carte = mescola(mazzoLupus717(io.length, caos)); io.forEach((i, k) => R.set(i, carte[k]))
      const nomeBot = new Map(bots.map(b => [b.id, b.nome])), eBot = i => nomeBot.has(i)
      const N = i => eBot(i) ? `🤖 ${nomeBot.get(i)}` : bot.nome(i)
      const vivi = new Set(io), scelte = new Map(), voti = new Map()
      let fase = 'notte', seq = 0
      const dice = (t, men = []) => m.scrivi(t, { menziona: men.filter(i => !eBot(i)) })
      const elenco = () => io.map((i, k) => `${vivi.has(i) ? `*${k + 1}*` : '💀'} ${vivi.has(i) ? N(i) : `~${N(i)}~ ${RUOLI_LUPUS717[R.get(i)][0]}`}`).join('\n')
      const poi = (sec, f) => { clearTimeout(g.timer); const mio = ++seq; g.timer = setTimeout(() => { if (g.vivo() && seq === mio) Promise.resolve(f()).catch(e => { g.via(); bot.guasto('lupusextra', e) }) }, (bot.attesaCarte ?? sec) * 1000); g.timer.unref?.() }
      const via0 = g.via; g.via = () => { if (partiteLupus717.get(m.chat)?.g === g) partiteLupus717.delete(m.chat); via0() }
      g.vivi = () => io.filter(i => vivi.has(i) && !eBot(i))
      const chiudi = async (testo, vincitori = []) => {
        seq++; g.via()
        const umaniVincenti = vincitori.filter(i => !eBot(i))
        for (const i of umaniVincenti) { bot.utente(i).soldi += 200; bot.utente(i).xp += 20; bot.db.tocca?.('utente', bot.id(i)) }
        await dice(`${testo}\n\n${io.map(i => `${RUOLI_LUPUS717[R.get(i)][0]} ${eBot(i) ? N(i) : tag(i)} ${RUOLI_LUPUS717[R.get(i)][1]}${vivi.has(i) ? '' : ' 💀'}`).join('\n')}${umaniVincenti.length ? `\n\n*+200* 💎 a ${umaniVincenti.map(i => bot.nome(i)).join(', ')}` : ''}\n\nRivincita: *${P()}lupusextra${caos ? ' caos' : ''}*`, umani)
      }
      const notteBot = () => {
        for (const i of io.filter(x => vivi.has(x) && eBot(x))) {
          const altri = io.filter(x => vivi.has(x) && x !== i && R.get(x) !== 'lupo')
          if (['lupo', 'veggente', 'guardia'].includes(R.get(i)) && altri.length) scelte.set(i, scegli(altri))
        }
      }
      const giorno = async () => {
        if (fase !== 'notte') return
        fase = 'giorno'
        const lupo = io.find(i => R.get(i) === 'lupo'), guardia = io.find(i => R.get(i) === 'guardia')
        const preda = lupo ? scelte.get(lupo) : null, protetto = guardia ? scelte.get(guardia) : null
        let morto = null
        if (preda && preda !== protetto && vivi.has(preda)) { morto = preda; vivi.delete(preda) }
        await dice(`☀️ *GIORNO*\n${morto ? `Stanotte è caduto/a *${N(morto)}* ${RUOLI_LUPUS717[R.get(morto)][0]}.` : 'Notte tranquilla: nessuno è caduto, o la guardia ha protetto la persona giusta.'}\n\n${elenco()}\n\nDiscutete e votate qui col *numero*, oppure *0* per nessuno. Pareggio: nessuno fuori. Avete 60 secondi.`, umani)
        poi(60, conta)
      }
      const conta = async () => {
        if (fase !== 'giorno') return
        fase = 'fine'
        for (const i of io.filter(x => vivi.has(x) && eBot(x) && !voti.has(x))) {
          const candidati = io.filter(x => vivi.has(x) && x !== i && R.get(x) !== 'lupo')
          if (candidati.length) voti.set(i, scegli(candidati))
        }
        const scelto = vincitoreVoti717([...voti.entries()].map(([i, v]) => [v, R.get(i) === 'sindaco' ? 2 : 1]))
        if (scelto && vivi.has(scelto)) vivi.delete(scelto)
        const lupoVivo = io.some(i => vivi.has(i) && R.get(i) === 'lupo')
        await chiudi(scelto
          ? `🗳️ Il villaggio ha scelto *${N(scelto)}*: era *${RUOLI_LUPUS717[R.get(scelto)][1]}* ${RUOLI_LUPUS717[R.get(scelto)][0]}.\n${lupoVivo ? '🐺 Il lupo è ancora vivo: vince il lupo.' : '🎉 Lupo trovato: vince il villaggio!'}`
          : `🗳️ Pareggio o nessun voto valido: nessuno fuori.\n${lupoVivo ? '🐺 Il lupo resta nascosto: vince il lupo.' : '🎉 Nessun lupo vivo: vince il villaggio!'}`,
        lupoVivo ? io.filter(i => R.get(i) === 'lupo') : io.filter(i => R.get(i) !== 'lupo'))
      }
      partiteLupus717.set(m.chat, { g, ha: i => R.has(i), vai: async (x, k) => {
        const r = R.get(x.chi), [e, nome, spiega] = RUOLI_LUPUS717[r]
        if (!k || !['lupo', 'veggente', 'guardia'].includes(r)) return x.rispondi(`${e} *${nome.toUpperCase()}*\n${spiega}${fase === 'notte' && ['lupo', 'veggente', 'guardia'].includes(r) ? `\n\n${elenco()}\n\nScegli: *${P()}lupusextra numero*` : ''}`)
        if (fase !== 'notte') return x.rispondi('☀️ Adesso è giorno: la scelta era di notte.')
        const i = io[k - 1]
        if (!i || !vivi.has(i) || i === x.chi) return x.rispondi('🔢 Quel numero non va: scegli una persona viva diversa da te.')
        scelte.set(x.chi, i)
        if (r === 'veggente') return x.rispondi(`🔮 *${N(i)}* ${R.get(i) === 'lupo' ? 'è il *LUPO* 🐺' : 'non è il lupo ✅'}`)
        return x.rispondi(`${e} Hai scelto *${N(i)}*. Ora torna nel gruppo.`)
      } })
      g.gioca = async (x, t) => {
        if (fase !== 'giorno' || !vivi.has(x.chi)) return
        const i = t === '0' || t === 'nessuno' ? '0' : /^\d{1,2}$/.test(t) ? io[+t - 1] : null
        if (!i || (i !== '0' && !vivi.has(i))) return
        voti.set(x.chi, i); await x.reagisci('🗳️')
        if (io.filter(z => vivi.has(z) && !eBot(z)).every(z => voti.has(z))) await conta()
      }
      notteBot()
      await dice(`🌙 *NOTTE UNICA* · ${umani.length} umani e ${bots.length} bot dichiarati\n\n${elenco()}\n\nChi ha un compito mi scrive in privato *${P()}lupusextra* e poi il numero. Avete 60 secondi; chi non sceglie, salta il turno.`, umani)
      poi(60, giorno)
    })
  })

  /* ---------- 9. .cartadivertente pulita con votazione ---------- */
  bot.cmd(['cartadivertente', 'cartabuffa'], { cat: 'divertimento', gruppo: 1, pausa: 10, desc: 'Carta divertente italiana pulita: domanda e risposte da votare', uso: 'nuova' }, async m => {
    const [domanda, risposte] = scegli(CARTE717)
    const voti = new Map()
    const fine = async () => {
      g.via()
      const c = [0, 0, 0, 0]; for (const v of voti.values()) c[v]++
      const max = Math.max(...c), vincenti = c.map((n, i) => n === max && n > 0 ? i : -1).filter(i => i >= 0)
      const votanti = [...voti.keys()]
      for (const i of votanti) { bot.utente(i).soldi += 30; bot.utente(i).xp += 5; bot.db.tocca?.('utente', bot.id(i)) }
      await m.scrivi(`🃏 *CARTA DIVERTENTE — RISULTATO*\n${domanda}\n\n${risposte.map((r, i) => `${vincenti.includes(i) ? '🏆' : '▸'} *${i + 1}.* ${r} — ${c[i]} voti`).join('\n')}\n\n${votanti.length ? `Chi ha votato: +30 💎 a testa (${votanti.map(i => bot.nome(i)).join(', ')}).` : 'Nessun voto: la carta resta sul tavolo.'}\nUn’altra: *${P()}cartadivertente*`)
    }
    const g = bot.gara(m, bot.attesaCarte ?? 60, fine)
    g.nome = 'cartadivertente'
    g.testo = async (x, t) => {
      if (!/^[1-4]$/.test(t) || !g.vivo()) return
      voti.set(x.chi, +t - 1); await x.reagisci('🃏')
    }
    return m.scrivi(`🃏 *CARTA DIVERTENTE*\n${domanda}\n\n${risposte.map((r, i) => `*${i + 1}.* ${r}`).join('\n')}\n\nVotate scrivendo *1*, *2*, *3* o *4*. Avete 60 secondi. Carte originali e pulite, niente offensivo.`)
  })

  /* ---------- 10. .note + .recap admin ---------- */
  const note717 = chat => { const d = doc('note717', chat, { lista: [] }); d.lista ??= []; return d }
  const gestisciNote717 = m => {
    const a = pulisci(m.arg[0]), d = note717(m.chat)
    if (['aggiungi', 'nuova', 'fissa'].includes(a)) {
      if (!m.vip) stop('🛡️ Le note fissate le aggiungono gli admin.')
      const testo = pulitoTesto(m.resto.replace(/^\S+\s*/, ''), 240)
      if (testo.length < 3) stop(`📌 Scrivi la nota: *${P()}note aggiungi Domani si gioca alle 21*`)
      if (d.lista.length >= 30) stop('📌 Già 30 note: toglietene una con .note togli numero.')
      d.lista.push({ testo, da: bot.id(m.chi), t: Date.now() }); bot.db.tocca?.('note717', m.chat)
      return m.scrivi(`📌 Nota fissata (${d.lista.length}/30): ${testo}\nElenco: *${P()}note lista* · la nota singola classica resta *${P()}nota nome*`)
    }
    if (['togli', 'cancella', 'rimuovi'].includes(a)) {
      if (!m.vip) stop('🛡️ Le note fissate le tolgono gli admin.')
      const n = Math.floor(+m.arg[1])
      if (!d.lista[n - 1]) stop(`📌 Nota ${n || '?'} non trovata. Elenco: *${P()}note lista*`)
      const [via] = d.lista.splice(n - 1, 1); bot.db.tocca?.('note717', m.chat)
      return m.scrivi(`🗑️ Nota tolta: ${via.testo}`)
    }
    return m.scrivi(d.lista.length
      ? `📌 *NOTE FISSATE DEL GRUPPO*\n\n${d.lista.map((x, i) => `*${i + 1}.* ${x.testo}`).join('\n')}\n\n${m.vip ? `Aggiungi: *${P()}note aggiungi testo* · togli: *${P()}note togli numero*\n` : ''}Ricordi del gruppo: *${P()}ricordo* · recap admin: *${P()}recap*`
      : `📌 Nessuna nota fissata.\n${m.vip ? `Aggiungine una: *${P()}note aggiungi Domani si gioca alle 21*\n` : 'Gli admin possono fissarne con .note aggiungi testo.\n'}La nota singola classica resta *${P()}nota nome*.`)
  }
  // .note era già alias di .nota (vecchi.js): lo integro senza rompere .nota classica.
  const cmdNota = bot.comandi.get('nota')
  if (cmdNota && !cmdNota._717) {
    const originaleNota = cmdNota.fai
    cmdNota._717 = true
    cmdNota.fai = m => ['note', 'notegruppo'].includes(m.usato) ? gestisciNote717(m) : originaleNota(m)
    if (!bot.alias.has('notegruppo')) { cmdNota.alias.push('notegruppo'); bot.alias.set('notegruppo', cmdNota) }
  } else if (!bot.comandi.has('note')) {
    bot.cmd(['note', 'notegruppo'], { cat: 'gruppo', gruppo: 1, pausa: 3, desc: 'Note fissate del gruppo: admin aggiungono, tutti leggono', uso: 'aggiungi testo · lista · togli 2' }, gestisciNote717)
  }
  bot.cmd(['recap', 'riepilogogruppo'], { cat: 'admin', gruppo: 1, admin: 1, pausa: 10, desc: 'Recap del gruppo solo su richiesta admin: note, regole, attività e prossimi passi', uso: '' }, m => {
    const d = note717(m.chat)
    const membri = bot.membri(m.chat), attivi = membri.map(id => [id, bot.db.leggi('membro', m.chat + '|' + bot.id(id))?.oggi || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5)
    const eventi = bot.db.leggi('eventi716', m.chat)?.lista?.filter(e => !e.chiuso) || []
    return m.scrivi(`🧾 *RECAP DEL GRUPPO* (solo su richiesta admin)\n\n👥 Membri conosciuti: *${membri.length}* · bot admin: ${bot.ioAdmin(m.chat) ? 'sì' : 'no'}\n📌 Note fissate: *${d.lista.length}*${d.lista.length ? `\n${d.lista.slice(-5).map(x => `▸ ${x.testo}`).join('\n')}` : ''}\n📜 Regole: ${m.c.regole ? 'scritte' : 'non scritte'} · benvenuto: ${m.c.on?.benvenuto ? 'acceso' : 'spento'}\n📅 Eventi aperti: *${eventi.length}*${eventi.length ? ` (${eventi.map(e => e.titolo).join(', ')})` : ''}\n💬 Più attivi oggi: ${attivi.length ? attivi.map(([id, n]) => `${bot.nome(id)} ${n}`).join(' · ') : 'ancora nessuno segnato'}\n\nPrivacy: niente testi privati e niente riassunto automatico delle chat. Per “cosa mi sono perso” resta *${P()}riassunto*; ricordi: *${P()}ricordo*; note: *${P()}note lista*.`)
  })

  /* ---------- 11. .stickerpack personali ---------- */
  const pack717 = id => { const d = doc('stickerpack717', bot.id(id), { pack: {} }); d.pack ??= {}; return d }
  bot.cmd(['stickerpack', 'pacchettisticker'], { cat: 'sticker', gruppo: 1, pausa: 4, desc: 'Pacchetti sticker personali: crea pack dai nomi salvati e richiamali', uso: 'crea risate risata,ciao · lista · manda risate' }, async m => {
    const a = pulisci(m.arg[0] || 'lista'), d = pack717(m.chi)
    const salvati = bot.db.doc('sticker', m.chat, {})
    if (a === 'crea' || a === 'nuovo') {
      const nome = nomePack(m.arg[1])
      const nomi = m.resto.split(/\s+/).slice(2).join(' ').split(/[,\s]+/).map(x => pulisci(x).replace(/[^a-z0-9]/g, '').slice(0, 20)).filter(Boolean)
      if (!nome || !nomi.length) stop(`🎟️ Così: *${P()}stickerpack crea risate risata,ciao*\nI nomi devono essere sticker già salvati con *${P()}salvasticker nome*.`)
      const validi = [...new Set(nomi)].filter(n => salvati[n])
      const mancanti = [...new Set(nomi)].filter(n => !salvati[n])
      if (!validi.length) stop(`🎟️ Nessuno di quei nomi è salvato in questo gruppo. Elenco: *${P()}stk*`)
      if (Object.keys(d.pack).length >= 20 && !d.pack[nome]) stop('🎟️ Hai già 20 pacchetti personali: toglietene uno con .stickerpack togli nome.')
      d.pack[nome] = validi.slice(0, 20); bot.db.tocca?.('stickerpack717', bot.id(m.chi))
      return m.rispondi(`🎟️ Pacchetto *${nome}* salvato: ${d.pack[nome].join(', ')}${mancanti.length ? `\nNon trovati e saltati: ${mancanti.join(', ')}` : ''}\nMandalo con *${P()}stickerpack manda ${nome}* (max 5 sticker alla volta, per non fare raffica).`)
    }
    if (a === 'togli' || a === 'cancella') {
      const nome = nomePack(m.arg[1])
      if (!d.pack[nome]) stop(`🎟️ Pacchetto «${nome || '?'}» non trovato. Lista: *${P()}stickerpack lista*`)
      delete d.pack[nome]; bot.db.tocca?.('stickerpack717', bot.id(m.chi))
      return m.rispondi(`🗑️ Pacchetto *${nome}* tolto. Gli sticker salvati del gruppo restano in *${P()}stk*.`)
    }
    if (a === 'manda' || a === 'invia') {
      const nome = nomePack(m.arg[1]), nomi = d.pack[nome]
      if (!nomi?.length) stop(`🎟️ Pacchetto «${nome || '?'}» vuoto o non trovato. Lista: *${P()}stickerpack lista*`)
      const daMandare = nomi.filter(n => salvati[n]).slice(0, 5)
      if (!daMandare.length) stop('🎟️ Gli sticker di questo pacchetto non sono più salvati in questo gruppo.')
      for (const n of daMandare) await m.scrivi({ sticker: Buffer.from(salvati[n].b || '', 'base64') })
      return m.rispondi(`🎟️ Mandati ${daMandare.length} sticker dal pacchetto *${nome}*${nomi.length > daMandare.length ? ` (primi 5 di ${nomi.length}, limite anti-raffica)` : ''}.`)
    }
    const pack = Object.entries(d.pack)
    return m.rispondi(pack.length
      ? `🎟️ *I TUOI STICKERPACK*\n\n${pack.map(([nome, nomi]) => `▸ *${nome}*: ${nomi.join(', ')}`).join('\n')}\n\nManda: *${P()}stickerpack manda nome* · crea: *${P()}stickerpack crea nome sticker1,sticker2*\nSticker del gruppo: *${P()}stk* · salva nuovo: rispondi a uno sticker con *${P()}salvasticker nome*`
      : `🎟️ Nessun pacchetto personale.\nPrima salva sticker nel gruppo rispondendo a uno sticker: *${P()}salvasticker risata*\nPoi crea il pack: *${P()}stickerpack crea risate risata,ciao*`)
  })

  /* ---------- 12. .riassumilink sicuro ---------- */
  const scaricaSicuro717 = async raw => {
    let corrente = String(raw || '').trim()
    for (let salto = 0; salto <= 3; salto++) {
      const v = validaUrl717(corrente)
      if (!v.ok) throw Error(v.motivo)
      const host = v.url.hostname.toLowerCase()
      if (!isIP(host)) {
        const indirizzi = await (bot.cercaIp ? bot.cercaIp(host).then(l => l.map(address => ({ address }))) : lookup(host, { all: true })).catch(() => { throw Error('host non raggiungibile') })
        if (!indirizzi.length || indirizzi.some(x => ipPrivato717(x.address))) throw Error('host interno o privato')
      }
      const r = await fetch(v.url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
        headers: { 'user-agent': 'OssessionBot/7.17 (+https://github.com/ilcescodicosenz/ossessionbot)', accept: 'text/html,text/plain;q=0.9' },
      })
      if ([301, 302, 303, 307, 308].includes(r.status)) {
        const loc = r.headers.get('location')
        if (!loc || salto === 3) throw Error('troppi reindirizzamenti')
        corrente = new URL(loc, v.url).href
        continue
      }
      if (!r.ok) throw Error('pagina non leggibile, codice ' + r.status)
      const tipo = (r.headers.get('content-type') || '').toLowerCase()
      if (!/text\/html|text\/plain/.test(tipo)) throw Error('contenuto non testuale')
      const max = 300000, pezzi = []
      let tot = 0
      if (r.body?.getReader) {
        const reader = r.body.getReader()
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          tot += value.length
          if (tot > max) { await reader.cancel().catch(() => {}); break }
          pezzi.push(Buffer.from(value))
        }
      } else {
        const t = await r.text(); pezzi.push(Buffer.from(t.slice(0, max)))
      }
      return { url: v.url, html: Buffer.concat(pezzi).toString('utf8'), troncato: tot > max }
    }
    throw Error('troppi reindirizzamenti')
  }
  bot.cmd(['riassumilink', 'riassumiurl'], { cat: 'utilita', pausa: 15, desc: 'Riassume un link pubblico in modo sicuro, con fonte dichiarata', uso: 'https://esempio.it/articolo' }, async m => {
    const raw = (m.resto.match(/https?:\/\/\S+/) || [m.cit?.testo?.match(/https?:\/\/\S+/)?.[0]])[0]
    if (!raw) return m.rispondi(`🔗 Metti un link pubblico: *${P()}riassumilink https://esempio.it/articolo*\nBlocco link interni/locali, adulti e pirata. Niente download.`)
    try {
      const { url, html, troncato } = await scaricaSicuro717(raw)
      const { titolo, desc, corpo } = testoDaHtml717(html)
      if (CONTENUTI_VIETATI717.test(titolo + ' ' + desc)) return m.rispondi('🚫 Questo link sembra adulto o pirata: non lo riassumo.')
      const base = [desc, corpo].filter(Boolean).join(' ')
      if (base.replace(/\s+/g, ' ').trim().length < 120) return m.rispondi(`🔗 Ho aperto la fonte *${url.hostname}*, ma il testo leggibile è troppo poco per un riassunto onesto.\nTitolo: ${titolo || 'senza titolo'}`)
      return m.rispondi(`🔗 *RIASSUNTO LINK*\nFonte: *${url.hostname}*${titolo ? `\nTitolo: *${titolo}*` : ''}\n\n${riassumiTesto717(base)}\n\n_Riassunto automatico dal testo pubblico della pagina${troncato ? ' (pagina lunga, letta solo la prima parte)' : ''}. Controlla sempre la fonte originale._`)
    } catch (e) {
      return m.rispondi(`🔗 Non riesco a riassumere questo link in modo sicuro: ${maschera717(e?.message || e)}.\nBlocco link interni/locali, adulti e pirata; timeout e dimensione sono limitati.`)
    }
  })
}
