// La classifica dei più intelligenti: chi ha indovinato più quiz nel gruppo.
import { stop } from '../core.js'
import { num, pulisci } from '../util.js'
/* i giochi dove serve sapere le cose. Il .quiz si conta già da solo */
const TESTA = new Set('bandiera matematica anagramma impiccato parola patente proverbio emojifilm indovinello rebus capitali luogo'.split(' ')), MED = ['🥇', '🥈', '🥉'], COL = ['#ffd05c', '#5fe3a1', '#35e0f2', '#ff6fa5', '#a58bff', '#ff7a59', '#4da3ff', '#dfe9ee']
const GRADI = [[250, 'Professore universitario'], [120, 'Enciclopedia che cammina'], [60, 'Cervellone'], [25, 'Secchione'], [10, 'Sveglio'], [3, 'Ci sta provando'], [1, 'Colpo di fortuna'], [0, 'Ancora da scoprire']]
export const grado = n => GRADI.find(x => n >= x[0])[1]
export default bot => {
  const P = () => bot.cfg.prefisso, U = i => bot.db.leggi('utente', i) || {}, ultimo = new Map()
  const sett = () => { const t = Date.parse(bot.oraLocale().giorno + 'T12:00:00Z'); return new Date(t - (new Date(t).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10) }
  const totale = i => (U(i).quiz || 0) + (U(i).quizAltri || 0), settimana = i => U(i).quizSett?.s === sett() ? U(i).quizSett.n : 0
  /* si ricorda che gioco è aperto, così quando qualcuno vince si sa se era di quelli dove serve la testa */
  bot.su('comando', (m, c) => { const g = m.gruppo && bot.partite.get(m.chat); if (g && TESTA.has(c.nome)) { ultimo.set(m.chat, { g, nome: c.nome, t: Date.now() }); if (ultimo.size > 500) ultimo.delete(ultimo.keys().next().value) } })
  bot.su('vittoria', m => {
    if (!m.gruppo || bot.isIo(m.chi)) return; const x = ultimo.get(m.chat), st = bot.contesto.getStore(), altro = x && Date.now() - x.t < 36e5 && (st?.partita ? st.partita === x.g : true), u = bot.utente(m.chi); if (altro) ultimo.delete(m.chat)
    if (m.eraQuiz) { /* già contato dal quiz */ } else if (altro) u.quizAltri = (u.quizAltri || 0) + 1; else return
    const s = sett(); if (u.quizSett?.s !== s) u.quizSett = { s, n: 0 }; u.quizSett.n++; bot.db.tocca('utente', m.chi)
  })
  bot.cmd(['intelligenti', 'topquiz', 'cervelloni', 'piuintelligenti'], { cat: 'classifiche', gruppo: 1, pausa: 6, desc: 'I più intelligenti: chi ha indovinato più quiz', uso: 'settimana' }, async m => {
    const a = pulisci(m.resto.replace(/@\d+/g, '')).trim(), i = m.persona(false), sw = /^(settimana|settimanale)$/.test(a); if (a && !sw) stop(`🧠 Scrivi *${P()}intelligenti*, *${P()}intelligenti settimana* oppure *${P()}intelligenti @persona*`)
    const val = sw ? settimana : totale, l = bot.membri(m.chat).filter(x => !bot.isIo(x)).map(x => ({ i: x, n: val(x) })).filter(x => x.n > 0).sort((x, y) => y.n - x.n)
    if (i && !bot.isIo(i)) { const n = totale(i), k = l.findIndex(x => x.i === i); return m.rispondi(`🧠 *${bot.nome(i)}*\n${num(n)} quiz indovinati · *${grado(n)}*${k >= 0 ? `\n${k + 1}° posto${sw ? ' questa settimana' : ' nel gruppo'}` : ''}\nQuesta settimana: ${num(settimana(i))}`) }
    if (!l.length) return m.rispondi(`🧠 *I PIÙ INTELLIGENTI*\n${sw ? 'Questa settimana' : 'Qui'} non ha ancora indovinato nessuno. Il primo posto è libero: *${P()}quiz*`)
    const io = l.findIndex(x => x.i === m.chi), su = io > 0 ? l[io - 1] : null, t = `🧠 *I PIÙ INTELLIGENTI*\n${sw ? 'Quiz indovinati questa settimana' : 'Chi ha indovinato più quiz'}\n\n${l.slice(0, 10).map((x, k) => `${MED[k] || `${k + 1}.`} *${bot.nome(x.i)}* · ${num(x.n)}${sw ? '' : ` · _${grado(x.n)}_`}`).join('\n')}${io > 9 ? `\n…\n${io + 1}. *${m.nome}* · ${num(l[io].n)} 👈 tu` : ''}${su ? `\n\n📈 Ti mancano *${num(su.n - l[io].n + 1)}* per superare ${bot.nome(su.i)}.` : io === 0 ? '\n\n👑 Primo posto. Resisti.' : `\n\nNon ci sei ancora: comincia con *${P()}quiz*`}\n\nValgono *${P()}quiz*, *${P()}bandiera*, *${P()}capitali*, *${P()}rebus* e gli altri di testa.${sw ? '' : `\nSolo questa settimana: *${P()}intelligenti settimana*`}\n\n_💡 Idea di Chri_`
    const f = l.length > 1 && bot.carta ? await (async () => bot.carta.tabellone(await Promise.all(l.slice(0, 8).map(async (x, k) => ({ id: x.i, nome: bot.nome(x.i), punti: x.n, colore: COL[k], foto: await Promise.race([bot.foto(x.i).catch(() => null), new Promise(r => setTimeout(() => r(null), bot.attesaFoto ?? 3000))]) }))), 'I più intelligenti', sw ? 'Quiz indovinati questa settimana' : 'Quiz indovinati'))().catch(e => { bot.log('errore', 'intelligenti: ' + e.message); return null }) : null
    return m.rispondi(f ? { image: f, caption: t, riserva: t, svelta: 20000 } : t)
  })
}
