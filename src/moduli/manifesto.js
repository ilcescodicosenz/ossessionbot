// Il menu che fa venire voglia: tre sfide pronte, con le facce vere del gruppo e quello che sta succedendo adesso. Si scrive il numero e parte.
import { num, mescola } from '../util.js'
/* chi: serve una persona. Righe del manifesto corte: si devono leggere da lontano. Niente coppie né corteggiamenti: qui ci sono età diverse */
const S = [
  { c: 'scassina', chi: 1, r: ['SVALIGIA IL CONTO', 'DI {N}'], d: '🧨 Svaligia il conto di *{n}*: in banca ha {banca} 💎', se: (u, v) => v.banca >= 800 && !(u.cd?.scassina > Date.now()) && u.soldi + u.banca >= 300 },
  { c: 'ruba', chi: 1, r: ['SFILA IL PORTAFOGLIO', 'A {N}'], d: '🥷 Sfila il portafoglio a *{n}*: in tasca ha {tasca} 💎', se: (u, v) => v.soldi >= 300 && !(u.cd?.ruba > Date.now()) },
  { c: 'scanner', chi: 1, r: ['COSA NASCONDE', '{N}?'], d: '🧬 Scansiona la faccia di *{n}* e leggi il referto' },
  { c: 'lancia', chi: 1, r: ['TIRA QUALCOSA', 'A {N}'], d: '🥊 Tira qualcosa in faccia a *{n}*, col video' },
  { c: 'gavettone', chi: 1, r: ['UN GAVETTONE', 'A {N}'], d: '💦 Gavettone in faccia a *{n}*, col video' },
  { c: 'cuscinata', chi: 1, r: ['CUSCINATA', 'A {N}'], d: '🛏️ Cuscinata a *{n}*, col video' },
  { c: 'frulla', chi: 1, r: ['METTI {N}', 'NEL FRULLATORE'], d: '🌀 Metti *{n}* nel frullatore' },
  { c: 'fakehack', chi: 1, r: ['HACKERA', '{N}'], d: '💻 Hackera *{n}*. Per finta, ma ci casca' },
  { c: 'duello', chi: 1, dopo: ' 100', r: ['SFIDA {N}', 'A DUELLO'], d: '⚔️ Duello con *{n}* per 100 💎', se: (u, v) => u.soldi >= 100 && v.soldi >= 100 },
  { c: 'rap', chi: 1, r: ['ASFALTA {N}', 'A RIME'], d: '🎤 Sfida a rime contro *{n}*: vota il gruppo' },
  { c: 'multa', chi: 1, r: ['FAI LA MULTA', 'A {N}'], d: '🚓 Fai la multa a *{n}*' },
  { c: 'carcere', chi: 1, r: ['SBATTI {N}', 'IN GALERA'], d: '🚔 Sbatti *{n}* dietro le sbarre' },
  { c: 'pagella', chi: 1, r: ['CHE VOTO PRENDE', '{N}?'], d: '📝 La pagella di oggi di *{n}*' },
  { c: 'interrogatorio', chi: 1, r: ['CINQUE MINUTI', 'SOTTO TORCHIO'], d: '🪑 Interrogatorio a *{n}*, se accetta' },
  { c: 'identita', chi: 1, r: ['CHI È DAVVERO', '{N}?'], d: '🪪 La carta d’identità di *{n}*, tutta inventata' },
  { c: 'missile', chi: 1, r: ['LANCIA UN MISSILE', 'A {N}'], d: '🚀 Lancia un missile a *{n}*: come va a finire?' },
  { c: 'lavatrice', chi: 1, r: ['{N}', 'IN LAVATRICE'], d: '🫧 Metti *{n}* in lavatrice a 60 gradi' },
  { c: 'ufo', chi: 1, r: ['GLI ALIENI', 'VOGLIONO {N}'], d: '🛸 Fai rapire *{n}* dagli alieni' },
  { c: 'catapulta', chi: 1, r: ['LANCIA {N}', 'LONTANISSIMO'], d: '🪵 Metti *{n}* sulla catapulta: quanti metri fa?' },
  { c: 'granpremio', r: ['CORRETE VOI', 'NEL VIDEO'], d: '🏁 Gran Premio in video, al volante ci siete voi' },
  { c: 'autoscontri', r: ['CHI FINISCE', 'NELLA LAVA?'], d: '🌋 Autoscontri sul vulcano, con le vostre facce' },
  { c: 'squalo', r: ['CHI SI MANGIA', 'LO SQUALO?'], d: '🦈 Tutti in acqua: lo squalo ne lascia uno' },
  { c: 'razzo', r: ['SALTA GIÙ', 'PRIMA CHE SCOPPI'], d: '🚀 Il razzo sale. Quando salti?' },
  { c: 'cascata', r: ['VI BUTTO GIÙ', 'DALLA CASCATA'], d: '🎱 Le vostre facce rimbalzano tra i chiodi' },
  { c: 'talpa', r: ['UNO DI VOI', 'È IL TRADITORE'], d: '🕵️ Rapina in banca: uno di voi è la talpa e non lo sa' },
  { c: 'tamburo', r: ['CHI PERDE', 'STA ZITTO'], d: '🥁 Il tamburo: chi perde resta muto due minuti' },
  { c: 'bomba', r: ['PASSA LA BOMBA', 'O SALTI TU'], d: '💣 Passa la bomba prima che scoppi' },
  { c: 'chilhadetto', r: ['CHI HA SCRITTO', '’STA COSA?'], d: '🤨 Una frase vera del gruppo: chi l’ha scritta?' },
  { c: 'tombola', r: ['TOMBOLA', 'STASERA SI VINCE'], d: '🎟️ Tombola: la cartella te la do io' },
  { c: 'blackjack', r: ['SBANCATE', 'IL BANCO'], d: '🂡 Blackjack tutti insieme contro di me' },
  { c: 'ruotamatta', r: ['PUNTA TUTTO', 'SULLA RUOTA'], d: '🎡 La ruota matta: fino a ×40' },
  { c: 'palio', r: ['CORRONO', 'I CIUCCI'], d: '🫏 Il palio dei ciucci: su chi punti?' },
  { c: 'arena', r: ['NE RESTA', 'UNO SOLO'], d: '🌪️ L’arena: la mappa si stringe' },
  { c: 'nascondino', r: ['LUI VI CERCA', 'NASCONDETEVI'], d: '🔪 Lui vi cerca. Dove ti nascondi?', notte: 1 },
  { c: 'villa', r: ['DA QUI NON SI', 'ESCE VIVI'], d: '🕯️ La villa: ogni scelta può essere l’ultima', notte: 1 },
  { c: 'spirito', dopo: ' chi di noi avrà più fortuna?', r: ['LO SPIRITO', 'STA RISPONDENDO'], d: '👻 Fate una domanda allo spirito', notte: 1 },
  { c: 'ombra', r: ['QUALCUNO', 'VI SEGUE'], d: '🌑 L’Ombra sta arrivando nel gruppo', notte: 1 },
  { c: 'delitto', r: ['C’È UN MORTO', 'CHI È STATO?'], d: '🔍 Un delitto, quattro sospettati, un colpevole' },
  { c: 'fuga', r: ['CHIUSI DENTRO', 'USCITE SE POTETE'], d: '🔐 Tre serrature, tutti insieme' },
  { c: 'esplora', r: ['C’È UNA BESTIA', 'NEL GRUPPO'], d: '🐺 Esci a cercare le bestie della Calabria' },
  { c: 'votagioco', r: ['DECIDETE VOI', 'IL GIOCO'], d: '🗳️ Quattro giochi: parte il più votato' },
  { c: 'colpo', r: ['STASERA', 'SI FA IL COLPO'], d: '🥷 Colpo in banca di gruppo: più siete, meglio è' },
  { c: 'luminoso', io: 1, r: ['IL TUO NOME', 'AL NEON'], d: '💡 Il tuo nome si accende al neon, in video' },
  { c: 'idea', io: 1, r: ['IL PROSSIMO COMANDO', 'LO DECIDI TU'], d: '💡 Cosa aggiungeresti al bot? Se la facciamo, il nome è tuo' },
  { c: 'parallelo', io: 1, r: ['TU, MA IN UN', 'ALTRO UNIVERSO'], d: '🛸 Il passaporto del tuo gemello di un altro universo' },
  { c: 'ruota', io: 1, r: ['UN GIRO GRATIS', 'SOLO OGGI'], d: '🎡 Il tuo giro gratis alla ruota: ti aspetta', se: (u, v, g) => u.ruota !== g },
  { c: 'paghetta', io: 1, r: ['CI SONO SOLDI', 'PER TE'], d: '💵 La paghetta di oggi non l’hai ancora presa', se: (u, v, g) => u.pag?.g !== g },
  { c: 'indole', io: 1, r: ['SO CHE TIPO', 'SEI'], d: '👁️ Cosa ho notato di te in questa chat' },
]
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], MESI = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ')
export default bot => {
  const P = () => bot.cfg.prefisso, aperti = new Map(), visti = new Map(); let tinta = 0
  /* il nome da stampare: la prima parola fatta di lettere, corta */
  const breve = i => { const n = String(bot.nome(i)).normalize('NFKC').replace(/[^\p{L}\s']/gu, ' ').trim().split(/\s+/).find(x => x.length > 1) || ''; return /^\p{Script=Latin}+$/u.test(n.replace(/'/g, '')) && n.length <= 12 ? n : '' }
  const persone = m => bot.membri(m.chat).filter(i => i !== m.chi && !bot.isIo(i) && !bot.db.leggi('utente', i)?.noTag && breve(i) && Date.now() - (bot.membro(m.chat, i)?.ultimo || 0) < 10 * 864e5), foto = i => Promise.race([bot.foto(i).catch(() => null), new Promise(r => setTimeout(r, bot.attesaFoto ?? 2500, null))])
  const scegliAtti = m => {
    const l = bot.oraLocale(), notte = l.h >= 21 || l.h < 5, gente = mescola(m.gruppo ? persone(m) : []), gia = new Set(visti.get(m.chat) || []), v = [], usati = new Set(), ok = x => { const c = bot.alias.get(x.c); return c && !c.admin && !bot.spentoOra?.(c) && !(m.c?.bloccati || []).includes(c.nome) && (m.gruppo || !c.gruppo && x.io) && (!x.notte || notte) }
    const prova = x => { if (!ok(x) || v.some(y => y.x === x)) return false; if (!x.chi) { if (x.se && !x.se(m.u, null, l.giorno)) return false; v.push({ x }); return true } const i = gente.find(i => !usati.has(i) && (!x.se || x.se(m.u, bot.utente(i), l.giorno))); if (!i) return false; usati.add(i); v.push({ x, i }); return true }
    /* una con una persona, una di gruppo, una a sorpresa: mai tre uguali, e prima quelle non ancora viste qui */
    for (const f of [x => x.chi, x => !x.chi && !x.io, () => true]) { const s = mescola(S.filter(f)); for (const x of [...s.filter(x => !gia.has(x.c)), ...s]) if (prova(x)) break }
    if (v.length < 3) for (const x of mescola([...S])) { if (v.length >= 3) break; prova(x) } visti.set(m.chat, [...gia, ...v.map(y => y.x.c)].slice(-24)); return v
  }
  const scritta = (t, y) => t.replace('{N}', () => breve(y.i).toLocaleUpperCase('it')).replace('{n}', () => breve(y.i)).replace('{banca}', () => num(bot.utente(y.i).banca)).replace('{tasca}', () => num(bot.utente(y.i).soldi))
  bot.viaManifesto = c => aperti.delete(c)
  bot.manifesto = async m => {
    const v = scegliAtti(m), l = bot.oraLocale(), g = new Date(l.giorno + 'T12:00:00Z'), partita = m.gruppo && bot.partite.get(m.chat); if (v.length < 3) return bot.menuTesto(m)
    const righe = v.map((y, k) => `*${k + 1}* ${scritta(y.x.d, y)}`).join('\n'), t = `*${breve(m.chi) || m.nome}, che fai?*\n\n${righe}\n*0* Altre tre\n${partita ? `\n🔴 Adesso si gioca a *${partita.nome || 'qualcosa'}*: scrivi *io* per entrare.\n` : ''}\nTutto quello che so fare: *${P()}menu tutto*\nCerchi una cosa? Chiedimela: *bot voglio…*`
    /* in primo piano chi ha la foto; se la sfida non è su una persona, ci va una faccia del gruppo */
    const altri = mescola(m.gruppo ? persone(m) : []), chi = v.map((y, k) => y.i || (y.x.io ? m.chi : altri.find(i => !v.some(z => z.i === i) && k >= 0) || m.chi)); for (let k = 1; k < 3; k++) if (!v[k].i && !v[k].x.io && chi.indexOf(chi[k]) < k) chi[k] = altri.find(i => !chi.includes(i)) || m.chi
    const img = bot.carta && await Promise.all(chi.map(async i => ({ id: i, nome: breve(i) || bot.nome(i), foto: await foto(i) }))).then(q => bot.carta.sagra({ quando: `${GIORNI[g.getUTCDay()]} ${g.getUTCDate()} ${MESI[g.getUTCMonth()]}, ore ${l.h}`.toLocaleUpperCase('it'), tinta: tinta++, atti: v.map((y, k) => ({ righe: y.x.r.map(z => scritta(z, y)), volto: q[k] })) })).catch(e => { bot.log('errore', 'manifesto: ' + e.message); return null })
    bot.menuVisto = t; const r = await m.rispondi(img ? { image: img, caption: t, riserva: t } : t); if (aperti.size > 500) aperti.clear(); aperti.set(m.chat, { v, t: Date.now(), chi: m.chi, id: r?.key?.id }); return r
  }
  bot.ogniMessaggio(async m => {
    const a = aperti.get(m.chat), t = m.testo?.trim(); if (!a || !/^[0-3]$/.test(t || '') || m.raw.key.fromMe || Date.now() - a.t > 18e4 || m.gruppo && bot.partite.has(m.chat)) return
    /* risponde chi ha aperto il menu, oppure chiunque risponda proprio a quel messaggio */
    if (m.chi !== a.chi && !(a.id && m.cit?.raw?.key?.id === a.id)) return; if (t === '0') { await bot.manifesto(m); return false } const y = a.v[t - 1]; if (!y || y.i === m.chi) return; aperti.delete(m.chat); m.cit = null; m.citati = y.i ? [y.i] : []; m.testo = `${P()}${y.x.c}${y.i ? ' @' + y.i.split('@')[0] : ''}${y.x.dopo || ''}`; bot.log('menu', m.testo)
  }, true)
}
