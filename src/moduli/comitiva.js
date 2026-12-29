// Giochi da comitiva: si gioca parlando. Io non ho mai, nomi cose e città, fazioni, la bottiglia. Niente iscrizione: chi arriva dopo entra comunque.
import { parolePronte } from '../ncc.js'
import { stop } from '../core.js'
import { tag, caso, scegli, mescola, num, pulisci, taglia, barra, vuole } from '../util.js'
import { VERITA, OBBLIGHI } from '../dati.js'
const MAI = `letto le chat del partner di nascosto
detto «sto arrivando» dal divano
finto di non vedere qualcuno per strada
mandato un messaggio alla persona sbagliata, che era proprio quella sbagliata
lasciato qualcuno con un messaggio
riscritto a un ex dopo mezzanotte
finto di stare male per non uscire
cercato su internet una persona prima di un appuntamento
dato un numero falso
pianto per un film e dato la colpa all’allergia
riciclato un regalo
ridato un regalo alla stessa persona che l’aveva fatto
detto «ti chiamo io» senza nessuna intenzione di chiamare
preso una cotta per qualcuno di questo gruppo
preso una multa e nascosto il verbale in famiglia
fatto finta di capire una battuta
mangiato di nascosto per non dividere
guardato una storia da un altro profilo, di nascosto
detto «ti amo» con qualche dubbio
sperato che un’uscita saltasse, e poi è saltata
dimenticato un nome proprio durante le presentazioni
parlato male di qualcuno che stava proprio lì dietro
portato a casa un bicchiere da un locale
silenziato questo gruppo
lasciato qualcuno in visualizzato apposta
fatto più di cento chilometri per vedere una persona
cantato a squarciagola in macchina e incrociato lo sguardo di un altro
cambiato strada per non salutare un parente
inventato un impegno per andare via da una cena
avuto due appuntamenti nello stesso giorno
detto «ho già mangiato» a casa dei parenti, inutilmente
ascoltato la conversazione del tavolo accanto fino alla fine
fatto pace solo per fame
comprato una cosa costosa e detto che era in sconto
fatto il bagno a Paola di notte
sbagliato strada e dato la colpa al navigatore
scritto un messaggio lunghissimo e poi mandato «ok»
messo mi piace per sbaglio a una foto di tre anni prima
dormito a un matrimonio
promesso «da lunedì comincio» più di tre lunedì di fila`.split('\n')
const CAT = `una cosa che si mangia
un nome di donna
un nome di uomo
una città, dove vuoi
uno Stato o una regione
un animale
un mestiere
una cosa che trovi in una borsa
una cosa che hai in casa e non usi
un difetto che non sopporti
un motivo per lasciare qualcuno
una scusa per non uscire
una cosa che non presteresti mai
un soprannome da paese
una cosa da portare in montagna
una cosa che trovi in macchina
un cantante o un gruppo
un film o una serie
un regalo sbagliato
una cosa che si fa di domenica
una cosa che ti fa perdere la pazienza
un complimento`.split('\n')
const LATI = `Mare|Sila
Cosenza|Rende
Splittare il conto|Paga chi ha invitato
Chiamata|Messaggio
Puntuali|In ritardo ma belli
Amici con l’ex: si può|Amici con l’ex: fantascienza
Cena fuori|Cena a casa e nessuno guida
Colpo di fulmine|Prima amici
Matrimonio con 300 invitati|In dieci e viaggio lungo
Vocali da tre minuti|Tre righe scritte
Dire sempre la verità|Certe cose meglio non saperle
Vivere in città|Casa in campagna
Convivere prima|Prima il matrimonio
Partire domani senza programma|Tutto prenotato da mesi
Uscire il venerdì|Uscire il sabato
Panettone|Pandoro
Il telefono del partner non si tocca|Chi non ha niente da nascondere lo lascia sul tavolo
Restare in Calabria|Andare via e tornare d’estate
Chi ama perdona|Chi ama non lo fa
Cinema|Divano`.split('\n').map(x => x.split('|'))
const VIETATE = /\b(negr|froci|ricchion|mongol|handicap|ritardat|zingar|terron|stupr|suicid|sess|porn|nud[aeio]\b)\w*/i
const CHIACCHIERA = new Set('ma mah mo no ok si boh beh bah dai che chi come cosa ciao ah ahah ahahah ahahahah lol sono siamo sei anche allora ancora adesso aspetta aspe basta bravo brava bravi certo comunque dove domani fatto forse fine grazie giusto guarda la lo le li mamma mia male non niente nono oh perche pero poi pure quando quindi raga ragazzi scusa scusate senti stop tanto ti troppo tu tutti va vabbe vabbene vero'.split(' '))
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', N = { cat: 'serate', gruppo: 1 }, G = { cat: 'giochi', gruppo: 1 }
  const fra = (g, sec, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { g.via(); bot.guasto('comitiva', e) }) }, sec * 1000); g.timer.unref?.() }
  const dice = (m, t, men = []) => bot.manda(m.chat, t, { menziona: men, auto: true }), nomi = l => l.slice(0, 12).map(i => bot.nome(i)).join(', ') + (l.length > 12 ? ` e altri ${l.length - 12}` : '')

  /* ---------- io non ho mai: si scopre chi ha vissuto e chi fa finta di no ---------- */
  bot.cmd(['nonhomai', 'iononhomai', 'mai'], { ...N, pausa: 30, desc: 'Io non ho mai: chi l’ha fatto scrive io' }, async m => {
    const GIRI = 6, q = bot.freschi(m.chat, 'nonhomai', MAI, GIRI), giri = []; let v = new Map(), k = 0, vuoti = 0
    const g = bot.gara(m, 60, () => vedi()); g.nome = 'nonhomai'; g.apre = () => true
    g.testo = async (x, t) => {
      if (bot.isIo(x.chi) || !g.vivo()) return; const e = x.cont?.reactionMessage?.text || ''; if (x.testo.startsWith(P()) && /nonhomai/i.test(x.testo)) return x.reagisci('👀') // ha rifatto il comando: non è una confessione
      const s = /😇|👎|❌|🙅/u.test(e) || x.testo.startsWith(P()) && /^\W*mai\b/i.test(x.testo) || /^(io mai|mai|mai fatto|mai e poi mai|no|io no)$/.test(t) ? 0 : /^(fatto|l'ho fatto|colpevole)$/.test(t) || vuole(t) ? 1 : -1; if (s < 0) return; if (v.get(x.chi) === s) return; v.set(x.chi, s); if (!e) await x.reagisci(s ? '😈' : '😇')
    }
    const frase = () => `*${k + 1} di ${GIRI}* · Io non ho mai *${q[k]}*.`, manda = async t => { g.annuncio = (await dice(m, t))?.key?.id }
    const vedi = async () => {
      const r = v, si = [...r].filter(x => x[1]).map(x => x[0]), tot = r.size; giri.push(r); v = new Map(); vuoti = tot ? 0 : vuoti + 1; k++
      const e = !tot ? '🦗 Nessuno risponde. Quindi l’avete fatto tutti.' : !si.length ? `😇 Tutti santi. *${tot}* su ${tot}, e nessuno che ci crede.` : si.length === tot && tot > 1 ? `😈 Tutti colpevoli: ${nomi(si)}.` : `😈 L’${si.length > 1 ? 'hanno' : 'ha'} fatto: *${nomi(si)}* (${si.length} su ${tot})`
      if (vuoti === 2 || k >= GIRI) return fine(e); fra(g, 40, vedi); await manda(`${e}\n\n${frase()}`)
    }
    const fine = async e => {
      g.via(); const p = new Map(); for (const r of giri) for (const [i, s] of r) { const x = p.get(i) || { si: 0, n: 0 }; x.si += s; x.n++; p.set(i, x) }
      if (p.size < 2) return dice(m, `😇 Troppo pochi per confessarsi. Riprovate quando c’è gente: *${P()}nonhomai*`)
      for (const [i, x] of p) { const u = bot.utente(i); u.soldi += x.n * 40; u.xp += 15 }
      const l = [...p].sort((a, b) => b[1].si - a[1].si || a[1].n - b[1].n), su = l[0], giu = l.at(-1), men = new Set()
      let coppia = null; const ids = [...p.keys()].slice(0, 40); for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { const c = giri.filter(r => r.has(ids[a]) && r.has(ids[b])), y = c.filter(r => r.get(ids[a]) === r.get(ids[b])).length; if (c.length >= 3 && y / c.length >= .75 && (!coppia || y > coppia[2])) coppia = [ids[a], ids[b], y, c.length] }
      /* chi è l'unico ad aver fatto una cosa ha di sicuro qualcosa da raccontare */
      const rari = giri.map((r, i) => [i, [...r].filter(x => x[1]).map(x => x[0]), r.size]).filter(x => x[1].length && x[2] > 1).sort((a, b) => a[1].length - b[1].length), raro = rari[0], chi = raro && scegli(raro[1]); if (chi) men.add(chi)
      const r = [e, '', '🏁 *SI È CAPITO TUTTO*', '']; if (su[1].si > giu[1].si) { r.push(`🔥 Ha vissuto di più: *${bot.nome(su[0])}* (${su[1].si} su ${su[1].n})`, `😇 L’aureola va a: *${bot.nome(giu[0])}* (${giu[1].si} su ${giu[1].n})`) } else r.push('Pari colpe per tutti. Bella comitiva.')
      if (coppia) r.push(`🤝 Stessa vita: *${bot.nome(coppia[0])}* e *${bot.nome(coppia[1])}*, ${coppia[2]} risposte uguali su ${coppia[3]}`)
      if (chi) r.push('', `🎤 ${tag(chi)}, ${raro[1].length === 1 ? 'solo tu hai' : 'tu hai'} *${q[raro[0]]}*. Adesso ce la racconti.`); r.push('', `+40 ${d} per ogni risposta.`); await dice(m, r.join('\n'), [...men])
    }
    g.annuncio = (await m.scrivi(`😇 *IO NON HO MAI*\nSei frasi. Se l’hai fatto scrivi *io*, se no scrivi *mai*. Si entra quando si vuole.\n\n${frase()}`))?.key?.id
  })

  /* ---------- nomi, cose, città: una parola a testa, mai due uguali, e il gruppo può contestare ---------- */
  bot.cmd(['nomicosecitta', 'nomicose', 'ncc'], { ...G, pausa: 30, desc: 'Nomi, cose, città: una lettera, una parola a testa' }, async m => {
    const GIRI = 5, lettere = mescola([...'abcdfglmnprstv']).slice(0, GIRI), cat = bot.freschi(m.chat, 'categorie', CAT, GIRI), giri = [], perId = new Map(), ult = new Map(); let k = 0, vuoti = 0, r = []
    const g = bot.gara(m, 60, () => vedi()), base = t => t.replace(/^(?:(?:il|lo|la|i|gli|le|un|una|uno) |l['’]|un['’])/, '').replace(/['’]/g, ' ').replace(/\s+/g, ' ').trim(); g.nome = 'nomicosecitta'; g.apre = () => true
    g.testo = async (x, t) => {
      if (bot.isIo(x.chi) || !g.vivo() || x.cont?.reactionMessage) return; const L = lettere[k], w = base(t); if (x.testo.startsWith(P()) || vuole(t) && !(w[0] === L && w.length > 4 && !t.includes(' '))) return x.reagisci('✍️')
      if (w[0] !== L || w.length < 2 || w.length > 30 || w.split(' ').length > 4 || !/^[a-z ]+$/.test(w) || CHIACCHIERA.has(w.split(' ')[0]) || VIETATE.test(w)) return; if (r.some(y => y.chi === x.chi && !y.no)) return
      if (r.some(y => y.w === w)) return x.reagisci('👯'); const y = { chi: x.chi, w, contro: new Set() }; r.push(y); perId.set(x.raw.key.id, y); ult.set(x.chi, x); await x.reagisci('✅')
    }
    /* due persone che giocano e reagiscono con ❌ o 👎 fanno saltare la parola */
    g.contesta = async (x, id) => { const y = perId.get(id); if (!y || y.no || y.chi === x.chi || !ult.has(x.chi) || !/❌|👎|🚫|⛔/u.test(x.cont.reactionMessage.text)) return; y.contro.add(x.chi); if (y.contro.size < 2) return; y.no = 1; await dice(m, `⚖️ *${y.w}* di ${bot.nome(y.chi)}: il gruppo dice no. Parola annullata.`) }
    const buone = l => l.filter(y => !y.no), punti = () => { const p = new Map([...ult.keys()].map(i => [i, 0])); for (const l of giri) buone(l).forEach((y, i, b) => p.set(y.chi, p.get(y.chi) + (b.length === 1 ? 20 : i ? 10 : 15))); return [...p].sort((a, b) => b[1] - a[1]) }
    /* tre parole pronte in privato, a ogni lettera */
    const suggerisci = () => { const l = parolePronte(lettere[k], cat[k]); if (l.length) bot.dritta(m.chat, 'Nomi, cose, città', `Con la *${lettere[k].toUpperCase()}*, ${cat[k]}:\n${l.map(w => `*${w}*`).join(', ')}`) }
    const giro = () => `✍️ *${k + 1} di ${GIRI}* · con la *${lettere[k].toUpperCase()}*\n👉 *${cat[k]}*`
    const vedi = async () => {
      const x = r; giri.push(x); r = []; k++; vuoti = x.length ? 0 : vuoti + 1; if (vuoti === 2 || k >= GIRI) return fine()
      const b = buone(x), e = b.length ? b.slice(0, 15).map(y => `▸ ${bot.nome(y.chi)}: ${y.w}`).join('\n') : `🦗 Nessuno con la ${lettere[k - 1].toUpperCase()}. A scuola che facevate?`; fra(g, 40, vedi); suggerisci(); await dice(m, `${e}\n\n${giro()}`)
    }
    const fine = async () => {
      g.via(); if (ult.size < 2) return dice(m, `✍️ Da soli non vale. Riprovate in compagnia: *${P()}nomicosecitta*`); const u = giri.at(-1), b = buone(u), l = punti(), top = l.slice(0, 8), tot = buone(giri.flat()).length
      for (const [i, n] of l) { const z = bot.utente(i); z.soldi += n * 6; z.xp += 20 } const primi = l.filter(z => z[1] === l[0][1] && z[1] > 0)
      await dice(m, `${b.length ? b.slice(0, 15).map(y => `▸ ${bot.nome(y.chi)}: ${y.w}`).join('\n') + '\n\n' : ''}🏁 *PENNE GIÙ*\n${top.map(([i, n], j) => `${['🥇', '🥈', '🥉'][j] || '▸'} ${tag(i)} *${n}* punti · +${num(n * 6)} ${d}`).join('\n')}\n\n${tot} parole in ${giri.length} giri.${primi.length === 1 ? '' : ' Pari in testa: serve lo spareggio.'} Rivincita? *${P()}nomicosecitta*`, top.map(z => z[0])); if (primi.length === 1) await bot.emetti('vittoria', ult.get(primi[0][0]))
    }
    suggerisci(); await m.scrivi(`✍️ *NOMI, COSE, CITTÀ*\nVi do una lettera e un argomento. Una parola a testa, *mai due uguali*: chi arriva prima se la prende.\nParola inventata? Reagite con ❌: in due la fate saltare.\n\n${giro()}`)
  })
  bot.su('reazione', async (m, id) => { if (id) await bot.partite.get(m.chat)?.contesta?.(m, id) })

  /* ---------- fazioni: vince chi convince ---------- */
  bot.cmd(['fazioni', 'schieramenti', 'convincimi'], { ...N, pausa: 30, desc: 'Due fazioni: vince chi fa cambiare idea agli altri', uso: 'pizza o panino' }, async m => {
    let l = null; const s = m.resto.replace(/[*_~`@\n]/g, ' ').replace(/\s+/g, ' ').replace(/\?+$/, '').trim()
    if (s) { l = (s.includes('|') ? s.split('|') : s.split(/ o /i)).map(x => x.trim()).filter(Boolean); if (l.length !== 2 || l.some(x => x.length > 60) || pulisci(l[0]) === pulisci(l[1])) stop(`Due cose divise da «o»: *${P()}fazioni pizza o panino*`); if (VIETATE.test(pulisci(s)) || /https?:|www\./i.test(s)) stop('🚫 Su questo non ci dividiamo. Un altro argomento.'); l = l.map(x => x[0].toUpperCase() + x.slice(1)) }
    l ||= bot.freschi(m.chat, 'fazioni', LATI); const SEGNI = ['🅰️', '🅱️'], primo = new Map(), ora = new Map(), parla = new Map(), piatte = l.map(pulisci); let fase = 0
    const g = bot.gara(m, 60, () => dibattito()); g.nome = 'fazioni'; g.apre = () => true
    const di = (M, x) => [...M].filter(y => y[1] === x).map(y => y[0]), conta = () => l.map((x, i) => { const n = di(ora, i).length; return `${SEGNI[i]} *${x}*\n${barra(n, ora.size, 10)} ${n}` }).join('\n')
    g.testo = async (x, t) => {
      if (bot.isIo(x.chi) || !g.vivo()) return; const e = x.cont?.reactionMessage?.text || ''; const v = e ? (/🅰/u.test(e) ? 0 : /🅱/u.test(e) ? 1 : -1) : t === 'a' || t === piatte[0] ? 0 : t === 'b' || t === piatte[1] ? 1 : -1
      if (v < 0) { if (!e && !ora.has(x.chi) && (x.testo.startsWith(P()) || vuole(t))) return x.rispondi(`Da che parte stai? Scrivi *a* (${l[0]}) o *b* (${l[1]}).`); if (fase && !e && t.length >= 15 && ora.has(x.chi)) parla.set(x.chi, (parla.get(x.chi) || 0) + 1); return }
      const prima = ora.get(x.chi); if (prima === v) return; ora.set(x.chi, v); if (!fase || !primo.has(x.chi)) primo.set(x.chi, v); if (!e) await x.reagisci(fase && prima !== undefined ? '🔄' : SEGNI[v])
    }
    const dibattito = async () => {
      if (ora.size < 2) { g.via(); return dice(m, '🗣️ Per litigare bisogna essere almeno in due. Sarà per la prossima.') } fase = 1; const n = l.map((_, i) => di(ora, i).length), solo = n.findIndex(x => !x)
      fra(g, 180, fine); g.annuncio = (await dice(m, `🗣️ *SI DISCUTE*\n\n${conta()}\n\n${solo >= 0 ? `Nessuno difende *${l[solo]}*. Chi ha il coraggio?` : n[0] === n[1] ? 'Perfetta parità. Uno solo può cambiare tutto.' : `Quelli di *${l[n[0] < n[1] ? 0 : 1]}* sono di meno: tirate fuori gli argomenti.`}\n\nTre minuti per *convincere gli altri*. Chi cambia idea scrive *a* o *b*. Vince la fazione che ne converte di più, non la più grande.`))?.key?.id
    }
    const fine = async () => {
      g.via(); const presi = [0, 1].map(i => [...ora].filter(([c, v]) => v === i && primo.get(c) !== i).map(x => x[0])), w = presi[0].length === presi[1].length ? -1 : presi[0].length > presi[1].length ? 0 : 1, volta = [...presi[0], ...presi[1]]
      for (const i of ora.keys()) { const u = bot.utente(i); u.soldi += 50; u.xp += 15 } if (w < 0) return dice(m, `🗣️ *FINE DELLA LITE*\n\n${conta()}\n\n${volta.length ? 'Conversioni pari: vi siete solo scambiati i posti.' : 'Nessuno ha cambiato idea. Teste dure.'}\n+50 ${d} a chi si è schierato.`)
      const fedeli = di(ora, w).filter(i => primo.get(i) === w), av = fedeli.filter(i => parla.get(i)).sort((a, b) => parla.get(b) - parla.get(a))[0]; for (const i of fedeli) bot.utente(i).soldi += 200; if (av) bot.utente(av).soldi += 150
      await dice(m, `🗣️ *VINCE ${SEGNI[w]} ${l[w].toUpperCase()}*\n\n${conta()}\n\n🔄 ${volta.length > 1 ? 'Hanno' : 'Ha'} cambiato idea: ${nomi(volta)}${fedeli.length ? `\n🏆 +200 ${d} a chi c’era dall’inizio: ${nomi(fedeli)}` : ''}${av ? `\n🎤 L’avvocato della causa: ${tag(av)} +150 ${d}` : ''}`, av ? [av] : [])
    }
    g.annuncio = (await m.scrivi(`🗣️ *FAZIONI*\n\n🅰️ *${l[0]}*\n🅱️ *${l[1]}*\n\nScrivi *a* o *b*. Tra un minuto si discute, e vince chi fa cambiare idea agli altri.`))?.key?.id
  })

  /* ---------- la bottiglia: gira, si risponde, si passa ---------- */
  bot.cmd(['bottiglia'], { ...G, pausa: 10, desc: 'Gira la bottiglia: obbligo o verità, poi la passi' }, async m => {
    const GIRI = 8; let i = null, fase = 0, tipo = '', giro = 0, t0 = 0, passato = false; const usciti = []
    const g = bot.gara(m, 90, () => scappa()); g.nome = 'bottiglia'; g.apre = () => fase === 0
    const gira = async () => { const l = bot.attivi(m).filter(x => x !== i), liberi = l.filter(x => !bot.utente(x).noTag), nuovi = liberi.filter(x => !usciti.includes(x)), da = nuovi.length ? nuovi : liberi.length ? liberi : l; i = scegli(da); if (!i) { g.via(); return m.scrivi('🍾 Non c’è nessuno a cui farla girare.') } usciti.push(i); fase = 0; giro++; t0 = Date.now(); passato = false; fra(g, 90, scappa); return dice(m, `🍾 Gira, gira… e si ferma su ${tag(i)}.\n\n*obbligo* o *verità*? Scrivilo qui.\n_Se dorme, dopo 20 secondi chi scrive *io* prende il suo posto._`, [i]) }
    const scappa = () => { g.via(); return dice(m, `🍾 ${fase === 2 ? 'La bottiglia resta sul tavolo.' : `*${bot.nome(i)}* ha fatto finta di niente. Segnato.`}\nPer rigirarla: *${P()}bottiglia*`) }
    const chiedi = () => tipo === 'verita' ? `🗣️ *VERITÀ* per ${bot.nome(i)}\n\n${bot.freschi(m.chat, 'verita', VERITA)}\n\nRispondi qui. Con *passo* te ne do un’altra, una volta sola.` : `🎬 *OBBLIGO* per ${bot.nome(i)}\n\n${bot.freschi(m.chat, 'obbligo', OBBLIGHI)}\n\nQuando l’hai fatto scrivi *fatto*. Con *passo* te ne do un altro, una volta sola.`
    g.testo = async (x, t) => {
      if (!g.vivo() || bot.isIo(x.chi)) return
      if (fase === 0) { if (x.chi !== i) { if (!vuole(t)) return; if (Date.now() - t0 < (bot.attesaBottiglia ?? 20000)) return x.reagisci('⏳'); i = x.chi; if (!usciti.includes(i)) usciti.push(i); t0 = Date.now(); fra(g, 90, scappa); return x.rispondi('🍾 Coraggio premiato. *obbligo* o *verità*?') } const s = /^(obbligo|verita)$/.exec(t.replace(/^(scelgo |dico |allora )/, '')); if (!s) return; tipo = s[1]; fase = 1; fra(g, 180, scappa); return x.rispondi(chiedi()) }
      if (x.chi !== i) return
      if (fase === 1) { if (t === 'passo') { if (passato) return x.reagisci('🙅'); passato = true; fra(g, 180, scappa); return x.rispondi(chiedi()) } if (tipo === 'obbligo' ? !/^(fatto|fattu|ecco|ecco fatto|l'ho fatto)$/.test(t) : t.length < 2) return; x.u.soldi += 120; x.u.xp += 20; if (giro >= GIRI) { g.via(); await x.reagisci('🍾'); return dice(m, `🍾 +120 ${d} a *${x.nome}*. La bottiglia è finita. Un’altra? *${P()}bottiglia*`) } fase = 2; fra(g, 90, scappa); return x.rispondi(`🍾 +120 ${d}. Ora tocca a te: scrivi *gira*.`) }
      if (fase === 2 && /^(gira|giro|girala|la giro)$/.test(t)) return gira()
    }
    return gira()
  })
}
