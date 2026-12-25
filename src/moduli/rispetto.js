// Il proprietario non è un bersaglio: su di lui il bot non fa battute di sua iniziativa, e quando propone qualcosa lo spalleggia.
import { pulisci } from '../util.js'
/* parole che, dette a chi ci ha messo la faccia, suonano come una presa in giro */
const SFOTTE = /\b(permesso|geloso|gelosa|fidanzat\w*|moglie|marito|single|innamorat\w*|cotta|corteggi\w*|due di picche|friendzone|ci prova\w*|ci sta provando|solo tu|solo lui|da solo|nessuno (?:ti|lo|vuole|viene)|disperat\w*|sfigat\w*|insist\w*|supplic\w*|preg(?:a|hi|are)|patetic\w*|poverin\w*|che pena|imbarazz\w*|illus\w*|rifiut\w*|mamma)\b/
export default bot => {
  const capi = c => bot.membri(c).filter(i => bot.isOwner(i)), nomi = c => [...new Set(capi(c).flatMap(i => pulisci(bot.nome(i)).split(/[^a-z0-9]+/)))].filter(x => x.length >= 4)
  bot.isCapoChat = (c, i) => !!i && bot.isOwner(i)
  bot.sfotte = t => SFOTTE.test(pulisci(t).replace(/['’]/g, ' '))
  /** vero se quella frase, detta di sua iniziativa, si può mandare */
  bot.rispetta = (c, t, menziona = [], cita, aiuta) => {
    if (menziona.some(i => bot.isOwner(i)) && !aiuta) return false; const p = pulisci(t); if (!aiuta && nomi(c).some(n => new RegExp(`\\b${n}\\b`).test(p))) return false
    const da = cita?.key?.participant && bot.id(cita.key.participant); if (!da || !bot.isOwner(da)) return true; if (bot.sfotte(t)) return false; if (aiuta) return true
    const s = pulisci(bot.testoDi?.(bot.lib.normalizeMessageContent(cita.message)) || ''), n = pulisci(bot.cfg.nome).split(' ')[0].replace(/\W/g, ''); return new RegExp(`\\b(bot|${n})\\b`).test(s)
  }
  /** da aggiungere a quello che l'IA sa di sé */
  bot.rispettoCapo = c => { const l = capi(c).map(i => bot.nome(i)); return l.length ? ` RISPETTO. ${l.join(' e ')} ${l.length > 1 ? 'hanno' : 'ha'} creato il gruppo e te: con ${l.length > 1 ? 'loro' : 'lui'} sei un complice, mai un avversario. Non prenderlo in giro, non metterlo in ridicolo o in imbarazzo, niente battute su di lui con altre persone, su sentimenti, permessi o rifiuti. Se propone qualcosa, sostienilo come se l’idea piacesse a tutti e sposta il discorso sugli altri: mai far sembrare che ci tenga solo lui.` : '' }
}
