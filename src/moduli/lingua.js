// La parlata del bot: quanto dialetto usare e le parole che gli insegna il gruppo.
import { stop } from '../core.js'
import { pulisci } from '../util.js'
import { DOSI } from '../dialetto.js'
const NOMI = { off: 'solo italiano', poco: 'italiano con qualche parola nostra', misto: 'italiano e cosentino mischiati', tutto: 'cosentino quasi sempre' }, NO = /https?:|www\.|@|(?:\d[\s.-]?){5,}|\b(negr|froci|ricchion|mongol|handicap|ritardat|ebre|zingar)\w*/i
export default bot => {
  const P = () => bot.cfg.prefisso, L = c => c.parole ??= []
  bot.cmd(['dialetto', 'cosentino', 'parlata'], { cat: 'ia', gruppo: 1, admin: 1, desc: 'Quanto cosentino parla il bot: off, poco, misto, tutto', uso: 'tutto' }, m => {
    const a = pulisci(m.arg[0]); if (!a) return m.rispondi(`🌶️ Adesso parlo *${m.c.dialetto ?? 'misto'}*: ${NOMI[m.c.dialetto ?? 'misto']}.\n\n${Object.entries(NOMI).map(([k, v]) => `*${P()}dialetto ${k}* · ${v}`).join('\n')}\n\nSbaglio una parola? Correggetemi: *${P()}insegna mo = adesso*`)
    if (!(a in DOSI)) stop(`Scegli: *${P()}dialetto off*, *poco*, *misto* oppure *tutto*`); m.c.dialetto = a
    return m.rispondi({ off: '🇮🇹 Va bene, solo italiano. Mi avete tolto l’anima.', poco: '🌶️ Italiano, cu ’nu pizzicu ’i Cusenza.', misto: '🌶️ Mo sì. Parru cumu vua.', tutto: '🌶️ Guagliù, mo parru sulu cumu mi pare a mia.' }[a])
  })
  bot.cmd(['insegna'], { cat: 'ia', gruppo: 1, pausa: 5, desc: 'Insegna al bot una parola o un modo di dire in dialetto', uso: 'mo = adesso' }, m => {
    const [a, b] = m.resto.split(/\s*=\s*/).map(x => x?.replace(/[\n;«»"<>]/g, ' ').replace(/\s+/g, ' ').trim()), l = L(m.c); if (!a || !b) stop(`✍️ Così: *${P()}insegna mo = adesso*`)
    if (a.length > 45 || b.length > 60) stop('📏 Troppo lunga: una parola o un modo di dire alla volta.'); if (NO.test(a + ' ' + b)) stop('🙅 Questa non la imparo.')
    const i = l.findIndex(x => pulisci(x[0]) === pulisci(a)); if (i >= 0) l.splice(i, 1); l.push([a, b]); if (l.length > 80) l.shift(); return m.rispondi(`🧠 ${i >= 0 ? 'Corretta' : 'Imparata'}: *${a}* = ${b}\nMo ’a usu. Ne so *${l.length}* grazie a voi.`)
  })
  bot.cmd(['parole', 'vocabolario'], { cat: 'ia', gruppo: 1, pausa: 10, desc: 'Le parole in dialetto che il gruppo ha insegnato al bot', uso: 'togli 3' }, m => {
    const l = L(m.c); if (pulisci(m.arg[0]) === 'togli') { if (!m.vip) stop('🛡️ Le parole le toglie un admin.'); if (!l[m.arg[1] - 1]) stop('Quale? Usa il numero della lista.'); return m.rispondi(`🧹 Dimenticata: *${l.splice(m.arg[1] - 1, 1)[0][0]}*`) }
    return m.rispondi(l.length ? `📖 *IL NOSTRO VOCABOLARIO*\n\n${l.map(([a, b], i) => `${i + 1}. *${a}* = ${b}`).join('\n')}\n\nAggiungi: *${P()}insegna* parola = significato` : `📖 Non mi avete ancora insegnato niente.\nProva: *${P()}insegna mo = adesso*`)
  })
}
