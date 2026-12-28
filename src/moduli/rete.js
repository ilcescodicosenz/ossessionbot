// Quando manca internet: i giochi si fermano e ripartono da dove erano, i messaggi aspettano, e al ritorno si dice cosa è andato perso.
import { lookup } from 'node:dns/promises'
import { durata, pulisci, tag } from '../util.js'
const TROPPO = 15 * 6e4, ASPETTA = 16 * 6e4
export default bot => {
  const P = () => bot.cfg.prefisso, persi = new Map(), D = () => bot.db.doc('sistema', 'rete', { l: [] }), ora = t => new Date(t).toLocaleTimeString('it-IT', { timeZone: bot.cfg.fuso || 'Europe/Rome', hour: '2-digit', minute: '2-digit' }); let sveglie = [], ultimo = null, su = 0
  /** chi deve scrivere aspetta qui che torni la linea; dopo un quarto d’ora lascia perdere */
  bot.aspettaRete = () => bot.giuDa ? new Promise((ok, no) => { const x = { ok, t: setTimeout(() => { sveglie = sveglie.filter(y => y !== x); no(Object.assign(Error('rete'), { rete: true })) }, bot.attesaRete ?? ASPETTA) }; x.t.unref?.(); sveglie.push(x) }) : null
  /* cade la linea: si ferma l'orologio di ogni gioco */
  const ferma = g => { const t = g.timer, f = t?._onTimeout; if (g.ferma) { g.ferma.rete ||= 1; return } if (!f || t._destroyed || g.scattata) return; const resta = Math.max(0, (g.scade || 0) - Date.now()); clearTimeout(t); g.scade = 0; g.ferma = { f, resta, rete: 2, detto: Date.now() } }
  bot.su('caduto', () => { if (bot.giuDa) return; bot.giuDa = Date.now(); su = 0; for (const g of bot.partite.values()) ferma(g); bot.log('rete', 'Internet è caduto: metto tutto in pausa') })
  /* un gioco che stava facendo la sua mossa quando è caduta la linea si ferma appena rimette l'orologio */
  const giro = bot.fermaTutti = () => { if (bot.giuDa) for (const g of bot.partite.values()) ferma(g) }, occhio = setInterval(giro, 1000); occhio.unref?.()
  bot.su('collegato', async () => {
    if (!bot.giuDa) return; const da = bot.giuDa, a = Date.now(), n = a - da, lungo = n > (bot.reteTroppo ?? TROPPO); ultimo = { da, a }; bot.giuDa = 0; const d = D(); d.l = [...d.l.filter(x => a - x[0] < 7 * 864e5), [da, a]].slice(-200); bot.db.tocca('sistema', 'rete'); for (const x of sveglie.splice(0)) { clearTimeout(x.t); x.ok() } bot.log('rete', `Internet è tornato dopo ${durata(n)}`)
    for (const [chat, g] of [...bot.partite]) {
      if (g.scattata) g.scattata = Date.now(); const x = g.ferma; if (lungo && x?.rete !== 1) { const r = bot.fermaGioco(chat); void bot.manda(chat, `📶 Sono rimasto senza internet per *${durata(n)}* e la partita si è chiusa.${r?.n ? ' Le gemme puntate ve le ho ridate.' : ''}${g.origine?.nome ? `\nPer rifarla: *${P()}${g.origine.nome}*` : ''}`, { auto: true }).catch(() => { }); continue }
      if (x?.rete === 1) x.rete = 0 // l'avevate messa in pausa voi: resta in pausa
      if (x?.rete !== 2) continue; g.ferma = null; const resta = Math.max(bot.reteResta ?? 25000, x.resta); g.timer = setTimeout(x.f, resta); g.timer.unref?.(); if (n > (bot.reteBreve ?? 20000)) void bot.manda(chat, `📶 Ero senza internet da *${durata(n)}*. La partita era in pausa: si riprende *da dove eravamo*, avete ancora *${durata(resta)}*.`, { auto: true }).catch(() => { })
    }
    const t = setTimeout(() => racconta(n).catch(e => bot.guasto('rete', e)), bot.attesaPersi ?? 12000); t.unref?.(); if (n > 5 * 6e4) await bot.avvisaOwner?.(`📶 Sono rimasto senza internet per *${durata(n)}*, dalle ${ora(da)} alle ${ora(a)}. Adesso è tutto a posto.\nLo storico: *${P()}connessione*`)?.catch?.(() => { })
  })
  /* i comandi scritti mentre la linea mancava arrivano tardi: non si eseguono a sorpresa, ma si dice quali erano */
  bot.persoPerRete = m => { if (!m.gruppo || !ultimo || m.raw.key.fromMe) return; const t = Number(m.raw.messageTimestamp) * 1000; if (t < ultimo.da - 45000 || t > ultimo.a || Date.now() - ultimo.a > 12e4) return; const c = bot.alias.get(pulisci(m.testo.slice(P().length).trimStart().split(/\s/, 1)[0])); if (!c) return; const l = persi.get(m.chat) || []; if (!l.some(x => x.chi === m.chi && x.c === c.nome)) l.push({ chi: m.chi, c: c.nome }); persi.set(m.chat, l) }
  const racconta = async n => { const p = [...persi]; persi.clear(); for (const [chat, l] of p) { if (bot.bacheca(chat) || bot.chat(chat).spento) continue; const q = l.slice(0, 8), chi = [...new Set(q.map(x => x.chi))]; await bot.manda(chat, `📶 Mi è mancato internet per *${durata(n)}*, scusate. Questi me li sono persi:\n\n${q.map(x => `▸ ${tag(x.chi)} *${P()}${x.c}*`).join('\n')}${l.length > q.length ? `\n…e altri ${l.length - q.length}` : ''}\n\nSe vi servono ancora, riscriveteli.`, { menziona: chi, auto: true }).catch(() => { }) } }
  /* internet c'è ma WhatsApp non torna: dopo un po' il bot si riaccende da solo */
  const guarda = bot.guardaRete = async () => { if (!bot.giuDa || bot.stato.fase !== 'collego' || Date.now() - bot.giuDa < 4 * 6e4) { su = 0; return } try { await (bot.provaRete || (() => lookup('web.whatsapp.com')))(); su++ } catch { su = 0; return } if (su >= 5 && Date.now() - (D().riavvio || 0) > 15 * 6e4) { su = 0; D().riavvio = Date.now(); bot.db.tocca('sistema', 'rete'); bot.log('rete', 'internet c’è ma WhatsApp non si ricollega: riparto da zero'); await bot.esci?.(77) } }
  if (bot.lib.reale) setInterval(() => guarda().catch(() => { }), 6e4).unref?.()
  bot.cmd(['connessione', 'internet', 'rete'], { cat: 'proprietario', owner: 1, desc: 'Quante volte è mancato internet e per quanto' }, m => {
    const l = D().l.filter(x => Date.now() - x[0] < 7 * 864e5), g = l.filter(x => Date.now() - x[0] < 864e5), s = q => q.reduce((a, x) => a + x[1] - x[0], 0), giorno = t => new Date(t).toLocaleDateString('it-IT', { timeZone: bot.cfg.fuso || 'Europe/Rome', weekday: 'short' })
    return m.rispondi(`📶 *CONNESSIONE*\n\n${bot.giuDa ? '🔴 Adesso sono senza internet' : '🟢 Adesso sono collegato'}\n📅 Ultime 24 ore: *${g.length}* ${g.length === 1 ? 'stacco' : 'stacchi'}${g.length ? `, in tutto *${durata(s(g))}*` : ''}\n🗓️ Ultimi 7 giorni: *${l.length}*${l.length ? `, in tutto *${durata(s(l))}*\n⏱️ Il più lungo: *${durata(Math.max(...l.map(x => x[1] - x[0])))}*\n\n*Gli ultimi*\n${l.slice(-6).reverse().map(x => `▸ ${giorno(x[0])} ${ora(x[0])}: ${durata(x[1] - x[0])}`).join('\n')}` : ''}\n\n${s(g) > 36e5 || g.length > 10 ? '💡 La linea cade spesso. Tieni il telefono vicino al Wi-Fi e lascia accesi anche i dati: quando il Wi-Fi manca passa da solo.' : '💡 Quando manca internet i giochi si mettono in pausa e ripartono da soli.'}`)
  })
}
