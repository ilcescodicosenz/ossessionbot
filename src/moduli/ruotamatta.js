// La ruota matta: un gioco a premi con le gemme finte. Si punta sui numeri o sui bonus, la ruota gira davvero, e chi ha preso il bonus gioca.
import { tag, tra, scegli, mescola, num, pulisci } from '../util.js'
import { firma } from './strumenti.js'
const T = { 3: { n: '×3', c: '#2b6cb0' }, 4: { n: '×4', c: '#d9912b', t: '#2a0f1c' }, 7: { n: '×7', c: '#c03a6b' }, 20: { n: '×20', c: '#5b3a9e' }, treno: { n: 'TRENO', c: '#1f8a5b', bonus: 1 }, forno: { n: 'FORNO', c: '#d3432f', bonus: 1 }, dadi: { n: 'DADI', c: '#17202e', bonus: 1 } }
export const GIRO = [3, 'treno', 4, 3, 7, 3, 'forno', 4, 3, 20, 3, 'dadi', 4, 7, 3, 'treno', 4, 3, 'forno', 7, 3, 4, 'treno', 'dadi']
const TRENI = [[['Cosenza', 2], ['Castiglione', 4], ['Paola', 7], ['Amantea', 12], ['Scalea', 20], ['Fine del mondo', 40]], [['Milano', 2], ['Bologna', 4], ['Firenze', 7], ['Roma', 12], ['Napoli', 20], ['Fine del mondo', 40]]], TETTO = 1000
const nome = k => T[k].bonus ? T[k].n[0] + T[k].n.slice(1).toLowerCase() : T[k].n
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', dice = (m, t, men = []) => bot.manda(m.chat, t, { menziona: men, auto: true })
  const fra = (g, sec, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { rimborsa(g); g.via(); bot.guasto('ruota matta', e) }) }, sec * 1000); g.timer.unref?.() }
  /* se qualcosa si rompe a metà, le puntate tornano indietro */
  const rimborsa = g => { for (const [i, p] of g.pu || []) for (const k in p) bot.utente(i).soldi += p[k]; g.pu = new Map() }
  bot.cmd(['ruotamatta', 'matta', 'ruotapazza', 'crazy'], { cat: 'serate', gruppo: 1, pausa: 20, desc: 'Gioco a premi: puntate le gemme, la ruota gira e partono i bonus' }, async m => {
    let giro = 0, doppio, dentro = new Map(); const g = bot.gara(m, 600, () => { rimborsa(g); g.via() }); Object.assign(g, { nome: 'ruotamatta', fase: 'punta', pu: new Map(), apre: () => false, rimborsa: () => rimborsa(g), puntate: () => [...g.pu].map(([i, p]) => [i, Object.values(p).reduce((a, b) => a + b, 0)]) })
    const punta = async (x, t) => {
      const r = /^(?:x\s?)?(3|4|7|20|treno|forno|dadi)(?:\s+(\d{1,15}))?$/.exec(t); if (!r) return; const p = g.pu.get(x.chi) || {}, q = Math.max(10, +(r[2] || 50)); if (x.u.soldi < q) return x.rispondi(`💸 Ti servono ${num(q)} ${d}, ne hai ${num(x.u.soldi)}. Punta meno: *${r[1]} 10*. Le gemme si fanno con *${P()}lavoro* e *${P()}paghetta*.`)
      x.u.soldi -= q; p[r[1]] = (p[r[1]] || 0) + q; g.pu.set(x.chi, p); return x.reagisci('🎡')
    }
    g.testo = async (x, t) => { if (g.fase === 'punta') return punta(x, t); if (dentro.has(x.chi)) await g.gioca?.(x, t) }
    const apri = async () => { g.fase = 'punta'; g.gioca = null; g.pu = new Map(); doppio = scegli(Object.keys(T)); const s = giro ? 45 : bot.ENTRATA; await dice(m, `🎡 *LA RUOTA MATTA* · giro ${giro + 1} di 3\n\nPunta scrivendo *dove* e *quanto*: *4 100* oppure *treno 50*\n\n🔢 *3* · *4* · *7* · *20*\n    esce il tuo? la puntata si moltiplica\n🚂 *treno* · scendi prima che deragli\n🍕 *forno* · apri una teglia, sotto c’è il premio\n🎲 *dadi* · tirate voi, si sommano\n\n🔥 In questo giro *${nome(doppio)}* vale *doppio*.\n\nPiù puntate a testa, quanto volete. Si gira tra ${s} secondi.`); fra(g, s, gira) }
    const paga = async (l, testa) => { let r = []; for (const [i, v] of l) if (v > 0) { bot.utente(i).soldi += v; r.push([i, v]) } r = r.sort((a, b) => b[1] - a[1]); g.pu = new Map(); await dice(m, `${testa}\n\n${r.length ? r.slice(0, 20).map(([i, v]) => `${tag(i)} incassa *${num(v)}* ${d}`).join('\n') : 'Stavolta vince il banco.'}`, r.slice(0, 20).map(x => x[0])); if (++giro < 3) { g.fase = 'pausa'; return fra(g, bot.attesaCarte ?? 6, apri) } g.via(); await dice(m, `🎡 La ruota si ferma qui. Ancora? *${P()}ruotamatta*`) }
    const gira = async () => {
      if (!g.pu.size) { g.via(); return dice(m, giro ? '🎡 Nessuno punta più. La ruota va a dormire.' : '🎡 Nessuna puntata. La ruota resta ferma, e un po’ ci è rimasta male.') } g.fase = 'gira'; const k = bot.spicchio(g, m.chat, GIRO, tra(0, GIRO.length - 1)), v = String(GIRO[k]), x2 = v === doppio ? 2 : 1, w = await bot.carta?.ruotaMatta(GIRO.map(q => T[q]), k).catch(e => { bot.log('errore', 'ruota matta: ' + e.message); return null })
      if (w) { await m.scrivi({ sticker: firma(w, bot.cfg.nome, 'La ruota matta') }); await new Promise(r => setTimeout(r, bot.attesaRuota ?? 6000)) } if (!g.vivo()) return; const ok = [...g.pu].filter(([, p]) => p[v]).map(([i, p]) => [i, p[v]])
      if (!T[v].bonus) return paga(ok.map(([i, q]) => [i, q * v * x2]), `🎡 È uscito *${nome(v)}*!${x2 > 1 ? ' E vale doppio 🔥' : ''}`)
      if (!ok.length) return paga([], `🎡 È uscito il bonus *${nome(v)}*… e nessuno ci aveva puntato.`); dentro = new Map(ok); g.fase = 'bonus'; return { treno, forno, dadi }[v](ok, x2)
    }
    const chi = ok => ok.map(x => tag(x[0])).join(' '), men = ok => ok.map(x => x[0])
    const treno = async (ok, x2) => {
      const scesi = new Map(), FERMATE = TRENI[bot.luogo(m.chat).casa ? 0 : 1]; let f = 0; const fine = async t => paga(ok.map(([i, q]) => [i, scesi.has(i) ? q * scesi.get(i) * x2 : 0]), t); await dice(m, `🚂 *BONUS TRENO*${x2 > 1 ? ' · vale doppio 🔥' : ''}\nA bordo: ${chi(ok)}\n\nA ogni fermata il premio sale. Scrivi *scendo* per prenderlo. Se deraglia, chi è sopra perde tutto.\n\n🚉 ${FERMATE[0][0]}: *×${FERMATE[0][1]}*`, men(ok))
      g.gioca = async (x, t) => { if (!/^(scendo|scendi|stop|giu)$/.test(t) || scesi.has(x.chi)) return; scesi.set(x.chi, FERMATE[f][1]); await x.reagisci('🎒'); if (scesi.size === ok.length) { g.gioca = null; clearTimeout(g.timer); await fine(`🚂 Siete scesi tutti a *${FERMATE[f][0]}*. Il treno riparte vuoto.`) } }
      const corre = async () => { if (tra(1, 100) <= 30) { g.gioca = null; return fine(`💥 *DERAGLIATO* dopo ${FERMATE[f][0]}!${scesi.size < ok.length ? ` Erano ancora a bordo: ${ok.filter(x => !scesi.has(x[0])).map(x => bot.nome(x[0])).join(', ')}.` : ''}`) } f++; if (f === FERMATE.length - 1) { g.gioca = null; ok.forEach(([i]) => { if (!scesi.has(i)) scesi.set(i, FERMATE[f][1]) }); return fine(`🌅 *CAPOLINEA!* Chi è rimasto fino in fondo prende *×${FERMATE[f][1]}*.`) } await dice(m, `🚉 *${FERMATE[f][0]}*: *×${FERMATE[f][1]}*\nA bordo: ${ok.length - scesi.size}. *Scendo* o resto?`); fra(g, bot.attesaTreno ?? 15, corre) }; fra(g, bot.attesaTreno ?? 15, corre)
    }
    const forno = async (ok, x2) => {
      const sotto = mescola([3, 5, 8, 10, 15, 30]), v = new Map(), apre = async () => { g.gioca = null; for (const [i] of ok) if (!v.has(i)) v.set(i, tra(0, 5)); await paga(ok.map(([i, q]) => [i, q * sotto[v.get(i)] * x2]), `🍕 *SI APRE IL FORNO*\n${sotto.map((q, k) => `*${k + 1}.* ×${q}${q === 30 ? ' 🔥' : ''} ${ok.filter(x => v.get(x[0]) === k).map(x => bot.nome(x[0])).join(', ')}`.trim()).join('\n')}`) }
      g.gioca = async (x, t) => { if (!/^[1-6]$/.test(t) || v.has(x.chi)) return; v.set(x.chi, t - 1); await x.reagisci('🍕'); if (v.size === ok.length) { clearTimeout(g.timer); await apre() } }; bot.dritta(m.chat, 'Bonus forno', `La teglia migliore è la *${sotto.indexOf(30) + 1}* (×30)`); await dice(m, `🍕 *BONUS FORNO*${x2 > 1 ? ' · vale doppio 🔥' : ''}\n${chi(ok)}\n\nSei teglie coperte, sotto c’è un premio da *×3* a *×30*.\nScegliete un numero da *1* a *6*. 40 secondi.`, men(ok)); fra(g, 40, apre)
    }
    const dadi = async (ok, x2) => {
      const D = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'], tiri = []; let ult = null; const lancia = async i => { const n = tra(1, 6); tiri.push(n); ult = i; const tot = tiri.reduce((a, b) => a + b, 0); if (tiri.length < 3) { await dice(m, `🎲 ${i ? bot.nome(i) : 'Tiro io'}: *${n}* ${D[n - 1]}\nPer ora *×${tot}*. Mancano ${3 - tiri.length} ${tiri.length === 2 ? 'dado' : 'dadi'}: *tiro*`); return fra(g, 25, () => lancia(null)) } g.gioca = null; clearTimeout(g.timer); const tris = tiri.every(x => x === tiri[0]), M = tris ? tot * 3 : tot; await paga(ok.map(([j, q]) => [j, q * M * x2]), `🎲 ${tiri.map(x => D[x - 1]).join(' ')} fa *×${tot}*${tris ? `, tre uguali: *×${M}*!` : ''}`) }
      let occ = false; g.gioca = async (x, t) => { if (!/^(tiro|tira|lancio|lancia|vai)$/.test(t) || occ || ok.length > 1 && x.chi === ult) return; occ = true; try { await lancia(x.chi) } finally { occ = false } }; await dice(m, `🎲 *BONUS DADI*${x2 > 1 ? ' · vale doppio 🔥' : ''}\n${chi(ok)}\n\nTre dadi, si sommano e moltiplicano la puntata di tutti. Tre uguali: il triplo.\nScrivete *tiro*${ok.length > 1 ? ', uno per volta' : ''}.`, men(ok)); fra(g, 25, () => lancia(null))
    }
    bot.chiediPosto(m.chat, 'Ruota matta', 'Scrivi *1* e vinci a ogni giro.'); await apri()
  })
}
