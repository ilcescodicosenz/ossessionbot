// Il filo di sicurezza: se WhatsApp scollega il bot, il proprietario lo sa su Telegram e lo ricollega dal telefono, anche lontano dal computer.
import { randomBytes } from 'node:crypto'
import { attendi, durata } from './util.js'
export const TOKEN = /^\d{6,12}:[\w-]{30,60}$/
export class Telegram {
  constructor(bot, wa) { this.bot = bot; this.wa = wa; this.giro = 0; bot.telegram = this }
  get t() { return this.bot.cfg.telegram }
  async _(metodo, dati = {}, tempo = 20000) { const r = await fetch(`https://api.telegram.org/bot${this.t.token}/${metodo}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati), signal: AbortSignal.timeout(tempo) }), j = await r.json().catch(() => ({})); if (!j.ok) { const e = Error('Telegram ' + (j.error_code || r.status)); e.stato = j.error_code || r.status; throw e } return j.result }
  /** salva il codice del bot Telegram e dà il link da aprire per agganciarlo */
  async imposta(token) { token = String(token || '').trim(); if (!TOKEN.test(token)) throw Error('Il codice non è completo: copialo intero dal messaggio di BotFather'); const prima = { ...this.t }; Object.assign(this.t, { token, chat: 0, segreto: randomBytes(9).toString('base64url') }); try { this.t.nome = (await this._('getMe')).username } catch (e) { Object.assign(this.t, prima); throw Error(e.stato === 401 || e.stato === 404 ? 'Codice non valido' : 'Telegram non risponde, riprova') } this.bot.salvaCfg(); this.avvia(); return this.link() }
  link() { return `https://t.me/${this.t.nome}?start=${this.t.segreto}` }
  async di(testo) { if (!this.t?.token || !this.t.chat) return false; try { await this._('sendMessage', { chat_id: this.t.chat, text: testo }); return true } catch (e) { this.bot.log('telegram', e.message); return false } }
  avvia() { if (!this.t?.token) return; const mio = ++this.giro; (async () => { let da = 0, ko = 0; while (mio === this.giro) try { for (const u of await this._('getUpdates', { offset: da, timeout: 40, allowed_updates: ['message'] }, 55000)) { da = u.update_id + 1; if (u.message?.text) await this.leggi(u.message).catch(e => this.bot.log('telegram', e.message)) } ko = 0 } catch (e) { if (e.stato === 401) return this.bot.log('telegram', 'codice Telegram non più valido'); await attendi(Math.min(60000, 5000 * ++ko)) } })() }
  async leggi(m) {
    const { bot } = this, t = m.text.trim(), c = m.chat.id
    if (m.chat.type !== 'private') return
    if (!this.t.chat && this.t.segreto && t === '/start ' + this.t.segreto) { this.t.chat = c; this.t.segreto = ''; bot.salvaCfg(); return this.di('✅ Agganciato. Se WhatsApp scollega il bot te lo dico qui.\n\n/stato come sta il bot\n/codice ricollega WhatsApp\n/riavvia riavvia il bot\n/aggiorna installa le novità') }
    if (c !== this.t.chat) return // chiunque altro: silenzio
    const o = t.split(/[\s@]/)[0].toLowerCase(), S = bot.stato
    if (o === '/stato' || o === '/start') return this.di(`${S.fase === 'acceso' ? '🟢 Collegato a WhatsApp' : '🔴 Non collegato' + (S.avviso ? ': ' + S.avviso : '')}\nVersione ${bot.aggiornatore?.qui().versione || '?'}, acceso da ${durata(Date.now() - bot.avvio)}\nGruppi: ${bot.gruppi.size}${S.fase === 'acceso' ? '' : '\n\nPer ricollegarlo: /codice'}`)
    if (o === '/codice') {
      if (S.fase === 'acceso') return this.di('🟢 È già collegato, non serve.'); if (!bot.cfg.numeroBot) return this.di('Non so ancora il numero del bot. Scrivimelo così: /numero 393331234567')
      await this.di('⏳ Chiedo il codice a WhatsApp…'); S.codice = null; await this.wa.conCodice(bot.cfg.numeroBot); for (let i = 0; i < 40 && !S.codice; i++) await attendi(this.passo ?? 1000)
      return this.di(S.codice ? `🔑 ${S.codice.slice(0, 4)}-${S.codice.slice(4)}\n\nSul telefono del bot: WhatsApp, Dispositivi collegati, Collega un dispositivo, Collega con numero di telefono. Scrivi questo codice entro un paio di minuti.` : '⚠️ WhatsApp non ha dato il codice. Aspetta qualche minuto e riprova con /codice')
    }
    if (o === '/numero') { const n = t.replace(/\D/g, ''); if (n.length < 9 || n.length > 15) return this.di('Scrivilo col prefisso: /numero 393331234567'); bot.cfg.numeroBot = /^3\d{8,9}$/.test(n) ? '39' + n : n; bot.salvaCfg(); return this.di('✅ Salvato. Ora /codice') }
    if (o === '/riavvia') { await this.di('🔄 Riavvio.'); return setTimeout(() => bot.esci(77), 1500) }
    if (o === '/aggiorna') { try { const v = await bot.aggiornatore.cerca(); if (!v.cambiati.length) return this.di('✅ Hai già l’ultima versione.'); await this.di('⬇️ Installo la ' + v.versione + '…'); await bot.aggiornatore.installa(v); await this.di('✨ Fatto, riavvio.'); setTimeout(() => bot.esci(77), 1500) } catch (e) { return this.di('⚠️ Non aggiornato: ' + e.message) } return }
    return this.di('/stato · /codice · /riavvia · /aggiorna')
  }
  /** controlla ogni giro: avvisa una volta quando cade e una quando torna */
  async guarda() {
    const S = this.bot.stato, ora = Date.now(); if (S.fase === 'acceso') { this.giu = 0; if (this.detto) { this.detto = false; await this.di('🟢 Il bot è di nuovo collegato a WhatsApp.') } return }
    this.giu ||= ora; const subito = ['qr', 'fermo'].includes(S.fase); if (!this.detto && ora - this.giu > (subito ? 30000 : 6e5)) this.detto = await this.di(`🔴 Il bot non è più collegato a WhatsApp${S.avviso ? ': ' + S.avviso : ''}.\n\nPrima apri WhatsApp sul telefono del bot e guarda se c’è un avviso. Se è tutto normale: /codice`)
  }
}
