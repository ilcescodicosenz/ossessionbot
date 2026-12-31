// Le classifiche dei gruppi: ogni settimana tutti i gruppi del bot si sfidano su quanta gente partecipa. Idea di Carola.
import { stop } from '../core.js'
import { num, pulisci, taglia } from '../util.js'
const IDEA = '_💡 Idea di Carola_', MED = ['🥇', '🥈', '🥉'], COL = ['#ffd05c', '#5fe3a1', '#35e0f2', '#ff6fa5', '#a58bff', '#ff7a59', '#4da3ff', '#dfe9ee']
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', SETT = c => bot.db.doc('gruppisett', c, { s: '', vinte: 0, giochi: 0 })
  const sett = () => { const t = Date.parse(bot.oraLocale().giorno + 'T12:00:00Z'); return new Date(t - (new Date(t).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10) }
  const mio = c => { const D = SETT(c), s = sett(); if (D.s !== s) Object.assign(D, { s, vinte: 0, giochi: 0 }); return D }
  const vale = c => bot.gruppi.has(c) && !bot.bacheca(c) && !bot.chat(c).spento && !bot.chat(c).fuoriGara
  bot.su('comando', (m, c) => { if (m.gruppo && !m.raw.key.fromMe && ['giochi', 'serate', 'unici'].includes(c.cat)) { mio(m.chat).giochi++; bot.db.tocca('gruppisett', m.chat) } })
  bot.su('vittoria', m => { if (m.gruppo && !bot.isIo(m.chi)) { mio(m.chat).vinte++; bot.db.tocca('gruppisett', m.chat) } })
  /* contano le persone: di ognuno valgono al massimo 150 messaggi a settimana, così uno solo che scrive a raffica non fa vincere il gruppo */
  const conti = (c, quale = s => s === sett()) => { let messaggi = 0, persone = 0, utili = 0, sempre = 0; for (const i of bot.membri(c)) { if (bot.isIo(i)) continue; const x = bot.db.leggi('membro', c + '|' + i); if (!x) continue; sempre += x.msg || 0; const n = x.sw && quale(x.sw.s) ? x.sw.n : 0; if (n) { messaggi += n; utili += Math.min(150, n) } if (n >= 3) persone++ } const D = mio(c); return { messaggi, persone, sempre, vinte: D.vinte, giochi: D.giochi, punti: utili + persone * 20 + D.vinte * 5 } }
  const TIPI = { punti: ['LA SFIDA DEI GRUPPI', 'punti', 'Messaggi, persone e vittorie della settimana'], messaggi: ['CHI SCRIVE DI PIÙ', 'messaggi', 'I messaggi di questa settimana'], persone: ['DOVE C’È PIÙ GENTE SVEGLIA', 'persone attive', 'Chi ha scritto almeno tre volte questa settimana'], vinte: ['DOVE SI VINCE DI PIÙ', 'giochi vinti', 'Le vittorie di questa settimana'], sempre: ['DA SEMPRE', 'messaggi', 'Tutti i messaggi da quando c’è il bot'] }
  const PAROLE = { messaggi: 'messaggi', messaggio: 'messaggi', chat: 'messaggi', persone: 'persone', gente: 'persone', attivi: 'persone', giochi: 'vinte', gioco: 'vinte', vittorie: 'vinte', vinte: 'vinte', sempre: 'sempre', totale: 'sempre', settimana: 'punti', punti: 'punti' }
  const vero = c => taglia((bot.gruppi.get(c)?.subject || 'Gruppo').normalize('NFKC').replace(/[*_~`@]/g, '').split(/\s*[|•·]\s*/)[0].trim(), 24) || 'Gruppo'
  /** il nome di un gruppo lo vedono gli altri solo se un suo admin ha detto di sì */
  const nome = (c, m) => m && (c === m.chat || m.owner && !m.gruppo) || bot.chat(c).mostraNome ? vero(c) : `Un gruppo ${bot.luogo?.(c)?.italia ? 'd’Italia' : `di ${bot.luogo?.(c)?.citta || 'Cosenza'}`}`
  const fila = k => [...bot.gruppi.keys()].filter(vale).map(c => ({ c, n: conti(c)[k] })).filter(x => x.n > 0).sort((a, b) => b.n - a.n)
  /* ogni ora si segna la situazione: quando cambia la settimana si sa chi ha vinto, anche se il telefono era spento */
  let prossimo = 0
  const segna = bot.segnaGruppi = async () => {
    const S = bot.db.doc('sistema', 'sfidagruppi', { s: '', l: [], albo: [] }), s = sett()
    if (S.s && S.s !== s) { const [a, b] = S.l; if (a && b && a.n > b.n) { S.albo = [{ s: S.s, c: a.c, n: a.n }, ...S.albo].slice(0, 20); if (bot.gruppi.has(a.c)) for (const i of bot.membri(a.c)) { const x = bot.db.leggi('membro', a.c + '|' + i); if (!bot.isIo(i) && x?.sw && (x.sw.s === S.s || x.sw.s === s)) { bot.utente(i).soldi += 300; bot.db.tocca('utente', i) } } } S.l = [] }
    S.s = s; S.l = fila('punti').slice(0, 30); bot.db.tocca('sistema', 'sfidagruppi')
  }
  bot.ogniMinuto(() => { if (Date.now() < prossimo) return; prossimo = Date.now() + 36e5; return segna() })

  bot.comandi.delete('topgruppi'); for (const [k, v] of [...bot.alias]) if (v.nome === 'topgruppi') bot.alias.delete(k)
  bot.cmd(['topgruppi', 'classifichegruppi', 'classifichedeigruppi', 'topgroup', 'sfidadeigruppi'], { cat: 'classifiche', pausa: 6, desc: 'I gruppi del bot in gara ogni settimana: punti, messaggi, persone, giochi', uso: 'messaggi' }, async m => {
    const a = pulisci(m.arg[0] || '')
    if (/^(mostra|nascondi|fuori|dentro)$/.test(a)) { if (!m.gruppo) stop('👥 Questo si scrive nel gruppo.'); if (!m.vip) stop('🛡️ Questo lo decide un admin.'); if (a === 'mostra') { m.c.mostraNome = true; delete m.c.fuoriGara } else if (a === 'nascondi') delete m.c.mostraNome; else if (a === 'fuori') m.c.fuoriGara = true; else delete m.c.fuoriGara; bot.db.tocca('chat', m.chat); return m.rispondi({ mostra: `🏆 Fatto: gli altri gruppi vi vedono col vostro nome, *${vero(m.chat)}*.`, nascondi: '🙈 Fatto: gli altri vedono solo la città, non il nome.', fuori: `👋 Siete fuori dalla gara. Per rientrare: *${P()}topgruppi dentro*`, dentro: '🏆 Siete di nuovo in gara!' }[a]) }
    if (a === 'albo') { const l = bot.db.leggi('sistema', 'sfidagruppi')?.albo || []; return m.rispondi(l.length ? `🏆 *L’ALBO D’ORO*\n\n${l.slice(0, 10).map(x => `▸ settimana del ${x.s.split('-').reverse().slice(0, 2).join('/')}: *${nome(x.c, m)}*, ${num(x.n)} punti`).join('\n')}\n\n${IDEA}` : `🏆 L’albo d’oro è ancora vuoto: il primo nome si scrive lunedì.\n\n${IDEA}`) }
    const k = a ? Object.hasOwn(PAROLE, a) && PAROLE[a] : 'punti'; if (!k) stop(`🏆 Le classifiche sono:\n▸ *${P()}topgruppi* la sfida della settimana\n▸ *${P()}topgruppi messaggi*\n▸ *${P()}topgruppi persone*\n▸ *${P()}topgruppi giochi*\n▸ *${P()}topgruppi sempre*\n▸ *${P()}topgruppi albo* chi ha vinto prima`)
    const l = fila(k), [T, unita, sotto] = TIPI[k], io = l.findIndex(x => x.c === m.chat); if (!l.length) return m.rispondi(`🏆 *${T}*\nÈ ancora vuota: scrivete e giocate, si riempie da sola.\n\n${IDEA}`)
    const ultimo = k === 'punti' && bot.db.leggi('sistema', 'sfidagruppi')?.albo?.[0], su = io > 0 ? l[io - 1] : null, C = m.gruppo && k === 'punti' && io >= 0 ? conti(m.chat) : null
    const t = `🏆 *${T}*\n${sotto}\n\n${l.slice(0, 10).map((x, i) => `${MED[i] || `${i + 1}.`} *${nome(x.c, m)}* · ${num(x.n)} ${unita}${x.c === m.chat ? ' 👈 voi' : ''}`).join('\n')}${io > 9 ? `\n…\n${io + 1}. *${vero(m.chat)}* · ${num(l[io].n)} 👈 voi` : ''}${C ? `\n\n*I vostri punti*: ${num(C.messaggi)} messaggi, ${C.persone} persone attive, ${C.vinte} giochi vinti` : ''}${su ? `\n📈 Vi mancano *${num(su.n - l[io].n + 1)}* per salire.` : io === 0 && l.length > 1 ? '\n👑 Siete primi. Non fatevi prendere!' : ''}${k === 'punti' ? `\n\nSi chiude domenica sera: nel gruppo che vince *+300* ${d} a chi ha scritto.${ultimo ? `\nL’ultima volta ha vinto *${nome(ultimo.c, m)}*.` : ''}\nAltre: *messaggi*, *persone*, *giochi*, *sempre*, *albo*` : ''}${m.gruppo && m.vip && !m.c.mostraNome ? `\n\n🛡️ Gli altri gruppi vedono solo la vostra città. Per mostrare il nome: *${P()}topgruppi mostra*` : ''}\n\n${IDEA}`
    /* la schermata del telefono va a chi la chiede: i nomi sono gli stessi del testo, con la stessa privacy */
    const f = await bot.carta?.classificaTelefono?.({ occhiello: 'Classifica gruppi', titolo: T[0] + T.slice(1).toLowerCase(), sottotitolo: sotto, icona: 'gruppo', tema: 'oro', unita, voci: l.slice(0, 10).map((x, i) => ({ nome: nome(x.c, m), valore: x.n, colore: COL[i], evidenza: x.c === m.chat })), posizione: io > 9 ? { posto: io + 1, nome: vero(m.chat), valore: l[io].n, nota: 'La vostra posizione' } : null, piede: `Altre classifiche: ${P()}topgruppi messaggi, persone, giochi, sempre, albo.` }).catch(e => { bot.log('errore', 'topgruppi: ' + e.message); return null })
    const breve = `🏆 *${T}*${io >= 0 ? ` · voi siete ${io + 1}°` : ''}\n*${P()}topgruppi messaggi* · *persone* · *giochi* · *sempre* · *albo*\n${IDEA}`
    return m.rispondi(f ? { image: f, caption: breve, riserva: t, svelta: 20000 } : t)
  })
}
