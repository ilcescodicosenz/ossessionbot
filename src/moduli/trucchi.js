// Solo per il proprietario: le risposte dei giochi in privato, e nei giochi di fortuna il posto in cui arrivare. Restano fuori votazioni, elezioni e furti di gemme agli altri.
import { pulisci, scegli } from '../util.js'
import { leggiRegia, ordina, estrazione, PREMI } from '../regia.js'
import { stop } from '../core.js'
const NOMI_PREMI = Object.keys(PREMI), POSTO = n => n === 99 ? 'ultimo' : `${n}°`
export default bot => {
  const P = () => bot.cfg.prefisso, X = () => bot.db.doc('sistema', 'trucchi', { dritte: true, posto: 0, sempre: false }), salva = () => bot.db.tocca('sistema', 'trucchi'), attiva = () => bot.lib.reale || bot.provaTrucchi, capo = l => [...l].find(i => bot.isOwner(i)), chiesto = new Map(), scelto = new Map()
  const scrivi = t => { const n = bot.cfg.proprietari[0]; return n ? bot.manda(n + '@s.whatsapp.net', t).catch(e => bot.log('errore', 'dritta: ' + e.message)) : null }, cePure = chat => bot.membri(chat).some(i => bot.isOwner(i))
  /* i comandi non deve ricordarseli lui: glieli ricorda il bot, una volta al giorno sotto il primo messaggio */
  const oggi = () => bot.oraLocale().giorno, piede = () => { const x = X(); if (x.ric === oggi()) return ''; x.ric = oggi(); salva(); return '\n\n_Non ti ricordi i comandi? Scrivimi qui *trucchi*_' }
  const LISTA = () => `🤫 *I TUOI TRUCCHI*\nScrivimi qui, senza punto.\n\n*Se giochi tu*\n*vinco* · vinci la prossima\n*vinco sempre* · vinci tutte\n*terzo* · arrivi terzo (vale ogni posto)\n*perdo* · arrivi secondo\n\n*Se non giochi, decidi tu chi vince*\n*vince Luca*\n*Luca primo, Sara seconda*\n*perde Marco*\n\n*Tombola, solo il premio che vuoi*\n*solo ambo* · *solo quaterna*\n*ambo e tombola* · *tutto*\n*Luca ambo, io tombola*\n\n*caso* · gioco normale\n*risposte* · le accendi o le spegni\n\nAdesso: ${scelto.size ? `*${[...scelto.values()].map(dillo).join('; ')}*` : X().posto ? X().posto === 1 ? `*vinci* ${X().sempre ? 'sempre' : 'la prossima'}` : `arrivi *${POSTO(X().posto)}*` : 'gioco normale'}, risposte *${X().dritte ? 'accese' : 'spente'}*.\n\nNel gruppo non lo vede nessuno.`
  const dillo = s => { const per = new Map(); for (const x of s.l) per.set(x.chi, [...(per.get(x.chi) || []), x.n]); return [...per].map(([c, n]) => { const io = c === 'io', chi = io ? 'tu' : bot.nome(c); if (s.tombola) return n.length === 5 ? `${chi} ${io ? 'prendi' : 'prende'} tutto` : `${chi} ${io ? 'fai' : 'fa'} solo ${n.map(k => NOMI_PREMI[k]).join(' e ')}`; return n[0] === 1 ? io ? 'vinci tu' : `vince ${chi}` : n[0] === 99 ? io ? 'arrivi ultimo' : `${chi} arriva ultimo` : io ? `arrivi ${n[0]}°` : `${chi} arriva ${n[0]}°` }).join(', ') }
  /** la risposta giusta, solo a lui e solo in privato. Non ferma mai il gioco */
  bot.dritta = (chat, gioco, t) => { try { if (attiva() && X().dritte && cePure(chat)) void scrivi(`🤫 *${gioco}*\n${t}${piede()}`) } catch (e) { bot.log('errore', 'dritta: ' + e.message) } }
  /* chi è già dentro una partita, qualunque sia il gioco */
  const dentro = g => { for (const k of ['gio', 'pu', 'p', 'b']) if (g?.[k] instanceof Map || g?.[k] instanceof Set) return [...g[k].keys()]; return [] }, gente = chat => (chat ? [chat] : [...bot.gruppi.keys()]).flatMap(c => bot.membri(c).filter(i => !bot.isIo(i) && !bot.isOwner(i)).map(i => [i, bot.nome(i)]))
  /** quando apre un gioco dove decide il caso, glielo chiede. Se poi non entra, gli fa scegliere chi vince fra quelli dentro */
  bot.chiediPosto = (chat, gioco, come = 'Scrivi *1* e vinci, *2* e arrivi secondo, *3* terzo, e così via.', { tombola } = {}) => {
    try {
      if (!attiva() || !X().dritte || !cePure(chat)) return; const q = { chat, gioco, t: Date.now(), tombola }; chiesto.set('x', q); if (!X().sempre) void scrivi(`🎬 *${gioco}*\n${come}\n\nNon giochi? Scrivimi chi vince: ${tombola ? '*Luca solo quaterna*' : '*vince Luca*, oppure *Luca primo, Sara seconda*'}.${piede()}`)
      const avvia = () => { const g = bot.partite.get(chat); if (!g) return false; q.g = g; let volte = 0; const chiedi = () => { if (bot.partite.get(chat) !== g || scelto.has(chat)) return; const l = dentro(g).filter(i => !bot.isIo(i)); if (l.some(i => bot.isOwner(i))) return; if (l.length < 2) { if (++volte < 4) { const y = setTimeout(chiedi, 7000); y.unref?.() } return } Object.assign(q, { lista: l.slice(0, 20), t: Date.now() }); chiesto.set('x', q); void scrivi(`🎬 *${gioco}* sta per partire e tu non ci sei.\n\nChi vuoi che ${tombola ? 'faccia tombola' : 'vinca'}? Scrivi il numero:\n${q.lista.map((i, k) => `*${k + 1}.* ${bot.nome(i)}`).join('\n')}\n\n${tombola ? 'Oppure un premio preciso: *' + bot.nome(l[0]) + ' solo ambo*.\n' : ''}Se non scrivi niente decide il caso.`) }, z = setTimeout(chiedi, (bot.attesaRegia ?? Math.max(8, bot.ENTRATA - 35)) * 1000); z.unref?.(); return true }; if (!avvia()) { const y = setTimeout(avvia, 60); y.unref?.() }
    } catch (e) { bot.log('errore', 'posto: ' + e.message) }
  }
  /** quello che ha deciso, per le persone di questa partita: [[id, posto]]. Vale una partita sola, a meno che non sia fisso */
  const fresco = k => { const s = scelto.get(k); if (s && Date.now() - s.t > 9e5) { scelto.delete(k); return null } return s }
  const voglie = (chat, chi) => {
    if (!attiva()) return []; const l = [...chi], io = capo(l); for (const k of [chat, '*']) { const s = fresco(k); if (!s) continue; const v = s.l.map(x => [x.chi === 'io' ? io : x.chi, s.tombola ? 5 - x.n : x.n]).filter(x => x[0] && l.includes(x[0])); if (v.length) { scelto.delete(k); return v } }
    const x = X(), n = io && x.posto; if (n && !x.sempre) { x.posto = 0; salva() } return n ? [[io, n]] : []
  }
  /** gare in video: chi corre in quale corsia. La corsa resta quella vera */
  bot.piazza = (chat, l, c) => { const v = voglie(chat, l); if (v.length) { const n = ordina(c.ord.map(k => l[k]), v); c.ord.forEach((k, p) => { l[k] = n[p] }) } return c }
  /** liste già in ordine d'arrivo: sposta le persone, o quello su cui hanno puntato */
  bot.mettiA = (chat, l, chi, cosa) => { const p = [...chi], v = voglie(chat, p); if (v.length) { const s = new Set(), q = v.map(([i, n]) => [cosa ? cosa(i) : i, n]).filter(([x]) => l.includes(x) && !s.has(x) && s.add(x)); l.splice(0, l.length, ...ordina(l, q)) } return l }
  /** il razzo: si rifà il lancio finché finiscono dove vuole lui, se le loro scelte lo permettono */
  bot.lancio = (chat, l, q, fai) => { let c = fai(); const v = voglie(chat, l); if (!v.length) return c; const primo = [...v].sort((a, b) => a[1] - b[1])[0][0], k0 = l.indexOf(primo); [l[k0], l[0]] = [l[0], l[k0]]; const posto = (z, i) => q.get(i) < z.E ? 1 + l.filter(y => y !== i && q.get(y) < z.E && q.get(y) > q.get(i)).length : 99, male = z => v.reduce((a, [i, n]) => a + Math.min(30, Math.abs(posto(z, i) - n)), 0); let best = c; for (let k = 0; k < 600 && male(best) > 0; k++) { c = fai(); if (male(c) < male(best)) best = c } return best }
  /** tombola: ogni premio può andare a una persona precisa, anche uno solo */
  bot.sacco = (g, chat, gio, sacco, usciti) => {
    if (!attiva()) return sacco; const io = capo(gio.keys()); if (!g.regia) for (const k of [chat, '*']) { const s = fresco(k); if (!s || !s.l.some(x => x.chi === 'io' ? io : gio.has(x.chi))) continue; scelto.delete(k); g.regia = s.l.map(x => [x.chi, s.tombola ? x.n : x.n === 99 ? -1 : x.n <= 5 ? 5 - x.n : -1]); break }
    if (!g.regia && io) { const v = voglie(chat, [io]); if (v.length) g.regia = [['io', v[0][1] <= 5 ? 5 - v[0][1] : -1]] } if (!g.regia) return sacco; const vuole = new Map(), mai = []; for (const [c, n] of g.regia) { const i = c === 'io' ? io : c; if (!i || !gio.has(i)) continue; if (n < 0) mai.push(i); else if (!vuole.has(n)) vuole.set(n, i) } return vuole.size || mai.length ? estrazione(gio, sacco, usciti, vuole, mai) : sacco
  }
  /** la ruota matta: vale per i tre giri della stessa partita */
  bot.spicchio = (g, chat, giro, k) => { if (!g.voglie?.length) g.voglie = voglie(chat, g.pu.keys()); const w = g.voglie.filter(([i]) => g.pu.has(i)).sort((a, b) => a[1] - b[1])[0]; if (!w) return k; const mie = g.pu.get(w[0]), l = giro.map((_, i) => i).filter(i => !!mie[giro[i]] === (w[1] === 1)); return l.length ? scegli(l) : k }
  bot.evita = (g, chat, v, q, posti) => { if (!g.voglie?.length) g.voglie = voglie(chat, v.keys()); const salvi = g.voglie.filter(([i, n]) => n === 1 && v.has(i)).map(([i]) => v.get(i)), giu = g.voglie.find(([i, n]) => n === 99 && v.has(i)); if (giu && !salvi.includes(v.get(giu[0]))) return v.get(giu[0]); if (!salvi.includes(q)) return q; const altri = [...new Set(v.values())].filter(x => !salvi.includes(x)), liberi = posti.filter(x => !salvi.includes(x)); return altri.length ? scegli(altri) : liberi.length ? scegli(liberi) : q }
  bot.favorito = (chat, due) => { const v = voglie(chat, due).sort((a, b) => a[1] - b[1])[0]; return v ? v[1] === 1 ? v[0] : due.find(x => x !== v[0]) : null }
  /** una prova che riesce o no per tutti: vero, falso, oppure null se decide il caso */
  bot.riesce = (chat, chi) => { const v = voglie(chat, chi); return v.length ? v.some(x => x[1] === 1) : null }
  /** contro il banco: vero = deve vincere */
  bot.fortunato = m => { if (!m.owner) return voglie(m.chat, [m.chi])[0]?.[1] === 1; const n = voglie(m.chat, [m.chi])[0]?.[1] || 0, x = X(); if (!n && m.gruppo && attiva() && x.dritte && x.ric2 !== oggi()) { x.ric2 = oggi(); salva(); void scrivi('🎰 La prossima volta vuoi vincere? Prima di giocare scrivimi qui *vinco*.') } return n === 1 }

  const O = { cat: 'proprietario', owner: 1 }, solo = m => { if (m.gruppo) { void bot.cancella?.(m)?.catch?.(() => { }); void scrivi(`🤫 Questo scrivilo qui da me, non nel gruppo: *vinco*`); return true } return false }
  bot.cmd(['vinco', 'arrivo'], { ...O, desc: 'In privato: decidi il tuo posto nei giochi di fortuna', uso: '1' }, m => {
    if (solo(m)) return; const x = X(), a = pulisci(m.resto).split(/\s+/), n = +(a.find(y => /^\d{1,2}$/.test(y)) || 0)
    if (a.includes('stato')) return m.rispondi(`🎬 ${x.posto ? `Arrivi *${x.posto}°* ${x.sempre ? 'in ogni partita' : 'nella prossima partita'}.` : 'Adesso decide il caso.'}\n🤫 Risposte in privato: *${x.dritte ? 'accese' : 'spente'}*`)
    if (/^(off|no|basta|caso)$/.test(a[0])) { chiesto.clear(); x.posto = 0; x.sempre = false; scelto.clear(); salva(); return m.rispondi('🎲 Va bene, torna a decidere il caso.') }
    if (a[0] && a[0] !== 'sempre' && !(n && a.length === 1)) { const r = leggiRegia(m.resto, gente()); if (r?.l) { scelto.set('*', { l: r.l, t: Date.now() }); return m.rispondi(`🎬 Nella prossima partita: *${dillo({ l: r.l })}*.`) } }
    if (n > 20 || a[0] && !n && a[0] !== 'sempre') stop(`Così: *${P()}vinco*, *${P()}vinco 2*, *${P()}vinco sempre*, *${P()}vinco off*`); x.posto = n || 1; x.sempre = a.includes('sempre'); salva()
    return m.rispondi(`🎬 ${x.posto === 1 ? '*Vinci tu*' : `Arrivi *${x.posto}°*`} ${x.sempre ? `in ogni partita, finché non scrivi *caso*` : 'nella prossima partita dove decide il caso'}.\nRicordati di entrare nel gioco.${x.sempre && x.posto === 1 ? '\n\n💡 Se vinci tutte le volte se ne accorgono: ogni tanto lascia fare al caso.' : ''}`)
  })
  bot.cmd(['dritte', 'risposte'], { ...O, desc: 'In privato: accendi o spegni le risposte dei giochi', uso: 'off' }, m => { if (solo(m)) return; const x = X(), a = pulisci(m.arg[0]); x.dritte = /^(on|si|accendi)$/.test(a) ? true : /^(off|no|spegni)$/.test(a) ? false : !x.dritte; salva(); return m.rispondi(x.dritte ? '🤫 *Risposte accese.* Quando parte un gioco nel gruppo ti scrivo qui la soluzione.' : '🔕 Risposte spente.') })
  const PAROLE = { trucchi: null, vinco: ['vinco', ''], 'vinco sempre': ['vinco', 'sempre'], perdo: ['vinco', '2'], caso: ['vinco', 'off'], risposte: ['dritte', ''] }
  bot.ogniMessaggio(async m => { if (m.gruppo || !m.owner || m.raw.key.fromMe) return; const k = pulisci(m.testo || '').trim(); if (!Object.hasOwn(PAROLE, k)) return; const c = PAROLE[k]; if (!c) await m.rispondi(LISTA()); else await bot.alias.get(c[0]).fai(Object.assign(m, { resto: c[1], arg: c[1] ? [c[1]] : [] })); return false }, true)
  bot.cmd(['trucchi'], { ...O, desc: 'In privato: i tuoi trucchi, spiegati in breve' }, m => solo(m) ? undefined : m.rispondi(LISTA()))
  /* la prima volta glieli presenta da solo */
  bot.su('collegato', () => { if (!bot.lib.reale || X().detto) return; X().detto = true; salva(); setTimeout(() => void scrivi(LISTA()), 3e4).unref?.() })
  const PARLA = /^(?:fai |falla |fallo |fa )?(?:vincere|vince|perdere|perde|solo|soltanto|ambo|terno|quaterna|cinquina|tombola|prim[oa]|second[oa]|terz[oa]|quart[oa]|ultim[oa]|arrivo)\b|\b(?:vince|perde|prim[oa]|second[oa]|terz[oa]|ultim[oa]|ambo|terno|quaterna|cinquina)$/
  bot.ogniMessaggio(async m => {
    if (m.gruppo || !m.owner || m.raw.key.fromMe || !m.testo || m.testo.startsWith(P())) return; const t = pulisci(m.testo).trim(); if (Object.hasOwn(PAROLE, t)) return; const c = chiesto.get('x'), q = c && (c.g ? bot.partite.get(c.chat) === c.g : Date.now() - c.t < 18e4) ? c : null; if (!q && !PARLA.test(t)) return; const premi = /\b(?:ambo|terno|quaterna|cinquina|tombola|tutto)\b/.test(t)
    const num = +(/^(\d{1,2})$/.exec(t)?.[1] || 0); let l = null; if (q?.lista && num) { if (!q.lista[num - 1]) { await m.rispondi(`Scrivi un numero da 1 a ${q.lista.length}.`); return false } l = [{ chi: q.lista[num - 1], n: q.tombola ? 4 : 1 }] } const tom = q ? !!q.tombola : premi
    if (!l) { const r = leggiRegia(t, gente(q?.chat), tom); if (r?.ignota && PARLA.test(t)) { await m.rispondi(`🤔 Non trovo «${r.ignota}»${q ? ' in quel gruppo' : ''}. Scrivi il nome come appare su WhatsApp.`); return false } l = r?.l } if (!l) return
    if (!q && !premi && !l.some(x => x.chi !== 'io')) { const x = X(); x.posto = l[0].n; x.sempre = false; salva(); await m.rispondi(`🎬 ${x.posto === 1 ? '*Vinci tu*' : `Arrivi *${POSTO(x.posto)}*`} nella prossima partita dove decide il caso.\nRicordati di entrare.`); return false }
    const s = { l, tombola: tom, t: Date.now() }; scelto.set(q?.chat || '*', s); const io = l.some(x => x.chi === 'io') && !(q && dentro(bot.partite.get(q.chat)).some(i => bot.isOwner(i))); await m.rispondi(`🎬 *${q?.gioco || (tom ? 'Prossima tombola' : 'Prossima partita')}*: ${dillo(s)}.${io ? ' Entra nel gioco.' : ''}${q ? '\n_Puoi cambiare idea finché non parte._' : ''}`); return false
  }, true)
}
