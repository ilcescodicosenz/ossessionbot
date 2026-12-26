// .trasloco: spegne il bot sul PC e mette sulla scrivania il pacco da portare sul telefono.
import { pulisci } from '../util.js'
import { stop } from '../core.js'
import { NOME } from '../trasloco.js'
export default bot => {
  const P = () => bot.cfg.prefisso
  bot.cmd(['trasloco', 'traslocabot'], { cat: 'proprietario', owner: 1, desc: 'Prepara il bot per passare dal PC al telefono, e lo spegne qui', uso: 'ora' }, async m => {
    if (process.platform !== 'win32' && !bot.provaTrasloco) stop('📱 Sono già fuori dal PC: questo comando serve solo per partire da lì.'); if (pulisci(m.arg[0]) !== 'ora') return m.rispondi(`📦 *TRASLOCO*\n\nMi spengo sul PC e metto sulla scrivania un file che si chiama *${NOME}*. Dentro c’è tutto: collegamento a WhatsApp, gemme, livelli, impostazioni e le tue canzoni.\n\nDa quel momento sul PC non mi riaccendo più da solo.\n\nQuando sei davanti al PC, col cavo del telefono pronto, scrivi *${P()}trasloco ora*`)
    await bot.lasciaFinire?.(m); await m.rispondi(`📦 Preparo il pacco e mi spengo. Tra un minuto trovi *${NOME}* sulla scrivania del PC.\n\n⚠️ Non mandarlo a nessuno: chi ce l’ha può entrare nel WhatsApp del bot.`); bot.db.salva(); bot.trasloca = true; setTimeout(() => bot.esci(0), 2500)
  })
}
