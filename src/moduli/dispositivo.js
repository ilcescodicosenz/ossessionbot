// iPhone o Android? Idea di Loki. Dal numero non si capisce, ma ogni telefono dà ai messaggi un codice fatto a modo suo: basta che la persona abbia scritto.
import { stop } from '../core.js'
import { tag, pulisci, num } from '../util.js'
const NOMI = { ios: ['🍎', 'iPhone'], android: ['🤖', 'Android'], pc: ['💻', 'computer'] }
/** il codice del messaggio dice da dove è partito; se è fatto in modo strano meglio non dire niente */
export const daDove = id => { const x = String(id || ''); return /^3A[0-9A-F]{18}$/i.test(x) ? 'ios' : /^3EB0[0-9A-F]{16,18}$/i.test(x) ? 'pc' : /^[0-9A-F]{32}$/i.test(x) ? 'android' : '' }
export default bot => {
  const P = () => bot.cfg.prefisso
  /* si tiene solo l'ultimo tipo di telefono visto: il computer non lo sostituisce, perché chi scrive dal PC un telefono ce l'ha lo stesso */
  bot.ogniMessaggio(m => { if (!m.raw.key.fromMe) { const d = daDove(m.raw.key.id); if (d && d !== 'pc' && m.u.disp !== d) { m.u.disp = d; bot.db.tocca('utente', m.chi) } else if (d === 'pc' && !m.u.disp) { m.u.disp = 'pc'; bot.db.tocca('utente', m.chi) } } }, true)
  bot.cmd(['dispositivo', 'iosoandroid', 'chetelefono', 'checktelefono'], { cat: 'utilita', pausa: 4, desc: 'Dice se una persona scrive da iPhone o da Android', uso: '@persona' }, m => {
    const i = m.persona(false) || m.chi; if (bot.isIo(i)) return m.rispondi('🤖 Io giro su un Android. Vecchio, ma ha carattere.')
    const visto = m.cit && !m.cit.io && m.cit.chi === i ? daDove(m.cit.raw?.key?.id) : '', d = visto || bot.db.leggi('utente', i)?.disp, t = { menziona: [i] }
    if (!d) return m.rispondi(`🔎 Di ${tag(i)} non lo so ancora: deve scrivere almeno un messaggio qui.\nDal numero e basta non si può capire.`, t)
    const [e, n] = NOMI[d]; return m.rispondi(d === 'pc' ? `${e} ${tag(i)} scrive da *computer* o WhatsApp Web, quindi il telefono non si vede.` : `${e} ${tag(i)} ha un *${n}*.\n\n_Lo capisco da come sono fatti i suoi messaggi, non dal numero._\n💡 Idea di *Loki*`, t)
  })
  bot.cmd(['telefonigruppo', 'iphonecontroandroid'], { cat: 'classifiche', gruppo: 1, pausa: 10, desc: 'iPhone contro Android: quanti sono nel gruppo' }, m => {
    const c = { ios: 0, android: 0 }; let boh = 0; for (const i of bot.membri(m.chat)) { if (bot.isIo(i)) continue; const d = bot.db.leggi('utente', i)?.disp; if (d in c) c[d]++; else boh++ } const tot = c.ios + c.android; if (tot < 2) stop('📱 Ho visto ancora pochi messaggi. Fate scrivere un po’ di gente e riprova.')
    const p = Math.round(c.ios / tot * 10), b = '🟥'.repeat(p) + '🟩'.repeat(10 - p); return m.rispondi(`📱 *IPHONE CONTRO ANDROID*\n\n🍎 iPhone *${num(c.ios)}*  ·  *${num(c.android)}* Android 🤖\n${b}\n\n${c.ios === c.android ? '⚖️ Pari. Fate la pace.' : c.ios > c.android ? '🍎 Vincono gli iPhone. Chi ha un caricatore da prestare?' : '🤖 Vincono gli Android. E hanno speso la metà.'}${boh ? `\n\nDi ${num(boh)} non lo so: non hanno ancora scritto dal telefono.` : ''}\n💡 Idea di *Loki*`)
  })
}
