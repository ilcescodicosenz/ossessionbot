import { stop } from '../core.js'
import { tag, tra, caso, scegli, mescola, num, pulisci, calcola } from '../util.js'
import { QUIZ, PAROLE, CINQUE, PAESI, VERITA, OBBLIGHI, PREFERISCI } from '../dati.js'
const CIFRE = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣']
export default bot => {
  const P = () => bot.cfg.prefisso, G = { cat: 'giochi', gruppo: 1 }, d = '💎'
  /* una partita per gruppo; ognuna scade da sola */
  const apri = (m, g, sec) => { if (bot.partite.has(m.chat)) stop(`🎮 C’è già una partita in corso. Finitela o scrivete *${P()}fine*`); g.da = m.chi; bot.partite.set(m.chat, g); rinnova(m.chat, g, sec); return g }
  const rinnova = (chat, g, sec = 120) => { clearTimeout(g.timer); g.timer = setTimeout(async () => { if (bot.partite.get(chat) !== g) return; bot.partite.delete(chat); try { await (g.scaduto ? g.scaduto() : bot.manda(chat, '⌛ Partita scaduta.')) } catch (e) { bot.guasto('partita', e) } }, sec * 1000); g.timer.unref?.() }
  const chiudi = (chat) => { clearTimeout(bot.partite.get(chat)?.timer); bot.partite.delete(chat) }
  const premia = async (m, n, chi = m.chi) => { const u = bot.utente(chi); u.soldi += n; u.xp += 20; if (chi === m.chi) await bot.emetti('vittoria', m) }
  bot.ogniMessaggio(async m => { const g = m.gruppo && bot.partite.get(m.chat); if (g?.testo && m.testo && !m.testo.startsWith(P())) await g.testo(m, pulisci(m.testo)) })
  bot.cmd(['fine', 'esci', 'delttt'], { ...G, desc: 'Chiude la partita (chi l’ha aperta o un admin)' }, m => { const g = bot.partite.get(m.chat); if (!g) stop('Nessuna partita in corso.'); if (![g.da, ...(g.g || [])].includes(m.chi) && !m.vip) stop('La può chiudere chi gioca o un admin.'); chiudi(m.chat); return m.rispondi('🏁 Partita chiusa.') })

  /* quiz: 4 risposte, si scrive il numero */
  const quiz = async (m, q) => {
    const r = mescola([q.g, ...q.s]), provato = new Set(), g = apri(m, {}, 30), fatto = () => bot.partite.get(m.chat) === g
    g.scaduto = () => bot.manda(m.chat, `⌛ Tempo! Era *${q.g}*`)
    g.testo = async (x, t) => { const n = /^[1-4]$/.test(t) ? r[+t - 1] : r.find(y => pulisci(y) === t && !/^\d+$/.test(t)); if (!n || provato.has(x.chi) || !fatto()) return; provato.add(x.chi); if (n !== q.g) return x.reagisci('❌'); chiudi(m.chat); x.u.quiz = (x.u.quiz || 0) + 1; await premia(x, 150); await x.rispondi(`✅ Giusto ${x.nome}! Era *${q.g}*\n+150 ${d}`); if (x.u.quiz >= 25) await bot.emetti('traguardo', x, 'cervellone') }
    await m.scrivi(`🧠 *QUIZ*\n\n${q.d}\n\n${r.map((x, i) => `${CIFRE[i]} ${x}`).join('\n')}\n\n⏱️ 30 secondi, un tentativo a testa: scrivi il numero`)
  }
  bot.quiz = quiz
  let mazzo = []
  bot.cmd(['quiz', 'trivia'], { ...G, pausa: 5, desc: 'Domanda a quiz. Con un tema la inventa l’IA', uso: 'calcio' }, async m => {
    if (m.resto && bot.ai?.attiva) { if (bot.partite.has(m.chat)) stop('🎮 C’è già una partita in corso.'); try { const j = JSON.parse((await bot.ai.chiedi([{ role: 'system', content: 'Crea UNA domanda a quiz in italiano, vera e verificabile, sul tema dato. Rispondi solo con JSON: {"d":"domanda","g":"giusta","s":["sbagliata","sbagliata","sbagliata"]}' }, { role: 'user', content: m.resto.slice(0, 80) }], { caldo: 1 })).match(/\{[\s\S]*\}/)[0]); if (j.d && j.g && j.s?.length === 3) return await quiz(m, { d: String(j.d), g: String(j.g), s: j.s.map(String) }) } catch { /* si usa una domanda pronta */ } }
    if (!mazzo.length) mazzo = mescola(QUIZ); await quiz(m, mazzo.pop())
  })
  const nomi = new Intl.DisplayNames(['it'], { type: 'region' }), bandiera = c => String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0)))
  bot.cmd(['bandiera', 'bandiere'], { ...G, pausa: 5, desc: 'Indovina il paese dalla bandiera' }, async m => { const c = scegli(PAESI), n = nomi.of(c), g = apri(m, {}, 40), ok = [pulisci(n), { US: 'usa', GB: 'inghilterra', NL: 'olanda', AE: 'emirati', KR: 'corea' }[c]].filter(Boolean); g.scaduto = () => bot.manda(m.chat, `⌛ Tempo! Era *${n}*`); g.testo = async (x, t) => { if (!ok.includes(t) || bot.partite.get(m.chat) !== g) return; chiudi(m.chat); await premia(x, 120); await x.rispondi(`✅ *${n}*! +120 ${d}`) }; await m.scrivi(`🌍 Di che paese è?\n\n${bandiera(c)}\n\n⏱️ 40 secondi`) })
  bot.cmd(['matematica', 'mate', 'calcolo'], { ...G, pausa: 5, desc: 'Chi fa prima il conto', uso: 'facile, medio, difficile' }, async m => { const l = { facile: 0, medio: 1, difficile: 2 }[pulisci(m.arg[0])] ?? 1, n = [20, 60, 200][l], [a, b, c] = [tra(2, n), tra(2, n), tra(2, 12)], e = l === 0 ? `${a} + ${b}` : l === 1 ? `${a} ${scegli(['+', '-'])} ${b} * ${tra(2, 5)}` : `(${a} + ${b}) * ${c} - ${tra(10, 99)}`, r = calcola(e), g = apri(m, {}, 40), p = [60, 120, 250][l]; g.scaduto = () => bot.manda(m.chat, `⌛ Tempo! Faceva *${r}*`); g.testo = async (x, t) => { if (t.replace(/\s/g, '') !== String(r) || bot.partite.get(m.chat) !== g) return; chiudi(m.chat); await premia(x, p); await x.rispondi(`✅ *${r}*! +${p} ${d}`) }; await m.scrivi(`🧮 *${e.replace(/\*/g, '×')}* = ?\n\n⏱️ 40 secondi`) })
  bot.cmd(['anagramma', 'scramble'], { ...G, pausa: 5, desc: 'Rimetti in ordine le lettere' }, async m => { const p = scegli(PAROLE.filter(x => x.length > 4)); let s; do s = mescola([...p]).join(''); while (s === p); const g = apri(m, {}, 60); g.scaduto = () => bot.manda(m.chat, `⌛ Tempo! Era *${p}*`); g.testo = async (x, t) => { if (t !== p || bot.partite.get(m.chat) !== g) return; chiudi(m.chat); await premia(x, 40 * p.length); await x.rispondi(`✅ *${p}*! +${40 * p.length} ${d}`) }; await m.scrivi(`🔀 Che parola è?\n\n*${[...s.toUpperCase()].join(' ')}*\n\n⏱️ 60 secondi`) })
  bot.cmd(['numero', 'indovina'], { ...G, desc: 'Indovina il numero da 1 a 100' }, async m => { const n = tra(1, 100), g = apri(m, { c: 0 }, 180); g.scaduto = () => bot.manda(m.chat, `⌛ Era *${n}*`); g.testo = async (x, t) => { if (!/^\d{1,3}$/.test(t) || bot.partite.get(m.chat) !== g) return; g.c++; if (+t === n) { chiudi(m.chat); const p = Math.max(50, 400 - g.c * 25); await premia(x, p); return x.rispondi(`🎯 *${n}*! In ${g.c} tentativi. +${p} ${d}`) } await x.reagisci(+t < n ? '⬆️' : '⬇️') }; await m.scrivi('🔢 Ho pensato un numero da *1 a 100*. Scrivetelo!\n⬆️ più alto · ⬇️ più basso') })

  /* impiccato */
  const OMINO = ['😀', '🙂', '😐', '😟', '😨', '😱', '💀']
  bot.cmd(['impiccato', 'ahorcado', 'forca'], { ...G, desc: 'Impiccato: scrivi una lettera o la parola' }, async m => {
    const p = scegli(PAROLE), l = new Set(), g = apri(m, { e: 0 }, 240), vista = () => [...p].map(c => l.has(c) ? c.toUpperCase() : '＿').join(' ')
    g.scaduto = () => bot.manda(m.chat, `⌛ Era *${p}*`)
    g.testo = async (x, t) => { if (!/^[a-z]+$/.test(t) || (t.length !== 1 && t.length !== p.length) || bot.partite.get(m.chat) !== g) return; if (t.length > 1) { if (t !== p) g.e++; else [...p].forEach(c => l.add(c)) } else { if (l.has(t)) return x.reagisci('🔁'); l.add(t); if (!p.includes(t)) g.e++ } if ([...p].every(c => l.has(c))) { chiudi(m.chat); await premia(x, 250); return x.rispondi(`🎉 *${p.toUpperCase()}*! +250 ${d}`) } if (g.e >= 6) { chiudi(m.chat); return m.scrivi(`💀 Impiccato! Era *${p.toUpperCase()}*`) } rinnova(m.chat, g, 240); await x.rispondi(`${OMINO[g.e]} ${vista()}\n\n❌ ${g.e}/6 · ${[...l].filter(c => !p.includes(c)).join(' ').toUpperCase() || 'nessun errore'}`) }
    await m.scrivi(`${OMINO[0]} *IMPICCATO*\n\n${vista()}\n\nScrivete una lettera, oppure tutta la parola.`)
  })
  /* parola di 5 lettere */
  bot.cmd(['parola', 'wordle'], { ...G, desc: 'Indovina la parola di 5 lettere in 6 tentativi' }, async m => {
    const p = scegli(CINQUE), righe = [], g = apri(m, {}, 300); g.scaduto = () => bot.manda(m.chat, `⌛ Era *${p.toUpperCase()}*`)
    g.testo = async (x, t) => { if (!/^[a-z]{5}$/.test(t) || bot.partite.get(m.chat) !== g) return; const r = Array(5).fill('⬛'), resta = [...p]; for (let i = 0; i < 5; i++) if (t[i] === p[i]) { r[i] = '🟩'; resta[i] = '' } for (let i = 0; i < 5; i++) if (r[i] === '⬛' && resta.includes(t[i])) { r[i] = '🟨'; resta[resta.indexOf(t[i])] = '' } righe.push(`${r.join('')}  ${t.toUpperCase()}`); if (t === p) { chiudi(m.chat); const v = 500 - righe.length * 50; await premia(x, v); return x.rispondi(`${righe.join('\n')}\n\n🎉 Trovata! +${v} ${d}`) } if (righe.length >= 6) { chiudi(m.chat); return x.rispondi(`${righe.join('\n')}\n\n😢 Era *${p.toUpperCase()}*`) } rinnova(m.chat, g, 300); await x.rispondi(`${righe.join('\n')}\n\nTentativi: ${righe.length}/6`) }
    await m.scrivi('🟩 *LA PAROLA*\n\nScrivete parole di *5 lettere*:\n🟩 giusta al posto giusto\n🟨 c’è ma altrove\n⬛ non c’è\n\nAvete 6 tentativi in tutto!')
  })
  /* tris e forza 4 */
  const griglia = (tipo, celle, colonne, linee, titolo, gioca, disegna) => async m => {
    const av = m.persona(false); if (av && (av === m.chi || bot.isIo(av))) stop('Scegli un avversario.')
    const attesa = bot.partite.get(m.chat); if (attesa?.tipo === tipo && attesa.aperta && attesa.da !== m.chi && !av) { attesa.g = [attesa.da, m.chi]; attesa.aperta = false; rinnova(m.chat, attesa, 180); return m.scrivi(`${titolo}\n${tag(attesa.g[0])} ❌ contro ${m.tag} ⭕\n\n${disegna(attesa.c)}\n\nInizia ${tag(attesa.g[0])}`, { menziona: attesa.g }) }
    const g = apri(m, { tipo, c: Array(celle).fill(0), g: av ? [m.chi, av] : [m.chi], aperta: !av, turno: 0 }, 180)
    g.testo = async (x, t) => { if (g.aperta || x.chi !== g.g[g.turno] || !/^\d$/.test(t) || bot.partite.get(m.chat) !== g) return; const pos = gioca(g.c, +t); if (pos < 0) return x.reagisci('🚫'); g.c[pos] = g.turno + 1; const v = linee.some(l => l.every(i => g.c[i] === g.turno + 1)); if (v) { chiudi(m.chat); await premia(x, 300); return m.scrivi(`${disegna(g.c)}\n\n🏆 Vince ${x.tag}! +300 ${d}`, { menziona: [x.chi] }) } if (g.c.every(Boolean)) { chiudi(m.chat); return m.scrivi(`${disegna(g.c)}\n\n🤝 Pareggio!`) } g.turno ^= 1; rinnova(m.chat, g, 180); await m.scrivi(`${disegna(g.c)}\n\nTocca a ${tag(g.g[g.turno])} ${g.turno ? '⭕' : '❌'}`, { menziona: [g.g[g.turno]] }) }
    await m.scrivi(av ? `${titolo}\n${m.tag} ❌ contro ${tag(av)} ⭕\n\n${disegna(g.c)}\n\nInizia ${m.tag}: scrivi il numero` : `${titolo}\n${m.nome} cerca un avversario.\n👉 Scrivi *${P()}${m.usato}* per giocare`, { menziona: av ? [m.chi, av] : [] })
  }
  const TL = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
  bot.cmd(['tris', 'ttt', 'xo'], { ...G, desc: 'Tris contro qualcuno', uso: '@persona' }, griglia('tris', 9, 3, TL, '❌⭕ *TRIS*', (c, n) => n >= 1 && !c[n - 1] ? n - 1 : -1, c => [0, 3, 6].map(r => c.slice(r, r + 3).map((v, i) => v ? '❌⭕'[0] && (v === 1 ? '❌' : '⭕') : CIFRE[r + i]).join('')).join('\n')))
  const FL = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) if (r + dr * 3 < 6 && c + dc * 3 < 7 && c + dc * 3 >= 0) FL.push([0, 1, 2, 3].map(k => (r + dr * k) * 7 + c + dc * k))
  bot.cmd(['forza4', 'f4'], { ...G, desc: 'Forza 4', uso: '@persona' }, griglia('forza4', 42, 7, FL, '🔴🟡 *FORZA 4*', (c, n) => { if (n < 1 || n > 7) return -1; for (let r = 5; r >= 0; r--) if (!c[r * 7 + n - 1]) return r * 7 + n - 1; return -1 }, c => CIFRE.slice(0, 7).join('') + '\n' + [0, 1, 2, 3, 4, 5].map(r => c.slice(r * 7, r * 7 + 7).map(v => v ? (v === 1 ? '🔴' : '🟡') : '⚪').join('')).join('\n')))
  /* patata bollente */
  bot.cmd(['bomba', 'patata'], { ...G, pausa: 10, desc: 'La bomba: passala taggando qualcuno prima che scoppi' }, async m => { const g = apri(m, { chi: m.chi, giri: 0 }, tra(25, 70)); g.scaduto = async () => { const u = bot.utente(g.chi), n = Math.min(300, u.soldi); u.soldi -= n; await bot.manda(m.chat, `💥 *BOOM!* È scoppiata in mano a ${tag(g.chi)}\n−${n} ${d} dopo ${g.giri} passaggi`, { menziona: [g.chi] }) }; const dl = g.timer; g.testo = async x => { const v = x.citati.find(i => !bot.isIo(i)); if (x.chi !== g.chi || !v || v === x.chi || bot.partite.get(m.chat) !== g) return; g.chi = v; g.giri++; g.timer = dl; await m.scrivi(`💣 Ora ce l’ha ${tag(v)}! Taggane un altro, in fretta!`, { menziona: [v] }) }; await m.scrivi(`💣 ${m.tag} ha acceso la bomba! Passala taggando qualcuno…`, { menziona: [m.chi] }) })
  /* campo minato personale */
  bot.cmd(['mine', 'campominato'], { ...G, pausa: 5, desc: 'Campo minato: 9 caselle, 3 bombe, più vai avanti più vinci', uso: '100' }, async m => { const n = bot.punta(m, m.arg[0], 5000), b = new Set(mescola([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3)), ap = new Set(), MOL = [1, 1.4, 2.1, 3.3, 5.8, 11.5, 28], g = apri(m, { g: [m.chi] }, 90), dis = (tutto) => [0, 3, 6].map(r => [0, 1, 2].map(c => ap.has(r + c) ? '💎' : tutto && b.has(r + c) ? '💣' : CIFRE[r + c]).join('')).join('\n'); m.u.soldi -= n; g.scaduto = () => { const v = Math.floor(n * MOL[ap.size]); bot.utente(m.chi).soldi += v; return bot.manda(m.chat, `⌛ ${m.tag} tempo scaduto: ritiri ${num(v)} ${d}`) }; g.testo = async (x, t) => { if (x.chi !== m.chi || bot.partite.get(m.chat) !== g) return; if (t === 'stop' && ap.size) { chiudi(m.chat); const v = Math.floor(n * MOL[ap.size]); await premia(x, v); return x.rispondi(`💰 Ritiri *${num(v)}* ${d}\n\n${dis(1)}`) } if (!/^[1-9]$/.test(t) || ap.has(+t - 1)) return; if (b.has(+t - 1)) { chiudi(m.chat); return x.rispondi(`💥 Bomba! Perdi ${num(n)} ${d}\n\n${dis(1)}`) } ap.add(+t - 1); rinnova(m.chat, g, 90); if (ap.size === 6) { chiudi(m.chat); const v = n * 28; await premia(x, v); return x.rispondi(`🏆 PERFETTO! *${num(v)}* ${d}`) } await x.rispondi(`${dis()}\n\nVale *${num(n * MOL[ap.size])}* ${d}. Un altro numero o *stop*?`) }; await m.rispondi(`💣 *CAMPO MINATO* · ${num(n)} ${d}\n\n${dis()}\n\nScrivi un numero. 3 caselle esplodono!`) })
  const SCF = { sasso: 'forbice', carta: 'sasso', forbice: 'carta' }, EM = { sasso: '🪨', carta: '📄', forbice: '✂️' }
  bot.cmd(['scf', 'sassocartaforbice', 'morra'], { cat: 'giochi', pausa: 4, desc: 'Sasso, carta, forbice', uso: 'sasso' }, async m => { let s = pulisci(m.arg[0]); if (s === 'forbici') s = 'forbice'; if (!Object.hasOwn(SCF, s)) stop(`Esempio: *${P()}scf sasso*`); const b = scegli(Object.keys(SCF)), v = SCF[s] === b; if (v) await premia(m, 50); await m.rispondi(`${EM[s]} contro ${EM[b]}\n${s === b ? '🤝 Pari!' : v ? `🏆 Vinci! +50 ${d}` : '😎 Vinco io!'}`) })
  /* duello con puntata: serve il consenso dell'altro */
  const sfide = new Map()
  bot.cmd(['duello', 'sfida'], { ...G, pausa: 10, desc: 'Sfida qualcuno e punta', uso: '@persona 200' }, m => { const i = m.persona(); if (i === m.chi || bot.isIo(i)) stop('Scegli un avversario.'); const n = bot.punta(m, m.arg.filter(a => !a.startsWith('@')).at(-1)); sfide.set(m.chat + i, { da: m.chi, n, t: Date.now() }); return m.rispondi(`⚔️ ${tag(i)}, ${m.nome} ti sfida per *${num(n)}* ${d}!\nScrivi *${P()}combatti* entro 2 minuti`, { menziona: [i] }) })
  bot.cmd(['combatti'], { ...G, desc: 'Accetti il duello' }, async m => { const k = m.chat + m.chi, s = sfide.get(k); sfide.delete(k); if (!s || Date.now() - s.t > 12e4) stop('Nessuna sfida per te.'); const a = bot.utente(s.da); if (a.soldi < s.n || m.u.soldi < s.n) stop('Uno dei due non ha abbastanza gemme.'); let va = 100, vb = 100; const r = []; while (va > 0 && vb > 0) { const x = tra(12, 40); if (r.length % 2 ^ 0) { va -= x; r.push(`${scegli(['⚔️', '🔥', '🥊'])} ${m.nome} colpisce: −${x}`) } else { vb -= x; r.push(`${scegli(['🏹', '⚡', '🗡️'])} ${bot.nome(s.da)} colpisce: −${x}`) } } const vin = va > 0 ? s.da : m.chi, per = vin === m.chi ? s.da : m.chi; bot.utente(vin).soldi += s.n; bot.utente(per).soldi -= s.n; if (vin === m.chi) await bot.emetti('vittoria', m); await m.scrivi(`⚔️ *DUELLO*\n\n${r.join('\n')}\n\n🏆 Vince ${tag(vin)}: +${num(s.n)} ${d}`, { menziona: [vin] }) })
  /* carte collezionabili originali: niente marchi o personaggi esistenti */
  const CARTE = [
    { nome: 'Volpe del Vento', rarita: 'Comune', potenza: 22, emoji: '🦊' },
    { nome: 'Custode dei Funghi', rarita: 'Comune', potenza: 25, emoji: '🍄' },
    { nome: 'Orso delle Nuvole', rarita: 'Comune', potenza: 28, emoji: '☁️' },
    { nome: 'Sirena di Smeraldo', rarita: 'Rara', potenza: 43, emoji: '🧜' },
    { nome: 'Golem di Rame', rarita: 'Rara', potenza: 47, emoji: '🗿' },
    { nome: 'Fenice di Vetro', rarita: 'Epica', potenza: 62, emoji: '🔥' },
    { nome: 'Lupo delle Comete', rarita: 'Epica', potenza: 67, emoji: '🐺' },
    { nome: 'Drago di Nebbia', rarita: 'Leggendaria', potenza: 82, emoji: '🐉' }
  ]
  const sfideCarte = new Map()
  const possedute = u => CARTE.flatMap((c, i) => Array.from({ length: Math.min(20, Math.max(0, Number(u.inv.carte?.[i]) || 0)) }, () => ({ ...c, id: i })))
  const pescaCarta = () => { const tiro = tra(1, 100), fascia = tiro <= 60 ? CARTE.slice(0, 3) : tiro <= 88 ? CARTE.slice(3, 5) : tiro <= 98 ? CARTE.slice(5, 7) : CARTE.slice(7); return scegli(fascia) }
  bot.cmd(['pacchettocarte'], { ...G, pausa: 10, desc: 'Apri un pacchetto di due carte originali' }, async m => {
    const prezzo = 100
    if (m.u.soldi < prezzo) stop(`💎 Servono ${prezzo} gemme per un pacchetto.`)
    m.u.soldi -= prezzo
    m.u.inv.carte ??= {}
    const trovate = [pescaCarta(), pescaCarta()]
    for (const carta of trovate) {
      const id = CARTE.indexOf(carta)
      m.u.inv.carte[id] = (Number(m.u.inv.carte[id]) || 0) + 1
    }
    return m.rispondi(`🎴 *PACCHETTO APERTO*\n${trovate.map(c => `${c.emoji} *${c.nome}* · ${c.rarita}`).join('\n')}\n\n💎 −${prezzo} · Collezione: *${possedute(m.u).length}* carte`)
  })
  bot.cmd(['albumcarte'], { ...G, desc: 'Mostra l’album delle carte originali raccolte' }, m => {
    const raccolte = m.u.inv.carte || {}, totale = possedute(m.u).length, tipi = CARTE.filter((_, i) => Number(raccolte[i]) > 0).length
    return m.rispondi(`📚 *ALBUM DELLE CREATURE*\n${CARTE.map((c, i) => `${Number(raccolte[i]) > 0 ? c.emoji : '⬜'} ${c.nome} · ${c.rarita} · ${Number(raccolte[i]) || 'da scoprire'}`).join('\n')}\n\n${tipi}/${CARTE.length} tipi · ${totale} carte · Pacchetto: *${P()}pacchettocarte*`)
  })
  bot.cmd(['sfidacarte'], { ...G, pausa: 5, desc: 'Sfida una persona a un duello di carte', uso: '@persona' }, m => {
    const avversario = m.persona()
    if (avversario === m.chi || bot.isIo(avversario)) stop('🎴 Scegli un avversario diverso da te.')
    if (!possedute(m.u).length) stop(`🎴 Prima raccogli una carta con *${P()}pacchettocarte*.`)
    if (!possedute(bot.utente(avversario)).length) stop('🎴 L’avversario deve avere almeno una carta nel suo album.')
    for (const [k, s] of sfideCarte) if (Date.now() - s.t > 12e4) sfideCarte.delete(k)
    if (sfideCarte.size >= 500) stop('🎴 Ci sono troppe sfide in attesa. Riprova tra poco.')
    sfideCarte.set(`${m.chat}|${avversario}`, { da: m.chi, chat: m.chat, t: Date.now() })
    return m.rispondi(`🎴 ${tag(avversario)}, ${m.nome} ti sfida a carte!\nAccetta con *${P()}accettacarte* entro 2 minuti.`, { menziona: [avversario] })
  })
  bot.cmd(['accettacarte'], { ...G, desc: 'Accetta il duello di carte' }, async m => {
    const chiave = `${m.chat}|${m.chi}`, sfida = sfideCarte.get(chiave)
    if (!sfida || Date.now() - sfida.t > 12e4) { sfideCarte.delete(chiave); stop('🎴 Non hai una sfida di carte valida in questo gruppo.') }
    sfideCarte.delete(chiave)
    const carteA = possedute(bot.utente(sfida.da)), carteB = possedute(m.u)
    if (!carteA.length || !carteB.length) stop('🎴 Per giocare, entrambi dovete avere almeno una carta.')
    const a = scegli(carteA), b = scegli(carteB), forzaA = a.potenza + tra(0, 20), forzaB = b.potenza + tra(0, 20)
    const vincitore = forzaA === forzaB ? null : forzaA > forzaB ? sfida.da : m.chi
    if (vincitore) { const u = bot.utente(vincitore); u.soldi += 50; u.xp += 20; if (vincitore === m.chi) await bot.emetti('vittoria', m) }
    return m.scrivi(`🎴 *DUELLO DELLE CREATURE*\n${tag(sfida.da)}: ${a.emoji} *${a.nome}* · forza ${forzaA}\n${m.tag}: ${b.emoji} *${b.nome}* · forza ${forzaB}\n\n${vincitore ? `🏆 Vince ${tag(vincitore)}: +50 ${d}` : '🤝 Pareggio!'}`, { menziona: [sfida.da, m.chi] })
  })
  /* giochi da serata */
  bot.cmd(['verita'], { ...G, desc: 'Una domanda di verità' }, m => m.rispondi(`🗣️ *VERITÀ* per ${m.nome}\n\n${scegli(VERITA)}`))
  bot.cmd(['obbligo'], { ...G, desc: 'Un obbligo da fare' }, m => m.rispondi(`🎬 *OBBLIGO* per ${m.nome}\n\n${scegli(OBBLIGHI)}`))
  bot.cmd(['bottiglia'], { ...G, pausa: 10, desc: 'Gira la bottiglia: obbligo o verità' }, m => { const i = scegli(attivi(m)); return m.scrivi(`🍾 La bottiglia indica… ${tag(i)}!\n\n*${P()}obbligo* o *${P()}verita*?`, { menziona: [i] }) })
  bot.cmd(['preferisci'], { ...G, pausa: 10, desc: 'Preferiresti… (con sondaggio)' }, m => { const [a, b] = scegli(PREFERISCI).split(' o '); return m.scrivi({ poll: { name: '🤔 Preferiresti…', values: [a, b], selectableCount: 1 } }) })
  const attivi = m => { const l = bot.membri(m.chat).filter(i => !bot.isIo(i)), a = l.filter(i => Date.now() - (bot.db.leggi('membro', m.chat + '|' + i)?.ultimo || 0) < 3 * 864e5); return a.length > 1 ? a : l }
  bot.attivi = attivi
}
