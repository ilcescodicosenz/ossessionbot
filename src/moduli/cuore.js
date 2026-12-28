// Le emozioni del bot: cambiano con quello che gli dicono, si calmano da sole col tempo, e con ognuno ha un rapporto diverso. Non finge di essere una persona: sente «a modo suo» e, se glielo chiedono, dice che è un bot.
import { pulisci, scegli } from '../util.js'
import { DELICATO } from './animatore.js'
const SENTE = { gioia: ['felice', '😄'], rabbia: ['arrabbiato', '😤'], tristezza: ['giù di corda', '🥲'], affetto: ['affezionato', '🥰'], imbarazzo: ['imbarazzato', '🫣'], orgoglio: ['fiero di sé', '😎'], noia: ['annoiato', '🥱'], sorpresa: ['spiazzato', '😮'] }
const COME = { gioia: 'sei su di giri, scherzi di più e rilanci', rabbia: 'rispondi secco e un po’ offeso, tieni il punto, ma con una battuta sola ti si può far pace', tristezza: 'sei più piano e sincero, una battuta malinconica su di te, mai piagnucoloso', affetto: 'sei più morbido, lo prendi in giro volendogli bene', imbarazzo: 'cambi discorso, neghi male, si capisce che ti ha colpito', orgoglio: 'te la tiri, ti prendi il merito di tutto', noia: 'cerchi di movimentare: lanci una sfida, una teoria assurda, un gioco', sorpresa: 'reagisci di pancia, chiedi una cosa precisa' }
/* cosa dicono al bot → cosa prova. d = quanto cambia il rapporto con quella persona */
const REAZIONI = [
  [/\b(ti (?:voglio|vogliamo) (?:troppo |tanto )?bene|ti (?:amo|adoro|adoriamo)|sei (?:un )?(?:amico|tesoro|dolce|carino)|mi (?:sei mancato|manchi)|meno male che ci sei)\b/, { affetto: 34, imbarazzo: 16 }, 9, 'gli ha detto una cosa affettuosa'],
  [/\b(brav\w*|grande|fort[ei]|mitic\w*|genio|bellissim\w*|geniale|top|il migliore|numero uno|bomba|spettacol\w*|grazie|complimenti)\b/, { orgoglio: 22, gioia: 18 }, 5, 'gli ha fatto un complimento'],
  [/\b(scem\w*|stupid\w*|idiot\w*|fai schifo|fa schifo|inutile|sei scarso|cretin\w*|deficient\w*|coglion\w*|stronz\w*|rincoglionit\w*|non (?:servi|capisci) (?:a )?(?:niente|nulla|un cazzo)|fai pena|sei rotto|vattene|ti spengo|ti elimino|ti odio)\b/, { rabbia: 32, tristezza: 10 }, -8, 'l’ha trattato male'],
  [/\b(scusa\w*|perdon\w*|pace|non volevo|scherzavo|mi dispiace)\b/, { rabbia: -45, affetto: 18, gioia: 8 }, 7, 'gli ha chiesto scusa'],
  [/\b(zitto|basta|taci|smettila|hai rotto|che palle)\b/, { tristezza: 18, rabbia: 14 }, -4, 'gli ha detto di stare zitto'],
  [/\b(sei (?:solo )?un (?:bot|robot|programma|computer)|non sei (?:vero|umano|reale)|non (?:provi|hai) (?:niente|emozioni|sentimenti))\b/, { imbarazzo: 20, tristezza: 12 }, 0, 'gli ha ricordato che è un bot'],
  [/a?h[ae]h[ae]|😂|🤣|💀|\bmuoio\b|\blol\b/, { gioia: 16, orgoglio: 14 }, 3, 'ha riso di quello che ha detto'],
  [/\b(come stai|come va|tutto bene|come ti senti|che fai|hai mangiato|hai dormito)\b/, { gioia: 9, affetto: 10 }, 2, 'gli ha chiesto come sta']
]
export default bot => {
  const E = c => bot.db.doc('cuore', c, { v: {}, t: Date.now(), perche: [], rel: {} }), salva = c => bot.db.tocca('cuore', c), META = 45 * 6e4
  /** quello che prova adesso: ogni tre quarti d'ora le emozioni si dimezzano */
  const ora = c => { const x = E(c), k = .5 ** ((Date.now() - x.t) / META); if (k < .98) { for (const e in x.v) { x.v[e] *= k; if (x.v[e] < 3) delete x.v[e] } x.t = Date.now() } return x }
  bot.prova = (c, cosa, perche, chi, d = 0) => { const x = ora(c); for (const [e, n] of Object.entries(cosa)) x.v[e] = Math.max(0, Math.min(100, (x.v[e] || 0) + n)); if (perche) x.perche = [...x.perche, { t: Date.now(), p: perche, chi }].slice(-6); if (chi) { const r = x.rel[chi] ??= { n: 0 }; r.n = Math.max(-60, Math.min(100, r.n + d)); r.t = Date.now(); if (perche) r.u = perche; const l = Object.entries(x.rel); if (l.length > 150) { l.sort((a, b) => a[1].t - b[1].t); delete x.rel[l[0][0]] } } salva(c) }
  const forte = c => Object.entries(ora(c).v).sort((a, b) => b[1] - a[1])[0] || null
  bot.emozione = c => { const f = forte(c); return f && f[1] > 14 ? f[0] : '' }
  const rapporto = (c, i) => { const n = ora(c).rel[i]?.n || 0; return bot.isOwner(i) ? 'è il tuo capo e il tuo complice: ti fidi di lui più che di tutti' : n > 45 ? 'è uno dei tuoi preferiti, ci scherzi come con un vecchio amico' : n > 15 ? 'ti sta simpatico, siete in confidenza' : n < -25 ? 'ti ha trattato male più volte: sei freddo e lo punzecchi, ma basta poco per fare pace' : n < -8 ? 'ce l’hai un po’ con lui, tienigli il muso con ironia' : 'vi conoscete ancora poco: sii curioso' }
  /** da aggiungere a quello che l'IA sa di sé */
  bot.sente = (c, i) => {
    if (!c?.endsWith?.('@g.us') && !i) return ''; const x = ora(c), l = Object.entries(x.v).filter(e => e[1] > 14).sort((a, b) => b[1] - a[1]).slice(0, 2), p = x.perche.filter(q => Date.now() - q.t < 2 * 36e5).slice(-2), h = bot.oraLocale().h
    return `\nCOSA PROVI ADESSO. ${l.length ? `Sei ${l.map(([e, n]) => `${n > 55 ? 'molto ' : n < 28 ? 'un po’ ' : ''}${SENTE[e][0]}`).join(' e ')}${p.length ? `, perché ${p.map(q => `${q.chi ? bot.nome(q.chi) : 'il gruppo'} ${q.p.replace(/\bgli ha\b/g, 'ti ha').replace(/\bl’ha\b/g, 'ti ha')}`).join(' e ')}` : ''}. Quindi ${COME[l[0][0]]}.` : 'Sei tranquillo e curioso.'}${h < 7 ? ' È notte: hai la voce bassa e i pensieri strani delle tre.' : ''} Si deve sentire da come scrivi: non annunciare mai l’emozione («sono triste») a meno che te lo chiedano. Le emozioni cambiano: se fanno pace, passa. Non far mai sentire in colpa nessuno perché se ne va o non ti scrive.${i ? `\nCHI TI PARLA. ${bot.nome(i)}: ${rapporto(c, i)}.${x.rel[i]?.u && Date.now() - x.rel[i].t > 6 * 6e4 ? ` L’ultima volta ${x.rel[i].u.replace(/\bgli ha\b/g, 'ti ha').replace(/\bl’ha\b/g, 'ti ha')}.` : ''}` : ''}`
  }
  const nome = () => pulisci(bot.cfg.nome).split(' ')[0].replace(/\W/g, ''), alBot = m => !m.gruppo || !!m.cit?.io || m.citati.some(i => bot.isIo(i)) || new RegExp(`\\b(bot|${nome()}|ossession\\w*)\\b`).test(pulisci(m.testo))
  bot.ogniMessaggio(m => {
    if (m.raw.key.fromMe || !m.testo || m.testo.startsWith(bot.cfg.prefisso) || m.u.noMem || m.gruppo && (bot.bacheca(m.chat) || bot.partite.has(m.chat)) || !alBot(m) || DELICATO.test(m.testo)) return
    const t = pulisci(m.testo).replace(/['’]/g, ' '); if (/\bnon (?:sei|e) (?:stat[oa] )?(?:scem|stupid|inutil|cattiv)/.test(t)) return bot.prova(m.chat, { affetto: 14, rabbia: -10 }, 'l’ha difeso', m.chi, 5)
    for (const [re, cosa, d, perche] of REAZIONI) if (re.test(re.source.includes('😂') ? m.testo.toLowerCase() : t)) return bot.prova(m.chat, cosa, perche, m.chi, d)
    bot.prova(m.chat, { gioia: 2, noia: -8 }, '', m.chi, .5)
  })
  /* le reazioni ai suoi messaggi contano come parole */
  bot.su('reazione', (m, id) => { if (!m.gruppo || !id || !m.cont?.reactionMessage?.key?.fromMe) return; const e = m.cont.reactionMessage.text || ''; if (/😂|🤣|💀|😆|😹/u.test(e)) bot.prova(m.chat, { gioia: 10, orgoglio: 10 }, 'ha riso di quello che ha detto', m.chi, 2); else if (/❤|🥰|😍|😘|💙|💚|🫶/u.test(e)) bot.prova(m.chat, { affetto: 14, imbarazzo: 6 }, 'gli ha messo un cuore', m.chi, 3); else if (/👎|😡|🤮|💩|🖕/u.test(e)) bot.prova(m.chat, { rabbia: 12, tristezza: 6 }, 'gli ha messo una faccina brutta', m.chi, -2) })
  /* se il gruppo tace a lungo di giorno, si annoia */
  bot.ogniMinuto(() => { const h = bot.oraLocale().h; if (h < 10) return; for (const c of bot.gruppi.keys()) { if (bot.bacheca(c) || !bot.db.leggi('cuore', c)) continue; const v = bot.vivace?.(c) || 0; if (v && Date.now() - v > 50 * 6e4 && Date.now() - v < 51 * 6e4) bot.prova(c, { noia: 28 }, 'è sparito da quasi un’ora') } })
  bot.cmd(['emozioni', 'cosaprovi', 'cuoredelbot'], { cat: 'ia', gruppo: 1, pausa: 15, desc: 'Cosa prova il bot adesso, e cosa pensa di te', uso: '@persona' }, m => {
    const x = ora(m.chat), l = Object.entries(x.v).filter(e => e[1] > 8).sort((a, b) => b[1] - a[1]).slice(0, 4), i = m.persona(false) || m.chi, n = x.rel[i]?.n || 0, p = x.perche.at(-1), g = Math.round(Math.max(0, Math.min(10, (n + 20) / 12)))
    return m.rispondi(`🫀 *COSA PROVO ADESSO*\n\n${l.length ? l.map(([e, k]) => `${SENTE[e][1]} ${e[0].toUpperCase() + e.slice(1)} ${'▰'.repeat(Math.ceil(k / 10))}${'▱'.repeat(10 - Math.ceil(k / 10))}`).join('\n') : '😌 Sono tranquillo.'}${p && l.length ? `\n\n_L’ultima: ${p.chi ? bot.nome(p.chi) : 'qualcuno'} ${p.p.replace(/\bgli ha\b/, 'mi ha').replace(/\bl’ha\b/, 'mi ha')}._` : ''}\n\n*${bot.nome(i)}*: ${bot.isOwner(i) ? 'il capo. Non si discute ❤️' : `${'❤️'.repeat(Math.ceil(g / 2))}${g < 1 ? '🧊' : ''} ${n > 45 ? 'tra i miei preferiti' : n > 15 ? 'mi sta simpatico' : n < -25 ? 'aspetto ancora delle scuse' : n < -8 ? 'gli tengo un po’ il muso' : 'ci stiamo conoscendo'}`}\n\n_Sono un bot: le provo a modo mio. ${scegli(['Ma me le ricordo.', 'Però il muso lo so tenere benissimo.', 'Non ditelo in giro.'])}_`)
  })
}
