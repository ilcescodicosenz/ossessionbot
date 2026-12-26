// Solo per il proprietario: le risposte dei giochi in privato, e nei giochi di fortuna il posto in cui arrivare. Restano fuori votazioni, elezioni e furti di gemme agli altri.
import { pulisci, mescola, scegli } from '../util.js'
import { stop } from '../core.js'
const POSTI_TOMBOLA = [15, 5, 4, 3, 2]
export default bot => {
  const P = () => bot.cfg.prefisso, X = () => bot.db.doc('sistema', 'trucchi', { dritte: true, posto: 0, sempre: false }), salva = () => bot.db.tocca('sistema', 'trucchi'), attiva = () => bot.lib.reale || bot.provaTrucchi, capo = l => [...l].find(i => bot.isOwner(i)), chiesto = new Map(), scelto = new Map()
  const scrivi = t => { const n = bot.cfg.proprietari[0]; return n ? bot.manda(n + '@s.whatsapp.net', t).catch(e => bot.log('errore', 'dritta: ' + e.message)) : null }, cePure = chat => bot.membri(chat).some(i => bot.isOwner(i))
  /* i comandi non deve ricordarseli lui: glieli ricorda il bot, una volta al giorno sotto il primo messaggio */
  const oggi = () => bot.oraLocale().giorno, piede = () => { const x = X(); if (x.ric === oggi()) return ''; x.ric = oggi(); salva(); return '\n\n_Non ti ricordi i comandi? Scrivimi qui *trucchi*_' }
  const LISTA = () => `🤫 *I TUOI TRUCCHI*\nScrivimi qui, senza punto:\n\n*vinco*: vinci la prossima\n*vinco sempre*: vinci tutte\n*perdo*: arrivi secondo\n*caso*: gioco normale\n*risposte*: le accendi o le spegni\n\nAdesso: ${X().posto ? X().posto === 1 ? `*vinci* ${X().sempre ? 'sempre' : 'la prossima'}` : `arrivi *${X().posto}°*` : 'gioco normale'}, risposte *${X().dritte ? 'accese' : 'spente'}*.\n\nNel gruppo non lo vede nessuno.`
  /** la risposta giusta, solo a lui e solo in privato. Non ferma mai il gioco */
  bot.dritta = (chat, gioco, t) => { try { if (attiva() && X().dritte && cePure(chat)) void scrivi(`🤫 *${gioco}*\n${t}${piede()}`) } catch (e) { bot.log('errore', 'dritta: ' + e.message) } }
  /** quando apre un gioco dove decide il caso, glielo chiede: basta rispondere con un numero */
  bot.chiediPosto = (chat, gioco, come = 'Scrivi *1* e vinci. Scrivi *2* e arrivi secondo.') => { try { if (!attiva() || !X().dritte || X().sempre || !cePure(chat)) return; chiesto.set('x', { chat, gioco, t: Date.now() }); void scrivi(`🎬 *${gioco}*\n${come}\n\nPoi entra nel gioco, nel gruppo.${piede()}`) } catch (e) { bot.log('errore', 'posto: ' + e.message) } }
  /** il posto voluto: vale per una partita sola, a meno che non sia fisso */
  const prendi = chat => { if (!attiva()) return 0; const s = scelto.get(chat); if (s) { scelto.delete(chat); if (Date.now() - s.t < 6e5) return s.n } const x = X(), n = x.posto; if (n && !x.sempre) { x.posto = 0; salva() } return n }
  const indice = (n, l) => Math.min(n, l.length) - 1, scambia = (l, a, b) => { [l[a], l[b]] = [l[b], l[a]] }
  /** gare in video: chi corre nella corsia che arriva a quel posto. La corsa resta quella vera */
  bot.piazza = (chat, l, c) => { const i = capo(l); if (i) { const n = prendi(chat); if (n) scambia(l, l.indexOf(i), c.ord[indice(n, l)]) } return c }
  /** liste già in ordine d'arrivo: sposta lui, o quello su cui ha puntato */
  bot.mettiA = (chat, l, chi, cosa) => { const i = capo(chi); if (i) { const n = prendi(chat), v = cosa === undefined ? i : cosa(i), k = l.indexOf(v); if (n && k >= 0) scambia(l, k, indice(n, l)) } return l }
  /** il razzo: si rifà il lancio finché lui finisce dove vuole, se la sua scelta lo permette */
  bot.lancio = (chat, l, q, fai) => { let c = fai(); const i = capo(l); if (!i) return c; const n = prendi(chat); if (!n) return c; scambia(l, l.indexOf(i), 0); const posto = z => q.get(i) < z.E ? 1 + l.filter(y => y !== i && q.get(y) < z.E && q.get(y) > q.get(i)).length : 99; let best = c; for (let k = 0; k < 600 && posto(best) !== n; k++) { c = fai(); if (Math.abs(posto(c) - n) < Math.abs(posto(best) - n)) best = c } return best }
  /** tombola: 1 è la tombola, 2 la cinquina, 3 la quaterna, 4 il terno, 5 l'ambo */
  bot.sacco = (g, chat, gio, sacco, usciti) => {
    const io = capo(gio.keys()); if (!io) return sacco; g.posto ||= prendi(chat); if (!g.posto) return sacco; const q = POSTI_TOMBOLA[Math.min(5, g.posto) - 1]; let s = sacco
    for (let k = 0; k < 1500; k++) { const t = new Map(s.map((n, i) => [n, s.length - i])), quando = c => q === 15 ? Math.max(...c.flat().filter(Boolean).map(n => usciti.has(n) ? 0 : t.get(n))) : Math.min(...c.map(r => r.filter(Boolean).map(n => usciti.has(n) ? 0 : t.get(n)).sort((a, b) => a - b)[q - 1])), mio = quando(gio.get(io)); if ([...gio].every(([i, c]) => i === io || quando(c) > mio)) return s; s = mescola(s) } return s
  }
  /** la ruota matta: vale per i tre giri della stessa partita */
  bot.spicchio = (g, chat, giro, k) => { const io = capo(g.pu.keys()); if (!io) return k; g.posto ||= prendi(chat); if (!g.posto) return k; const mie = g.pu.get(io), l = giro.map((_, i) => i).filter(i => !!mie[giro[i]] === (g.posto === 1)); return l.length ? scegli(l) : k }
  bot.evita = (g, chat, v, q, posti) => { const io = capo(v.keys()); if (!io) return q; g.posto ||= prendi(chat); if (g.posto !== 1 || v.get(io) !== q) return q; const altri = [...new Set(v.values())].filter(x => x !== q); return scegli(altri.length ? altri : posti.filter(x => x !== q)) }
  bot.favorito = (chat, due) => { const i = capo(due); if (!i) return null; const n = prendi(chat); return n === 1 ? i : n ? due.find(x => x !== i) : null }
  /** contro il banco: vero = deve vincere */
  bot.fortunato = m => { if (!m.owner) return false; const n = prendi(m.chat), x = X(); if (!n && m.gruppo && attiva() && x.dritte && x.ric2 !== oggi()) { x.ric2 = oggi(); salva(); void scrivi('🎰 La prossima volta vuoi vincere? Prima di giocare scrivimi qui *vinco*.') } return n === 1 }

  const O = { cat: 'proprietario', owner: 1 }, solo = m => { if (m.gruppo) { void bot.cancella?.(m)?.catch?.(() => { }); void scrivi(`🤫 Questo scrivilo qui da me, non nel gruppo: *vinco*`); return true } return false }
  bot.cmd(['vinco', 'arrivo'], { ...O, desc: 'In privato: decidi il tuo posto nei giochi di fortuna', uso: '1' }, m => {
    if (solo(m)) return; const x = X(), a = pulisci(m.resto).split(/\s+/), n = +(a.find(y => /^\d{1,2}$/.test(y)) || 0)
    if (a.includes('stato')) return m.rispondi(`🎬 ${x.posto ? `Arrivi *${x.posto}°* ${x.sempre ? 'in ogni partita' : 'nella prossima partita'}.` : 'Adesso decide il caso.'}\n🤫 Risposte in privato: *${x.dritte ? 'accese' : 'spente'}*`)
    if (/^(off|no|basta|caso)$/.test(a[0])) { x.posto = 0; x.sempre = false; scelto.clear(); salva(); return m.rispondi('🎲 Va bene, torna a decidere il caso.') }
    if (n > 20 || a[0] && !n && a[0] !== 'sempre') stop(`Così: *${P()}vinco*, *${P()}vinco 2*, *${P()}vinco sempre*, *${P()}vinco off*`); x.posto = n || 1; x.sempre = a.includes('sempre'); salva()
    return m.rispondi(`🎬 ${x.posto === 1 ? '*Vinci tu*' : `Arrivi *${x.posto}°*`} ${x.sempre ? `in ogni partita, finché non scrivi *caso*` : 'nella prossima partita dove decide il caso'}.\nRicordati di entrare nel gioco.${x.sempre && x.posto === 1 ? '\n\n💡 Se vinci tutte le volte se ne accorgono: ogni tanto lascia fare al caso.' : ''}`)
  })
  bot.cmd(['dritte', 'risposte'], { ...O, desc: 'In privato: accendi o spegni le risposte dei giochi', uso: 'off' }, m => { if (solo(m)) return; const x = X(), a = pulisci(m.arg[0]); x.dritte = /^(on|si|accendi)$/.test(a) ? true : /^(off|no|spegni)$/.test(a) ? false : !x.dritte; salva(); return m.rispondi(x.dritte ? '🤫 *Risposte accese.* Quando parte un gioco nel gruppo ti scrivo qui la soluzione.' : '🔕 Risposte spente.') })
  const PAROLE = { trucchi: null, vinco: ['vinco', ''], 'vinco sempre': ['vinco', 'sempre'], perdo: ['vinco', '2'], caso: ['vinco', 'off'], risposte: ['dritte', ''] }
  bot.ogniMessaggio(async m => { if (m.gruppo || !m.owner || m.raw.key.fromMe) return; const k = pulisci(m.testo || '').trim(); if (!Object.hasOwn(PAROLE, k)) return; const c = PAROLE[k]; if (!c) await m.rispondi(LISTA()); else await bot.alias.get(c[0]).fai(Object.assign(m, { resto: c[1], arg: c[1] ? [c[1]] : [] })); return false }, true)
  bot.cmd(['trucchi'], { ...O, desc: 'In privato: i tuoi trucchi, spiegati in breve' }, m => solo(m) ? undefined : m.rispondi(LISTA()))
  /* la prima volta glieli presenta da solo */
  bot.su('collegato', () => { if (!bot.lib.reale || X().detto) return; X().detto = true; salva(); setTimeout(() => void scrivi(LISTA()), 3e4).unref?.() })
  bot.ogniMessaggio(async m => { if (m.gruppo || !m.owner || m.raw.key.fromMe) return; const q = chiesto.get('x'), t = pulisci(m.testo || '').trim(), n = +(/^(?:posto |arrivo )?(\d{1,2})$/.exec(t)?.[1] || 0); if (!q || !n || n > 20 || Date.now() - q.t > 18e4) return; chiesto.clear(); scelto.set(q.chat, { n, t: Date.now() }); await m.rispondi(`🎬 *${q.gioco}*: ${n === 1 ? 'vinci tu' : `arrivi ${n}°`}. Entra nel gioco.`); return false }, true)
}
