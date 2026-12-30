// Il nome giusto: quando il bot risponde a una persona la chiama col suo nome, mai con quello di un altro.
import { pulisci } from '../util.js'
/* parole che sono anche nomi o soprannomi: dette da sole non chiamano nessuno */
const PAROLE = new Set('amore tesoro bella bello gioia stella luna sole vita anima capo boss king queen bro fra zio zia mamma papa nonna nonno bimba bimbo piccola piccolo principessa cuore angelo dea bot admin ciao forse sempre mai niente nessuno tutti solo una uno the and con per non che chi cosa come dove quando perche casa mare rosa viola alba aurora speranza gloria grazia pace serena felice santo dolce rosso nero bianco utente ragazzi ragazze gente'.split(' '))
const SALUTI = 'ciao|ehi|ehila|hey|ei|oh|eh|oi|dai|senti|ascolta|guarda|scusa|grazie|bravo|brava|caro|cara|buongiorno|buonasera|buonanotte|giorno|notte|benvenuto|benvenuta|bentornato|bentornata|tranquillo|tranquilla|calmo|calma|tu|beh|mah|vabbe|ok|okay|certo|auguri|forza|vai|cavolo|povero|povera'
const parole = t => pulisci(String(t || '').normalize('NFKD')).split(/[^a-z0-9]+/).filter(Boolean), PRIMO = n => parole(n).find(w => w.length > 2 && !/^\d+$/.test(w))
/* una lettera per volta senza accenti e con la stessa lunghezza: così le posizioni restano quelle del testo vero */
const piatto = t => [...t].map(c => { const p = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return p.length === c.length ? p : c.length === 1 ? ' ' : '  ' }).join('')
export default bot => {
  const suoi = i => { const u = bot.db.leggi('utente', bot.id(i)); return [u?.profilo?.nome, u?.nome].filter(Boolean) }
  /** il nome con cui si può chiamare: solo lettere, se no niente */
  bot.nomeBreve = i => { const w = String(bot.nome(i)).normalize('NFKC').split(/[^\p{L}'’]+/u).find(x => x.length > 1); return w && w.length <= 18 && !bot.nome(i).startsWith('+') && pulisci(w) !== 'utente' ? w[0].toUpperCase() + (w === w.toUpperCase() ? w.slice(1).toLowerCase() : w.slice(1)) : '' }
  /** toglie i nomi degli altri quando il bot si rivolge a questa persona. «sa» è quello che lei ha scritto: se ha nominato lei qualcuno, quel nome può starci */
  bot.nomeGiusto = (chat, chi, testo, sa = '') => {
    if (!testo || !chi) return testo; chi = bot.id(chi); const mie = new Set(suoi(chi).flatMap(parole)), detti = new Set(parole(sa)), altri = new Set()
    const metti = n => { const w = PRIMO(n); if (w && !mie.has(w) && !detti.has(w) && !PAROLE.has(w)) altri.add(w) }
    for (const i of bot.membri(chat)) if (i !== chi && !bot.isIo(i)) suoi(i).forEach(metti); for (const r of (bot.storico?.get(chat) || []).slice(-60)) { const k = r.indexOf(':'); if (k > 0 && k < 42 && !r.startsWith(bot.cfg.nome + ':')) metti(r.slice(0, k)) }
    if (!altri.size) return testo; const p = piatto(testo), trovati = [...altri].filter(n => new RegExp(`(?<![a-z0-9])${n}(?![a-z0-9])`).test(p)); if (!trovati.length) return testo
    const mio = bot.nomeBreve(chi), giaMio = [...mie].some(w => w.length > 2 && new RegExp(`(?<![a-z0-9])${w}(?![a-z0-9])`).test(p)), N = trovati.join('|'), tagli = []
    /* tre modi di chiamare qualcuno: a inizio frase con la virgola, dopo un saluto, in fondo o in mezzo tra virgole */
    for (const r of [new RegExp(`(?:^|[.!?…\\n]\\s*)[^a-z0-9.!?…\\n]*(${N})(?=\\s*(?:[,!?:…]|\\.{2,}|$))`, 'g'), new RegExp(`(?<![a-z0-9])(?:${SALUTI})[ ,]+(${N})(?=\\s*(?:[,.!?:…;)\\n]|$)|\\s+[^a-z0-9\\s])`, 'g'), new RegExp(`,\\s*(${N})(?=\\s*(?:[,.!?:…;)\\n]|$))`, 'g')]) for (const m of p.matchAll(r)) { const a = m.index + m[0].lastIndexOf(m[1]); if (!tagli.some(x => x[0] === a)) tagli.push([a, a + m[1].length]) }
    /* «io, Marco, Luca e Sara» è un elenco: lì non si chiama nessuno */
    if (!tagli.length || trovati.length > 2) return testo
    let usato = giaMio, t = testo; const fatti = tagli.sort((x, y) => x[0] - y[0]).map(([a, b]) => { const n = usato ? '' : mio; if (n) usato = true; return [a, b, n] })
    for (const [a, b, n] of fatti.reverse()) { const prima = t.slice(0, a), dopo = t.slice(b); t = n ? prima + n + dopo : /[\p{L}\p{N}]/u.test(prima.slice(Math.max(prima.lastIndexOf('.'), prima.lastIndexOf('!'), prima.lastIndexOf('?'), prima.lastIndexOf('\n')) + 1)) ? prima.replace(/[ ,]+$/, '') + dopo : prima + dopo.replace(/^\s*[,!?:…]\s*/, '') }
    t = t.replace(/^\s*[,;:]\s*/, '').trim(); if (!/[\p{L}\p{N}]/u.test(t)) return testo; bot.log('nomi', 'aveva sbagliato nome: corretto'); return t[0] === testo.trim()[0] ? t : t.replace(/^\p{Ll}/u, c => c.toUpperCase())
  }
  /** da dire all'IA: con chi sta parlando */
  bot.conChi = i => { const n = bot.nomeBreve(i); return `\n\nCON CHI PARLI ADESSO: ${n ? `con ${n}. Se usi un nome, usa solo «${n}»` : 'con una persona di cui non sai il nome: non usare nomi'}. Gli altri nomi che leggi sono di altre persone: non chiamarla mai con quelli. Maschio o femmina: capiscilo dal suo nome e da come parla di sé, mai dagli altri; se non è chiaro usa parole che vanno bene per tutti (niente «caro/cara», «sei sicuro/sicura»).` }
}
