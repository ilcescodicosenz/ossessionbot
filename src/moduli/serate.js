// Per un gruppo di adulti che vuole conoscersi: appuntamento al buio, bluff, delitto, borsa delle persone, chi c'è stasera.
import { stop } from '../core.js'
import { tag, tra, caso, scegli, mescola, num, pulisci, taglia, durata, barra } from '../util.js'
const CHI = `Chi di voi si perderebbe a un addio al nubilato?
Chi di voi direbbe «arrivo» essendo ancora sotto la doccia?
Chi di voi legge i messaggi e non risponde?
Chi di voi tornerebbe con l’ex?
Chi di voi farebbe amicizia anche al funerale di uno sconosciuto?
Chi di voi spende tutto lo stipendio in cene?
Chi di voi sa mantenere un segreto?
Chi di voi mollerebbe tutto per trasferirsi all’estero?
Chi di voi inizia una rissa e poi la fa finire agli altri?
Chi di voi al primo appuntamento parla solo di sé?
Chi di voi sposerebbe qualcuno conosciuto da un mese?
Chi di voi ha più scheletri nell’armadio?
Chi di voi chiamereste alle tre di notte per un guaio?
Chi di voi controlla il telefono del partner?
Chi di voi è più bravo a mentire?
Chi di voi diventerebbe ricco per primo?
Chi di voi piange ai matrimoni?
Chi di voi ha il fascino di chi non lo sa?
Chi di voi flirta senza accorgersene?
Chi di voi sparisce appena la cosa si fa seria?`.split('\n')
const TABU = 'gelosia:amore,partner,tradire,sospetto|mutuo:casa,banca,soldi,rate|suocera:madre,moglie,marito,parente|aperitivo:spritz,bere,serata,bar|colloquio:lavoro,azienda,curriculum,domande|ex:fidanzato,passato,storia,lasciare|trasloco:casa,scatole,mobili,camion|insonnia:dormire,notte,letto,sonno|divorzio:matrimonio,avvocato,separare,moglie|promessa:giurare,mantenere,parola,dire|vino:rosso,bianco,uva,bottiglia|palestra:pesi,allenarsi,muscoli,sport|segreto:nascondere,dire,nessuno,sapere|autovelox:multa,macchina,velocità,strada|stipendio:soldi,lavoro,mese,pagare|karaoke:cantare,microfono,canzone,serata|coinquilino:casa,affitto,stanza,vivere|appuntamento:uscire,incontro,ora,coppia|commercialista:tasse,soldi,fatture,numeri|tatuaggio:pelle,ago,disegno,inchiostro|vicino:casa,porta,rumore,palazzo|dieta:mangiare,peso,cibo,fame|testimone:matrimonio,sposi,tribunale,vedere|bugia:verità,falso,mentire,dire|weekend:sabato,domenica,settimana,riposo'.split('|').map(x => { const [p, v] = x.split(':'); return [p, v.split(',')] })
const SOSP = ['l’Avvocato Perri', 'la Contessa', 'il Barista Nino', 'la Dottoressa Greco', 'il DJ Kaos', 'il Notaio Bruno', 'la Vedova Spina', 'il Gioielliere'], POSTI = ['in terrazza', 'in cantina', 'al bancone', 'nel parcheggio', 'in biblioteca', 'nel privé'], ARMI = ['una bottiglia rotta', 'un cavatappi', 'una sciarpa di seta', 'un posacenere di marmo', 'un candelabro', 'delle gocce misteriose']
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', S = { cat: 'serate', gruppo: 1 }, prof = i => bot.db.leggi('utente', bot.id(i))?.profilo, adulto = i => prof(i)?.eta >= 18
  const gara = (m, sec, dopo) => { if (bot.partite.has(m.chat)) stop('🎮 C’è già una partita in corso.'); const g = { da: m.chi }; bot.partite.set(m.chat, g); g.vivo = () => bot.partite.get(m.chat) === g; g.via = () => { clearTimeout(g.timer); if (g.vivo()) bot.partite.delete(m.chat) }; g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(dopo(g)).catch(e => { g.via(); bot.guasto('serate', e) }) }, sec * 1000); g.timer.unref?.(); return g }

  bot.gara = gara
  /* tempo per entrare in un gioco: uguale per tutti, con un richiamo quando manca mezzo minuto */
  bot.ENTRATA = 80
  bot.richiamo = (chat, g, chi, emo = '⏳') => { const x = setTimeout(() => { if (bot.partite.get(chat) !== g || !g.apre?.()) return; const l = [...chi()]; bot.manda(chat, `${emo} Mancano *30 secondi*. ${l.length ? `${l.length === 1 ? 'Per ora c’è solo' : `Siete in *${l.length}*:`} ${l.slice(0, 20).map(i => bot.nome(i)).join(', ')}.` : 'Ancora nessuno.'}\nChi manca scriva *io*.`, { auto: true }).catch(() => { }) }, (bot.ENTRATA - 30) * 1000); x.unref?.() }
  /* ---------- chi c'è stasera ---------- */
  bot.cmd(['stasera'], { ...S, desc: 'Chi è libero stasera: segnati e vedi gli altri', uso: 'io dopo le 21, zona Rende' }, m => {
    const g = bot.oraLocale(Date.now() - 5 * 36e5).giorno; if (m.c.stasera?.g !== g) m.c.stasera = { g, l: {} }; const l = m.c.stasera.l, a = pulisci(m.arg[0])
    if (a === 'no') { delete l[m.chi]; return m.rispondi('👌 Ti ho tolto.') } if (a) { l[m.chi] = taglia(m.resto.replace(/^(io|si|sì)\b[\s,]*/i, '').replace(/[*_~]/g, '') || 'ci sono', 70) }
    const v = Object.entries(l); if (!v.length) return m.rispondi(`🌃 Ancora nessuno per stasera. Comincia tu: *${P()}stasera io dopo le 21, zona Rende*`)
    return m.scrivi(`🌃 *STASERA CI SONO*\n\n${v.map(([i, t]) => `▸ ${tag(i)} · ${t}`).join('\n')}\n\n${v.length >= 3 ? `Siete in *${v.length}*: manca solo il posto. *${P()}uscita Aperitivo | ${String(bot.oraLocale().g).padStart(2, '0')}/${String(bot.oraLocale().m).padStart(2, '0')} 21:30 | dove*` : `Ci sei? *${P()}stasera io*`}`, { menziona: a ? v.map(x => x[0]).filter(i => i !== m.chi).slice(0, 15) : [] })
  })

  /* ---------- appuntamento al buio: chat anonima, i nomi escono solo se lo vogliono entrambi ---------- */
  const coda = new Map(), coppie = new Map(), visti = new Map(), PR = { cat: 'serate', privato: 1 }
  bot.buio = { coda, coppie }
  const fine = async (i, t) => { const c = coppie.get(i); if (!c || c.fase) return; clearTimeout(c.timer); for (const x of c.p) await bot.manda(x, `${t}\n\nVuoi scoprire chi era? Rispondi *sì* o *no*.\nI nomi escono solo se dite sì tutti e due.`).catch(() => { }); c.fase = 'voto'; c.voti = {}; c.timer = setTimeout(() => c.p.forEach(x => { if (coppie.get(x) === c) coppie.delete(x) }), 36e5); c.timer.unref?.() }
  bot.cmd(['albuio', 'buio'], { ...PR, pausa: 10, desc: 'Appuntamento al buio: 15 minuti di chat anonima con qualcuno del gruppo (18+)' }, async m => {
    if (!adulto(m.chi)) stop(`🔞 Serve la tua scheda da maggiorenne: *${P()}iosono*`); if (bot.db.leggi('no_buio', m.chi)) stop('Non puoi più usare gli appuntamenti al buio.'); if (coppie.has(m.chi)) stop(`Sei già in una chat. Per uscire: *${P()}lasciabuio*`)
    const io = prof(m.chi), stessi = i => [...bot.gruppi.keys()].some(g => bot.parte(g, i) && bot.parte(g, m.chi)); for (const [i, x] of coda) if (Date.now() - x > 36e5) coda.delete(i)
    const l = [...coda.keys()].filter(i => i !== m.chi && adulto(i) && stessi(i) && Math.abs(prof(i).eta - io.eta) <= 12 && visti.get([i, m.chi].sort().join()) !== bot.oraLocale().giorno).sort((a, b) => Math.abs(prof(a).eta - io.eta) - Math.abs(prof(b).eta - io.eta))
    if (!l.length) { coda.set(m.chi, Date.now()); return m.rispondi('🌑 Sei in attesa. Appena arriva qualcun altro ti scrivo io (resto in ascolto per un’ora).\n\nFallo sapere nel gruppo, senza dire che sei tu.') }
    const o = l[0]; coda.delete(o); coda.delete(m.chi); const c = { p: [m.chi, o], reg: [], t: Date.now() }; coppie.set(o, c); coppie.set(m.chi, c); visti.set(c.p.slice().sort().join(), bot.oraLocale().giorno); c.timer = setTimeout(() => fine(m.chi, '⌛ *I 15 minuti sono finiti.*').catch(e => bot.guasto('buio', e)), 9e5); c.timer.unref?.()
    const com = prof(o).interessi.filter(x => io.interessi.some(y => pulisci(x) === pulisci(y)))
    for (const i of c.p) await bot.manda(i, `🌑 *SEI AL BUIO*\n\nDall’altra parte c’è una persona del gruppo. Avete 15 minuti: scrivimi e io le passo i messaggi, senza nome.${com.length ? `\n\n💡 Avete in comune: *${com.join(', ')}*` : ''}\n\n▸ solo testo, niente link né numeri\n▸ *${P()}lasciabuio* per chiudere\n▸ *${P()}segnalabuio* se qualcuno esagera: gli ultimi messaggi arrivano al proprietario`)
  })
  bot.cmd(['lasciabuio'], { ...PR, desc: 'Esci dalla chat al buio o dall’attesa' }, async m => { if (coda.delete(m.chi)) return m.rispondi('👌 Non sei più in attesa.'); const c = coppie.get(m.chi); if (!c || c.fase) stop('Non sei in nessuna chat.'); await fine(m.chi, '🚪 *La chat è stata chiusa.*') })
  bot.cmd(['segnalabuio'], { ...PR, desc: 'Segnala la persona con cui stai parlando al buio' }, async m => { const c = coppie.get(m.chi); if (!c) stop('Non sei in nessuna chat.'); clearTimeout(c.timer); c.p.forEach(x => coppie.delete(x)); const o = c.p.find(x => x !== m.chi); await bot.avvisaOwner(`🚩 *Segnalazione dal buio*\nDa: ${bot.nome(m.chi)}\nSu: ${bot.nome(o)} (codice ${prof(o)?.codice || '—'})\n\n${c.reg.slice(-10).map(([i, t]) => `${bot.nome(i)}: ${t}`).join('\n') || 'Nessun messaggio.'}\n\nPer escluderlo: *${P()}bloccabuio ${prof(o)?.codice || ''}*`); await m.rispondi('🚩 Segnalato. La chat è chiusa e non lo incontrerai più oggi.'); await bot.manda(o, '🚪 La chat è stata chiusa.') })
  bot.cmd(['bloccabuio'], { cat: 'proprietario', owner: 1, desc: 'Esclude qualcuno dagli appuntamenti al buio (rifallo per riammetterlo)', uso: 'codice scheda' }, m => { const i = bot.db.leggi('codice', String(m.arg[0] || '').toUpperCase())?.id; if (!i) stop('Codice non trovato.'); if (bot.db.leggi('no_buio', i)) { bot.db.elimina('no_buio', i); return m.rispondi('✅ Riammesso.') } bot.db.doc('no_buio', i).t = Date.now(); coda.delete(i); return m.rispondi('⛔ Escluso.') })
  bot.ogniMessaggio(async m => {
    if (m.gruppo || m.raw.key.fromMe || m.testo.startsWith(P())) return; const c = coppie.get(m.chi); if (!c) return
    const o = c.p.find(x => x !== m.chi)
    if (c.fase === 'voto') { const t = pulisci(m.testo); if (!['si', 'no'].includes(t)) return; c.voti[m.chi] = t; if (Object.keys(c.voti).length < 2) { await m.rispondi('🤐 Segnato. Vediamo cosa dice l’altra persona.'); return false } clearTimeout(c.timer); c.p.forEach(x => coppie.delete(x)); const ok = Object.values(c.voti).every(x => x === 'si'); for (const x of c.p) { const y = prof(c.p.find(z => z !== x)); await bot.manda(x, ok && y ? `💡 *LUCI ACCESE!* Era *${y.nome}*, ${y.eta} anni, ${y.zona}.\nCodice scheda: ${y.codice}. Ora tocca a voi.` : '🌑 Resta un mistero. Capita anche questo.') } return false }
    if (!m.testo) { await m.rispondi('🌑 Solo testo, qui.'); return false }
    if (/https?:|www\.|\.(com|it|me|net)\b/i.test(m.testo) || /(?:\d[\s.-]?){7,}/.test(m.testo) || /(^|\s)@\w{3,}/.test(m.testo)) { await m.rispondi('🌑 Niente link, numeri o profili: i nomi escono alla fine, se volete tutti e due.'); return false }
    c.reg.push([m.chi, taglia(m.testo, 300)]); c.reg = c.reg.slice(-20); await bot.manda(o, { text: `🌑 ${taglia(m.testo, 1000)}`, mentions: [] }); return false
  }, true)

  /* ---------- bluff ---------- */
  bot.cmd(['bluff', 'dueverita'], { cat: 'serate', privato: 1, pausa: 60, desc: 'Due verità e una bugia: me le scrivi in privato, il gruppo deve scoprire la bugia', uso: 'ho vissuto a Londra | so ballare il tango | ho incontrato Vasco' }, async m => {
    let t = m.resto; const gr = [...bot.gruppi.keys()].filter(g => bot.parte(g, m.chi) && !bot.chat(g).spento); if (!gr.length) stop('Non siamo in nessun gruppo insieme.'); let g = gr[0]; if (gr.length > 1) { const n = /^(\d+)\s+/.exec(t); if (!n || !gr[n[1] - 1]) stop(`In quale gruppo? Metti il numero davanti:\n${gr.map((x, i) => `${i + 1}. ${bot.gruppi.get(x).subject}`).join('\n')}`); g = gr[n[1] - 1]; t = t.slice(n[0].length) }
    const f = t.split('|').map(x => taglia(x.trim(), 120)).filter(Boolean); if (f.length !== 3) stop(`Scrivi tre frasi separate da | e metti la *bugia per ultima*:\n*${P()}bluff vera | vera | bugia*`)
    const mm = { chat: g, chi: m.chi }, r = mescola(f), voti = new Map(), x = gara(mm, 180, async z => { z.via(); const giu = [...voti].filter(([, v]) => r[v] === f[2]).map(v => v[0]), ing = voti.size - giu.length; giu.forEach(i => { bot.utente(i).soldi += 200 }); m.u.soldi += ing * 150; await bot.manda(g, `🎭 *LA BUGIA ERA…*\n«${f[2]}»\n\n${giu.length ? `🎯 L’hanno scoperta: ${giu.map(tag).join(' ')} (+200 ${d})` : '😈 Non l’ha scoperta nessuno!'}\n${ing ? `${tag(m.chi)} ha ingannato ${ing} ${ing === 1 ? 'persona' : 'persone'}: +${ing * 150} ${d}` : ''}`, { menziona: [...giu, m.chi] }) })
    x.testo = async (y, q) => { if (y.chi === m.chi || voti.has(y.chi) || !/^[1-3]$/.test(q)) return; voti.set(y.chi, q - 1); await y.reagisci('🎭') }
    await bot.manda(g, `🎭 *BLUFF DI ${bot.nome(m.chi).toUpperCase()}*\nDue sono vere, una è una bugia:\n\n${r.map((y, i) => `*${i + 1}.* ${y}`).join('\n')}\n\nScrivete il numero della *bugia*. 3 minuti, un voto a testa.`); await m.rispondi('🎭 Pubblicato. Faccia seria.')
  })

  /* ---------- chi di voi ---------- */
  bot.cmd(['chidivoi'], { ...S, pausa: 20, desc: 'Chi di voi…? Si vota taggando, un minuto e mezzo di tempo' }, async m => { const q = bot.freschi(m.chat, 'chidivoi', CHI), v = new Map(), g = gara(m, 90, async z => { z.via(); const c = {}; for (const i of v.values()) c[i] = (c[i] || 0) + 1; const l = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5); await bot.manda(m.chat, l.length ? `🫵 *${q}*\n\n${l.map(([i, n], k) => `${k ? '▸' : '👑'} ${tag(i)} ${barra(n, v.size, 8)} ${n}`).join('\n')}\n\nIl popolo ha deciso.` : '🫵 Nessuno ha avuto il coraggio di votare.', { menziona: l.map(x => x[0]) }) }); g.testo = async x => { const i = x.citati.find(y => !bot.isIo(y) && bot.parte(m.chat, y)); if (!i) return; v.set(x.chi, i); await x.reagisci('🗳️') }; await m.scrivi(`🫵 *${q}*\n\nTaggate una persona. 90 secondi, vale l’ultimo voto.`) })

  /* ---------- delitto: indizi generati ogni volta, una sola soluzione possibile ---------- */
  const perm = n => n === 1 ? [[0]] : perm(n - 1).flatMap(p => Array.from({ length: n }, (_, k) => [...p.slice(0, k), n - 1, ...p.slice(k)])), P4 = perm(4)
  const inventa = () => {
    const s = mescola(SOSP).slice(0, 4), l = mescola(POSTI).slice(0, 4), o = mescola(ARMI).slice(0, 4), L = scegli(P4), O = scegli(P4), arma = caso(4), reo = O.indexOf(arma), I = []
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { if (L[i] === k) { if (i !== reo) I.push([`${s[i]} era ${l[k]}`, (x) => x[i] === k]) } else I.push([`${s[i]} non è mai stato/a ${l[k]}`, (x) => x[i] !== k]); if (O[i] !== k && k !== arma) I.push([`${s[i]} non aveva ${o[k]}`, (x, y) => y[i] !== k]); if (k !== arma) { const lu = L[O.indexOf(k)]; if (lu === i) I.push([`chi aveva ${o[k]} si trovava ${l[i]}`, (x, y) => x[y.indexOf(k)] === i]) } }
    I.push([`l’arma del delitto era ${l[L[reo]]}`, (x, y) => x[y.indexOf(arma)] === L[reo]])
    const rei = u => { const r = new Set(); for (const x of P4) for (const y of P4) if (u.every(q => q[1](x, y))) r.add(y.indexOf(arma)); return r }; let u = [], z = mescola(I); while (rei(u).size > 1) u.push(z.pop()); for (const q of [...u]) { const w = u.filter(y => y !== q); if (rei(w).size === 1) u = w }
    return { s, l, o, arma, reo, indizi: mescola(u).map(x => x[0]), soluzioni: rei(u).size, facile: u.length < 5 || rei(u.filter(x => x[0].includes('non aveva'))).size === 1 }
  }
  /* scarta i casi che si risolvono a colpo d’occhio */
  bot.creaDelitto = () => { let c; for (let i = 0; i < 40; i++) { c = inventa(); if (!c.facile) return c } return c }
  bot.cmd(['delitto', 'caso'], { ...S, pausa: 30, desc: 'Un delitto da risolvere con la logica: chi è stato? Un’accusa a testa' }, async m => { const c = bot.creaDelitto(), prov = new Set(), M = t => t[0].toUpperCase() + t.slice(1), g = gara(m, 300, z => { z.via(); return bot.manda(m.chat, `🕯️ Caso archiviato. Il colpevole era *${c.s[c.reo]}*.`) }); g.testo = async (x, t) => { if (!/^[1-4]$/.test(t) || prov.has(x.chi) || !g.vivo()) return; prov.add(x.chi); if (t - 1 !== c.reo) return x.reagisci('❌'); g.via(); x.u.soldi += 600; x.u.xp += 40; await x.rispondi(`🕵️ *CASO RISOLTO* da ${x.nome}!\nÈ stato/a *${c.s[c.reo]}* con ${c.o[c.arma]}.\n+600 ${d}`); await bot.emetti('vittoria', x) }; await m.scrivi(`🕯️ *DELITTO DI MEZZANOTTE*\n\nDurante la festa qualcuno ha colpito il padrone di casa con *${c.o[c.arma]}*.\nQuattro sospettati, ognuno in un posto diverso (${c.l.join(', ')}) e con un oggetto diverso in mano (${c.o.join(', ')}).\n\n${c.s.map((x, i) => `*${i + 1}.* ${M(x)}`).join('\n')}\n\n🔎 *INDIZI*\n${c.indizi.map(x => `▸ ${M(x)}`).join('\n')}\n\nChi aveva l’arma? Scrivete il numero. *Un’accusa a testa*, 5 minuti.`) })

  /* ---------- tabù ---------- */
  bot.cmd(['tabu', 'paroleproibite'], { ...S, pausa: 15, desc: 'Fai indovinare la parola senza dire quelle proibite (te le mando in privato)' }, async m => { const [p, no] = scegli(TABU), tutte = [p, ...no].map(pulisci), g = gara(m, 90, z => { z.via(); return bot.manda(m.chat, `⌛ Tempo! La parola era *${p}*`) }); try { await bot.manda(m.chi, `🤫 Fai indovinare: *${p.toUpperCase()}*\n\nParole vietate:\n${no.map(x => '🚫 ' + x).join('\n')}\n\nScrivi gli indizi nel gruppo. 90 secondi!`) } catch { g.via(); stop(`Non riesco a scriverti in privato. Mandami prima *${P()}menu* in chat.`) } g.testo = async (x, t) => { const w = t.replace(/[^a-z0-9]+/g, ' ').trim().split(' '); if (x.chi === m.chi) { const b = tutte.find(y => w.some(z => z === y || y.length > 4 && z.startsWith(y.slice(0, -1)))); if (b) { g.via(); return m.scrivi(`🚨 *TABÙ!* ${m.nome} ha detto «${b}». La parola era *${p}*.`) } return } if (!w.includes(tutte[0]) || !g.vivo()) return; g.via(); x.u.soldi += 200; m.u.soldi += 200; await x.rispondi(`🎯 *${p.toUpperCase()}!* +200 ${d} a ${x.nome} e a ${m.nome}`); await bot.emetti('vittoria', x) }; await m.scrivi(`🚫 *TABÙ*\n${m.tag} ha una parola da farvi indovinare. 90 secondi, via!`, { menziona: [m.chi] }) })

  /* ---------- la borsa delle persone ---------- */
  const B = c => c.borsa ??= {}, tit = (c, i) => B(c)[i] ??= { p: 100, s: [100], m: null }, lim = x => Math.max(5, Math.min(5000, x)), freccia = s => { const a = s[0], b = s.at(-1); return b > a * 1.005 ? `🟢 +${((b / a - 1) * 100).toFixed(1).replace('.', ',')}%` : b < a * .995 ? `🔴 ${((b / a - 1) * 100).toFixed(1).replace('.', ',')}%` : '⚪ 0%' }
  bot.muoviBorsa = chat => { const c = bot.chat(chat), l = bot.membri(chat).filter(i => !bot.isIo(i) && !(c.noBorsa || []).includes(i)).map(i => [i, bot.db.leggi('membro', chat + '|' + i)]).filter(x => x[1]?.msg > 0).slice(0, 300), q = l.map(([i, x]) => { const t = tit(c, i), n = t.m === null ? 0 : Math.max(0, x.msg - t.m); t.m = x.msg; return [t, Math.min(n, 60)] }), med = q.reduce((a, x) => a + x[1], 0) / (q.length || 1); for (const [t, n] of q) { const att = Math.max(-.03, Math.min(.06, (n - med) / (med + 6) * .05)), casa = Math.max(-.01, Math.min(.01, (100 - t.p) / t.p * .01)), rum = (caso(301) - 150) / 1e4; t.p = +lim(t.p * (1 + (med ? att : 0) + casa + rum)).toFixed(2); t.s.push(t.p); if (t.s.length > 48) t.s.shift() } }
  let oraB = null; bot.ogniMinuto(() => { const l = bot.oraLocale(), k = l.giorno + l.h; if (oraB === null) { oraB = k; return } if (k === oraB) return; oraB = k; for (const g of bot.gruppi.keys()) { const c = bot.db.leggi('chat', g); if (c?.borsa && !c.spento) bot.muoviBorsa(g) } })
  const paga = (m, n) => { m.u.soldi += n }, port = m => m.mb.az ??= {}
  bot.cmd(['borsa', 'mercato'], { ...S, pausa: 5, desc: 'La borsa del gruppo: ogni persona è un titolo che sale se è attiva', uso: '@persona' }, async m => {
    const i = m.persona(false), c = m.c; if (!c.borsa) { B(c); bot.muoviBorsa(m.chat) }
    if (i) { if (!B(c)[i]) stop('Non è ancora quotato/a.'); const t = B(c)[i], tx = `📈 *${bot.nome(i)}*\nQuotazione: *${t.p.toFixed(2).replace('.', ',')}* ${d}\nUltime ${t.s.length} ore: ${freccia(t.s)}\n\n*${P()}azioni compra 5 @persona*`, img = await bot.carta?.borsa(i, t.s).catch(() => null); return m.rispondi(img ? { image: img, caption: tx } : tx) }
    const l = Object.entries(B(c)).filter(x => bot.parte(m.chat, x[0])).sort((a, b) => b[1].p - a[1].p); if (!l.length) stop('📊 La borsa apre appena qualcuno scrive nel gruppo.'); return m.rispondi(`📊 *BORSA DEL GRUPPO*\n\n${l.slice(0, 12).map(([x, t], k) => `${k + 1}. *${bot.nome(x)}* · ${t.p.toFixed(1).replace('.', ',')} · ${freccia(t.s.slice(-24))}`).join('\n')}\n\nChi scrive sale, chi sparisce scende. Si muove ogni ora.\n*${P()}azioni compra 5 @persona* · *${P()}azioni* per le tue`)
  })
  bot.cmd(['azioni'], { ...S, pausa: 3, desc: 'Compra e vendi le azioni delle persone (gemme finte)', uso: 'compra 5 @persona' }, m => {
    const c = m.c, a = pulisci(m.arg[0]), az = port(m); B(c)
    if (a === 'fuori') { const l = c.noBorsa ??= []; if (!l.includes(m.chi)) l.push(m.chi); delete c.borsa[m.chi]; for (const [k, v] of bot.db.tutti('membro')) if (k.startsWith(m.chat + '|') && v.az?.[m.chi]) { bot.utente(k.split('|')[1]).soldi += v.az[m.chi] * 100; delete v.az[m.chi]; bot.db.tocca('membro', k) } return m.rispondi('🚪 Non sei più quotato/a. Chi aveva tue azioni è stato rimborsato.') }
    if (!['compra', 'vendi'].includes(a)) { const l = Object.entries(az).filter(x => x[1] > 0), v = l.reduce((s, [i, n]) => s + n * (B(c)[i]?.p || 0), 0); return m.rispondi(l.length ? `💼 *IL TUO PORTAFOGLIO*\n\n${l.map(([i, n]) => `▸ *${bot.nome(i)}* ×${n} · ${num(n * (B(c)[i]?.p || 0))} ${d}`).join('\n')}\n\nValore: *${num(v)}* ${d}` : `💼 Nessuna azione. *${P()}borsa* per vedere i titoli, *${P()}azioni compra 5 @persona* per comprare.`) }
    const i = m.persona(), n = Math.floor(+m.arg.filter(x => /^\d{1,4}$/.test(x))[0]); if (i === m.chi) stop('🚫 Non puoi scambiare le tue: si chiama insider trading.'); if (!(n >= 1 && n <= 200)) stop('Quante? Da 1 a 200.'); if (bot.isIo(i) || (c.noBorsa || []).includes(i) || !bot.parte(m.chat, i) && a === 'compra') stop('Non è quotato/a.'); const t = tit(c, i)
    if (a === 'compra') { if ((az[i] || 0) + n > 500) stop('Massimo 500 azioni per persona.'); let k = 0, p = t.p; for (let x = 0; x < n; x++) { k += p; p = lim(p * 1.004) } k = Math.ceil(k); if (m.u.soldi < k) stop(`Servono *${num(k)}* ${d}, in tasca hai ${num(m.u.soldi)}.`); m.u.soldi -= k; az[i] = (az[i] || 0) + n; t.p = +p.toFixed(2); return m.rispondi(`🟢 Comprate *${n}* azioni di *${bot.nome(i)}* per ${num(k)} ${d}\nNuovo prezzo: ${t.p.toFixed(2).replace('.', ',')}`) }
    if ((az[i] || 0) < n) stop(`Ne hai ${az[i] || 0}.`); let k = 0, p = t.p; for (let x = 0; x < n; x++) { p = lim(p / 1.004); k += p } k = Math.floor(k * .98); if (!(az[i] -= n)) delete az[i]; t.p = +p.toFixed(2); paga(m, k); return m.rispondi(`🔴 Vendute *${n}* azioni di *${bot.nome(i)}* per ${num(k)} ${d}\nNuovo prezzo: ${t.p.toFixed(2).replace('.', ',')}`)
  })
  /* ---------- trovare un comando tra tanti ---------- */
  bot.cmd(['cerca', 'trovacomando'], { cat: 'gruppo', pausa: 2, desc: 'Trova il comando giusto da una parola', uso: 'foto' }, m => { const q = pulisci(m.resto); if (q.length < 2) stop(`Cosa vuoi fare? Esempio: *${P()}cerca foto*`); const w = q.split(/\s+/), l = [...bot.comandi.values()].filter(c => (m.owner || !c.owner) && (m.vip || !c.admin) && !bot.spentoOra(c)).map(c => { const n = pulisci([c.nome, ...c.alias].join(' ')), t = pulisci(c.desc); return [c, w.reduce((a, x) => a + (n.split(' ').includes(x) ? 5 : n.includes(x) ? 3 : t.includes(x) ? 2 : 0), 0)] }).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 10); return m.rispondi(l.length ? `🔎 *${taglia(m.resto, 30)}*\n\n${l.map(([c]) => `*${P()}${c.nome}*${c.uso ? ` _${c.uso}_` : ''}\n${c.desc}`).join('\n')}` : `Niente. Prova con un’altra parola o *${P()}menu*`) })
}
