// Il guardiano: si accorge quando un comando non risponde o un gioco resta muto, lo segna e lo manda a chi cura il bot. In più tiene a freno chi ripete lo stesso comando di raffica.
import { RISERVATI } from '../segnala.js'
export default bot => {
  const zitto = (dove, che, st, chat) => { const e = Error(che); e.stack = ''; const D = bot.segnala?.registra(dove, e, st || { chat }); if (D) { bot.log('muto', `${dove}: ${che}`); void bot.segnala.manda(dove, e, D)?.catch?.(() => { }) } return D }
  /** dopo ogni comando: se in mezzo minuto non è uscito niente, né un messaggio né una faccina, qualcosa si è rotto in silenzio */
  bot.controllaMuto = (m, c, st) => {
    if (!st || st.uscite || RISERVATI.test(c.nome) || m.c?.spento || bot.bacheca(m.chat) || bot.muto?.(m.chat)) return
    const t = setTimeout(() => { if (!st.uscite && !bot.giuDa) zitto('muto', `il comando ${c.nome} non ha risposto`, { ...st, partita: null }) }, bot.attesaMuto ?? 30000); t.unref?.()
  }
  /** chi gioca scrive e il gioco non dice più niente, col conto alla rovescia fermo: si segna una volta sola, la partita non si tocca */
  bot.giocoMuto = (chat, g) => { if (!g || g.mutoDetto) return; const ora = Date.now(); g.ultimaVoce ??= ora; g.tentate = (g.tentate || 0) + 1; if (g.tentate < 12 || ora - g.ultimaVoce < (bot.attesaGiocoMuto ?? 3e5) || g.scade > ora) return; g.mutoDetto = true; zitto('gioco muto', `${g.nome || g.origine?.nome || 'un gioco'}: ${g.tentate} messaggi senza risposta`, { chat }) }

  /* i comandi più usati: tra uno e l'altro, per la stessa persona, passano due secondi e mezzo */
  const SEMPRE = new Set('deposita preleva raccogli annaffia portafoglio banca cartella capocchia bonifico'.split(' ')), svelti = new Map(); let caldi = SEMPRE, quando = 0
  const aggiorna = () => { if (Date.now() - quando < 6e5) return; quando = Date.now(); caldi = new Set([...SEMPRE, ...(bot.uso?.riassunto(7).top || []).filter(x => x.n >= 30).sort((a, b) => b.n - a.n).slice(0, 15).map(x => x.nome)]) }
  bot.comandiCaldi = () => { quando = 0; aggiorna(); return caldi }
  /** vero se va lasciato cadere. La prima volta mette ⏳, poi tace: avvisare ogni volta farebbe più confusione del problema */
  bot.troppoSvelto = (m, nome) => {
    if (m.owner || m.raw.key.fromMe) return false; aggiorna(); if (!caldi.has(nome)) return false
    const k = m.chat + m.chi + nome, ora = Date.now(), x = svelti.get(k); if (!x || ora - x.t >= (bot.attesaSvelti ?? 2500)) { svelti.set(k, { t: ora, d: x?.d || 0 }); if (svelti.size > 1500) svelti.clear(); return false }
    if (ora - x.d > 15000) { x.d = ora; void m.reagisci('⏳') } return true
  }
  /* ogni quattro ore, se c'è qualcosa di nuovo, un riassunto unico anche degli errori piccoli */
  bot.ogniMinuto(() => bot.segnala?.rapporto?.())
}
