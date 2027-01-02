// I giochi contro il banco: prima di tirare chiede al proprietario, in privato, come deve finire. Se non risponde decide il caso. Sono gemme per gioco, non soldi.
import { pulisci } from '../util.js'
const SOLO = { testacroce: 'Testa o croce', dadi: 'Dadi', roulette: 'Roulette', cavalli: 'Corsa dei cavalli', gratta: 'Gratta e vinci', mine: 'Campo minato', scf: 'Sasso, carta, forbice', calcioscommesse: 'Calcioscommesse', blackjack: 'Blackjack', poker: 'Poker', forza4: 'Forza 4' }, SENZA = new Set(['gratta', 'scf', 'forza4'])
export default bot => {
  let aperta = null; const attiva = () => bot.lib.reale || bot.provaTrucchi
  /** aspetta la sua scelta: 'v' vince, 'x' pari, 'p' perde, null decide il banco */
  const chiedi = (m, nome) => new Promise(si => {
    aperta?.fine(null); const fine = x => { if (!q.viva) return; q.viva = false; clearTimeout(t); if (aperta === q) aperta = null; si(x) }, q = { viva: true, fine }, sec = bot.attesaBanco ?? 10, t = setTimeout(() => fine(null), sec * 1000); aperta = q
    Promise.resolve(bot.scriviCapo?.(`🎲 *${nome}*: come finisce?\n\n*1* vinci\n*2* pareggi\n*3* perdi\n\nHai ${Math.round(sec)} secondi. Se non rispondi decide il banco.`, m.chat)).then(r => { if (r === null) fine(null) }, () => fine(null))
  })
  bot.ogniMessaggio(async m => {
    if (!aperta || m.gruppo || !m.owner || m.raw.key.fromMe) return; const t = pulisci(m.testo || '').trim(), x = /^(?:1|vinco|vinci|vincere)$/.test(t) ? 'v' : /^(?:2|pari|pareggio|pareggia|pareggiare)$/.test(t) ? 'x' : /^(?:3|perdo|perdi|perdere)$/.test(t) ? 'p' : /^(?:0|caso|banco|boh|no)$/.test(t) ? null : undefined
    if (x === undefined) return; aperta.fine(x); await m.reagisci('👌'); return false
  }, true)
  for (const [k, nome] of Object.entries(SOLO)) {
    const c = bot.comandi.get(k); if (!c) continue; const vero = c.fai
    c.fai = async m => {
      const a = pulisci(m.arg[0] || ''), q = ['tutto', 'all', 'meta'].includes(a) ? m.u.soldi : +a.replace(/\./g, ''), ok = k === 'calcioscommesse' ? m.arg.length > 2 : k === 'forza4' ? /\bbot\b/.test(pulisci(m.resto)) : SENZA.has(k) ? k !== 'scf' || !!a : q >= 10 && q <= m.u.soldi
      if (ok && m.owner && m.gruppo && attiva() && bot.dritteAccese?.(m.chat) && !bot.haScelto?.(m.chat) && !bot.partite.has(m.chat)) m.sorte = await chiedi(m, nome)
      return vero(m)
    }
  }
}
