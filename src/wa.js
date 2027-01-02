// Collegamento a WhatsApp con la libreria ufficiale Baileys (versione bloccata a quella provata nella documentazione)
import makeWASocket, { Browsers, DisconnectReason, downloadMediaMessage, makeCacheableSignalKeyStore, normalizeMessageContent, useSqliteAuthState } from 'baileys'
import P from 'pino'
import QR from 'qrcode'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { attendi } from './util.js'

export const lib = {
  reale: true,
  normalizeMessageContent,
  qr: t => QR.toBuffer(t, { width: 900, margin: 3, color: { dark: '#06121aff', light: '#ffffffff' } }),
  scarica: (sock, m) => sock.downloadMediaMessage ? sock.downloadMediaMessage(m, 'buffer', {}) : downloadMediaMessage(m, 'buffer', {}),
}
const SPIEGA = { 401: 'Collegamento rimosso dal telefono: va rifatto il QR', 403: 'WhatsApp ha bloccato questo numero', 411: 'WhatsApp ha rifiutato il collegamento', 440: 'Il bot è acceso anche da un’altra parte: chiudi l’altro', 408: 'Connessione persa', 428: 'Connessione chiusa', 500: 'WhatsApp ha avuto un problema', 503: 'WhatsApp non disponibile', 515: 'Riavvio dopo il collegamento' }

export class Collegamento {
  constructor(bot, cartella) { this.bot = bot; this.file = join(cartella, 'sessione.db'); this.logger = P({ level: 'silent' }) }
  stato(x) { Object.assign(this.bot.stato, x) }
  async avvia() {
    const { bot } = this
    this.auth = await useSqliteAuthState({ dbPath: this.file })
    const { state, saveCreds } = this.auth
    const sock = this.sock = bot.sock = makeWASocket({
      auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, this.logger) },
      logger: this.logger, browser: Browsers.windows('Chrome'), autoConnect: false, markOnlineOnConnect: false, syncFullHistory: false,
      cachedGroupMetadata: async id => bot.gruppi.get(id), getMessage: async k => bot.inviati.get(k.id),
    })
    const su = (e, f) => sock.ev.on(e, async x => { try { await f(x) } catch (err) { bot.guasto(e, err) } })
    su('creds.update', saveCreds)
    su('connection.update', u => this.cambio(u))
    su('lid-mapping.update', x => bot.collega(x.lid, x.pn))
    su('messaging-history.set', x => { x.lidPnMappings?.forEach(y => bot.collega(y.lid, y.pn)); bot.chatViste?.(x.chats); bot.storiaArrivata?.(x.messages || []) })
    su('chats.upsert', l => bot.chatViste?.(l)); su('chats.update', l => bot.chatViste?.(l))
    su('groups.upsert', gs => gs.forEach(g => { const nuovo = !bot.gruppi.has(g.id) && bot.db.leggi('presenti', g.id) === undefined; bot.mettiGruppo(g); bot.log('gruppo', 'Entrato in ' + g.subject); if (nuovo && bot.pronto2) setTimeout(() => bot.emetti('gruppoNuovo', g.id), 6000).unref?.() }))
    su('groups.update', gs => gs.forEach(g => { const v = bot.gruppi.get(g.id); if (!v) return; const { author, authorPn, ...x } = g; if (author) bot.collega(author, authorPn); const cambi = {}; for (const k of ['subject', 'desc', 'announce', 'restrict', 'joinApprovalMode', 'memberAddMode', 'inviteCode', 'ephemeralDuration']) if (k in x && x[k] !== v[k] && !(v[k] === undefined && !x[k])) cambi[k] = x[k]; bot.mettiGruppo({ ...v, ...x, participants: x.participants?.length ? x.participants : v.participants }); if (Object.keys(cambi).length && !x.participants?.length) bot.emetti('cambiato', { id: g.id, author, cambi }); if (x.announce === true) bot.vistoChiuso?.(g.id, author); else if (x.announce === false && bot.chat(g.id).chiusoFino) { delete bot.chat(g.id).chiusoFino; bot.db.tocca('chat', g.id) } }))
    su('contacts.update', l => { for (const x of l || []) if (x.id?.endsWith('@g.us') && x.imgUrl && bot.gruppi.has(x.id)) bot.emetti('cambiato', { id: x.id, author: '', cambi: { foto: 1 } }) })
    su('group-participants.update', e => bot.persone(e))
    su('group.join-request', r => bot.emetti('richiesta', r))
    su('message-receipt.update', l => bot.ricevute?.(l))
    su('call', cs => Promise.all(cs.map(c => bot.emetti('chiamata', c))))
    su('messages.upsert', async ({ messages, type }) => { for (const m of messages) bot.chatScritta?.(m); if (type === 'notify') for (const m of messages) bot.ricevi(m).catch(e => bot.guasto('ricevi', e)) })
    su('messages.update', async us => { for (const { key, update } of us) {
      const nuovo = update.message?.editedMessage?.message
      if (update.status === 0 && bot.tolti?.has(key.id)) { const x = bot.tolti.get(key.id); bot.tolti.delete(key.id); if (bot.chat(x.chat).muti?.[x.chi] > Date.now()) bot.muteFallito(x.chat, x.chi) }
      if (key.fromMe && update.status >= 4 && !String(key.remoteJid).endsWith('@g.us')) bot.ricevute?.([{ key, receipt: { userJid: key.remoteJid, readTimestamp: 1 } }])
      if (nuovo) await bot.emetti('modificato', { key, message: nuovo })
      else if (update.message === null && update.key) await bot.emetti('eliminato', key, update.key.participant || update.key.remoteJid)
    } })
    this.collega()
  }
  collega() { clearTimeout(this.timerRicollega); this.stato({ fase: 'collego' }); this.sock.connect().catch(() => { }) } // gli errori arrivano da connection.update
  /** Ricollegamento con attesa crescente: 3s, 6s, 12s… massimo 60s. Niente raffica contro WhatsApp. */
  ricollegaFra() {
    clearTimeout(this.timerRicollega)
    this.tentativi = Math.min((this.tentativi || 0) + 1, 6)
    const attesa = Math.min(60000, 3000 * 2 ** (this.tentativi - 1))
    this.stato({ fase: 'collego', qr: null, codice: null, ricollegaFra: attesa })
    this.timerRicollega = setTimeout(() => { if (this.bot.stato.fase !== 'acceso' && !['connecting', 'open'].includes(this.sock.status)) this.collega() }, attesa)
    this.timerRicollega.unref?.()
    return attesa
  }
  avvisaCaduta(testo) {
    const ora = Date.now()
    if (ora - (this.ultimoAvvisoCaduta || 0) < 6e5) return
    this.ultimoAvvisoCaduta = ora
    setTimeout(() => this.bot.avvisaOwner?.(testo)?.catch?.(() => { }), 0).unref?.()
  }
  async cambio({ connection, lastDisconnect, qr, passkeyRequired }) {
    const { bot } = this
    if (passkeyRequired) bot.log('errore', 'WhatsApp chiede una passkey: prova con un altro numero o più tardi')
    if (qr) {
      if (this.numero) { const n = this.numero; this.numero = null; try { const c = await this.sock.requestPairingCode(n); this.stato({ fase: 'codice', codice: c, qr: null }); this.colCodice = true } catch (e) { this.stato({ avviso: 'WhatsApp non ha dato il codice, usa il QR.' }); this.colCodice = false; bot.guasto('codice', e) } }
      if (!this.colCodice) { this.stato({ fase: 'qr', qr: await QR.toDataURL(qr, { width: 640, margin: 2 }), codice: null }); if (!this.detto) { this.detto = true; bot.log('collega', 'QR pronto: aprilo nel pannello') } }
    }
    if (connection === 'open') {
      const eraCaduto = !!this.cadutoDa; this.cadutoDa = 0; this.tentativi = 0; clearTimeout(this.timerRicollega)
      this.colCodice = false; this.stato({ fase: 'acceso', qr: null, codice: null, avviso: null, ricollegaFra: 0, io: this.sock.user?.id?.split(/[:@]/)[0], da: Date.now() })
      if (eraCaduto) this.avvisaCaduta('✅ *Bot ricollegato a WhatsApp.* Era caduto e si è ripreso da solo.')
      const nb = this.sock.user?.id?.split(/[:@]/)[0]; if (nb && bot.cfg.numeroBot !== nb) { bot.cfg.numeroBot = nb; bot.salvaCfg() }
      if (this.sock.user?.lid) bot.collega(this.sock.user.id, this.sock.user.lid)
      bot.log('collega', '✅ Collegato a WhatsApp')
      let gg; for (let k = 0; k < 4 && !gg; k++) try { gg = await this.sock.groupFetchAllParticipating() } catch (e) { bot.log('gruppo', 'non riesco a leggere i gruppi, riprovo: ' + e.message); await new Promise(r => setTimeout(r, 4000 * (k + 1))) }
      for (const g of Object.values(gg || {})) bot.mettiGruppo(g)
      bot.log('gruppo', bot.gruppi.size + ' gruppi caricati'); bot.pronto2 = true
      await bot.emetti('collegato')
    }
    if (connection === 'close') {
      const c = lastDisconnect?.error?.output?.statusCode, spiega = SPIEGA[c] || 'Connessione chiusa'
      if (c !== 515) bot.log('collega', `${spiega} (${c || '?'})`)
      if (c === DisconnectReason.loggedOut) return this.ricomincia(spiega)
      if (c === 403 || c === 411 || c === 440) { this.avvisaCaduta(`⛔ *Bot fermo:* ${spiega}. Non riprovo da solo: serve il tuo intervento.`); return this.stato({ fase: 'fermo', avviso: spiega, qr: null, codice: null }) }
      const eraAcceso = this.bot.stato.fase === 'acceso'
      if (eraAcceso && c !== 515) { this.cadutoDa = Date.now(); await bot.emetti('caduto') }
      // Caduta normale o QR scaduto: riproviamo noi, con attesa crescente.
      if (c !== 515) {
        if (!this.auth.state.creds.account) this.colCodice = false
        const attesa = this.ricollegaFra()
        if (eraAcceso) this.avvisaCaduta(`⚠️ *Connessione WhatsApp caduta:* ${spiega}. Riprovo da solo tra ${Math.round(attesa / 1000)} secondi, poi con attese più lunghe se continua.`)
      } else this.stato({ fase: 'collego', qr: null, codice: null })
    }
  }
  /** collegamento con codice di 8 caratteri, per chi non può inquadrare il QR */
  async conCodice(n) { if (this.bot.stato.fase === 'acceso') throw Error('Già collegato'); this.numero = n; this.colCodice = false
    /* numero bloccato, o numero diverso da prima: il collegamento vecchio non serve più e impedirebbe di averne uno nuovo. Gruppi, gemme e impostazioni stanno in un altro file e restano */
    const S = this.bot.stato, morto = S.fase === 'fermo' && S.avviso !== SPIEGA[440], mio = this.auth?.state?.creds?.me?.id?.split(/[:@]/)[0], altro = mio && mio !== n
    if (this.auth?.state?.creds?.account && (morto || altro)) { clearTimeout(this.timerRicollega); return this.ricomincia('Collego il numero nuovo') }
    await this.sock.disconnect().catch(() => { }); await attendi(500); if (!['connecting', 'open'].includes(this.sock.status)) this.collega() }
  /** chiude per bene prima di uscire, così WhatsApp non vede sparire il dispositivo a metà */
  async chiudi() { clearTimeout(this.timerRicollega); try { await Promise.race([this.sock?.disconnect?.(), attendi(4000)]) } catch { } await attendi(400); try { this.auth?.close() } catch { } }
  async scollega() { await this.sock.logout().catch(() => { }) }
  async ricomincia(avviso) {
    if (this.rifaccio) return; this.rifaccio = true
    try { await this.sock.destroy?.().catch?.(() => { }); this.auth.close(); for (const s of ['', '-wal', '-shm']) rmSync(this.file + s, { force: true, maxRetries: 5, retryDelay: 200 }); this.bot.gruppi.clear(); this.detto = false; this.stato({ avviso, io: null }); await attendi(1500); await this.avvia() } finally { this.rifaccio = false }
  }
}
