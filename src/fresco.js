// La dispensa: l'IA prepara domande e spunti in anticipo, a gruppi di dodici, così ogni partita ha roba nuova senza aspettare. Se l'IA è spenta si usano quelle scritte a mano, senza ripetersi.
import { mescola, pulisci, taglia } from './util.js'
const NO = /https?:|www\.|@|(?:\d[\s.-]?){8,}|\b(negr|froci|ricchion|mongol|ritardat|handicap|stupr|suicid|sess|nud[aeio]\b|porn|cancro|tumor|lutto|incint|abort)\w*/i
const ok = (x, a, b) => typeof x === 'string' && x.trim().length >= a && x.trim().length <= b, parti = (r, n) => { const p = r.split('|').map(x => x.trim()); return p.length === n && p.every(Boolean) ? p : null }
/* chiedi: cosa scrivere. leggi: dalla riga all'oggetto che usa il gioco, o niente se è storta */
const TIPI = {
  chidivoi: ['domande che cominciano con «Chi di voi», su abitudini e situazioni buffe', r => /^chi di voi/i.test(r) && ok(r, 20, 110) ? r.replace(/\??$/, '?') : null],
  preferisci: ['dilemmi nella forma «cosa A o cosa B», senza «preferiresti» e senza punto di domanda; la parola « o » compare una volta sola', r => r.split(' o ').length === 2 && ok(r, 12, 110) && r.split(' o ').every(x => x.trim().length < 95) ? r.replace(/[?.]$/, '') : null],
  verita: ['domande di verità, curiose ma non imbarazzanti sul serio', r => ok(r, 15, 120) ? r : null],
  obbligo: ['obblighi divertenti da fare in chat WhatsApp in due minuti, sicuri e senza coinvolgere estranei', r => ok(r, 15, 120) ? r : null],
  nonhomai: ['frasi per il gioco «Io non ho mai», su figuracce, bugie piccole, amori e abitudini, niente reati; scrivi solo il seguito, in minuscolo, che comincia con un participio passato che vuole «avere», senza punto', r => { r = r.replace(/^[«"]/, '').replace(/^io non ho mai /i, '').replace(/[.»"]+$/, '').trim(); return ok(r, 12, 100) && /^[a-zà-ù’' ]*?(?:t|s)[oaie]\b/.test(r) ? r : null }],
  domanda: ['domande per rompere il ghiaccio tra persone che vogliono conoscersi', r => ok(r, 15, 120) ? r : null],
  doppia: ['domande da intervista doppia, risposta breve, buone per confrontare due persone', r => ok(r, 12, 110) ? r : null],
  interroga: ['domande da interrogatorio scherzoso, dirette e un po’ scomode', r => ok(r, 12, 110) ? r : null],
  foto: ['cose da fotografare adesso in casa o fuori, senza persone; scrivi solo la cosa, in minuscolo, senza punto', r => ok(r, 8, 80) ? r.replace(/\.$/, '') : null],
  coppie: ['domande su com’è fatta una persona, con due risposte opposte, nella forma: domanda?|Risposta A|Risposta B', r => { const p = parti(r, 3); return p && ok(p[0], 8, 90) && p[1].length < 30 && p[2].length < 30 ? p : null }],
  film: ['film molto famosi in Italia raccontati con 3-5 emoji, nella forma: emoji|Titolo italiano esatto', r => { const p = parti(r, 2); return p && /\p{Extended_Pictographic}/u.test(p[0]) && !/\p{L}/u.test(p[0]) && ok(p[1], 2, 40) ? p : null }],
  posti: ['quattro nascondigli dello stesso luogo inquietante, con la preposizione, nella forma: nell’armadio|sotto il letto|in cantina|dietro la tenda', r => { const p = parti(r, 4); return p && p.every(x => x.length < 40) ? p : null }],
  pacchi: ['regali assurdi trovati aprendo un pacco, in minuscolo, con un valore in gemme da -120 a 400, nella forma: descrizione breve e ironica|valore', r => { const p = parti(r, 2); return p && ok(p[0], 8, 90) && /^-?\d{1,3}$/.test(p[1]) && Math.abs(p[1]) <= 400 && +p[1] >= -120 ? [p[0].replace(/\.$/, ''), +p[1]] : null }],
  fatti: ['affermazioni di cultura generale, metà vere e metà false, notissime e non discutibili, niente date recenti né record, nella forma: affermazione|v oppure affermazione|f', r => { const p = parti(r, 2); return p && ok(p[0], 12, 110) && /^[vf]$/i.test(p[1]) ? [p[0].replace(/\.$/, ''), p[1].toLowerCase()] : null }, x => x[0], x => x[1], 'Per ogni riga scrivi solo v se è vera, f se è falsa, ? se è dubbia o discutibile.'],
  quiz: ['domande a quiz di argomenti ogni volta diversi (città e regioni d’Italia, storia, scienza, sport, musica, cinema, animali, mondo), niente di locale o di poco conosciuto, con risposta certa e che non cambia nel tempo, nella forma: domanda?|giusta|sbagliata|sbagliata|sbagliata', r => { const p = parti(r, 5); return p && ok(p[0], 12, 130) && p.slice(1).every(x => x.length < 45) && new Set(p.slice(1).map(pulisci)).size === 4 ? { d: p[0], g: p[1], s: p.slice(2) } : null }, x => `${x.d} ${mescola([x.g, ...x.s]).join(' / ')}`, x => pulisci(x.g), 'Per ogni domanda scrivi solo la risposta giusta, copiata uguale tra quelle date, oppure ? se è dubbia.'],
}
export default bot => {
  const corsa = new Set(), D = t => bot.db.doc('fresco', t, { l: [], visti: [], t: 0 }), U = c => bot.db.doc('usati', c, {}), segno = x => pulisci(typeof x === 'string' ? x : x.d || x.join('|')).slice(0, 60)
  bot.rifornisci = async tipo => {
    const T = TIPI[tipo], d = D(tipo), g = bot.oraLocale().giorno, S = bot.db.doc('sistema', 'fresco'); if (S.g !== g) Object.assign(S, { g, n: 0 }); if (!T || corsa.has(tipo) || !bot.ai?.attiva || S.n >= 160 || Date.now() - d.t < 3e5) return 0; corsa.add(tipo); d.t = Date.now(); S.n++
    try {
      const t = await bot.ai.chiedi([{ role: 'system', content: `Prepari materiale per i giochi di gruppi WhatsApp di adulti di tutta Italia che vogliono divertirsi e conoscersi. Scrivi 12 ${T[0]}. Una per riga, senza numeri, trattini, virgolette o altro testo. Italiano parlato, ironico, specifico, mai banale o già sentito. Niente sesso, politica, religione, malattie, lutti, soldi veri, insulti.` }, { role: 'user', content: d.visti.length ? `Già uscite, non ripeterle né imitarle:\n${d.visti.slice(-18).join('\n')}` : 'Comincia.' }], { max: 900, caldo: 1.05, extra: true })
      let l = t.split('\n').map(r => r.replace(/^\s*(?:[-•*▸]|\d{1,2}[.)])\s*/, '').replace(/\*/g, '').trim()).filter(r => r && !NO.test(r)).map(T[1]).filter(Boolean).filter(x => !d.visti.includes(segno(x)))
      /* dove c'è una risposta giusta, l'IA la ricontrolla senza vederla: se non coincide si butta */
      if (T[2] && l.length) { const v = (await bot.ai.chiedi([{ role: 'system', content: `Controlli domande di cultura generale. ${T[4]} Una risposta per riga nella forma numero|risposta, nient’altro.` }, { role: 'user', content: l.map((x, i) => `${i + 1}. ${T[2](x)}`).join('\n') }], { max: 500, caldo: 0, extra: true })).split('\n'), R = new Map(v.map(r => /^\s*(\d{1,2})\s*[|.):-]\s*(.+)$/.exec(r)).filter(Boolean).map(r => [+r[1], pulisci(r[2])])); l = l.filter((x, i) => R.get(i + 1) === T[3](x)) }
      d.l.push(...l); d.l = d.l.slice(-36); d.visti = [...d.visti, ...l.map(segno)].slice(-150); bot.db.tocca('fresco', tipo); return l.length
    } catch (e) { bot.log('ia', `materiale ${tipo}: ${e.message}`); return 0 } finally { corsa.delete(tipo) }
  }
  /** n cose diverse per questo gioco: prima quelle nuove dell'IA, poi quelle scritte a mano mai uscite in questo gruppo */
  bot.freschi = (chat, tipo, lista, n = 1) => {
    const d = D(tipo), u = U(chat), gia = new Set(u[tipo] || []), nuovi = []; while (nuovi.length < n && d.l.length) { const x = d.l.shift(); if (!gia.has(segno(x))) nuovi.push(x) } if (nuovi.length) bot.db.tocca('fresco', tipo)
    if (nuovi.length < n) { let r = lista.filter(x => !gia.has(segno(x))); if (r.length < n - nuovi.length) { const tieni = (u[tipo] || []).slice(-Math.floor(lista.length / 3)); u[tipo] = tieni; r = lista.filter(x => !tieni.includes(segno(x))); if (r.length < n - nuovi.length) r = lista } nuovi.push(...mescola(r).slice(0, n - nuovi.length)) }
    u[tipo] = [...(u[tipo] || []), ...nuovi.map(segno)].slice(-160); bot.db.tocca('usati', chat); if (d.l.length < Math.max(8, n) && bot.lib.reale) bot.rifornisci(tipo); return n === 1 ? nuovi[0] : nuovi
  }
  /* riempie gli scaffali con calma, un tipo ogni otto minuti, solo se qualcuno usa il bot */
  let ultimo = 0; bot.ogniMinuto(() => { if (!bot.lib.reale || !bot.ai?.attiva || Date.now() - ultimo < 15e4 || Date.now() - bot.avvio < 12e4) return; const t = Object.keys(TIPI).filter(k => D(k).l.length < 10 && Date.now() - D(k).t > 18e5)[0]; if (!t) return; ultimo = Date.now(); return bot.rifornisci(t) })
  bot.tipiFreschi = Object.keys(TIPI)
}
