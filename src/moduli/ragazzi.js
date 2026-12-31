// Modalità ragazzi, spenta di base: chi la accende nel suo gruppo fa sparire incontri, dati personali, scommesse e prese in giro pesanti. La spegne solo il proprietario del bot.
import { pulisci } from '../util.js'
import { stop } from '../core.js'
/* conoscersi, vedersi di persona, dire età, paese o contatti */
const INCONTRI = new Set('albuio lasciabuio segnalabuio conosci cotta cancellascheda like toplike visite trova ig setig settiktok iosono profilo modifica bioscheda sonodi atlante censimento affini accoppiata trovate usciamo uscita uscite vengo nonvengo annullauscita cero stasera passaggio pianob coinvolgi giro pic'.split(' '))
const AZZARDO = 'slot roulette cavalli gratta blackjack carta stai dadi testacroce ruotamatta palio pronostico punto duello combatti mine poker mano calcioscommesse casino scommetto crimine ruba colpo asta', PESANTI = 'legame legami galassia insulta arrostiscimi fakedox fakehack tg smentita confessa odio picchia amore creacoppia trovafidanzato gay lesbica etero bisex sexy romantico topgay topbelli topsexy bello verita obbligo bottiglia nonhomai weekend quantomiconosci interrogatorio intervistadoppia cincin spirito piccante zizzania rouletteban flame nascita regioni'
const VIA = new Set([...INCONTRI, ...AZZARDO.split(' '), ...PESANTI.split(' ')]), INVITI = /\b(?:uscita|usciamo|ci vediamo|vediamoci|aperitiv\w*|birr\w*|spritz|single|fidanzat\w*|cotta|appuntament\w*|coppia (?:del|di)|scommett\w*|slot|roulette)\b/i
const REGOLA = ' ATTENZIONE: qui leggono ragazzi dai 14 anni in su. Niente sesso, flirt, alcol, fumo, droghe, scommesse, violenza descritta, sfide pericolose, giudizi su corpo, aspetto, origini o orientamento. Non chiedere età, scuola, indirizzo, foto o contatti e non proporre incontri. Non dire di essere un amico vero o un segreto tra voi. Se qualcuno sta male o ha paura, prendilo sul serio e digli di parlarne con un adulto di cui si fida.'
export default bot => {
  const P = () => bot.cfg.prefisso, qui = () => bot.contesto?.getStore()?.chat, acceso = c => !!c && c.endsWith('@g.us') && !!bot.db.leggi('chat', c)?.ragazzi
  bot.ragazzi = acceso; bot.vietatiRagazzi = VIA
  const vietato = c => VIA.has(c.nome) || c.cat === 'relazioni' || /\+18/.test(c.desc)
  /** la frase da rispondere se il comando qui non va; vuoto se va bene */
  bot.vietato = (c, m) => { if (acceso(m.chat) && vietato(c)) return `🧒 In questo gruppo ci sono ragazzi, quindi questo è spento.\nProva *${P()}arena*, *${P()}tierlist* o *${P()}verifica*.`; return '' }
  /* sparisce anche da menu, ricerca, consigli e risposte dell'assistente */
  const prima = bot.spentoOra.bind(bot); bot.spentoOra = c => prima(c) || acceso(qui()) && vietato(c)
  const lancia = bot.lancia; bot.lancia = (chat, nome, resto) => { const c = bot.comandi.get(nome); return acceso(chat) && c && vietato(c) ? undefined : lancia(chat, nome, resto) }
  /* quello che il bot scrive di sua iniziativa: se parla di uscite, coppie o scommesse, qui non parte */
  const manda = bot.manda.bind(bot); bot.manda = (chat, x, o = {}) => { if (acceso(chat) && qui() !== chat) { const t = String(x?.text ?? x?.caption ?? (typeof x === 'string' ? x : '')); if (INVITI.test(t) || [...t.matchAll(/(?:^|[\s*`])\.([a-z0-9]{2,20})\b/g)].some(y => { const c = bot.alias.get(y[1]); return c && vietato(c) })) { bot.log('ragazzi', 'non mandato: ' + t.slice(0, 50)); return Promise.resolve(null) } } return manda(chat, x, o) }
  /* e quello che scrive l'IA */
  if (bot.ai?.chiedi) { const chiedi = bot.ai.chiedi.bind(bot.ai); bot.ai.chiedi = (l, o) => { const c = qui(), piccolo = acceso(c) || c && !c.endsWith('@g.us') && bot.db.leggi('utente', bot.id(c))?.profilo?.eta < 18; return chiedi(piccolo && l[0]?.role === 'system' ? [{ ...l[0], content: l[0].content + REGOLA }, ...l.slice(1)] : l, o) } }
  bot.regolaRagazzi = REGOLA

  bot.cmd(['ragazzi', 'minorenni'], { cat: 'admin', gruppo: 1, admin: 1, desc: 'Modalità ragazzi: spegne incontri, scommesse e scherzi pesanti', uso: 'on' }, m => {
    const a = pulisci(m.arg[0] || ''), si = /^(on|si|accendi|attiva)$/.test(a), no = /^(off|no|spegni|disattiva)$/.test(a)
    if (!si && !no) return m.rispondi(`🧒 Modalità ragazzi: *${m.c.ragazzi ? 'accesa' : 'spenta'}*\n\nSe nel gruppo ci sono minorenni accendila: *${P()}ragazzi on*`)
    if (no) { if (!m.owner) stop('🧒 La può spegnere solo il proprietario del bot.'); m.c.ragazzi = false; bot.db.tocca('chat', m.chat); return m.rispondi('🧒 Modalità ragazzi *spenta*.') }
    m.c.ragazzi = true; bot.db.tocca('chat', m.chat); return m.rispondi(`🧒 *Modalità ragazzi accesa*\n\nQui adesso *non* ci sono più:\n▸ incontri, profili e uscite\n▸ scommesse, slot e carte\n▸ scherzi pesanti sulle persone\n\nTutto il resto c’è. Provate:\n*${P()}arena* · *${P()}tierlist* · *${P()}verifica*`)
  })
}
