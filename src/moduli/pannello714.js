// Ossession Bot 7.14.0 — dashboard del proprietario, congelamento a tempo e filtri con risposta automatica.
// Autore: Cesco. Italiano nazionale, nessun dato segreto nelle risposte.
//
// Integrazione (da fare in carica.js, qui non si tocca altro):
//   import pannello714 from './moduli/pannello714.js'
//   ... aggiungere pannello714 alla lista dei moduli subito DOPO vecchi (quindi dopo admin e protezioni,
//   prima di patto e spunti: così la riapertura del congelamento arriva prima di quella generica di patto,
//   e .pannello viene spostato da menuowner alla dashboard: .menuowner resta, cambia solo l'alias).
//   Se invece viene caricato prima di vecchi, vecchi non sovrascrive .pannello e il risultato è lo stesso.
//
// Priorità delle risposte automatiche (niente doppie risposte):
//   1. frase esatta già salvata da .impara/.risposta in m.c.risposte: risponde il vecchio gancio di admin.js;
//      questo modulo, che si mette davanti con ogniMessaggio(f, true), aggiunge solo pausa anti-raffica,
//      blocco dei link vietati e rispetto di .filtro off (in quei casi ferma il messaggio e non parte niente).
//   2. filtro creato con .filtro in m.c.filtri714: vale la frase esatta e anche la parola dentro una frase,
//      vince il filtro più lungo. Se la stessa frase esiste anche in m.c.risposte, per la frase esatta vince .impara.
//   Durante una partita i filtri nuovi tacciono, per non rubare le risposte del gioco.
import { stop } from '../core.js'
import { pulisci, durata, leggiDurata, num, taglia } from '../util.js'

export const PAUSA_FILTRO = 45000        // stessa parola, stesso gruppo: una risposta ogni 45 secondi
export const PAUSA_GRUPPO_FILTRO = 2000  // due filtri diversi nello stesso gruppo: almeno 2 secondi tra le risposte
export const MAX_FILTRI = 80
export const MAX_RISPOSTA_FILTRO = 500
const SINO = Date.UTC(2100, 0, 1)        // come in admin.js: chiusura del proprietario senza scadenza
const SEGNO_CONGELA = 'congela714'       // chiusoDa con questo valore = la chiusura è del congelamento, e solo quella si riapre da sola

/* ---------- aiutanti puri, provabili con un bot finto ---------- */

/** testo confrontabile: minuscolo, senza accenti e senza punteggiatura, spazi singoli */
export const normalizzaFrase = s => pulisci(s).replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ')

const hostDi = token => {
  let t = String(token || '').trim().replace(/^[<([{"'«]+|[>)\]}"'».,;:!?]+$/g, '')
  if (!t) return ''
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) t = 'https://' + t.replace(/^www\./i, 'www.')
  try { return new URL(t).hostname.toLowerCase().replace(/\.$/, '') } catch { return '' }
}

/** vero se nel testo c'è un link che non è Instagram vero. Instagram è permesso, tutto il resto no:
    niente link di altri gruppi, niente accorciatori, niente instagram.com.finto.it o instagram.com@finto.it */
export const linkVietato = testo => {
  const t = String(testo || '')
  const candidati = t.match(/(?:https?:\/\/|www\.)[^\s<>()[\]{}"']+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/[^\s<>()[\]{}"']*)?/gi) || []
  return candidati.some(x => {
    const h = hostDi(x)
    return !h || !(h === 'instagram.com' || h.endsWith('.instagram.com'))
  })
}

/** perché una risposta automatica non si può salvare o mandare; '' se va bene */
export const motivoRispostaVietata = (risposta, prefisso = '.') => {
  const r = String(risposta || '').trim()
  if (!r) return 'la risposta è vuota'
  if (r.length > MAX_RISPOSTA_FILTRO) return `la risposta è troppo lunga (massimo ${MAX_RISPOSTA_FILTRO} caratteri)`
  if (prefisso && r.startsWith(prefisso) || /^[.!/#$+\-*?&][a-z]/i.test(r)) return 'la risposta non può iniziare come un comando'
  if (linkVietato(r)) return 'nelle risposte automatiche i link non sono permessi, tranne Instagram'
  if ((r.match(/@\d{6,}/g) || []).length > 5) return 'nella risposta ci sono troppi tag'
  return ''
}

const valoreFiltro = v => typeof v === 'string' ? v : String(v?.r || '')

/** quale risposta automatica scatta per questo testo, secondo la priorità scritta in testa al file */
export const trovaFiltro = (c, testo) => {
  const frase = normalizzaFrase(testo)
  if (!frase || !c) return null
  const risposte = c.risposte && typeof c.risposte === 'object' ? c.risposte : {}
  for (const [k, v] of Object.entries(risposte)) if (normalizzaFrase(k) === frase) return { tipo: 'risposte', chiave: k, risposta: valoreFiltro(v), esatta: true }
  const filtri = c.filtri714 && typeof c.filtri714 === 'object' ? c.filtri714 : {}
  let dentro = null
  for (const [k, v] of Object.entries(filtri)) {
    const chiave = normalizzaFrase(k)
    if (!chiave) continue
    if (chiave === frase) return { tipo: 'filtri714', chiave: k, risposta: valoreFiltro(v), esatta: true }
    if ((' ' + frase + ' ').includes(' ' + chiave + ' ') && (!dentro || chiave.length > normalizzaFrase(dentro.chiave).length)) dentro = { tipo: 'filtri714', chiave: k, risposta: valoreFiltro(v), esatta: false }
  }
  return dentro
}

/** "10", "10m", "10 minuti", "2h", "1h30m" -> millisecondi; 0 se non si capisce. Senza niente: 10 minuti */
export const leggiCongela = testo => {
  const t = pulisci(testo).replace(/\s+/g, '').replace(/minuti|minuto/g, 'm').replace(/secondi|secondo/g, 's').replace(/giorni|giorno/g, 'g').replace(/ore|ora/g, 'h')
  if (!t) return 10 * 6e4
  const ms = /^\d+$/.test(t) ? +t * 6e4 : leggiDurata(t)
  return ms >= 6e4 && ms <= 24 * 36e5 ? ms : 0
}

/** chiusura del proprietario da rispettare: .chiuso suo, o vecchia chiusura senza nome fino al 2100 */
export const chiusoDalProprietario = (c, ora = Date.now()) => !!c && (c.chiusoFino || 0) > ora && (c.chiusoDa === 'proprietario' || !c.chiusoDa && c.chiusoFino >= SINO)

/** la chiusura in corso è quella del congelamento? Solo in quel caso la riapertura automatica può toccarla */
export const congelaNostra = c => !!c && !!c.congelaFino && c.chiusoDa === SEGNO_CONGELA && c.chiusoFino === c.congelaFino

const valori = x => x instanceof Map ? [...x.values()] : Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : []
const coppie = x => x instanceof Map ? [...x.entries()] : Array.isArray(x) ? x : x && typeof x === 'object' ? Object.entries(x) : []
const sicuro = (f, ripiego) => { try { const v = f(); return v === undefined || v === null ? ripiego : v } catch { return ripiego } }
const senzaSegreti = s => String(s || '').replace(/https?:\/\/\S+/gi, '[link]').replace(/\+?\d[\d\s]{6,}\d/g, '•••').replace(/\S{28,}/g, '•••').replace(/\s+/g, ' ').trim()
const oraBreve = (bot, t) => sicuro(() => new Date(t).toLocaleTimeString('it-IT', { timeZone: bot?.cfg?.fuso || 'Europe/Rome', hour: '2-digit', minute: '2-digit' }), '')

/** il testo della dashboard: solo numeri e conteggi, mai chiavi, numeri di telefono o testi delle persone */
export const testoDashboard = (bot, ora = Date.now()) => {
  const P = bot?.cfg?.prefisso || '.'
  const gruppi = valori(bot?.gruppi).filter(g => g && g.id)
  const schede = new Map(coppie(sicuro(() => bot.db.tutti('chat'), [])).filter(([id]) => gruppi.some(g => g.id === id)))
  const scheda = id => schede.get(id) || sicuro(() => bot.db.leggi('chat', id), null) || {}
  const bacheche = gruppi.filter(g => sicuro(() => bot.bacheca(g.id), !!(g.isCommunity || g.isCommunityAnnounce))).length
  const veri = gruppi.filter(g => !sicuro(() => bot.bacheca(g.id), !!(g.isCommunity || g.isCommunityAnnounce)))
  const giorno = sicuro(() => bot.oraLocale(ora).giorno, new Date(ora).toISOString().slice(0, 10))
  const attiviOggi = new Set(coppie(sicuro(() => bot.db.tutti('membro'), [])).filter(([, v]) => v?.giorno === giorno && v?.oggi > 0).map(([k]) => String(k).split('|')[0]))
  const accesi = veri.filter(g => !scheda(g.id).spento)
  const chiusi = veri.filter(g => g.announce)
  const congelati = veri.filter(g => (scheda(g.id).congelaFino || 0) > ora)
  const ioAdmin = veri.filter(g => sicuro(() => bot.ioAdmin(g.id), false)).length
  const membri = veri.reduce((n, g) => n + (g.participants?.length || 0), 0)

  const guasti = valori(sicuro(() => Object.fromEntries(bot.db.tutti('guasti')), {})).filter(x => x && typeof x === 'object')
  const recenti = guasti.filter(x => ora - (x.t || 0) < 7 * 864e5).sort((a, b) => (b.t || 0) - (a.t || 0))
  const gravi = recenti.filter(x => x.tipo === 'grave')
  const righeErrori = recenti.slice(0, 3).map(x => `▸ ${taglia(senzaSegreti(x.dove || 'bot'), 40)}${x.n > 1 ? ` ×${x.n}` : ''}: ${taglia(senzaSegreti(x.msg || ''), 90) || 'senza dettaglio'}`)

  const scorta = sicuro(() => bot.ai.scorta(), null)
  const torna = sicuro(() => bot.ai.torna(), 0)
  const rigaIa = scorta
    ? `🧠 IA: *${scorta.vivi?.length || 0}* funzionanti su ${scorta.miei?.length || 0} con la chiave · ${scorta.rete?.length || 0} di riserva senza chiave${scorta.mancano?.length ? ` · ${scorta.mancano.length} da aggiungere` : ''}${torna > ora ? ` · la prossima torna alle ${oraBreve(bot, torna)}` : ''}\n     Dettaglio: *${P}statoia*`
    : `🧠 IA: ${bot?.ai?.attiva ? 'collegata' : 'non collegata o stato non disponibile'} · dettaglio: *${P}statoia*`

  const protezioni = [['antilink', 'anti-link gruppi'], ['antilinktutti', 'anti-link tutti'], ['antispam', 'anti-spam'], ['antinuke', 'anti-nuke'], ['antiparolacce', 'anti-parolacce'], ['captcha', 'captcha'], ['modoadmin', 'solo admin']]
  const conScheda = veri.filter(g => schede.has(g.id))
  const righeProtezioni = conScheda.length
    ? protezioni.map(([k, nome]) => `${nome} ${conScheda.filter(g => scheda(g.id).on?.[k]).length}/${conScheda.length}`).join(' · ')
    : 'non disponibili'

  const top = sicuro(() => bot.uso.riassunto(7).top, []) || []
  const righeComandi = top.slice(0, 5).map((x, i) => `${i + 1}. *${P}${x.nome}* · ${num(x.n || 0)} volte`)

  const versione = sicuro(() => bot.aggiornatore.qui().versione, '') || bot?.versione || bot?.cfg?.versione || ''
  const memoria = sicuro(() => Math.round(process.memoryUsage().rss / 1048576), 0)

  return [
    `👑 *DASHBOARD DEL PROPRIETARIO*${versione ? ` · versione ${versione}` : ''}`,
    '',
    `👥 Gruppi: *${veri.length}*${bacheche ? ` (+${bacheche} bacheche community)` : ''} · accesi ${accesi.length} · con messaggi oggi ${veri.filter(g => attiviOggi.has(g.id)).length}`,
    `     Membri contati nei gruppi: ${num(membri)} · io admin in ${ioAdmin}/${veri.length} · chiusi ai soli admin ${chiusi.length}${congelati.length ? ` · congelati adesso ${congelati.length}` : ''}`,
    rigaIa,
    `🛡️ Protezioni accese: ${righeProtezioni}`,
    recenti.length
      ? `🔧 Errori ultimi 7 giorni: *${recenti.length}*${gravi.length ? `, di cui gravi ${gravi.length}` : ''}\n${righeErrori.join('\n')}\n     Tutti spiegati: *${P}errori*`
      : `🔧 Errori ultimi 7 giorni: *nessuno segnato*${bot?.conta?.errori ? ` · errori da quando sono acceso: ${bot.conta.errori}` : ''}`,
    righeComandi.length ? `⚡ Comandi più usati (7 giorni)\n${righeComandi.join('\n')}` : '⚡ Comandi più usati: ancora nessun conteggio.',
    `⏱️ Acceso da ${bot?.avvio ? durata(ora - bot.avvio) : 'poco'} · messaggi ${num(bot?.conta?.messaggi || 0)} · comandi ${num(bot?.conta?.comandi || 0)} · in attesa ${bot?.inCoda || 0}${memoria ? ` · memoria ${memoria} MB` : ''}${bot?.comandi?.size ? ` · comandi registrati ${bot.comandi.size}` : ''}`,
  ].join('\n')
}

/* ---------- il modulo ---------- */
export default bot => {
  const P = () => bot.cfg?.prefisso || '.'
  const tocca = id => sicuro(() => bot.db.tocca('chat', id), undefined)
  const registra = (chat, chi, azione, motivo) => sicuro(() => bot.registraAdmin(chat, chi, [], azione, motivo), undefined)
  const soloAdmin = (m, nome) => {
    if (m.owner || m.admin || m.vip) return
    if (bot.MOD?.has?.(nome) && sicuro(() => bot.isMod(m.chat, m.chi), false)) return
    stop('🛡️ Questo comando è solo per gli admin.')
  }

  /* ===== 1. Dashboard del proprietario: .dashboard e .pannello, una sola ===== */
  const dashboard = async m => {
    if (!m.owner) return m.rispondi('🔒 La dashboard è solo per il proprietario del bot.')
    let testo = testoDashboard(bot)
    /* batteria solo se il bot sa già leggerla: qui non si inventa nessuna lettura del telefono */
    const batteria = bot.batteria ?? bot.livelloBatteria
    if (batteria !== undefined && batteria !== null) {
      let v = null
      try { v = typeof batteria === 'function' ? await Promise.race([batteria.call(bot), new Promise(r => { const t = setTimeout(() => r(null), 2000); t.unref?.() })]) : batteria } catch { v = null }
      const n = typeof v === 'object' && v !== null ? +(v.livello ?? v.percentuale ?? v.percentage) : +v
      if (Number.isFinite(n) && n >= 0 && n <= 100) testo += `\n🔋 Batteria: *${Math.round(n)}%*${v?.inCarica || v?.charging ? ' · in carica' : ''}`
    }
    if (!m.gruppo) return m.rispondi(testo)
    /* nel gruppo non si espone niente: la dashboard va in privato (il nucleo con cat proprietario
       sposta già m.rispondi in privato; qui si fa lo stesso anche se il comando viene provato a mano) */
    const privato = m.pv || (m.raw?.key?.fromMe ? (bot.cfg?.proprietari?.[0] ? bot.cfg.proprietari[0] + '@s.whatsapp.net' : '') : m.chi)
    if (privato && privato !== m.chat && typeof bot.manda === 'function') {
      try {
        await bot.manda(privato, testo)
        if (!m.pv) await sicuro(() => m.reagisci('📩'), undefined)
        return
      } catch { /* sotto: si dice solo di scrivermi in privato, senza dati nel gruppo */ }
    }
    return m.rispondi('🔒 La dashboard te la mando in privato: scrivimi lì *' + P() + 'dashboard*.')
  }
  const pannelloPreso = !!bot.alias?.has?.('pannello')
  bot.cmd(pannelloPreso ? ['dashboard'] : ['dashboard', 'pannello'], { cat: 'proprietario', owner: 1, pausa: 5, desc: 'Dashboard del proprietario: gruppi, IA, protezioni, errori e comandi più usati' }, dashboard)
  if (pannelloPreso) {
    /* .pannello era un alias di .menuowner (vecchi.js): da questa versione è la dashboard.
       .menuowner continua a funzionare col suo nome. */
    const nostro = bot.comandi?.get?.('dashboard') || bot.alias.get('dashboard')
    const vecchio = bot.alias.get('pannello')
    if (nostro && vecchio && vecchio !== nostro) {
      if (Array.isArray(vecchio.alias)) vecchio.alias = vecchio.alias.filter(a => a !== 'pannello')
      bot.alias.set('pannello', nostro)
      if (Array.isArray(nostro.alias) && !nostro.alias.includes('pannello')) nostro.alias.push('pannello')
    }
  }

  /* ===== 2. Congela e scongela il gruppo a tempo ===== */
  const timer = new Map(), prove = new Map()
  const programma = (id, fino) => {
    clearTimeout(timer.get(id))
    const attesa = Math.min(Math.max(fino - Date.now(), 0), 2147483647)
    const t = setTimeout(() => { timer.delete(id); riapri(id).catch(e => bot.log?.('errore', 'scongela: ' + e.message)) }, attesa)
    t.unref?.()
    timer.set(id, t)
  }
  const pulisciCongela = (id, c, ancheChiusura) => {
    delete c.congelaFino; delete c.congelaDa
    if (ancheChiusura && c.chiusoDa === SEGNO_CONGELA) { delete c.chiusoDa; delete c.chiusoFino }
    clearTimeout(timer.get(id)); timer.delete(id); prove.delete(id); tocca(id)
  }

  /** riapre solo se la chiusura è ancora quella del congelamento: chiusure del proprietario,
      di un admin, dell'orario notturno o di .chiuso a tempo non vengono toccate */
  async function riapri(id, { manuale = false, da = 'bot' } = {}) {
    const c = sicuro(() => bot.chat(id), null) || sicuro(() => bot.db.leggi('chat', id), null)
    if (!c?.congelaFino) return false
    if (!manuale && c.congelaFino > Date.now()) { programma(id, c.congelaFino); return false }
    if (!congelaNostra(c)) { pulisciCongela(id, c, false); return false }
    const g = bot.gruppi?.get?.(id)
    if (g && !g.announce) { pulisciCongela(id, c, true); return false }
    if (!manuale && c.notte?.dorme) {
      /* è arrivata la notte mentre era congelato: resta chiuso e riapre l'orario notturno */
      c.chiusoDa = 'notte'; delete c.chiusoFino; pulisciCongela(id, c, false); tocca(id); return false
    }
    if (g && typeof bot.ioAdmin === 'function' && !sicuro(() => bot.ioAdmin(id), false)) {
      if (Date.now() - (prove.get(id) || 0) > 3e5) { prove.set(id, Date.now()); bot.log?.('errore', `scongela: non sono admin in ${g.subject || 'un gruppo'}, il gruppo resta congelato finché non torno admin`) }
      return false
    }
    await bot.sock.groupSettingUpdate(id, 'not_announcement')
    if (g) g.announce = false
    pulisciCongela(id, c, true)
    registra(id, da, 'apertura', manuale ? 'scongelato a mano' : 'scongelato: tempo finito')
    if (!manuale) await sicuro(() => bot.manda(id, '🔓 Gruppo scongelato: si può scrivere di nuovo.', { auto: true }), undefined)
    return true
  }
  bot.giroCongela714 = async () => {
    const ids = new Set(coppie(sicuro(() => bot.db.tutti('chat'), [])).filter(([, c]) => c?.congelaFino).map(([id]) => id))
    for (const id of valori(bot.gruppi).map(g => g?.id).filter(Boolean)) if (sicuro(() => bot.db.leggi('chat', id)?.congelaFino, 0)) ids.add(id)
    for (const id of ids) await riapri(id).catch(e => bot.log?.('errore', 'scongela: ' + e.message))
  }
  bot.ogniMinuto?.(() => bot.giroCongela714())

  bot.cmd(['congela'], { cat: 'admin', gruppo: 1, admin: 1, ioAdmin: 1, desc: 'Chiude il gruppo per un po’, poi si riapre da solo', uso: '10m' }, async m => {
    soloAdmin(m, 'congela')
    if (sicuro(() => bot.bacheca(m.chat), false)) stop('📣 Nella bacheca della community non si congela niente.')
    const ms = leggiCongela(m.resto)
    if (!ms) stop(`Per quanto tempo? Da 1 minuto a 24 ore. Esempio: *${P()}congela 10m*`)
    const c = m.c, g = bot.gruppi?.get?.(m.chat), ora = Date.now(), fino = ora + ms
    if (chiusoDalProprietario(c, ora)) stop('🔒 L’ha chiuso il proprietario: resta chiuso finché non lo riapre lui con *' + P() + 'aperto*.')
    if (sicuro(() => bot.sempreAperto(m.chat), false) && !m.owner) stop('🔓 Questo gruppo non si chiude mai: è una regola. Se c’è chi disturba, usa *' + P() + 'muta* su quella persona.')
    if (c.notte?.dorme && g?.announce) stop('🌙 Il gruppo è già chiuso per l’orario notturno: si riapre da solo all’ora prevista.')
    const nostro = congelaNostra(c)
    if (g?.announce && !nostro) stop(c.riapre > ora
      ? `🔒 Il gruppo è già chiuso e si riapre da solo tra *${durata(c.riapre - ora)}*. Per cambiare idea: *${P()}aperto*, poi congela.`
      : `🔒 Il gruppo è già chiuso ai soli admin, e non dal congelamento: non lo tocco. Prima *${P()}aperto*, poi congela.`)
    const prima = { congelaFino: c.congelaFino, congelaDa: c.congelaDa, chiusoDa: c.chiusoDa, chiusoFino: c.chiusoFino }
    c.congelaFino = fino; c.congelaDa = m.chi; c.chiusoDa = SEGNO_CONGELA; c.chiusoFino = fino; tocca(m.chat)
    try {
      if (!g?.announce) await bot.sock.groupSettingUpdate(m.chat, 'announcement')
    } catch (e) {
      Object.assign(c, prima)
      for (const k of Object.keys(prima)) if (prima[k] === undefined) delete c[k]
      tocca(m.chat)
      throw e
    }
    if (g) g.announce = true
    programma(m.chat, fino)
    registra(m.chat, m.chi, 'chiusura', `congelato per ${durata(ms)}`)
    return m.rispondi(`🧊 Gruppo congelato per *${durata(ms)}*: scrivono solo gli admin.\nSi riapre da solo alle *${oraBreve(bot, fino)}*, oppure prima con *${P()}scongela*.`)
  })

  bot.cmd(['scongela'], { cat: 'admin', gruppo: 1, admin: 1, ioAdmin: 1, desc: 'Riapre subito un gruppo congelato', uso: '' }, async m => {
    soloAdmin(m, 'scongela')
    const c = m.c
    if (!c.congelaFino) {
      if (chiusoDalProprietario(c)) stop('🔒 L’ha chiuso il proprietario: lo riapre solo lui con *' + P() + 'aperto*.')
      stop(`🧊 Questo gruppo non è congelato.${bot.gruppi?.get?.(m.chat)?.announce ? ` È chiuso ai soli admin: per riaprirlo *${P()}aperto*.` : ''}`)
    }
    if (!congelaNostra(c)) {
      pulisciCongela(m.chat, c, false)
      stop(`🔒 La chiusura non è più quella del congelamento, quindi non la tocco io. Per riaprire: *${P()}aperto*.`)
    }
    const eraChiuso = !!bot.gruppi?.get?.(m.chat)?.announce
    const fatto = await riapri(m.chat, { manuale: true, da: m.chi })
    if (eraChiuso && !fatto) stop('⚙️ Non sono riuscito a riaprirlo: controlla che io sia ancora admin del gruppo.')
    return m.rispondi('🔓 Gruppo scongelato: possono scrivere tutti.' + (c.notte?.dorme ? '\n🌙 Attenzione: è attivo l’orario notturno, stanotte richiude lui.' : ''))
  })

  /* ===== 3. Filtri con risposta automatica ===== */
  const ultimaParola = new Map(), ultimoGruppo = new Map()
  const inPausa = (chat, chiave, ora) => ora - (ultimaParola.get(chat + '|' + chiave) || 0) < PAUSA_FILTRO || ora - (ultimoGruppo.get(chat) || 0) < PAUSA_GRUPPO_FILTRO
  const segnaRisposta = (chat, chiave, ora) => {
    ultimaParola.set(chat + '|' + chiave, ora); ultimoGruppo.set(chat, ora)
    if (ultimaParola.size > 2000) for (const [k, t] of ultimaParola) if (ora - t > PAUSA_FILTRO) ultimaParola.delete(k)
    if (ultimoGruppo.size > 2000) ultimoGruppo.clear()
  }

  bot.ogniMessaggio?.(async m => {
    if (!m.gruppo || !m.c || !m.testo || m.raw?.key?.fromMe || m.testo.length > 1000) return
    if (m.testo.startsWith(P())) return
    if (m.c.spento || sicuro(() => bot.partite.has(m.chat), false)) return
    if (m.c.on?.modoadmin && !m.vip && !m.owner) return
    const trovato = trovaFiltro(m.c, m.testo)
    if (!trovato) return
    const ora = Date.now(), chiave = normalizzaFrase(trovato.chiave)
    if (m.c.filtri714Off) return false
    /* un messaggio con un link vietato o una parola vietata lo devono vedere le protezioni, non il filtro */
    if (!m.vip && linkVietato(m.testo)) return
    if (!m.vip && m.c.on?.antiinsta && /instagram\.com/i.test(m.testo)) return
    if (!m.vip && m.c.on?.antiparole && (m.c.parole || []).some(p => (' ' + normalizzaFrase(m.testo) + ' ').includes(' ' + normalizzaFrase(p) + ' '))) return
    if (motivoRispostaVietata(trovato.risposta, P())) { segnaRisposta(m.chat, chiave, ora); bot.log?.('filtro', `risposta automatica bloccata in ${bot.gruppi?.get?.(m.chat)?.subject || 'un gruppo'}: ${motivoRispostaVietata(trovato.risposta, P())}`); return false }
    if (inPausa(m.chat, chiave, ora)) return false
    segnaRisposta(m.chat, chiave, ora)
    /* frase esatta di .impara, scritta come la riconosce admin.js: risponde il vecchio gancio, una volta sola */
    const chiaveAdmin = pulisci(m.testo).replace(/[!?.,]+$/, '')
    if (trovato.tipo === 'risposte' && Object.hasOwn(m.c.risposte || {}, chiaveAdmin)) return
    await sicuro(() => m.rispondi(trovato.risposta), undefined)
    return false
  }, true)

  bot.cmd(['filtro'], { cat: 'admin', gruppo: 1, admin: 1, desc: 'Risposta automatica a una parola o frase', uso: 'aggiungi ciao | Ciao a te!' }, m => {
    soloAdmin(m, 'filtro')
    const c = m.c
    c.filtri714 = c.filtri714 && typeof c.filtri714 === 'object' ? c.filtri714 : {}
    c.risposte = c.risposte && typeof c.risposte === 'object' ? c.risposte : {}
    const resto = String(m.resto || '').trim()
    const [prima, ...altre] = resto.split(/\s+/)
    const azione = pulisci(prima)
    const aiuto = `🧩 *FILTRI CON RISPOSTA AUTOMATICA* · ${c.filtri714Off ? 'spenti 🔴' : 'accesi 🟢'}\n\n*${P()}filtro aggiungi ciao | Ciao a te!*\n     rispondo quando qualcuno scrive «ciao», anche dentro una frase, al massimo una volta ogni 45 secondi\n*${P()}filtro lista*\n*${P()}filtro togli ciao*\n*${P()}filtro off* · *${P()}filtro on*\n\nNiente link nelle risposte, tranne Instagram. Le frasi esatte di *${P()}impara* restano e vincono loro.`

    if (!resto) return m.rispondi(aiuto)
    if (['off', 'spegni', 'disattiva'].includes(azione)) {
      c.filtri714Off = true; tocca(m.chat); registra(m.chat, m.chi, 'filtro', 'risposte automatiche spente')
      return m.rispondi('🔴 Filtri spenti: niente risposte automatiche, nemmeno quelle di *' + P() + 'impara*, finché non li riaccendi con *' + P() + 'filtro on*.')
    }
    if (['on', 'accendi', 'attiva'].includes(azione)) {
      delete c.filtri714Off; tocca(m.chat); registra(m.chat, m.chi, 'filtro', 'risposte automatiche accese')
      return m.rispondi('🟢 Filtri accesi.')
    }
    if (['lista', 'elenco', 'list'].includes(azione)) {
      const miei = Object.entries(c.filtri714), vecchie = Object.entries(c.risposte)
      if (!miei.length && !vecchie.length) return m.rispondi('🧩 Nessun filtro.\n\n' + aiuto)
      const riga = ([k, v], segno) => `▸ *${taglia(k, 50)}*${segno} → ${motivoRispostaVietata(valoreFiltro(v), P()) ? '⛔ risposta bloccata: ' + motivoRispostaVietata(valoreFiltro(v), P()) : taglia(valoreFiltro(v), 80)}`
      const righe = [...miei.slice(0, 40).map(x => riga(x, '')), ...vecchie.slice(0, 40).map(x => riga(x, ' (impara)'))]
      return m.rispondi(`🧩 *FILTRI* · ${c.filtri714Off ? 'spenti 🔴' : 'accesi 🟢'} · ${miei.length + vecchie.length} in tutto\n\n${righe.join('\n')}${miei.length + vecchie.length > righe.length ? `\n…e altri ${miei.length + vecchie.length - righe.length}` : ''}\n\nPer toglierne uno: *${P()}filtro togli parola*`)
    }
    if (['togli', 'rimuovi', 'elimina', 'cancella', 'via'].includes(azione)) {
      const chiave = normalizzaFrase(altre.join(' '))
      if (!chiave) stop(`Quale filtro tolgo? Esempio: *${P()}filtro togli ciao*`)
      let tolti = 0
      for (const k of Object.keys(c.filtri714)) if (normalizzaFrase(k) === chiave) { delete c.filtri714[k]; tolti++ }
      for (const k of Object.keys(c.risposte)) if (normalizzaFrase(k) === chiave) { delete c.risposte[k]; tolti++ }
      if (!tolti) stop(`Non trovo il filtro «${taglia(chiave, 50)}». Guarda *${P()}filtro lista*.`)
      tocca(m.chat); registra(m.chat, m.chi, 'filtro', 'tolto: ' + chiave)
      return m.rispondi(`🗑️ Filtro «${taglia(chiave, 50)}» tolto${tolti > 1 ? ' da tutte e due le liste' : ''}.`)
    }

    /* aggiungi, oppure la forma corta: .filtro parola | risposta */
    const corpo = ['aggiungi', 'crea', 'set', 'nuovo'].includes(azione) ? resto.slice(prima.length).trim() : resto
    const [sinistra, ...destra] = corpo.split('|')
    const chiave = normalizzaFrase(sinistra), risposta = destra.join('|').trim()
    if (!chiave || !risposta) return m.rispondi(aiuto)
    if (chiave.length < 2 || chiave.length > 60) stop('La parola del filtro deve avere da 2 a 60 caratteri.')
    if (['__proto__', 'constructor', 'prototype'].includes(chiave)) stop('Questa parola non si può usare come filtro.')
    if (linkVietato(sinistra)) stop('La parola del filtro non può essere un link.')
    const motivo = motivoRispostaVietata(risposta, P())
    if (motivo) stop('⛔ Non la salvo: ' + motivo + '.')
    if (Object.keys(c.risposte).some(k => normalizzaFrase(k) === chiave)) stop(`«${taglia(chiave, 50)}» c’è già come frase esatta di *${P()}impara*, e quella vince. Per cambiarla: *${P()}filtro togli ${chiave}*, poi aggiungila di nuovo.`)
    const esiste = Object.hasOwn(c.filtri714, chiave)
    if (!esiste && Object.keys(c.filtri714).length >= MAX_FILTRI) stop(`Massimo ${MAX_FILTRI} filtri per gruppo: togliene uno prima.`)
    c.filtri714[chiave] = { r: risposta, da: m.chi, t: Date.now() }
    tocca(m.chat); registra(m.chat, m.chi, 'filtro', (esiste ? 'aggiornato: ' : 'aggiunto: ') + chiave)
    return m.rispondi(`🧩 Filtro ${esiste ? 'aggiornato' : 'aggiunto'}: quando qualcuno scrive «${taglia(chiave, 50)}» rispondo «${taglia(risposta, 120)}».\nAl massimo una volta ogni 45 secondi. Per toglierlo: *${P()}filtro togli ${chiave}*${c.filtri714Off ? `\n🔴 Però i filtri sono spenti: riaccendili con *${P()}filtro on*.` : ''}`)
  })
}
