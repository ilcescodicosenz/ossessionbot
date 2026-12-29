// L'arbitro: tiene d'occhio ogni partita aperta. Se il telefono si addormenta e il conto alla rovescia resta indietro, la fa ripartire; se un gioco si rompe o si pianta, lo dice e ridà le gemme. Nessuna partita può sparire in silenzio.
export class Partite extends Map {
  constructor(bot) { super(); this.bot = bot }
  set(chat, g) { if (g && typeof g === 'object' && !g.sorvegliata) this.guarda(chat, g); return super.set(chat, g) }
  delete(chat) { const g = this.get(chat); if (g) { g.appenaTolta = true; queueMicrotask(() => { g.appenaTolta = false }) } return super.delete(chat) }
  guarda(chat, g) {
    let t = g.timer; const bot = this.bot; Object.defineProperty(g, 'sorvegliata', { value: true }); g.scade = 0; g.scattata = 0
    const metti = x => { t = x; g.scattata = 0; if (!x?._onTimeout) { g.scade = 0; return } g.scade = Date.now() + x._idleTimeout; const f = x._onTimeout; x._onTimeout = function () { g.scattata = Date.now(); return bot.contesto.run({ chat, partita: g }, () => f.call(x)) } }
    Object.defineProperty(g, 'timer', { get: () => t, set: metti, enumerable: true, configurable: true }); if (t) metti(t)
  }
  /** da chiamare spesso: fa scattare i conti alla rovescia rimasti indietro e chiude le partite piantate */
  controlla() {
    if (this.bot.giuDa) return // senza internet il tempo è fermo
    const ora = Date.now(); for (const [chat, g] of [...this]) {
      const t = g.timer; if (!t) continue
      if (!g.scattata && g.scade && ora > g.scade + 2000 && t._onTimeout) { const f = t._onTimeout; clearTimeout(t); this.bot.log('orologio', `${g.nome || 'partita'}: ero indietro di ${Math.round((ora - g.scade) / 1000)} secondi, recupero`); f(); continue }
      if (g.scattata && ora - g.scattata > (this.bot.attesaBlocco ?? 15e4)) this.ferma(chat, g, 'inceppato')
    }
  }
  /** un errore dentro una partita: se il conto alla rovescia è ancora vivo era solo una mossa andata storta e si continua, altrimenti si chiude dicendolo */
  guasta(s) {
    const g = s?.partita; if (!g) return; const t = g.timer
    if (this.get(s.chat) === g && t && !t._destroyed && !g.scattata && g.scade > Date.now()) return
    this.ferma(s.chat, g); return true
  }
  /** passa una mossa al gioco, ricordandosi di quale partita si tratta */
  mossa(m, g, t) { return this.bot.contesto.run({ ...this.bot.contesto.getStore(), chat: m.chat, partita: g }, async () => { this.bot.giocoMuto?.(m.chat, g); try { return await g.testo(m, t) } catch (e) { if (e?.perUtente) throw e; this.bot.guasto('mossa', e) } }) }
  /** dice nel gruppo che il gioco si è rotto e rende le puntate, se non erano già state pagate */
  ferma(chat, g, perche = 'rotto') {
    if (g.rotta) return; g.rotta = true; const viva = this.get(chat) === g, rendi = viva || g.appenaTolta; let l = []; if (rendi) try { l = g.puntate ? [...g.puntate()].filter(x => x[1] > 0) : []; for (const [i, q] of l) this.bot.utente(i).soldi += q } catch { l = [] }
    if (viva) { clearTimeout(g.timer); super.delete(chat) } const c = g.origine?.nome; this.bot.manda(chat, rendi ? `⚠️ *Il gioco si è ${perche}*, ed è colpa mia, non vostra.${l.length ? '\nVi ho ridato le gemme.' : ''}${c ? `\nPer riprovare: *${this.bot.cfg.prefisso}${c}*` : ''}` : '⚠️ La partita è finita ma non sono riuscito a mostrarvi il risultato. Colpa mia.', { auto: true }).catch(() => { })
  }
}
