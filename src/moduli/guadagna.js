// Come si fanno le gemme: la guida, un consiglio al giorno nel gruppo, e la pioggia di gemme per chi è sveglio.
import { stop } from '../core.js'
import { num, pulisci, scegli, tag } from '../util.js'
const d = '💎', VIE = [
  ['OGNI GIORNO, GRATIS', [['paghetta', 'una volta al giorno, sempre più alta se non salti'], ['ruota', 'un giro gratis al giorno'], ['oraria', 'un premio piccolo ogni ora'], ['settimanale', 'ogni sette giorni'], ['mensile', 'quello grosso del mese'], ['regalounico', 'una volta sola, prendilo subito']]],
  ['LAVORANDO', [['lavoro', 'lavori e ti pagano'], ['missioni', 'cinque al giorno: scrivi, gioca, lavora'], ['miniera', 'serve il piccone'], ['pesca', 'serve la canna'], ['orto', 'semini, aspetti e raccogli'], ['impresa', 'guadagna anche mentre dormi']]],
  ['GIOCANDO', [['quiz', 'la prima risposta giusta vince'], ['parola', 'indovina la parola'], ['tombola', 'più siete, più si vince'], ['impiccato', 'una lettera alla volta'], ['bandiera', 'indovina il paese'], ['forza4', 'contro un amico o contro di me'], ['uscite', 'chi viene davvero alle uscite prende 500']]],
  ['RISCHIANDO', [['slot', 'punta quanto vuoi'], ['roulette', 'rosso, nero o un numero'], ['blackjack', 'contro il banco'], ['cavalli', 'scegli il tuo']]],
  ['CON GLI AMICI', [['premio', 'chi scrive di più oggi'], ['busta', 'apri quelle che regalano gli altri'], ['colpo', 'rapina in banca, tutti insieme']]]
]
export default bot => {
  const P = () => bot.cfg.prefisso, si = k => { const c = bot.alias.get(k); return c && !c.owner && !c.admin && !bot.spentoOra?.(c) ? c : null }, D = c => bot.db.doc('gemmegiorno', c, { g: '', tip: 0, pioggia: 0, dette: [] })
  bot.cmd(['guadagna', 'comefaregemme', 'diamanti', 'faregemme'], { cat: 'soldi', pausa: 5, desc: 'Tutti i modi per fare gemme, spiegati' }, m => m.rispondi(`${d} *COME SI FANNO LE GEMME*\n${m.gruppo && bot.ragazzi?.(m.chat) ? '' : `In tasca ne hai *${num(m.u.soldi)}*.\n`}\n${VIE.map(([t, l]) => [t, l.filter(x => si(x[0]))]).filter(x => x[1].length).map(([t, l]) => `*${t}*\n${l.map(([k, x]) => `▸ *${P()}${k}* ${x}`).join('\n')}`).join('\n\n')}\n\nMettile al sicuro: *${P()}deposita tutto*\nOgni tanto faccio piovere gemme: tenete gli occhi aperti.`))
  /** un consiglio solo, breve, diverso ogni volta */
  bot.consiglioGemme = async chat => { const x = D(chat), l = VIE.flatMap(v => v[1]).filter(v => si(v[0]) && !x.dette.includes(v[0])); if (!l.length) { x.dette = []; return false } const [k, t] = scegli(l); x.dette = [...x.dette, k].slice(-12); bot.db.tocca('gemmegiorno', chat); return bot.manda(chat, `${d} *Vuoi più gemme?* Prova *${P()}${k}*: ${t}.\nTutti i modi: *${P()}guadagna*`, { auto: true }) }
  const PAROLE = ['prendo', 'mia', 'gemma', 'presa', 'mie']
  /** piove: le prendono i primi cinque che scrivono la parola */
  bot.pioggiaGemme = async (chat, tutto = 1500) => {
    if (bot.partite.has(chat)) return false; const quanti = 5, n = Math.floor(tutto / quanti), w = scegli(PAROLE), presi = new Set(), g = { nome: 'pioggia di gemme', da: null, apre: () => false }; bot.partite.set(chat, g)
    const chiudi = async () => { clearTimeout(g.timer); if (bot.partite.get(chat) !== g) return; bot.partite.delete(chat); await bot.manda(chat, presi.size ? `${d} *Finito di piovere!*\n${[...presi].map(i => `${tag(i)} +${num(n)}`).join('\n')}\n\nNe vuoi altre? *${P()}guadagna*` : `${d} Nessuno le ha raccolte: se le tiene la banca.`, { menziona: [...presi], auto: true }) }
    g.vivo = () => bot.partite.get(chat) === g; g.via = () => { clearTimeout(g.timer); if (g.vivo()) bot.partite.delete(chat) }; g.testo = async (x, t) => { if (pulisci(t).replace(/[^a-z]/g, '') !== w || presi.has(x.chi) || presi.size >= quanti) return; presi.add(x.chi); const u = bot.utente(x.chi); u.soldi += n; bot.db.tocca('utente', x.chi); await x.reagisci('💎'); if (presi.size >= quanti) await chiudi() }
    g.timer = setTimeout(() => chiudi().catch(e => bot.guasto('pioggia', e)), bot.attesaPioggia ?? 60000); g.timer.unref?.()
    return bot.manda(chat, `🌧️💎 *PIOVONO GEMME!*\nI primi *${quanti}* che scrivono *${w}* prendono *${num(n)}* ${d} a testa.\nAvete un minuto.`, { auto: true })
  }
  bot.cmd(['pioggia', 'faipiovere'], { cat: 'admin', gruppo: 1, admin: 1, pausa: 300, desc: 'Fa piovere gemme: le prendono i primi cinque che scrivono la parola' }, async m => { if (bot.partite.has(m.chat)) stop('🎮 C’è una partita in corso: finitela prima.'); await bot.pioggiaGemme(m.chat) })
  /* al giorno: un consiglio e una pioggia, mai attaccati, e solo se il gruppo è vivo in quel momento */
  bot.giroGemme = async () => {
    const o = bot.oraLocale(); if (o.h < 11 || o.h >= 23) return
    for (const c of bot.gruppi.keys()) {
      if (!bot.daSolo(c, 'animatore') || !bot.chat(c).on.giochi || bot.partite.has(c) || bot.zittoFino?.(c) > Date.now() || bot.teso?.(c) || Date.now() - (bot.vivace?.(c) || 0) > 6e5) continue
      const x = D(c); if (x.g !== o.giorno) Object.assign(x, { g: o.giorno, tip: 0, pioggia: 0, t: 0 }); if (Date.now() - (x.t || 0) < 3 * 36e5) continue
      if (!x.tip && o.h >= 12) { x.tip = 1; x.t = Date.now(); bot.db.tocca('gemmegiorno', c); await bot.consiglioGemme(c) } else if (x.tip && !x.pioggia && o.h >= 17) { x.pioggia = 1; x.t = Date.now(); bot.db.tocca('gemmegiorno', c); await bot.pioggiaGemme(c) }
    }
  }
  bot.ogniMinuto(() => bot.lib.reale ? bot.giroGemme() : null)
}
