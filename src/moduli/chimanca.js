// Chi manca: le persone che scrivevano tanto e sono sparite. Lo dice al proprietario in privato, con un messaggio pronto: glielo manda lui dal suo numero, non il bot.
import { stop } from '../core.js'
import { num, pulisci, scegli, taglia } from '../util.js'
const G = 864e5
export default bot => {
  const P = () => bot.cfg.prefisso, D = c => bot.db.doc('chimanca', c, { detti: {} })
  const TESTI = ['Ehi {n}! È un po’ che non ti leggo nel gruppo, tutto bene?', 'Ciao {n}, manchi nel gruppo! Che fine hai fatto?', '{n}, nel gruppo senza di te è più noioso. Torni a farti sentire?', 'Oh {n}, tutto ok? È da un po’ che non scrivi, mi sei venuto in mente', 'Ciao {n}! Stiamo pensando di vederci con quelli del gruppo, ti va di esserci?']
  /** chi aveva una presenza vera (almeno 40 messaggi) e tace da 5 a 60 giorni */
  bot.chiManca = (c, minimo = 40, giorni = 5) => bot.membri(c).filter(i => !bot.isIo(i) && !bot.isOwner(i) && !bot.db.leggi('utente', i)?.noTag).map(i => { const x = bot.db.leggi('membro', c + '|' + i) || {}; return { i, n: x.msg || 0, g: x.ultimo ? Math.floor((Date.now() - x.ultimo) / G) : -1 } }).filter(x => x.n >= minimo && x.g >= giorni && x.g <= 60).sort((a, b) => b.n - a.n)
  const riga = (x, k) => { const n = bot.numero?.(x.i), nome = bot.nome(x.i), t = scegli(TESTI).replace('{n}', taglia(nome.split(' ')[0], 20)); return `*${k + 1}.* *${nome}*: ${num(x.n)} messaggi, zitto da *${x.g}* giorni\n«${t}»${n ? `\nhttps://wa.me/${n}?text=${encodeURIComponent(t)}` : ''}` }
  const scheda = (c, l) => `👀 *CHI MANCA*\n${taglia((bot.gruppi.get(c)?.subject || 'gruppo').normalize('NFKC'), 50)}\n\n${l.slice(0, 8).map(riga).join('\n\n')}${l.length > 8 ? `\n\n…e altri ${l.length - 8}` : ''}\n\nTocca il link: si apre la sua chat col messaggio già scritto, dal tuo numero. Puoi cambiarlo prima di mandarlo.`
  const miei = () => [...bot.gruppi.keys()].filter(c => !bot.bacheca(c) && bot.membri(c).some(i => bot.isOwner(i)))
  bot.cmd(['chimanca', 'spariti', 'assenti'], { cat: 'proprietario', owner: 1, pausa: 5, desc: 'Chi scriveva tanto ed è sparito, con un messaggio pronto da mandargli', uso: '7 (i giorni di silenzio)' }, async m => {
    const g = Math.max(1, Math.min(60, Math.floor(+m.arg[0]) || 5)), l = (m.gruppo ? [m.chat] : miei()).map(c => [c, bot.chiManca(c, 40, g)]).filter(x => x[1].length)
    if (m.gruppo) { await m.reagisci('👀'); await bot.avvisaOwner(l.length ? scheda(...l[0]) : `👀 Qui non manca nessuno: chi scriveva tanto scrive ancora.`); return }
    if (!l.length) return m.rispondi(`👀 Non manca nessuno: chi scriveva tanto scrive ancora.\n\nGuardo chi ha almeno 40 messaggi e tace da ${g} giorni. Più stretto: *${P()}chimanca 3*`); for (const [c, x] of l.slice(0, 6)) await m.rispondi(scheda(c, x))
  })
  /* da solo una volta a settimana, il lunedì: solo nei suoi gruppi e solo chi non gli ha già detto da poco */
  bot.giroChiManca = async () => {
    const o = bot.oraLocale(), S = bot.db.doc('sistema', 'chimanca', { g: '', off: 0 }); if (S.off || new Date(o.giorno + 'T12:00:00Z').getUTCDay() !== 1 || o.h < 17 || o.h >= 21 || S.g === o.giorno) return; S.g = o.giorno; bot.db.tocca('sistema', 'chimanca')
    for (const c of miei()) { if (!bot.suo?.(c)) continue; const d = D(c), l = bot.chiManca(c, 40, 6).filter(x => Date.now() - (d.detti[x.i] || 0) > 20 * G).slice(0, 5); if (!l.length) continue; for (const x of l) d.detti[x.i] = Date.now(); bot.db.tocca('chimanca', c); await bot.avvisaOwner(scheda(c, l)) }
  }
  bot.ogniMinuto(() => bot.lib.reale ? bot.giroChiManca() : null)
}
