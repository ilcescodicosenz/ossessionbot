import { nomeNuovo } from './config.js'
import { Partite } from './partite.js'
import { AsyncLocalStorage, AsyncResource } from 'node:async_hooks'
import { Anteprima } from './anteprima.js'
import { ATTESA, pulisci, distanza, durata, tag, attendi, caso, adesso } from './util.js'

/** Interruttori di ogni gruppo: [spiegazione, valore iniziale] */
export const INTERRUTTORI = {
  antilink: ['Cancella i link di altri gruppi WhatsApp', true],
  anticanali: ['Messaggi inoltrati dai canali e link dei canali: li cancella e dà un avvertimento, anche con antilink spento', true],
  antilinktutti: ['Cancella qualsiasi altro link (Instagram permesso se antiinsta è spento)', false],
  antitiktok: ['Cancella i link TikTok', false],
  antiinsta: ['Cancella i link Instagram (spento di base: Instagram si può mandare)', false],
  antitelegram: ['Cancella i link Telegram', false],
  antiyoutube: ['Cancella i link YouTube', false],
  antifacebook: ['Cancella i link Facebook', false],
  antitwitter: ['Cancella i link di X e Twitter', false],
  antidiscord: ['Cancella gli inviti Discord', false],
  antitwitch: ['Cancella i link Twitch', false],
  antiparolacce: ['Cancella le parolacce, senza doverle elencare', false],
  antiadulti: ['Cancella i link a siti per adulti', true],
  antispam: ['Avvisa chi manda troppi messaggi di fila, poi lo silenzia 5 minuti', true],
  anticall: ['Rifiuta le chiamate al numero del bot (vale per tutto il bot, non solo per questo gruppo)', true],
  antiporno: ['Cancella le foto non adatte, solo se c’è un controllo immagini affidabile già configurato', false],
  antitrava: ['Blocca i messaggi che fanno impallare il telefono', true],
  antiparole: ['Cancella le parole vietate che scegli tu', false],
  antibot: ['Rimuove gli altri bot', false],
  antinuke: ['Se un admin svuota il gruppo, gli toglie i poteri', true],
  antitagall: ['Blocca chi tagga troppe persone insieme', false],
  antiaudio: ['Niente audio e vocali', false],
  antisticker: ['Niente sticker', false],
  antifoto: ['Niente foto', false],
  antivideo: ['Niente video', false],
  antifile: ['Niente documenti', false],
  antisondaggi: ['Niente sondaggi, se non dagli admin', false],
  antivistasingola: ['Cancella foto e video che si vedono una volta sola', false],
  antiinoltri: ['Cancella i messaggi inoltrati', false],
  antielimina: ['Rimanda i messaggi cancellati (chi scrive viene avvisato)', false],
  soloprefissi: ['Fa entrare solo i prefissi permessi (es. +39)', false],
  organizza: ['Quando parlate di uscire mette insieme giorno, ora, posto e chi viene', true],
  vocali: ['Ascolta i vocali mandati a lui e risponde a voce', true],
  occhi: ['Guarda foto, video e sticker quando lo chiamate o rispondete a lui', true],
  captcha: ['Chi entra deve dimostrare di essere una persona', false],
  benvenuto: ['Saluta chi entra', true],
  addio: ['Saluta chi esce', true],
  cronologia: ['Chi entra riceve gli ultimi messaggi del gruppo', false],
  avvisi: ['Annuncia nuovi admin e admin rimossi', true],
  ia: ['Risponde con l’IA a chi lo tagga o gli risponde', true],
  sorprese: ['Ogni tanto cade un pacco: vince il più veloce', true],
  livelli: ['Annuncia quando qualcuno sale di livello', true],
  giochi: ['Giochi ed economia', true],
  divertimento: ['Comandi scherzosi', true],
  animatore: ['Il bot partecipa alla chat da solo e la riaccende quando si spegne', true],
  serate: ['Ogni giorno un comando da provare e alle 21:30 un gioco che parte da solo', false],
  domanda: ['Ogni giorno una domanda per far parlare il gruppo', false],
  compleanni: ['Auguri automatici', true],
  resoconto: ['A fine giornata manda i numeri del gruppo', false],
  confessioni: ['Messaggi anonimi (approvati prima da te)', false],
  interprete: ['Traduce da solo chi scrive in un’altra lingua, e chi gli risponde in italiano. Nei gruppi nuovi è acceso: .lingue off per spegnerlo', true],
  autotrascrizione: ['Scrive da solo quello che si dice nei vocali (li legge l’IA)', false],
  soloschedati: ['I comandi li usa solo chi si è presentato con iosono', false],
  autosticker: ['Ogni foto mandata diventa anche uno sticker', false],
  modoadmin: ['Solo gli admin possono usare i comandi', false],
}
export const BASE_CHAT = () => ({ on: Object.fromEntries(Object.entries(INTERRUTTORI).map(([k, v]) => [k, v[1]])), punizione: 'warn', maxwarn: 3, prefissi: ['39'], parole: [], muti: {}, attesa: {}, tempadmin: {}, note: {}, risposte: {}, regole: '', testoBenvenuto: '', testoAddio: '', oraDomanda: '18:00', slow: 0, spento: false })
const BASE_UTENTE = { nome: '', soldi: 100, banca: 0, xp: 0, msg: 0, inv: {}, ob: [], cd: {} }
const BASE_MEMBRO = { msg: 0, oggi: 0, giorno: '', warn: [], ultimo: 0 }

export class ErroreUtente extends Error { perUtente = true }
/** WhatsApp ha detto di no: gruppo bloccato, permesso tolto, gruppo sparito. Non è un difetto del bot */
export const rifiuto = e => /^(locked|forbidden|not-authorized|item-not-found|gone|not-acceptable|not-allowed|resource-limit|rate-overlimit)$/i.test(e?.message || '')
export const stop = t => { throw new ErroreUtente(t) }

const SEGNAPOSTO = new Set(['setig', 'cotta', 'salvaaudio', 'salvasticker', 'ruolo'])
export class Bot {
  contesto = new AsyncLocalStorage(); giro = new AsyncLocalStorage()
  constructor({ db, cfg, lib, log = console.log, pausa = [1000, 0], salvaCfg = () => { } }) {
    Object.assign(this, { db, cfg, lib, pausa, salvaCfg })
    this.comandi = new Map(); this.alias = new Map(); this.ascolta = []; this.minuto = []; this.eventi = {}
    this.gruppi = new Map(); this.partite = new Partite(this); this.storico = new Map(); this.inviati = new Map()
    this.flood = new Map(); this.cd = new Map(); this.inCoda = 0
    this.registro = []; this.avvio = Date.now(); this.conta = { messaggi: 0, comandi: 0, bloccati: 0, errori: 0 }
    this._log = log; this.stato = { fase: 'avvio', qr: null, codice: null, io: null }
  }
  log(tipo, testo, segnato) { if (tipo === 'errore' && !segnato) this.segnala?.appunta?.(testo, this.contesto.getStore()); const r = { t: Date.now(), tipo, testo: String(testo).slice(0, 400) }; this.registro.unshift(r); this.registro.length = Math.min(this.registro.length, 150); this._log(`[${adesso(this.cfg.fuso, r.t).ora}] ${tipo}: ${r.testo}`) }

  /* ---------- identità: WhatsApp dà a ognuno due codici (numero e LID). Qui diventano sempre uno solo ---------- */
  norma(j) { if (!j) return ''; const [u, s] = String(j).split('@'); return u.split(':')[0].split('_')[0] + '@' + (s === 'c.us' ? 's.whatsapp.net' : s) }
  id(j) { j = this.norma(j); return this.db.leggi('alias', j)?.a || j }
  collega(x, y) {
    x = this.norma(x); y = this.norma(y); if (!x || !y || x === y) return
    const lid = x.endsWith('@lid') ? x : y.endsWith('@lid') ? y : null, pn = x.endsWith('@s.whatsapp.net') ? x : y.endsWith('@s.whatsapp.net') ? y : null
    if (!lid || !pn || this.db.leggi('alias', pn)?.a === lid) return
    this.db.doc('alias', pn).a = lid; this.db.doc('numero', lid).n = pn.split('@')[0]
    this.db.sposta('utente', pn, lid)
    for (const [k] of this.db.tutti('membro')) if (k.endsWith('|' + pn)) this.db.sposta('membro', k, k.split('|')[0] + '|' + lid)
  }
  numero(id) { id = this.id(id); return id.endsWith('@s.whatsapp.net') ? id.split('@')[0] : this.db.leggi('numero', id)?.n || '' }
  isOwner(id) { const n = this.numero(id); return !!n && this.cfg.proprietari.includes(n) }
  isIo(id) { id = this.id(id); return !!this.sock?.user && (id === this.id(this.sock.user.id) || id === this.id(this.sock.user.lid)) }

  utente(id) { return this.db.doc('utente', this.id(id), BASE_UTENTE) }
  membro(chat, id) { return this.db.doc('membro', chat + '|' + this.id(id), BASE_MEMBRO) }
  /* interprete acceso solo nei gruppi nuovi (nessuna scheda salvata): chi ce l'ha già e l'ha spento, o non l'ha mai avuto acceso, se lo ritrova com'era */
  chat(id) { const prima = this.db.leggi('chat', id), nuovo = !prima, scelto = prima?.on?.interprete, c = this.db.doc('chat', id, BASE_CHAT()); for (const k in INTERRUTTORI) c.on[k] ??= INTERRUTTORI[k][1]; { const chiamate = this.db.leggi('sistema', 'chiamate')?.anticall; if (typeof chiamate === 'boolean') c.on.anticall = chiamate } /* anticall è del numero del bot, non del singolo gruppo: la scelta vale ovunque */ if (!c.conAddio) { c.conAddio = 1; c.on.addio = c.on.benvenuto } if (!c.soloSeVuoi) { c.soloSeVuoi = 1; c.on.animatore = c.on.serate = false } if (!c.conInterprete) { c.conInterprete = 1; c.on.interprete = nuovo ? true : !!c.on.animatore } else if (!nuovo && scelto === undefined) c.on.interprete = false; if (!c.parlaSempre) { c.parlaSempre = 1; if (c.on.animatore) c.anima = 'sempre' } /* Cesco lo vuole vivo in tutti i gruppi: acceso una volta dappertutto, poi chi non lo vuole lo spegne con .animatore off */ if (!c.parlaOvunque) { c.parlaOvunque = 1; c.on.animatore = true; if (!c.anima || c.anima === 'medio') c.anima = 'sempre' } return c }
  /** i messaggi che partono da soli: solo dove un admin li ha accesi, mai nelle bacheche delle community */
  daSolo(id, k) { const c = this.chat(id), g = this.gruppi.get(id); return !!(c.on[k] && !c.spento && !(Date.now() - (c.sospeso || 0) < 864e5) && !c.on.modoadmin && g && !this.bacheca(id) && !g.announce) }
  nome(id) { const u = this.db.leggi('utente', this.id(id)); return u?.profilo?.nome || u?.nome || (this.numero(id) ? '+' + this.numero(id).slice(0, -4) + '••••' : 'utente') }
  /** registro del gruppo, quello che si legge con .logadmin: chi ha fatto cosa a chi, e perché. Massimo 80 righe, niente numeri di telefono nel motivo.
      La stessa azione arriva spesso due volte (il comando e la notizia di WhatsApp): entro 15 secondi diventa una riga sola, tenendo il motivo più completo. */
  registraAdmin(chat, a, v, action, motivo = '') {
    const c = this.chat(chat); v = [v].flat().filter(Boolean).slice(0, 5)
    motivo = String(motivo || '').replace(/@\d{6,}/g, '').replace(/\+?\d[\d\s]{8,}\d/g, '').replace(/\s+/g, ' ').trim().slice(0, 160)
    const ora = Date.now(), reg = c.registro ??= [], famiglia = x => ['kick', 'ban', 'remove'].includes(x) ? 'fuori' : x
    if (['fuori', 'promote', 'demote', 'chiusura', 'apertura'].includes(famiglia(action))) {
      const vecchio = reg.find(r => ora - r.t < 15000 && famiglia(r.action) === famiglia(action) && (v.length ? v.length === (r.v || []).length && v.every(i => r.v.includes(i)) : !(r.v || []).length))
      if (vecchio) { if (action !== 'remove') vecchio.action = action; if (motivo) vecchio.motivo = motivo; if (a && a !== 'bot' && !this.isIo(a)) vecchio.a = a; vecchio.t = ora; this.db.tocca('chat', chat); return vecchio }
    }
    /* la stessa protezione automatica sulla stessa persona, dieci volte in dieci minuti, è una riga sola */
    if (action === 'protezione') { const vecchio = reg.find(r => ora - r.t < 6e5 && r.action === 'protezione' && r.motivo === motivo && v.length === (r.v || []).length && v.every(i => r.v.includes(i))); if (vecchio) { vecchio.t = ora; this.db.tocca('chat', chat); return vecchio } }
    const r = { t: ora, a: a || 'bot', v, action, ...(motivo ? { motivo } : {}) }
    reg.unshift(r); reg.length = Math.min(reg.length, 80); this.db.tocca('chat', chat); return r
  }

  /* ---------- gruppi ---------- */
  mettiGruppo(g) { if (!g?.id) return; for (const p of g.participants || []) { this.collega(p.id, p.phoneNumber); this.collega(p.id, p.lid) } this.gruppi.set(g.id, g) }
  async gruppo(id, fresco) { if (fresco || !this.gruppi.get(id)?.participants) this.mettiGruppo(await this.sock.groupMetadata(id)); return this.gruppi.get(id) }
  parte(chat, id) { id = this.id(id); return this.gruppi.get(chat)?.participants?.find(p => this.id(p.id) === id) }
  isAdmin(chat, id) { return !!this.parte(chat, id)?.admin }
  ioAdmin(chat) { const u = this.sock?.user; return !!u && (this.isAdmin(chat, u.id) || (!!u.lid && this.isAdmin(chat, u.lid))) }
  membri(chat) { return (this.gruppi.get(chat)?.participants || []).map(p => this.id(p.id)) }
  admin(chat) { return (this.gruppi.get(chat)?.participants || []).filter(p => p.admin).map(p => this.id(p.id)) }

  /* ---------- invio: tutto passa da qui, con pause umane (troppi messaggi al secondo = numero bloccato) ---------- */
  /** ogni chat ha la sua fila: un gruppo che scrive tanto non fa aspettare gli altri. In più c'è un passo minimo fra un invio e l'altro, contando tutte le chat */
  accoda(f, urgente, chat = '', primo = false) {
    if (urgente) return f()
    const Q = this.code ??= new Map(); let q = Q.get(chat); if (!q) Q.set(chat, q = { l: [], corre: false })
    if (q.l.length > 45 || this.inCoda > 400) { this.segnala?.appunta?.('coda: troppi messaggi insieme, qualcuno saltato', this.contesto.getStore()); return Promise.resolve() } // meglio perdere una risposta che farsi bannare
    this.inCoda++; return new Promise((ok, ko) => { const v = { f: AsyncResource.bind(f), ok, ko, primo }; /* chi comanda passa avanti */ if (primo) { const k = q.l.findIndex(x => !x.primo); q.l.splice(k < 0 ? q.l.length : k, 0, v) } else q.l.push(v); if (!q.corre) this._svuota(chat, q) })
  }
  async _svuota(chat, q) {
    q.corre = true
    for (let v; v = q.l.shift();) {
      if (this.pausa[0]) { const ora = Date.now(), t = Math.max(ora, this._varco || 0); this._varco = t + (this.passo ?? 300); if (t > ora) await attendi(t - ora) }
      if (this.giuDa) try { await this.aspettaRete() } catch (e) { this.inCoda--; v.ko(e); continue }
      let x; try { v.ok(await Promise.race([v.f(), new Promise((_, no) => { const conta = () => { x = setTimeout(() => this.giuDa ? conta() : no(Error('WhatsApp non ha risposto in tempo')), 18e4); x.unref?.() }; conta() })])) } catch (e) { v.ko(e) } finally { clearTimeout(x); this.inCoda-- }
      if (this.pausa[0] || this.pausa[1]) await attendi(this.pausa[0] + (this.pausa[1] ? caso(this.pausa[1]) : 0))
    }
    q.corre = false; if (!q.l.length) this.code.delete(chat)
  }
  /** cancella dall'archivio tutto quello che riguarda un numero: scheda, livelli, conteggi */
  scorda(n) {
    const id = this.id(n + '@s.whatsapp.net'), ids = new Set([id, n + '@s.whatsapp.net'])
    this.db.elimina('utente', id); this.db.elimina('utente', n + '@s.whatsapp.net'); for (const [k] of this.db.tutti('membro')) if (ids.has(k.split('|')[1])) this.db.elimina('membro', k); for (const [k] of this.db.tutti('numero')) if (ids.has(k)) this.db.elimina('numero', k); for (const [k, v] of this.db.tutti('alias')) if (k.startsWith(n + '@') || v?.a === id) this.db.elimina('alias', k)
    this.db.salva()
  }
  /** la bacheca di una community avvisa tutti: lì niente parte da solo, il bot risponde solo ai comandi degli admin */
  bacheca(id) { const g = this.gruppi.get(id); return !!(g?.isCommunity || g?.isCommunityAnnounce) } // un gruppo normale chiuso ai soli admin NON è una bacheca
  /** le chat in cui il proprietario può far agire il bot: gruppi e bacheche annunci, senza il doppione della community */
  chatPossibili() { const t = [...this.gruppi.values()]; return t.filter(g => !g.isCommunity || g.isCommunityAnnounce || !t.some(x => x.linkedParent === g.id && x.isCommunityAnnounce)) }
  /** rilegge da WhatsApp gruppi e community (se una lettura non va, tiene quelli che ha) */
  async rileggi() { for (const f of ['groupFetchAllParticipating', 'communityFetchAllParticipating']) if (typeof this.sock?.[f] === 'function') try { for (const g of Object.values(await this.sock[f]() || {})) { const v = this.gruppi.get(g.id); this.mettiGruppo(v ? { ...v, ...g, isCommunity: g.isCommunity || v.isCommunity, isCommunityAnnounce: g.isCommunityAnnounce || v.isCommunityAnnounce, participants: g.participants?.length ? g.participants : v.participants } : g) } } catch (e) { this.log('errore', f + ': ' + e.message) } }
  /** chiede al proprietario in quale chat agire: risponde col numero */
  async scegliChat(m, l, domanda, fai) {
    l = l.slice(0, 40); (this.scelte ??= new Map()).set((m.pv || m.chat) + m.chi, { t: Date.now(), l: l.map(g => g.id), fai })
    return m.rispondi(`${domanda}\n\n${l.map((g, i) => `*${i + 1}.* ${g.subject || 'senza nome'}${g.isCommunityAnnounce ? ' · annunci community' : g.isCommunity ? ' · community' : ''}`).join('\n')}\n\nRispondi solo col numero.`)
  }
  /** il proprietario dà in privato un comando di gruppo: vale per il gruppo scelto, le risposte restano in privato */
  async daLontano(m, id, testo) { let detto, perso; const raw = { ...m.raw, key: { ...m.raw.key, remoteJid: id, participant: m.raw.key.fromMe ? undefined : m.chi } }, x = this.prepara(raw); Object.assign(x, { arg: m.arg, resto: m.resto, usato: m.usato, rispondi: (...z) => { detto = true; return m.rispondi(...z) }, reagisci: m.reagisci, media: m.media }); x.scrivi = async (t, o) => { const r = await this.manda(id, t, o); if (!r) perso = true; return r }; x.lontano = true; if (testo) x.testo = testo; if (this.bacheca(id)) (this.passa ??= new Map()).set(id, Date.now() + 12e4); const raccolti = []; await this.contesto.run({ ...this.contesto.getStore(), chat: id, raccolti }, () => this.esegui(x)); { const k = raccolti.filter(y => y.chat === id).map(y => y.key); this.ultimoInvio = k.length ? { chat: id, k, t: Date.now() } : null } const n = this.gruppi.get(id)?.subject || 'gruppo'; if (perso) await m.rispondi(`⚠️ In *${n}* il messaggio non è partito. Riprova tra un minuto.`); else if (!detto) await m.rispondi(`✅ Fatto in *${n}*.${this.ultimoInvio ? '\nHai sbagliato? Scrivi *annulla* e lo tolgo.' : ''}`) }
  /** in privato il bot scrive solo al proprietario: i messaggi a chi non lo conosce sono la prima causa di blocco del numero */
  /** ma può rispondere a chi gli ha appena scritto lui: mai per primo, solo a chi sta in un suo gruppo, con un tetto contro lo spam */
  apertoOra(chat) { return !!this.cfg.privatoRisposte && (this.aperte?.get(chat)?.t || 0) > Date.now() - 6e5 }
  async accetta(m) {
    if (!this.cfg.privatoRisposte || !m.testo || this.inviati.has(m.raw.key.id)) return false
    if (![...this.gruppi.values()].some(g => g.participants?.some(p => [p.id, p.lid, p.phoneNumber, p.jid].some(x => x && this.id(x) === m.chi)))) return false
    const ora = Date.now(), g = this.oraLocale().giorno, a = (this.aperte ??= new Map()).get(m.chat) || { g, n: 0, min: [], fino: 0, ciao: '' }; this.aperte.set(m.chat, a)
    if (this.aperte.size > 500) for (const [k, v] of this.aperte) if (v.g !== g) this.aperte.delete(k)
    if (a.g !== g) Object.assign(a, { g, n: 0, avviso: 0 }); if (a.fino > ora) return false
    a.min = a.min.filter(x => ora - x < 6e4); a.min.push(ora); a.t = ora
    if (a.min.length > 8) { a.fino = ora + ATTESA; a.min = []; await m.rispondi('🐢 Troppi messaggi insieme. Dodici secondi e ci sono.'); return false }
    if (++a.n > 400) { if (!a.avviso) { a.avviso = 1; await m.rispondi('😴 Per oggi in privato basta così. Nel gruppo ci sono sempre.') } a.fino = ora + 36e5; return false }
    if (!m.testo.startsWith(this.cfg.prefisso) && a.ciao !== g) { a.ciao = g; await m.rispondi(`👋 Sono *${this.cfg.nome}*, un bot. Qui rispondo ai comandi: parti da *${this.cfg.prefisso}menu*.`); return false }
    return true
  }
  muto(chat) { return !this.cfg.privatoAltri && !this.capoScrive?.has(chat) && !this.apertoOra(chat) && /@(s\.whatsapp\.net|lid|c\.us)$/.test(chat) && !this.isOwner(chat) && !this.isIo(chat) }
  spentoOra(c) { return !this.cfg.privatoAltri && !!(c.privato || ['spia', 'uno', 'tabu', 'lasciabuio', 'segnalabuio'].includes(c.nome)) }
  async manda(chat, cont, { rispondi, urgente, menziona = [], bacheca, auto } = {}) {
    if (this.muto(chat)) throw Object.assign(new ErroreUtente('🤫 In privato non scrivo a nessuno.'), { muto: true })
    if (typeof cont === 'string') cont = { text: cont }
    { const s = this.contesto.getStore(), g = this.partite.get(chat); if (s) s.uscite = (s.uscite || 0) + 1; if (g && !cont.react && !cont.delete) { g.ultimaVoce = Date.now(); g.tentate = 0 } }
    if (this.bacheca(chat) && !bacheca && !cont.delete && !((this.passa ??= new Map()).get(chat) > Date.now())) return null
    const t = cont.text ?? cont.caption; if (t && chat.endsWith('@g.us')) (this.ultimaUscita ??= new Map()).set(chat, { t: Date.now(), x: String(t).slice(0, 600) })
    if (t !== undefined && !cont.mentions) {
      const s = new Set(menziona.map(j => this.jidMenzione(chat, j)))
      for (const [, n] of t.matchAll(/@(\d{6,20})/g)) for (const d of ['@lid', '@s.whatsapp.net']) if (this.db.leggi('utente', n + d) || this.db.leggi('alias', n + d)) { s.add(n + d); break }
      if (s.size) cont.mentions = [...s]
    }
    /* avvisare tante persone insieme è ciò che fa segnalare un numero: mai due volte di fila senza volerlo davvero */
    if (cont.mentions?.length > 30 && chat.endsWith('@g.us')) {
      const M = this.db.doc('massa', chat), ora = Date.now()
      /* al proprietario non si chiede conferma: lo ha deciso lui */
      if (!auto && !(this.capoFino > ora) && ora - (M.t || 0) < 216e5 && !(ora - (M.chiesto || 0) < 12e4)) { M.chiesto = ora; throw new ErroreUtente(`⚠️ Hai già taggato tutti qui ${durata(ora - M.t)} fa. Farlo spesso è la prima causa di scollegamento del numero.\nPer farlo lo stesso riscrivi il comando entro 2 minuti.`) }
      M.t = ora; M.chiesto = 0
    }
    if (cont.text && cont.linkPreview === undefined && !cont.edit && /chat\.whatsapp\.com\//i.test(cont.text)) { const r = await (this.anteprima ??= new Anteprima(this)).per(cont.text); if (r) cont = { ...cont, linkPreview: r } }
    return this.accoda(async () => {
      let m; try { m = await this.spedisci(chat, cont, rispondi ? { quoted: rispondi } : undefined) } catch (e) { /* un gruppo che non accetta messaggi non deve fermare i lavori automatici degli altri */ if (chat.endsWith('@g.us') && /^locked$/i.test(e?.message || '')) { this.chat(chat).sospeso = Date.now(); this.db.tocca('chat', chat) } if (!auto && !this.giro.getStore() || rispondi || !chat.endsWith('@g.us') || !rifiuto(e)) throw e; this.log('errore', `${this.gruppi.get(chat)?.subject || 'gruppo'}: WhatsApp non accetta messaggi (${e.message})`, true); return null }
      if (m?.key?.id) { if (chat.endsWith('@g.us') && this.db.leggi('chat', chat)?.sospeso) { delete this.chat(chat).sospeso; this.db.tocca('chat', chat) } if (!cont.react && !cont.delete) this.contesto.getStore()?.raccolti?.push({ chat, key: m.key }); this.inviati.set(m.key.id, m.message); if (this.inviati.size > 500) this.inviati.delete(this.inviati.keys().next().value) }
      return m
    }, urgente, chat, this.isOwner(chat) || !!(rispondi?.key && !rispondi.key.fromMe && this.isOwner(rispondi.key.participant || rispondi.key.remoteJid)))
  }
  /** una foto che non parte non deve fermare niente: si riprova una volta, poi va almeno il testo. E nessun invio può bloccare la fila */
  async spedisci(chat, { riserva, svelta, ...cont }, o) {
    riserva = nomeNuovo(riserva, this.cfg.nome); for (const k of ['text', 'caption', 'title', 'footer', 'fileName']) if (typeof cont[k] === 'string') cont[k] = nomeNuovo(cont[k], this.cfg.nome); if (cont.poll?.name) cont.poll = { ...cont.poll, name: nomeNuovo(cont.poll.name, this.cfg.nome) }
    // svelta: quanto aspettare la figura prima di mandare la riserva // riserva: il testo da mandare al posto della figura, se quella non parte
    /* i messaggi spariscono da soli: con il tempo del gruppo, se ce l'ha, se no col suo */
    if (!cont.react && !cont.delete && !cont.edit && !cont.pin) { const e = this.gruppi.get(chat)?.ephemeralDuration || (this.cfg.effimeri ?? 604800); if (e) o = { ...o, ephemeralExpiration: e } }
    const pesante = !!(cont.image || cont.video || cont.sticker || cont.audio || cont.document), prova = (ms, x = cont) => { let t; return Promise.race([this.sock.sendMessage(chat, x, o), new Promise((_, no) => { t = setTimeout(() => no(Object.assign(Error('invio troppo lento'), { lento: true })), ms) })]).finally(() => clearTimeout(t)) }, S = this.saluteMedia ??= { ok: 0, ko: 0, ultimo: '' }, LF = this.attesaInvioFoto ?? svelta ?? 60000
    /* se la linea è caduta proprio mentre partiva, si aspetta che torni e si riprova una volta */
    const caduta = async e => { if (!this.aspettaRete || cont.delete || cont.react) return false; if (!this.giuDa && /connection closed|connection lost|timed out/i.test(e?.message || '') || [408, 428].includes(e?.output?.statusCode)) await new Promise(r => setTimeout(r, this.attesaCaduta ?? 3000)); if (!this.giuDa) return false; await this.aspettaRete(); return true }
    if (!pesante) try { return await prova(this.attesaInvio ?? 45000) } catch (e) { if (await caduta(e)) return prova(this.attesaInvio ?? 45000); throw e }
    try { const r = await prova(LF); S.ok++; return r } catch (e) {
      if (this.giuDa && await caduta(e)) return prova(LF)
      const tipo = cont.image ? 'foto' : cont.video ? 'video' : 'file'; S.ko++; S.ultimo = `${tipo}: ${e.message}`; this.log('errore', `invio ${tipo}: ${e.message}`); if (/forbidden|not-authorized/i.test(e.message || '') ) throw e
      if (!e.lento) try { await new Promise(r => setTimeout(r, this.attesaRiprova ?? 1500)); const r = await prova(LF); S.ok++; return r } catch { /* sotto va il testo */ }
      const testo = riserva || cont.caption; if (!testo) { if (this.contesto.getStore()?.partita) return null; throw Object.assign(e, { media: tipo }) } // dentro un gioco si va avanti anche senza figura
      return prova(this.attesaInvio ?? 45000, { text: testo, ...(cont.mentions ? { mentions: cont.mentions } : {}) })
    }
  }
  jidMenzione(chat, id) { return this.parte(chat, id)?.id || id }
  /** cancella il messaggio di chi è in muto; se WhatsApp non lo permette lo dice al proprietario, invece di far finta di niente */
  async zittisci(m) { this.conta.bloccati = (this.conta.bloccati || 0) + 1; if (!this.ioAdmin(m.chat)) await this.gruppo(m.chat, true).catch(() => { }); const ok = this.ioAdmin(m.chat) && await this.cancella(m); if (!ok) this.muteFallito(m.chat, m.chi) }
  muteFallito(chat, chi) { const k = 'mutoko' + chat + chi; if ((this.cd.get(k) || 0) > Date.now()) return; this.cd.set(k, Date.now() + 6e5); this.avvisaOwner?.(`🔇 *${this.nome(chi)}* è in muto in *${this.gruppi.get(chat)?.subject || 'un gruppo'}*, ma non riesco a cancellare quello che scrive.\n\n${this.ioAdmin(chat) ? 'WhatsApp me lo ha rifiutato.' : 'Non sono più admin del gruppo: rimettimi admin e funziona.'}`)?.catch?.(() => { }) }
  async cancella(m) { try { const r = await this.manda(m.chat, { delete: { remoteJid: m.chat, id: m.raw.key.id, fromMe: !!m.raw.key.fromMe, participant: m.raw.key.participant } }, { urgente: true }); if (r?.key?.id) { (this.tolti ??= new Map()).set(r.key.id, { chat: m.chat, chi: m.chi }); if (this.tolti.size > 300) this.tolti.delete(this.tolti.keys().next().value) } return true } catch (e) { this.log('errore', 'cancella: ' + e.message); return false } }
  async azione(chat, ids, cosa) {
    const js = [ids].flat().map(i => this.parte(chat, i)?.id || i)
    const r = await this.sock.groupParticipantsUpdate(chat, js, cosa)
    const ok = (r || []).filter(x => String(x.status) === '200').length
    if (js.length && !ok) stop('⚠️ WhatsApp non me lo ha permesso' + (cosa === 'add' ? ': forse ha la privacy chiusa, mandagli il link.' : '.'))
    return ok
  }

  /* ---------- comandi ---------- */
  cmd(nomi, opz, fai) {
    nomi = [nomi].flat()
    if (this.alias.has(nomi[0])) throw Error('comando doppio: ' + nomi[0])
    const c = { nome: nomi[0], alias: nomi.slice(1), ...opz, fai }
    this.comandi.set(c.nome, c)
    for (const n of nomi) { if (this.alias.has(n)) throw Error('alias doppio: ' + n); this.alias.set(n, c) }
  }
  ogniMessaggio(f, prima) { prima ? this.ascolta.unshift(f) : this.ascolta.push(f) }
  ogniMinuto(f) { this.minuto.push(f) }
  su(ev, f) { (this.eventi[ev] ??= []).push(f) }
  /** qualcuno entra, esce, diventa admin o smette di esserlo */
  async persone(e) {
    /* da un gruppo dove il bot non c'è più WhatsApp manda ancora notizie, ma non lo lascia leggere: si lascia stare */
    let g = this.gruppi.get(e.id); if (!g) try { g = await this.gruppo(e.id) } catch (err) { if (!rifiuto(err)) throw err; return this.log('gruppo', `Notizia da un gruppo dove non sono più (${err.message})`) } if (!g?.participants) return
    this.collega(e.author, e.authorPn); e.participants.forEach(p => { this.collega(p.id, p.phoneNumber); this.collega(p.id, p.lid) })
    const ids = e.participants.map(p => this.id(p.id))
    if (e.action === 'add') { const c = new Set(g.participants.map(p => this.id(p.id))); e.participants.forEach(p => { if (!c.has(this.id(p.id))) g.participants.push({ ...p, admin: p.admin || null }) }) }
    if (e.action === 'remove') { g.participants = g.participants.filter(p => !ids.includes(this.id(p.id))); if (ids.some(i => this.isIo(i))) { this.gruppi.delete(e.id); this.log('gruppo', 'Uscito da ' + g.subject); await this.emetti('botFuori', g, e.author); return } }
    if (e.action === 'promote' || e.action === 'demote') g.participants.forEach(p => { if (ids.includes(this.id(p.id))) p.admin = e.action === 'promote' ? 'admin' : null })
    await this.emetti('membri', e)
  }
  async emetti(ev, ...a) { for (const f of this.eventi[ev] || []) try { await f(...a) } catch (e) { this.guasto(ev, e, true) } }
  guasto(dove, e, interno) {
    if (e?.muto || e?.rete) return
    /* un avviso per le persone («riprova tra poco») partito da un conto alla rovescia: si dice nella chat, non è un guasto */
    if (e?.perUtente) { const c = this.contesto.getStore()?.chat, g = this.partite.get(c); if (g?.scattata) this.partite.delete(c); if (c) this.manda(c, e.message).catch(() => { }); return }
    const st = this.contesto.getStore(); this.contaErrore?.(st?.chat, dove)
    const detto = !interno && this.partite.guasta(this.contesto.getStore())
    const G = this.segnala?.registra(dove, e, st); this.segnala?.manda(dove, e, G).catch(() => { })
    const t = `${dove}: ${e?.message || e}`.slice(0, 300), ora = Date.now(), v = this.detti ??= new Map() // il problema lo sa solo il proprietario, senza ripetizioni
    if (!(v.get(t) > ora - 216e5) && !(v.get('') > ora - 6e5)) { v.set(t, ora); v.set('', ora); if (v.size > 200) v.clear(); setTimeout(() => this.avvisaOwner?.(G ? this.segnala.racconta(G, detto) : `🛠️ *Problema nel bot*\n${t}`)?.catch(() => { }), 0) } this.conta.errori++; this.log('errore', `${dove}: ${e?.message || e}`, true); if (process.env.DEBUG) console.error(e) }
  /* ogni lavoro periodico ha 45 secondi: se resta appeso gli altri vanno avanti, e lui non riparte finché non ha finito */
  async battito() {
    this.partite.controlla(); if (this.giuDa) { this.ultimoBattito = Date.now(); return } // senza internet gli auguri e gli annunci aspettano
    const appesi = this.appesi ??= new Map(), ora = Date.now(); this.ultimoBattito = ora
    for (const f of this.minuto) { const da = appesi.get(f); if (da && ora - da < 6e5) continue; appesi.set(f, ora); let t; const l = this.giro.run(1, async () => f()).catch(e => rifiuto(e) ? this.log('errore', `WhatsApp ha rifiutato un lavoro automatico: ${e.message}`, true) : this.guasto('orologio', e)).finally(() => { if (appesi.get(f) === ora) appesi.delete(f) }); await Promise.race([l, new Promise(r => { t = setTimeout(() => { this.log('lento', 'un lavoro periodico ci mette troppo, vado avanti'); r() }, this.attesaLavoro || 45000) })]); clearTimeout(t) }
  }

  testoDi(c) {
    if (!c) return ''
    return c.conversation ?? c.extendedTextMessage?.text ?? c.imageMessage?.caption ?? c.videoMessage?.caption ?? c.documentMessage?.caption
      ?? c.pollCreationMessage?.name ?? c.pollCreationMessageV3?.name ?? c.eventMessage?.name ?? this.toccato(c) ?? ''
  }
  /** chi tocca un tasto del bot è come se avesse scritto quel comando */
  toccato(c) { let id = c.templateButtonReplyMessage?.selectedId ?? c.buttonsResponseMessage?.selectedButtonId ?? c.listResponseMessage?.singleSelectReply?.selectedRowId; if (!id) try { id = JSON.parse(c.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson || '{}').id } catch { /* risposta di altro tipo */ } return typeof id === 'string' && /^oss:[a-z0-9 ]{2,40}$/.test(id) ? this.cfg.prefisso + id.slice(4) : null }
  tipoDi(c) { for (const t of ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage']) if (c?.[t]) return t; return null }
  prepara(raw) {
    const k = raw.key, chat = k.remoteJid, gruppo = chat.endsWith('@g.us'), cont = this.lib.normalizeMessageContent(raw.message)
    if (gruppo) this.collega(k.participant, k.participantAlt); else if (!k.fromMe) this.collega(chat, k.remoteJidAlt)
    if (gruppo && k.fromMe && String(k.participant).endsWith('@lid')) this.collega(k.participant, this.sock.user.id) // il proprio secondo codice, se WhatsApp non l'ha detto al collegamento
    const chi = this.id(k.fromMe ? this.sock.user.id : gruppo ? k.participant : chat)
    /* chi lo chiama per nome intero, «bot di Cesco fai la tombola», viene capito come «bot fai la tombola» */
    const T0 = this.testoDi(cont) || '', testo = T0.startsWith(this.cfg.prefisso) ? T0 : T0.replace(/\bbot di cesco\b/gi, 'bot'), tipo = this.tipoDi(cont)
    const ctx = Object.values(cont || {}).find(v => v && typeof v === 'object' && v.contextInfo)?.contextInfo
    const m = { bot: this, raw, chat, gruppo, chi, testo, cont, tipo, tag: tag(chi), citati: (ctx?.mentionedJid || []).map(j => this.id(j)), tuttiTaggati: !!ctx?.nonJidMentions }
    if (ctx?.quotedMessage && !(cont && this.toccato(cont))) {
      const qc = this.lib.normalizeMessageContent(ctx.quotedMessage), qchi = this.id(ctx.participant)
      m.cit = { chi: qchi, testo: this.testoDi(qc) || '', tipo: this.tipoDi(qc), cont: qc, io: this.isIo(qchi) || !!this.inviati?.has(ctx.stanzaId), raw: { key: { remoteJid: chat, id: ctx.stanzaId, participant: gruppo ? ctx.participant : undefined, fromMe: this.isIo(qchi) }, message: ctx.quotedMessage } }
    }
    m.owner = !!k.fromMe || this.isOwner(chi); if (m.owner && !k.fromMe) this.capoFino = Date.now() + 9e4; m.admin = gruppo && (m.owner || this.isAdmin(chat, chi)); m.vip = m.owner || m.admin
    if (gruppo) { m.c = this.chat(chat); m.mb = this.membro(chat, chi) }
    /* il proprietario è appena entrato e WhatsApp non l'ha ancora detto: se scrive da lì, c'è */
    if (gruppo && m.owner && !k.fromMe && this.gruppi.get(chat)?.participants && !this.parte(chat, chi)) { this.gruppi.get(chat).participants.push({ id: chi, admin: null }); void this.gruppo(chat, true).catch(() => { }) }
    m.u = this.utente(chi); if (raw.pushName && !k.fromMe) m.u.nome = raw.pushName.slice(0, 40)
    m.nome = this.nome(chi)
    m.rispondi = (t, o = {}) => this.manda(chat, t, { rispondi: raw, ...o })
    m.scrivi = (t, o) => this.manda(chat, t, o)
    m.modifica = (key, t) => key ? this.manda(chat, { text: t, edit: key }, { urgente: true }).catch(() => null) : Promise.resolve(null)
    m.presenza = tipo => { try { return this.sock?.sendPresenceUpdate?.(tipo, chat)?.catch?.(() => { }) } catch { } }
    m.reagisci = e => this.manda(chat, { react: { text: e, key: k } }, { urgente: true }).catch(() => { })
    m.media = async () => { const x = m.tipo ? raw : m.cit?.tipo ? m.cit.raw : null; if (!x) return null; if ((m.tipo ? cont : m.cit.cont)[m.tipo || m.cit.tipo]?.viewOnce) stop('👁️ È un contenuto "visualizza una volta": resta tra voi.'); return { tipo: m.tipo || m.cit.tipo, info: (m.tipo ? cont : m.cit.cont)[m.tipo || m.cit.tipo], dati: await this.lib.scarica(this.sock, x) } }
    /** persona a cui si riferisce il comando: tag, risposta o numero scritto */
    m.persona = (obbligo = true) => {
      const s = m.citati.find(i => !this.isIo(i)) || m.cit?.chi || (m.arg || []).map(a => a.replace(/[^\d]/g, '')).filter(n => n.length >= 9 && n.length <= 15).map(n => this.id(n + '@s.whatsapp.net'))[0]
      if (!s && obbligo) stop('👤 Tagga una persona o rispondi a un suo messaggio.')
      return s
    }
    return m
  }

  /* ogni messaggio porta con sé il gruppo da cui arriva: così i filtri per i ragazzi valgono anche nei menu e nei giochi a tempo */
  ricevi(raw) { this.partite.controlla(); return this.contesto.run({ chat: raw?.key?.remoteJid, arrivo: performance.now() }, () => this.leggi(raw)) }
  async leggi(raw) {
    const k = raw?.key
    if (!raw?.message || !k?.remoteJid || k.remoteJid === 'status@broadcast' || /@(newsletter|broadcast|bot)$/.test(k.remoteJid)) return
    const gruppo = k.remoteJid.endsWith('@g.us')
    if (gruppo && !k.participant && !k.fromMe) return
    let m
    try {
      if (gruppo && !this.gruppi.get(k.remoteJid)?.participants) await this.gruppo(k.remoteJid)
      m = this.prepara(raw)
      /* chi è in muto si ferma qui, prima di giochi, aiuti e comandi: anche se è admin. Resta libero solo chi si è zittito da solo e vuole riparlare */
      if (gruppo && !k.fromMe && !m.owner && !m.c.spento && m.c.muti?.[m.chi]) {
        if (m.c.muti[m.chi] <= Date.now()) { delete m.c.muti[m.chi]; this.db.tocca('chat', m.chat) }
        else if (!m.cont || m.cont.protocolMessage || m.cont.reactionMessage) return
        else if (!(m.c.mutiScelti?.[m.chi] && this.vuoleParlare?.(m.testo))) { await this.zittisci(m); return }
      }
      if (m.cont?.reactionMessage) { if (gruppo && m.cont.reactionMessage.text && !m.c.spento && !this.inviati.has(k.id) && !this.db.leggi('bandito', m.chi)) await this.emetti('reazione', m, m.cont.reactionMessage.key?.id); return }
      if (!m.cont || m.cont.protocolMessage) return
      const vecchio = Date.now() - Number(raw.messageTimestamp || Date.now() / 1000) * 1000 > 120000
      this.conta.messaggi++; if (gruppo) this.ultimoMessaggio = Date.now()
      if (this.db.leggi('bandito', m.chi) && !m.owner) return
      if (!gruppo && !m.owner && !k.fromMe && !this.inviati.has(k.id)) this.postaPrivata?.(m)?.catch?.(e => this.log('errore', 'posta: ' + e.message))
      if (!gruppo && !m.owner && !this.cfg.privatoAltri && (vecchio || !await this.accetta(m))) return
      if (gruppo && m.c.spento && !m.owner) return
      if (m.testo.startsWith(this.cfg.prefisso)) this.scelte?.delete(m.chat + m.chi) // un comando nuovo annulla la domanda rimasta in sospeso: se no un numero scritto dopo finirebbe lì
      const sc = this.scelte?.get(m.chat + m.chi); if (sc && !vecchio && /^\d{1,2}$/.test(m.testo.trim())) { this.scelte.delete(m.chat + m.chi); const id = sc.l[m.testo.trim() - 1]; if (id && Date.now() - sc.t < 3e5) return await sc.fai(id) }
      if (this.bacheca(m.chat)) { Object.assign(this.db.doc('segno', m.chat), { k: { remoteJid: m.chat, id: k.id, fromMe: !!k.fromMe, ...(k.participant ? { participant: k.participant } : {}) }, t: Number(raw.messageTimestamp) || Math.floor(Date.now() / 1000) }); if (vecchio || !m.vip || this.inviati.has(k.id) || !m.testo.startsWith(this.cfg.prefisso) || m.testo.length <= this.cfg.prefisso.length) return; (this.passa ??= new Map()).set(m.chat, Date.now() + 12e4); return await this.esegui(m) }
      const P = this.cfg.prefisso
      if (!this.inviati.has(k.id)) for (const f of this.ascolta) try { if (await f(m) === false) return } catch (e) { if (e instanceof ErroreUtente) throw e; /* un pezzo rotto non deve zittire gli altri */ if (/fetch failed|ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|timeout|aborted/i.test(`${e?.name} ${e?.message} ${e?.cause?.code}`)) this.log('rete', 'messaggio: ' + e.message); else this.guasto('messaggio', e) }
      if (vecchio && m.testo.startsWith(P) && !raw.isGroupStatus) this.persoPerRete?.(m)
      if (vecchio || raw.isGroupStatus || k.fromMe && this.inviati.has(k.id)) return // le frasi che manda il bot non sono mai ordini: quelle scritte a mano dal suo telefono sì
      if (m.testo.startsWith(P) && m.testo.length > P.length) return await this.esegui(m)
    } catch (e) { await this.rispondiErrore(m, e, 'messaggio') }
  }
  async rispondiErrore(m, e, dove) {
    if (e?.rete) return this.log('rete', `${dove}: messaggio perso, internet non è tornato in tempo`)
    if (m?.nascosto && m.errore) { m.rispondi = m.errore; m.reagisci = async () => { } } // un comando nascosto che non riesce lo dice solo a lui
    if (e instanceof ErroreUtente) return m?.rispondi(e.message)?.catch?.(() => { })
    if (/fetch failed|network|ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|timeout|aborted|^rete$/i.test(`${e?.name} ${e?.message} ${e?.cause?.code}`)) { this.log('rete', `${dove}: ${e.message}`); this.segnala?.appunta?.(`${dove}: ${e.message}`, this.contesto.getStore(), 'rete'); this.contaErrore?.(m?.chat, dove); if (m && dove !== 'messaggio') await m.rispondi('🌐 Il servizio esterno non risponde. Riprova tra poco.').catch(() => { }); return }
    if (dove !== 'messaggio' && m && (/forbidden|not-authorized|not authorized/i.test(e?.message || '') || [401, 403].includes(e?.output?.statusCode))) { this.log('errore', `${dove}: ${e.message}`); return m.rispondi('⚠️ *Non fatto.* WhatsApp non me lo permette. Controlla che io sia ancora admin del gruppo.').catch(() => { }) }
    if (e?.media && dove !== 'messaggio' && m) { this.log('errore', `${dove}: ${e.message}`); return m.rispondi(`📷 WhatsApp non mi ha fatto mandare ${e.media === 'foto' ? 'la foto' : e.media === 'video' ? 'il video' : 'il file'}. Riprova tra un minuto.`).catch(() => { }) }
    this.guasto(dove, e)
    if (dove !== 'messaggio' && m?.gruppo) return m.reagisci('⚠️')
    if (dove !== 'messaggio' && m) await m.rispondi('😵 Qualcosa è andato storto. L’ho segnato nel registro del pannello.' + (m.owner ? `\n\nMotivo: ${String(e?.message || e).slice(0, 200)}` : '')).catch(() => { })
  }
  async esegui(m) {
    const corpo = m.testo.slice(this.cfg.prefisso.length).trimStart(), parola = corpo.split(/\s/, 1)[0], nome = pulisci(parola).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    if (!/^[a-z0-9]/.test(nome)) return
    m.arg = corpo.slice(parola.length).trim().split(/\s+/).filter(Boolean); m.resto = corpo.slice(parola.length).trim(); m.usato = nome
    const c = this.alias.get(nome)
    if (!c) {
      if (m.gruppo && m.c.on.modoadmin && !m.vip) return
      if (this.interruttore?.(m, nome)) return
      if (nome.length < 2 || !/^[a-z]/.test(nome)) return
      const q = 'boh' + m.chat; if ((this.cd.get(q) || 0) > Date.now()) return; this.cd.set(q, Date.now() + 5000)
      this.log('sconosciuto', this.cfg.prefisso + nome.slice(0, 30))
      /* «forse intendevi…»: al massimo tre comandi vicini, con la spiegazione. Non si esegue mai da solo:
         chi ha sbagliato riscrive quello giusto. I comandi del proprietario non si suggeriscono agli altri. */
      const limite = nome.length <= 3 ? 1 : nome.length <= 6 ? 2 : 3, migliori = new Map()
      for (const [a, k] of this.alias) {
        if (a.length < 3 || !m.owner && (k.owner || k.cat === 'proprietario') || k.gruppo && !m.gruppo && !m.owner || k.privato && m.gruppo) continue
        if (m.gruppo && k.admin && !m.vip && !(this.MOD?.has(k.nome) && this.isMod?.(m.chat, m.chi))) continue
        let d = distanza(nome, a)
        if ((a.startsWith(nome) || nome.startsWith(a)) && Math.abs(a.length - nome.length) <= 3) d = Math.min(d, 1)
        if (d > limite) continue
        const prima = migliori.get(k.nome); if (!prima || d < prima[0]) migliori.set(k.nome, [d, k])
      }
      const v = [...migliori.values()].sort((x, y) => x[0] - y[0] || Math.abs(x[1].nome.length - nome.length) - Math.abs(y[1].nome.length - nome.length)).slice(0, 3)
      if (!v.length) return m.gruppo ? m.reagisci('❓') : m.rispondi(`❓ Il comando *${this.cfg.prefisso}${nome.slice(0, 25)}* non esiste. Li trovi tutti con *${this.cfg.prefisso}menu*`)
      /* al proprietario, se il comando è chiaro, basta rispondere sì: non deve riscriverlo */
      if (m.owner && this.proponi && v[0][0] <= (nome.length > 6 ? 2 : 1) && !(v[1] && v[1][0] === v[0][0])) return this.proponi(m, v[0][1], corpo.slice(parola.length).trim())
      return m.rispondi(`🤔 Forse intendevi uno di questi?\n${v.map(([, k]) => `▸ *${this.cfg.prefisso}${k.nome}*${k.desc ? ' — ' + k.desc[0].toLowerCase() + k.desc.slice(1) : ''}`).join('\n')}\n\nScrivi tu quello giusto: non lo faccio da solo.`)
    }
    /* chi copia l'esempio alla lettera lascia dentro «codice», «nome» o «link»: se dopo c'è altro, quella parola si toglie */
    if (m.arg.length > 1 && (c.owner || SEGNAPOSTO.has(c.nome)) && /^(codice|nome|link|token|numero)[:=]?$/i.test(m.arg[0]) && !/^(nome|codice|numero) (?!GitHub|di BotFather|della|scheda|del )/i.test(c.uso || '')) { m.arg = m.arg.slice(1); m.resto = m.resto.replace(/^\S+\s*/, '') }
    const ora = Date.now()
    if (this.scudo && await this.scudo(m, c)) return
    if (!m.vip) {
      /* anti-flood dei comandi (quello dei messaggi sta in protezioni): prima un avviso, poi una pausa breve. Admin e proprietario sono esenti */
      const f = this.flood.get(m.chi) || { t: [], fino: 0 }; this.flood.set(m.chi, f)
      if (f.fino > ora) return
      f.t = f.t.filter(x => ora - x < 12000); f.t.push(ora)
      if (f.t.length === 5) { const q = 'floodcmd' + m.chi; if ((this.cd.get(q) || 0) <= ora) { this.cd.set(q, ora + 6e5); m.rispondi('🐢 Piano coi comandi: troppi insieme e mi fermo un attimo.').catch(() => { }) } }
      if (f.t.length > 6) { f.fino = ora + 40000; f.t = []; return m.rispondi('🥵 Troppi comandi insieme: pausa di 40 secondi, poi riprova con calma.').catch(() => { }) }
    }
    if (m.gruppo && m.c.bloccati?.includes(c.nome) && !m.owner) return m.rispondi('🚫 Questo comando è bloccato in questo gruppo.')
    const no = this.vietato?.(c, m); if (no) return m.rispondi(no)
    if (c.owner && !m.owner) return m.rispondi('🔒 Questo comando è solo per il proprietario del bot.')
    if (this.spentoOra(c) && (m.gruppo || !m.owner)) return m.rispondi('🤫 Questo usa i messaggi privati, che qui sono spenti.')
    if (c.cat === 'proprietario' && m.gruppo && !m.lontano) { const a = m.raw.key.fromMe ? this.cfg.proprietari[0] && this.cfg.proprietari[0] + '@s.whatsapp.net' : m.chi; if (a) { m.pv = a; m.rispondi = t => this.manda(a, t); m.reagisci('📩') } }
    await this.nascondi?.(m, c)
    if (c.gruppo && !m.gruppo && m.owner && this.regia) { const r = this.regia(m, c); if (r) return await r }
    if (c.gruppo && !m.gruppo && m.owner) {
      if (![...this.gruppi.values()].some(g => this.bacheca(g.id))) await this.rileggi()
      { const q = m.resto && await this.destinazione?.(m.resto); if (q?.chat && q.forte && !q.link) return this.daLontano(m, q.chat, `${this.cfg.prefisso}${nome} ${q.resto}`.trim()) }
      const l = this.chatPossibili().sort((x, y) => this.bacheca(x.id) - this.bacheca(y.id)); if (!l.length) return m.rispondi('👥 Non sono ancora in nessun gruppo.')
      return l.length === 1 ? this.daLontano(m, l[0].id) : this.scegliChat(m, l, `👥 *${this.cfg.prefisso}${c.nome}*: dove lo faccio?`, id => this.daLontano(m, id))
    }
    if (c.gruppo && !m.gruppo) return m.rispondi('👥 Questo comando funziona solo nei gruppi.')
    if (c.privato && m.gruppo) return m.rispondi('🤫 Questo comando si usa in privato: scrivimi in chat.')
    if (c.admin && !m.vip && !(m.gruppo && this.MOD?.has(c.nome) && this.isMod(m.chat, m.chi)) && !this.haPermesso?.(m, c)) return m.rispondi('🛡️ Questo comando è solo per gli admin.')
    if (m.gruppo && m.c.on.modoadmin && !m.vip) return
    if (!m.owner && m.gruppo && ['giochi', 'soldi', 'unici', 'serate'].includes(c.cat) && !m.c.on.giochi) return m.rispondi('🎮 I giochi sono spenti in questo gruppo.')
    if (!m.owner && m.gruppo && c.cat === 'divertimento' && !m.c.on.divertimento) return m.rispondi('🎭 I comandi scherzosi sono spenti in questo gruppo.')
    if (c.ioAdmin && !this.ioAdmin(m.chat)) { await this.gruppo(m.chat, true); if (!this.ioAdmin(m.chat)) return m.rispondi('⚙️ Per farlo devo essere *admin* del gruppo.') }
    if (this.troppoSvelto?.(m, c.nome)) return
    if (c.pausa && !m.owner) {
      const q = c.nome + m.chi, fine = this.cd.get(q) || 0
      if (fine > ora) return fine - ora < 6e4 && m.gruppo ? m.reagisci('⏳') : m.rispondi(`⏳ Riprova tra ${durata(fine - ora)}.`)
      this.cd.set(q, ora + Math.min(c.pausa * 1000, ATTESA))
    }
    this.conta.comandi++
    { const s = this.contesto.getStore(); if (s) Object.assign(s, { cmd: c.nome, chi: m.chi, resto: m.resto }) }
    try { await c.fai(m); this.controllaMuto?.(m, c, this.contesto.getStore()); await this.emetti(m.nascosto ? 'comandoNascosto' : 'comando', m, c) } catch (e) { if (c.pausa) this.cd.delete(c.nome + m.chi); await this.rispondiErrore(m, e, c.nome) }
  }
  oraLocale(t) { return adesso(this.cfg.fuso, t) }
  pulizia() {
    const ora = Date.now()
    for (const [k, v] of this.cd) if (v < ora) this.cd.delete(k)
    for (const [k, v] of this.flood) if (v.fino < ora && ora - (v.t.at(-1) || 0) > 6e4) this.flood.delete(k)
  }
}
