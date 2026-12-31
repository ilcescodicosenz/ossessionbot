// La piazza: mercatino, passaggi, processo, caccia fotografica, proverbi, stime, brindisi, radio della sera.
import { STIME_ALTRE } from '../domande.js'
import { stop } from '../core.js'
import { tag, scegli, mescola, num, taglia, pulisci, durata, caso } from '../util.js'
import { DELICATO } from './animatore.js'
import { BRUTTE } from '../giudizio.js'
const PROV = `Chi dorme non piglia|pesci
Can che abbaia non|morde
Tra moglie e marito non mettere il|dito
Chi va piano va sano e va|lontano
L’abito non fa il|monaco
Tanto va la gatta al lardo che ci lascia lo|zampino
Chi troppo vuole nulla|stringe
A caval donato non si guarda in|bocca
Il lupo perde il pelo ma non il|vizio
Non è tutto oro quello che|luccica
Chi semina vento raccoglie|tempesta
Meglio un uovo oggi che una gallina|domani
Rosso di sera, bel tempo si|spera
Le bugie hanno le gambe|corte
Chi la fa l’|aspetti
Quando il gatto non c’è i topi|ballano
Ambasciator non porta|pena
Natale con i tuoi, Pasqua con chi|vuoi
Una rondine non fa|primavera
Chi trova un amico trova un|tesoro
Il diavolo fa le pentole ma non i|coperchi
Occhio non vede, cuore non|duole
Paese che vai, usanza che|trovi
Aprile, dolce|dormire
Non dire gatto se non ce l’hai nel|sacco
Dimmi con chi vai e ti dirò chi|sei
Acqua cheta rovina i|ponti
Chi di spada ferisce di spada|perisce
Fidarsi è bene, non fidarsi è|meglio
L’ospite è come il pesce: dopo tre giorni|puzza`.split('\n').map(x => x.split('|'))
const STIME = [['Quante ossa ha un adulto?', 206], ['Quanti tasti ha un pianoforte?', 88], ['Quanti metri è alto l’Everest?', 8849], ['Quanti minuti ci sono in una settimana?', 10080], ['Quanti articoli ha la Costituzione italiana?', 139], ['In che anno è uscito il primo iPhone?', 2007], ['Quanti metri è lunga una maratona?', 42195], ['Quanti metri è alta la Torre Eiffel?', 330], ['In che anno si è tenuto il primo Festival di Sanremo?', 1951], ['Quante ore ci sono in un anno non bisestile?', 8760], ['Quanti chilometri ci sono in media tra la Terra e la Luna?', 384400], ['In che anno è nato WhatsApp?', 2009], ['Quanti secondi ci sono in un giorno?', 86400], ['Quante caselle ha una scacchiera?', 64], ['In che anno è caduto il Muro di Berlino?', 1989], ['Quanti numeri ha la tombola in tutto, sommati uno per uno?', 4095], ...STIME_ALTRE]
const FOTO = ['qualcosa di rosso che non sia un vestito', 'la cosa più vecchia che hai in casa', 'quello che vedi dalla finestra adesso', 'il tuo frigo, senza sistemarlo prima', 'un oggetto che non sai spiegare perché possiedi', 'le tue scarpe più rovinate', 'il cibo più strano che hai in casa', 'qualcosa che comincia con la C', 'il tuo posto preferito della casa', 'un oggetto che ha più di dieci anni', 'l’ultima cosa inutile che hai comprato', 'la tua tazza o il tuo bicchiere preferito']
const PENE = ['offrire il prossimo giro', 'mandare un vocale di scuse di almeno 20 secondi', 'cambiare foto profilo per un giorno', 'scrivere un complimento a chi l’ha denunciato/a', 'raccontare una figuraccia vera entro stasera', 'organizzare la prossima uscita', 'tre giorni di puntualità obbligatoria', 'non usare emoji fino a domani']
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', S = { cat: 'serate', gruppo: 1 }, C = { cat: 'community', gruppo: 1 }, vivi = c => bot.membri(c).filter(i => !bot.isIo(i) && !bot.db.leggi('utente', i)?.noTag && Date.now() - (bot.db.leggi('membro', c + '|' + i)?.ultimo || 0) < 2 * 864e5), poi = (g, sec, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { g.via(); bot.guasto('piazza', e) }) }, sec * 1000); g.timer.unref?.() }

  /* ---------- mercatino e passaggi ---------- */
  const lista = (c, tipo) => { const l = (c.annunci ||= []); c.annunci = l.filter(x => x.fine > Date.now()); return tipo ? c.annunci.filter(x => x.tipo === tipo) : c.annunci }
  const metti = (m, tipo, testo, giorni) => { const l = lista(m.c); if (l.filter(x => x.da === m.chi).length >= 5) stop(`Ne hai già 5. Toglietene uno: *${P()}annunci togli numero*`); if (l.length >= 60) stop('La bacheca è piena, riprova domani.'); const n = m.c.annN = (m.c.annN || 0) + 1; l.push({ n, tipo, testo: taglia(testo.replace(/[@\n]/g, ' '), 160), da: m.chi, fine: Date.now() + giorni * 864e5 }); return n }
  for (const [n, ic, e] of [['vendo', '🏷️', 'casco Vespa, 30 euro, Rende'], ['compro', '🛒', 'scrivania usata'], ['regalo', '🎁', 'gattini, zona Quattromiglia']]) bot.cmd([n], { ...C, pausa: 10, desc: { vendo: 'Metti in vendita qualcosa nel mercatino', compro: 'Chiedi se qualcuno vende quello che cerchi', regalo: 'Regala qualcosa a chi ne ha bisogno' }[n], uso: e }, m => { if (m.resto.length < 5) stop(`Scrivi cosa: *${P()}${n} ${e}*`); const k = metti(m, n, m.resto, 14); return m.rispondi(`${ic} In bacheca, numero *${k}*, per 14 giorni.\nTutti: *${P()}annunci* · Via: *${P()}annunci togli ${k}*`) })
  bot.cmd(['annunci', 'mercatino'], { ...C, pausa: 3, desc: 'Il mercatino del gruppo' }, m => { const l = lista(m.c); if (pulisci(m.arg[0]) === 'togli') { const x = l.find(y => y.n === +m.arg[1]); if (!x) stop('Numero non trovato.'); if (x.da !== m.chi && !m.vip) stop('Lo toglie chi l’ha messo o un admin.'); m.c.annunci = l.filter(y => y !== x); return m.rispondi('🗑️ Tolto.') } const T = { vendo: '🏷️ *Vendo*', compro: '🛒 *Cerco*', regalo: '🎁 *Regalo*' }, r = Object.keys(T).map(t => [T[t], l.filter(x => x.tipo === t)]).filter(x => x[1].length); return m.rispondi(r.length ? `📌 *MERCATINO*\n\n${r.map(([t, a]) => `${t}\n${a.map(x => `*${x.n}.* ${x.testo}\n     ${bot.nome(x.da)}`).join('\n')}`).join('\n\n')}\n\nVi mettete d’accordo tra voi: vedersi di persona, in un posto con gente, prima di pagare.` : `📌 Bacheca vuota.\n*${P()}vendo* · *${P()}compro* · *${P()}regalo*`) })
  bot.cmd(['passaggio', 'passaggi'], { ...C, pausa: 5, desc: 'Offri o chiedi un passaggio in macchina', uso: 'Rende Cosenza alle 21, 3 posti' }, m => { if (m.resto.length > 5) { const k = metti(m, 'passaggio', m.resto, 1); return m.rispondi(`🚗 Segnato, numero *${k}*, vale fino a domani.\nVia: *${P()}annunci togli ${k}*`) } const l = lista(m.c, 'passaggio'); return m.rispondi(l.length ? `🚗 *PASSAGGI*\n\n${l.map(x => `*${x.n}.* ${x.testo}\n     ${bot.nome(x.da)}`).join('\n')}\n\nSalite solo con chi conoscete, e dite a qualcuno dove andate.` : `🚗 Nessuno per ora. *${P()}passaggio Rende Cosenza alle 21, 3 posti*`) })

  /* ---------- processo ---------- */
  bot.cmd(['processo', 'tribunale'], { ...S, pausa: 60, desc: 'Processo vero: accusa, difesa, giuria e sentenza', uso: '@persona è arrivata in ritardo' }, async m => {
    const i = m.persona(), capo = taglia(m.resto.replace(/@\S+/g, '').trim(), 120); if (bot.isIo(i) || i === m.chi) stop('Serve un imputato che non sia tu.'); if (capo.length < 5) stop(`Di cosa lo/la accusi? *${P()}processo @persona è arrivata in ritardo*`); if (DELICATO.test(capo)) stop('⚖️ Questa corte si occupa solo di sciocchezze.'); if (bot.db.leggi('utente', i)?.noTag) stop('⚖️ Ha chiesto di non essere tirato/a in mezzo.')
    const av = scegli(vivi(m.chat).filter(x => x !== i && x !== m.chi)) || i, voti = new Map(); let turno = 0, chi = [m.chi]
    const g = bot.gara(m, 70, () => avanti()), detto = []
    const avanti = async () => { turno++; if (turno === 1) { chi = [av]; await bot.manda(m.chat, `⚖️ Parola alla *difesa*: ${tag(av)}\nHai un minuto per salvarlo/a.`, { menziona: [av] }); return poi(g, 70, avanti) } if (turno === 2) { chi = [i]; await bot.manda(m.chat, `⚖️ ${tag(i)}, ha qualcosa da dire a sua discolpa?`, { menziona: [i] }); return poi(g, 60, avanti) } if (turno === 3) { chi = []; await bot.manda(m.chat, '⚖️ La giuria siete voi: scrivete *colpevole* o *innocente*. 60 secondi.'); return poi(g, 60, avanti) }
      g.via(); const v = [...voti.values()], c = v.filter(x => x === 'colpevole').length, n = v.length - c; if (!v.length) return bot.manda(m.chat, '⚖️ La giuria si è addormentata. Caso archiviato.'); return bot.manda(m.chat, `⚖️ *SENTENZA*\nColpevole ${c} · Innocente ${n}\n\n${c > n ? `🔨 ${tag(i)} è *COLPEVOLE*.\nCondanna: ${scegli(PENE)}.` : c === n ? `🤝 Parità: ${tag(i)} e ${tag(m.chi)} offrono un caffè a testa.` : `🕊️ ${tag(i)} è *INNOCENTE*.\n${tag(m.chi)}, per aver fatto perdere tempo alla corte: ${scegli(PENE)}.`}`, { menziona: [i, m.chi] }) }
    g.testo = async (x, t) => { if (turno === 3) { if (/^(colpevole|innocente)$/.test(t) && x.chi !== i && x.chi !== m.chi) { voti.set(x.chi, t); await x.reagisci('⚖️') } return } if (chi.includes(x.chi) && x.testo.length > 8 && !detto[turno]) { detto[turno] = 1; await x.reagisci('📝'); poi(g, 4, avanti) } }
    await m.scrivi(`⚖️ *LA CORTE ENTRA IN AULA*\n\nImputato/a: ${tag(i)}\nAccusa: «${capo}»\nDifesa d’ufficio: ${tag(av)}\n\n${m.tag}, un minuto per convincere la giuria.`, { menziona: [i, av, m.chi] })
  })

  /* ---------- caccia fotografica ---------- */
  bot.cmd(['cacciafoto', 'fotocaccia'], { ...S, pausa: 30, desc: 'Caccia fotografica: cinque minuti per mandare la foto giusta' }, async m => {
    const cosa = bot.freschi(m.chat, 'foto', FOTO), f = [], voti = new Map(); let vota = false
    const g = bot.gara(m, 300, async () => { if (f.length < 2) { g.via(); if (f[0]) bot.utente(f[0].i).soldi += 200; return bot.manda(m.chat, f.length ? `📸 Ha partecipato solo ${tag(f[0].i)}: vince a tavolino, +200 ${d}` : '📸 Nessuna foto. Pigri.', { menziona: f.map(x => x.i) }) } vota = true; await bot.manda(m.chat, `📸 *SI VOTA!* Scrivete il numero della foto migliore, 90 secondi.\n\n${f.map((x, k) => `*${k + 1}.* ${bot.nome(x.i)}`).join('\n')}`); poi(g, 90, () => { g.via(); const c = f.map((x, k) => [x.i, [...voti.values()].filter(v => v === k).length]).sort((a, b) => b[1] - a[1]), w = c.filter(x => x[1] === c[0][1]); w.forEach(x => { bot.utente(x[0]).soldi += 600 }); return bot.manda(m.chat, `📸 *HA VINTO* ${w.map(x => tag(x[0])).join(' ')} con ${c[0][1]} voti · +600 ${d}`, { menziona: w.map(x => x[0]) }) }) })
    g.foto = async x => { if (vota || f.some(y => y.i === x.chi) || f.length >= 20) return; f.push({ i: x.chi }); await x.reagisci(['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'][f.length - 1] || '✅') }
    g.testo = async (x, t) => { if (vota && /^\d{1,2}$/.test(t) && f[t - 1] && f[t - 1].i !== x.chi) { voti.set(x.chi, t - 1); await x.reagisci('🗳️') } }
    await m.scrivi(`📸 *CACCIA FOTOGRAFICA*\n\nMandate una foto di: *${cosa}*\n\n5 minuti, una foto a testa, scattata adesso. Niente facce di altri senza permesso.`)
  })
  bot.ogniMessaggio(m => { if (m.gruppo && m.tipo === 'imageMessage' && !m.raw.key.fromMe) return bot.partite.get(m.chat)?.foto?.(m) })

  /* ---------- proverbi e stime ---------- */
  let giro = []; bot.cmd(['proverbio', 'proverbi'], { ...S, cat: 'giochi', pausa: 5, desc: 'Chi completa per primo il proverbio?' }, async m => { if (!giro.length) giro = mescola(PROV); const [a, b] = giro.pop(), g = bot.gara(m, 60, z => { z.via(); return bot.manda(m.chat, `⌛ Era *${b}*.\n_${a} ${b}_`) }); g.testo = async (x, t) => { if (!t.replace(/[^a-z0-9]+/g, ' ').trim().split(' ').includes(pulisci(b)) || !g.vivo()) return; g.via(); x.u.soldi += 120; await x.rispondi(`📜 *${b}!* +120 ${d} a ${x.nome}`); await bot.emetti('vittoria', x) }; bot.dritta(m.chat, 'Proverbio', `*${b}*`); await m.scrivi(`📜 *COMPLETA IL PROVERBIO*\n\n${a}…\n\n60 secondi`) })
  bot.cmd(['stima', 'quantosara'], { ...S, cat: 'giochi', pausa: 5, desc: 'Una domanda con un numero: vince chi si avvicina di più' }, async m => { const [q, n] = bot.freschi(m.chat, 'stime', STIME), v = new Map(), g = bot.gara(m, 80, async z => { z.via(); if (!v.size) return bot.manda(m.chat, `📏 Nessuno ha osato. Era *${num(n)}*.`); const l = [...v].sort((a, b) => Math.abs(a[1] - n) - Math.abs(b[1] - n)), w = l.filter(x => Math.abs(x[1] - n) === Math.abs(l[0][1] - n)), p = l[0][1] === n ? 500 : 250; w.forEach(x => { bot.utente(x[0]).soldi += p }); await bot.manda(m.chat, `📏 Risposta: *${num(n)}*\n\n${l.slice(0, 5).map(([i, x], k) => `${k + 1}. ${bot.nome(i)}: ${num(x)}`).join('\n')}\n\n🏆 ${w.map(x => tag(x[0])).join(' ')} +${p} ${d}${p === 500 ? ', numero esatto!' : ''}`, { menziona: w.map(x => x[0]) }) }); bot.dritta(m.chat, 'Stima', `*${n}*`); g.testo = async (x, t) => { const k = t.replace(/[.\s]/g, ''); if (!/^\d{1,9}$/.test(k) || v.has(x.chi)) return; v.set(x.chi, +k); await x.reagisci('📏') }; await m.scrivi(`📏 *${q}*\n\nScrivete un numero: una risposta a testa, 80 secondi. Vince chi si avvicina di più.`) })

  /* ---------- brindisi ---------- */
  bot.cmd(['cincin', 'brindisi'], { ...S, pausa: 30, desc: 'Brindisi di gruppo: ognuno dice a chi lo dedica', uso: 'alla Vigilia' }, async m => { const l = bot.oraLocale(), feste = l.m === 12 && l.g === 31 || l.m === 1 && l.g === 1, a = taglia(m.resto.replace(/@(\d+)/g, (_, n) => { const i = m.citati.find(y => y.startsWith(n)); return i ? bot.nome(i) : '' }).replace(/@/g, '').replace(/\s+/g, ' ').trim() || (feste ? `al ${l.m === 12 ? l.a + 1 : l.a}` : 'a noi'), 60), dediche = new Map(), s = new Set([m.chi]), g = bot.gara(m, 60, async z => { z.via(); const n = s.size, r = m.c.brind || 0, rec = n > r; if (rec) m.c.brind = n; if (n < 2) return bot.manda(m.chat, `🥂 ${m.nome} ha brindato da solo/a. Un po’ triste, ma elegante.`); for (const i of s) bot.utente(i).soldi += 20 * Math.min(n, 25); { const tit = `Cin cin ${pulisci(a).startsWith('a') ? '' : 'a '}${a}`, img = await bot.carta?.brindisi(tit, [...s].map(i => bot.nome(i)), rec).catch(e => { bot.log('errore', 'brindisi: ' + e.message); return null }), tt = `🥂 *CIN CIN ${pulisci(a).startsWith('a') ? '' : 'a '}${a}!*\nCalici alzati: *${n}*${rec ? ' · 🏆 nuovo record del gruppo!' : ` (record ${r})`}\n+${20 * Math.min(n, 25)} ${d} a testa\n${[...s].map(i => bot.nome(i)).join(', ')}${dediche.size ? `\n\n*Si è brindato*\n${[...dediche].slice(0, 20).map(([i, x]) => `▸ ${bot.nome(i)}: ${x}`).join('\n')}` : ''}`; await bot.manda(m.chat, img ? { image: img, caption: tt } : tt) } }); g.nome = 'cincin'; g.testo = async (x, t) => { if (/^(cin|cin ?cin|salute|🥂|🍻|🍷|🍾)/.test(t) ) { const q = /^\s*(?:cin ?cin|cin|salute|[🥂🍻🍷🍾]+)[\s,:!]+(all['’]|(?:all[aoe]|agli|ai|al|a)(?=\s))\s*(.+)/iu.exec(x.testo), f = q && taglia(`${q[1].toLowerCase()}${/['’]$/.test(q[1]) ? '' : ' '}${q[2]}`.replace(/[*_~`@\n]/g, ' ').replace(/\s+/g, ' ').trim(), 70); if (f && !/https?:|www\.|(?:\d[\s.-]?){8,}/i.test(f) && !BRUTTE.test(pulisci(f))) dediche.set(x.chi, f); if (s.has(x.chi)) { if (f && dediche.get(x.chi) === f) await x.reagisci('📝'); return } s.add(x.chi); await x.reagisci('🥂') } }; await m.scrivi(`🥂 *BRINDISI*: ${a}\n\nScrivete *cin* entro un minuto. Più siete, più vale.\nVolete dedicarlo? *cin a chi mi sopporta*: alla fine le leggo tutte.`) })

  /* ---------- radio della sera ---------- */
  bot.cmd(['radiosera'], { cat: 'admin', gruppo: 1, admin: 1, desc: 'Ogni sera un brano intero di musica libera', uso: '22:30 jazz' }, m => { const x = /^([01]?\d|2[0-3])[:.]([0-5]\d)\s*(.*)$/.exec(m.resto); if (pulisci(m.resto) === 'off') { delete m.c.radiosera; return m.rispondi('📻 Radio della sera spenta.') } if (!x) return m.rispondi(m.c.radiosera ? `📻 Ogni sera alle *${m.c.radiosera.ora}*${m.c.radiosera.g ? ', ' + m.c.radiosera.g : ''}. Per spegnerla: *${P()}radiosera off*` : `📻 Così: *${P()}radiosera 22:30 jazz*`); m.c.radiosera = { ora: x[1].padStart(2, '0') + ':' + x[2], g: taglia(x[3], 30) }; return m.rispondi(`📻 Ogni sera alle *${m.c.radiosera.ora}* mando un brano${x[3] ? ' ' + x[3] : ''}, di artisti che regalano la loro musica. Per spegnerla: *${P()}radiosera off*`) })
  bot.ogniMinuto(async () => { const l = bot.oraLocale(); for (const id of bot.gruppi.keys()) { const r = bot.db.leggi('chat', id)?.radiosera; if (!r || r.f === l.giorno || l.ora < r.ora || bot.chat(id).spento || bot.bacheca(id)) continue; bot.chat(id).radiosera.f = l.giorno; if (+l.ora.slice(0, 2) * 60 + +l.ora.slice(3) - (+r.ora.slice(0, 2) * 60 + +r.ora.slice(3)) > 40) continue; try { await bot.manda(id, '📻 *Radio della sera*'); await bot.lancia(id, 'radio', r.g) } catch (e) { bot.log('rete', 'radio: ' + e.message) } } })
}
