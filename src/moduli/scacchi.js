// Scacchi: si gioca scrivendo solo la casella. Contro qualcuno o contro il bot; la partita resta salvata anche se il bot si riavvia
import { stop } from '../core.js'
import { tag, pulisci, scegli, num } from '../util.js'
import { migliore, nuova, mosse, muovi, scacco, nomeCasella, leggiMossa, PEZZI, ARTICOLO } from '../scacchi.js'
const BOT = 'bot', SIM = { R: '♔', D: '♕', T: '♖', A: '♗', C: '♘', P: '♙', r: '♚', d: '♛', t: '♜', a: '♝', c: '♞', p: '♟' }
/* quanto ci pensa, quante volte su cento muove a caso, quanto vale batterlo */
const LIVELLI = { facile: [60, 40, 150], medio: [160, 12, 400], difficile: [900, 0, 1000] }
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', G = { cat: 'giochi', gruppo: 1 }, N = i => i === BOT ? bot.cfg.nome : bot.nome(i), chi = i => i === BOT ? `*${bot.cfg.nome}*` : tag(i), persone = l => l.filter(i => i !== BOT), turno = g => g.g[g.s.w ? 0 : 1], solo = g => g.g.includes(BOT), viva = g => { if (!g || Date.now() - g.t >= 2 * 864e5) return false; /* WhatsApp può cambiare il codice con cui chiama una persona a partita iniziata: è sempre lei */ const n = g.g.map(i => i === BOT ? i : bot.id(i)); if (n.some((i, k) => i !== g.g[k])) g.g = n; return true },
    presi = new WeakMap(), occupati = { has: c => Date.now() - (presi.get(c) || 0) < 8000, add: c => presi.set(c, Date.now()), delete: c => presi.delete(c) }
  const COME = '*Come si muove*\n▸ Scrivi la casella del pezzo, per esempio *e2*: ti mostro dove può andare\n▸ Poi scrivi il *numero*\n\nSe sai già dove andare: *e4*, *e2 e4*, *cavallo f3*, *arrocco*.\nAnche *mosse*, *mangio*, *mi arrendo*.'
  const mostra = async (m, g, t, { mete = [], scelto = -1, accesi = [], men } = {}) => {
    /* contro il bot si guarda sempre dalla parte di chi gioca */
    const gira = solo(g) ? g.g[0] === BOT : !g.s.w, l = men || persone([turno(g)]), img = await bot.carta?.scacchi(g.s.b, g.ult, gira, { nomi: g.g.map(N), scacco: scacco(g.s) ? g.s.b.indexOf(g.s.w ? 'R' : 'r') : -1, mete, scelto, accesi }).catch(e => { bot.log('errore', 'scacchiera: ' + e.message); return null })
    const r = [...Array(8).keys()], scritta = `${t}\n\n${(gira ? r.reverse() : r).map(y => 8 - y + ' ' + (gira ? [...g.s.b.slice(y * 8, y * 8 + 8)].reverse() : [...g.s.b.slice(y * 8, y * 8 + 8)]).map(p => SIM[p] || '·').join(' ')).join('\n')}\n   ${gira ? 'h g f e d c b a' : 'a b c d e f g h'}`
    return m.scrivi(img ? { image: img, caption: t, mentions: l.map(i => bot.jidMenzione(m.chat, i)), riserva: scritta, svelta: 20000 } : scritta, { menziona: l })
  }
  /* un tavolo grande per chi gioca con un'altra persona, e un tavolino a testa per chi sfida il bot: così nessuno aspetta */
  const soli = c => Object.values(c.scacchiSoli || {}), togli = (m, g) => { if (m.c.scacchi === g) delete m.c.scacchi; for (const [k, x] of Object.entries(m.c.scacchiSoli || {})) if (x === g || !viva(x)) delete m.c.scacchiSoli[k]; if (m.c.scacchiSoli && !soli(m.c).length) delete m.c.scacchiSoli; bot.db.tocca('chat', m.chat) }
  const mia = m => [m.c.scacchi, ...soli(m.c)].find(g => viva(g) && g.g.includes(m.chi)) || null, grande = m => viva(m.c.scacchi) ? m.c.scacchi : null, tavolino = (m, g) => { (m.c.scacchiSoli ??= {})[g.g.find(i => i !== BOT)] = g; bot.db.tocca('chat', m.chat) }
  bot.miaScacchi = mia
  /* la mossa migliore, solo in privato al proprietario */
  const consiglia = (c, g) => { const s = g.s, C = bot.db.leggi('chat', c); if (C?.scacchi !== g && !g.g.some(i => bot.isOwner(i))) return; bot.drittaTurno?.(c, 'Scacchi', turno(g), g.g, () => { const D = bot.db.leggi('chat', c); if (!D || D.scacchi !== g && !soli(D).includes(g) || g.s !== s) return ''; const x = migliore(s, bot.tempoScacchi ?? 700); return x && `scrivi *${nomeCasella(x.da)}${nomeCasella(x.a)}* (${PEZZI[s.b[x.da].toLowerCase()]})${x.matto ? '\n🏆 È scacco matto!' : x.scacco ? '\n⚠️ È scacco.' : x.mangia ? '\n💥 Mangi un pezzo.' : ''}` }) }
  bot.drittaScacchi = () => { for (const [c, x] of bot.db.tutti('chat')) for (const g of [x.scacchi, ...soli(x)]) if (viva(g)) consiglia(c, g) }

  /* sposta il pezzo e lo racconta */
  const sposta = (g, [da, a]) => { const p = g.s.b[da], t = p.toLowerCase(), preso = g.s.b[a] !== '.' ? g.s.b[a].toLowerCase() : t === 'p' && a === g.s.ep ? 'p' : '', arr = t === 'r' && Math.abs(a - da) === 2; g.s = muovi(g.s, da, a); g.ult = [da, a]; g.t = Date.now(); g.n = (g.n || 0) + 1; g.quiete = preso || t === 'p' ? 0 : (g.quiete || 0) + 1; delete g.sel; return `${SIM[p]} ${arr ? '*arrocco*' : `${PEZZI[t]} *${nomeCasella(da)} → ${nomeCasella(a)}*`}${preso ? ` 💥 mangia ${ARTICOLO[preso]}${PEZZI[preso]}` : ''}${t === 'p' && (a < 8 || a > 55) ? ' 👑 diventa donna' : ''}` }
  const finita = async (m, g, r) => {
    const l = mosse(g.s).length, sc = scacco(g.s), patta = !l && !sc ? 'Stallo: chi deve muovere non può' : !/[^rR.]/.test(g.s.b) ? 'Restano solo i re' : (g.quiete || 0) >= 100 ? 'Cinquanta mosse a testa senza mangiare niente' : ''; if (l && !patta) return false
    togli(m, g); if (patta) { await mostra(m, g, `${r}\n\n🤝 *Patta.* ${patta}.`, { men: persone(g.g) }); return true }
    const v = g.g[g.s.w ? 1 : 0], pr = solo(g) ? LIVELLI[g.liv][2] : 1000; if (v !== BOT) { bot.utente(v).soldi += pr; bot.utente(v).xp += 30; bot.db.tocca('utente', v) }
    await mostra(m, g, `${r}\n\n🏆 *SCACCO MATTO!* ${v === BOT ? 'Vinco io 😎' : `Vince ${chi(v)}: *+${num(pr)}* ${d}`}\nRivincita: *${P()}scacchi${solo(g) ? ' ' + g.liv : ''}*`, { men: persone([v]) }); if (!solo(g)) await bot.penitenzaFine?.({ chat: m.chat, id: 'scacchi', vera: true, vinti: new Set([v]), parte: new Set(g.g), gemme: () => 0 }); if (v !== BOT) await bot.emetti('vittoria', { ...m, chi: v, u: bot.utente(v) }); return true
  }
  const gioca = async (m, g, x) => {
    void m.reagisci('♟️');     if (solo(g)) g.prima = { s: g.s, ult: g.ult, quiete: g.quiete, n: g.n }; let r = `*${m.nome}*: ${sposta(g, x)}`; if (await finita(m, g, r)) return
    if (turno(g) === BOT) { const [ms, caso, ] = LIVELLI[g.liv], y = Math.random() * 100 < caso ? scegli(mosse(g.s)) : (z => [z.da, z.a])(migliore(g.s, bot.tempoScacchi ?? ms)); r += `\n*${bot.cfg.nome}*: ${sposta(g, y)}`; if (await finita(m, g, r)) return }
    bot.db.tocca('chat', m.chat); consiglia(m.chat, g); return mostra(m, g, `${r}${scacco(g.s) ? '\n⚠️ *Scacco!*' : ''}\n\n👉 Tocca a ${chi(turno(g))}`)
  }
  /* più mosse possibili: numeri sulla scacchiera e la stessa lista scritta */
  const chiedi = (m, g, l, testa, pezzo = -1) => {
    const uno = new Set(l.map(x => x[0])).size === 1; g.sel = { l, t: Date.now() }; bot.db.tocca('chat', m.chat); const viste = new Set(), mete = l.map(([, a], k) => ({ a, n: k + 1, mangia: g.s.b[a] !== '.' || a === g.s.ep })).filter(x => !viste.has(x.a) && viste.add(x.a))
    return mostra(m, g, `${testa}\n\nScrivi il numero:\n${l.map(([da, a], k) => `*${k + 1}* · ${uno ? '' : `${PEZZI[g.s.b[da].toLowerCase()]} ${nomeCasella(da)} → `}${nomeCasella(a)}${g.s.b[a] !== '.' ? ` 💥 ${PEZZI[g.s.b[a].toLowerCase()]}` : ''}`).join('\n')}${uno ? '\n\n_Vuoi un altro pezzo? Scrivi la sua casella._' : ''}`, { mete: uno || viste.size === l.length ? mete : [], scelto: pezzo >= 0 ? pezzo : uno ? l[0][0] : -1 })
  }
  const maiuscola = t => t[0].toUpperCase() + t.slice(1)
  const prova = async (m, g, r) => {
    if (r.mossa) return gioca(m, g, r.mossa); if (r.muovibili) return mostra(m, g, `♟️ Puoi muovere i pezzi accesi. Scrivi la casella di uno, per esempio *${nomeCasella(r.muovibili[0])}*.`, { accesi: r.muovibili })
    if (r.scelte) { const q = r.pezzo ?? -1, t = r.no ? `🚫 ${maiuscola(r.no)}.` : q >= 0 ? `${SIM[g.s.b[q]]} ${maiuscola(PEZZI[g.s.b[q].toLowerCase()])} in *${nomeCasella(q)}*: ecco dove può andare.` : '🤔 Ci sono più mosse così.'; return chiedi(m, g, r.scelte, t, q) }
    if (scacco(g.s) && r.tutte.length <= 14) return chiedi(m, g, r.tutte, '♚ Sei *sotto scacco*: così il re non si salva. Puoi fare solo queste.'); return m.rispondi(`🚫 ${maiuscola(r.no)}.\nScrivi *mosse* e ti accendo i pezzi che puoi muovere.`)
  }
  /* legge: la mossa detta a parole. Vero se era roba sua */
  const leggi = async (m, g, t, forte) => {
    if (occupati.has(g)) return false; occupati.add(g); try {
      if (/^\d{1,2}$/.test(t)) { if (!g.sel || Date.now() - g.sel.t > 9e5 || !forte && bot.partite.has(m.chat)) return false; const x = g.sel.l[t - 1]; if (!x) { await m.reagisci('🚫'); return true } await gioca(m, g, x); return true }
      const r = leggiMossa(g.s, t); if (!r) return false; await prova(m, g, r); return true
    } finally { occupati.delete(g) }
  }
  /* se si è spento mentre toccava a lui, la fa adesso */
  const riprendi = async (m, g) => { if (turno(g) !== BOT || occupati.has(g)) return false; occupati.add(g); try { const x = migliore(g.s, bot.tempoScacchi ?? LIVELLI[g.liv][0]), r = `*${bot.cfg.nome}*: ${sposta(g, [x.da, x.a])}`; if (!await finita(m, g, r)) { bot.db.tocca('chat', m.chat); consiglia(m.chat, g); await mostra(m, g, `${r}\n\n👉 Tocca a ${chi(turno(g))}`) } return true } finally { occupati.delete(g) } }
  /* non è il suo turno: gli dice di chi è, di che colore è e da quanto si aspetta */
  const detti = new Map(), aspetta = m => { const g = mia(m) || m.c.scacchi, i = turno(g), k = m.chat + m.chi; if (detti.get(k) === g.t) return m.reagisci('⏳'); detti.set(k, g.t); if (detti.size > 300) detti.delete(detti.keys().next().value); if (g.ult && !solo(g) && m.testo.toLowerCase().replace(/[^a-h1-8]/g, '').endsWith(nomeCasella(g.ult[0]) + nomeCasella(g.ult[1]))) return mostra(m, g, `👍 *${nomeCasella(g.ult[0])} → ${nomeCasella(g.ult[1])}* l’hai già fatta.\n👉 Tocca a ${chi(i)}`); const min = Math.floor((Date.now() - g.t) / 6e4); return m.rispondi(`⏳ Adesso tocca a ${chi(i)}, che ha i pezzi ${g.s.w ? '*bianchi* ⚪' : '*neri* ⚫'}${min > 1 ? ` (si aspetta da ${min < 120 ? `${min} minuti` : `${Math.floor(min / 60)} ore`})` : ''}.\nTu hai i ${g.s.w ? 'neri ⚫' : 'bianchi ⚪'}.\n\nPer rivedere la scacchiera: *${P()}scacchi*. Se non risponde più: *${P()}arrendi*, poi *${P()}scacchi @persona*.`, { menziona: persone([i]) }) }
  const resa = async m => { const g = mia(m) || m.vip && m.c.scacchi; if (!g) stop('Non stai giocando.'); togli(m, g); const dentro = g.g.includes(m.chi), v = g.g.find(i => i !== m.chi), pr = dentro && !solo(g) && g.n > 5; if (pr) bot.utente(v).soldi += 400; return m.scrivi(`🏳️ Partita finita.${dentro ? ` ${v === BOT ? 'Vinco io 😎' : `Vince ${chi(v)}`}${pr ? ` · +400 ${d}` : ''}` : ''}`, { menziona: dentro ? persone([v]) : [] }) }

  bot.cmd(['scacchi', 'chess'], { ...G, desc: 'Scacchi contro qualcuno o contro di me: si muove scrivendo la casella', uso: '@persona' }, async m => {
    const av = m.persona(false), liv = Object.keys(LIVELLI).find(x => pulisci(m.resto).split(' ').includes(x)), io = !av || bot.isIo(av); let g = mia(m)
    if (av && av === m.chi) stop('Non puoi giocare contro di te.')
    if (g && !av && !liv && await riprendi(m, g)) return
    if (g && !(solo(g) && (av || liv)) && !(av && Date.now() - g.t > 6e5)) { consiglia(m.chat, g); return mostra(m, g, `♟️ C’è una partita in corso.\n👉 Tocca a ${chi(turno(g))}\n\n${COME}`) }
    /* al tavolo grande ci stanno due persone alla volta; contro il bot invece si gioca sempre */
    { const c = grande(m); if (c && c !== g && !io && !solo(c) && Date.now() - c.t <= 6e5) return mostra(m, c, `♟️ Stanno già giocando *${N(c.g[0])}* e *${N(c.g[1])}*.\n\nIntanto puoi sfidare me: *${P()}scacchi*`, { men: [] }) }
    if (g) togli(m, g); const c = grande(m); g = { s: nuova(), g: [m.chi, io ? BOT : av], t: Date.now(), ...(io ? { liv: liv || 'medio' } : {}) }
    if (c && io) tavolino(m, g); else { if (c && solo(c)) tavolino(m, c); m.c.scacchi = g } bot.db.tocca('chat', m.chat); consiglia(m.chat, g)
    return mostra(m, g, `♟️ *SCACCHI*\n⚪ ${m.tag}\n⚫ ${chi(g.g[1])}${io ? ` (${g.liv})` : ''}\n\n👉 Inizia il bianco.\n\n${COME}${io ? `\n*annulla* · torni indietro di una mossa\n\nLivelli: *${P()}scacchi facile*, *medio*, *difficile*\nContro un amico: *${P()}scacchi @persona*` : ''}`, { men: persone(g.g) })
  })
  bot.cmd(['mossa'], { ...G, desc: 'Muovi a scacchi (basta anche solo la casella, senza comando)', uso: 'e4' }, async m => {
    const g = mia(m) || m.c.scacchi; if (!viva(g)) stop(`Nessuna partita. Inizia con *${P()}scacchi*`); if (await riprendi(m, g)) return; if (m.chi !== turno(g)) { if (!g.g.includes(m.chi)) stop(`Questa partita è tra ${g.g.map(N).join(' e ')}: non giochi tu.\nPer giocare contro di me: *${P()}scacchi*`); return aspetta(m) }
    if (!await leggi(m, g, pulisci(m.resto).trim(), true)) stop(COME)
  })
  bot.cmd(['arrendi'], { ...G, desc: 'Ti arrendi a scacchi' }, resa)
  /* durante la partita basta scrivere la casella: legge solo chi gioca, e solo quello che è davvero una mossa */
  /* scrive una mossa chi non è nella partita: mai in silenzio. Il proprietario, che può aver iniziato con un altro numero, può prendere il posto */
  const visti = new Map(), offerte = new Map(), fuori = async (m, g, t) => {
    const o = offerte.get(m.chat); if (m.owner && t === 'subentro' && o?.chi === m.chi && Date.now() - o.t < 6e5) { offerte.delete(m.chat); const era = turno(g); if (era === BOT || g.g.includes(m.chi)) return; g.g[g.s.w ? 0 : 1] = m.chi; g.t = Date.now(); delete g.sel; bot.db.tocca('chat', m.chat); await m.rispondi(`♟️ *${m.nome}* continua al posto di *${N(era)}*.`); if (await leggi(m, g, o.mossa, true)) return false; consiglia(m.chat, g); await mostra(m, g, `👉 Tocca a ${chi(turno(g))}`); return false }
    if (!(bot.partite.has(m.chat) ? /^[a-h][1-8]\s*-?\s*[a-h][1-8]$/ : /^[a-h][1-8]\s*-?\s*(?:[a-h][1-8])?$/).test(t)) return; const k = m.chat + m.chi; if (visti.get(k) > Date.now() - 12e4 && !m.owner) return; visti.set(k, Date.now()); if (visti.size > 300) visti.clear(); if (m.owner && turno(g) !== BOT) offerte.set(m.chat, { chi: m.chi, mossa: t, t: Date.now() })
    await m.rispondi(`♟️ Questa partita è tra *${N(g.g[0])}* e *${N(g.g[1])}*: da questo numero non giochi.${m.owner && turno(g) !== BOT ? `\n\nSei sempre tu, con un altro numero? Scrivi *subentro* e continui al posto di *${N(turno(g))}*: faccio subito la mossa *${t}*.` : `\n\nPer giocare subito contro di me scrivi *${P()}scacchi*: hai la tua scacchiera, senza disturbare loro.`}`); return false
  }
  const fatti = new Set(), doppio = m => { const k = m.raw.key.id; if (!k) return false; if (fatti.has(k)) return true; fatti.add(k); if (fatti.size > 500) fatti.delete(fatti.values().next().value); return false }
  bot.ogniMessaggio(async m => {
    if (!m.gruppo || !m.testo || m.testo.length > 30 || m.testo.startsWith(P()) || m.tipo) return; if (!m.c.scacchi && !m.c.scacchiSoli || m.c.on.modoadmin && !m.vip) return; const g = mia(m), t = pulisci(m.testo).trim(); if (!g) { const c = grande(m); return c ? fuori(m, c, t) : undefined } if (doppio(m)) return false
    if (/^(?:mi arrendo|arrendo|resa)$/.test(t) && !bot.partite.has(m.chat)) { await resa(m); return false }
    if (t === 'annulla' && solo(g) && !bot.partite.has(m.chat)) { if (!g.prima) await m.rispondi('Non c’è niente da annullare.'); else { Object.assign(g, g.prima, { t: Date.now() }); delete g.prima; delete g.sel; bot.db.tocca('chat', m.chat); consiglia(m.chat, g); await mostra(m, g, `↩️ Mossa annullata.\n👉 Tocca a ${chi(turno(g))}`) } return false }
    if (m.chi !== turno(g)) { if (/^[a-h][1-8]\s*-?\s*(?:[a-h][1-8])?$/.test(t)) { if (!await riprendi(m, g)) await aspetta(m); return false } return }
    /* con un altro gioco aperto valgono solo le mosse scritte per intero */
    if (bot.partite.has(m.chat) && !/^[a-h][1-8]\s*-?\s*[a-h][1-8]$/.test(t)) { if (/^[a-h][1-8]$/.test(t) && !['dama', 'othello', 'navale'].includes(bot.partitaInCorso?.(m.chat)?.g?.nome)) { await m.rispondi(`♟️ C’è un altro gioco aperto, quindi scrivi la mossa *intera*: da dove a dove, per esempio *e2 e4*.`); return false } return } if (await leggi(m, g, t)) return false
  }, true)
}
