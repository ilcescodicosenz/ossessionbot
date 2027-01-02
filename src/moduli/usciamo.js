// Usciamo: il bot propone cosa fare, dove e quando; il gruppo vota con una reazione, chi vota è già dentro, e il giorno stesso ci pensa lui a ricordarlo.
import { tag, scegli, mescola, pulisci, taglia, quando, istante, attendi } from '../util.js'
import { stop } from '../core.js'
const d = '💎', GG = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato']
/* solo posti pubblici e conosciuti: per vedersi la prima volta è la cosa giusta */
const IDEE = [
  ['Aperitivo', '🍹', ['Corso Mazzini', 'Piazza Bilotti', 'il centro storico', 'Rende, zona Commenda'], [19, 19.5]], ['Caffè e due chiacchiere', '☕', ['Corso Mazzini', 'Piazza Bilotti', 'Rende, zona Commenda'], [17, 17.5, 18]], ['Pizza tutti insieme', '🍕', ['Cosenza centro', 'Rende', 'Castrolibero'], [20.5, 21]], ['Panino e birra', '🍔', ['Rende', 'Cosenza centro', 'Quattromiglia'], [21, 21.5]],
  ['Bowling a squadre', '🎳', ['Rende'], [21, 21.5]], ['Passeggiata con cioccolata calda', '🍫', ['Corso Mazzini, tra le statue', 'il centro storico', 'il Lungo Crati'], [17.5, 18]], ['Giro del centro storico', '🏛️', ['Corso Telesio, da Piazza dei Valdesi'], [16.5, 17]], ['Cinema', '🎬', ['Cosenza o Rende, il film lo votiamo'], [20.5, 21]], ['Karaoke stonato', '🎤', ['Rende o Cosenza, dove trovate posto'], [21.5]],
  ['Gelato fuori stagione', '🍦', ['Corso Mazzini', 'Rende, zona Commenda'], [18, 21]], ['Biliardo o calcetto', '🎱', ['Rende'], [21]], ['Gita in Sila', '🌲', ['Camigliatello, si parte insieme'], [10, 10.5]], ['Serata giochi da tavolo', '🎲', ['Cosenza centro'], [21]]
]
/** «sabato 21», «domani alle 19:30», «28/12 20:00» → { g: giorni da oggi oppure data, h, min } */
export function leggiQuando(t, l) {
  t = pulisci(t); const o = /\b(?:alle |ore |h )?(\d{1,2})(?:[:.](\d{2}))?\b(?!\s*\/)(?=\s*$|\s+(?:a|al|in|da|di|presso|zona)\b)/.exec(t.replace(/\b\d{1,2}\/\d{1,2}\b/, m => 'X'.repeat(m.length))), dt = /\b(\d{1,2})\/(\d{1,2})\b/.exec(t); if (!o || +o[1] > 23 || +(o[2] || 0) > 59) return null; const h = +o[1], min = +(o[2] || 0)
  if (dt) return { data: [+dt[1], +dt[2]], h, min, togli: [dt[0], o[0]] }; const oggi = new Date(l.giorno + 'T12:00:00Z').getUTCDay(), gg = /\b(oggi|stasera|domani|dopodomani|domenica|lunedi|martedi|mercoledi|giovedi|venerdi|sabato)\b/.exec(t); if (!gg) return null
  const p = { oggi: 0, stasera: 0, domani: 1, dopodomani: 2 }[gg[1]] ?? ((GG.indexOf(gg[1]) - oggi + 7) % 7 || 7); return { piu: p, h, min, togli: [gg[0], o[0]] }
}
export default bot => {
  const P = () => bot.cfg.prefisso, U = c => bot.db.leggi('usciamo', c), fuso = () => bot.cfg.fuso, foto = i => Promise.race([bot.foto(i).catch(() => null), attendi(bot.attesaFoto ?? 3000).then(() => null)])
  const tra = (piu, h, min) => { const g = new Date(bot.oraLocale().giorno + 'T12:00:00Z'); g.setUTCDate(g.getUTCDate() + piu); return istante(g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate(), h, min, fuso()) }
  /* tre orari e tre serate diverse, così ognuno trova la sua */
  const posti = (chat, l) => bot.luogo(chat).casa ? l : ['in centro', 'un posto comodo per tutti', 'dove propone chi conosce la zona']
  const treOrari = (chat, giorni) => { const f = [[16, 18.4], [18.5, 20], [20.3, 22]], usate = new Set(), l = []; for (const [a, b] of f) { const [t, e, dove, ore] = scegli(IDEE.filter(x => !usate.has(x[0]) && x[0] !== 'Gita in Sila' && x[3].some(o => o >= a && o <= b))), o = scegli(ore.filter(o => o >= a && o <= b)); usate.add(t); l.push({ t, e, dove: scegli(posti(chat, dove)), q: tra(giorni, Math.floor(o), o % 1 * 60), v: [] }) } return l }
  const perDomani = chat => treOrari(chat, 1), proposte = chat => treOrari(chat, (6 - new Date(bot.oraLocale().giorno + 'T12:00:00Z').getUTCDay() + 7) % 7 || 7)
  const corre = new Set(), attese = new Map()
  const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'], testo = (x, i) => `${NUM[i]} ${x.e} *${x.t}*\n     ${quando(x.q, fuso())}, ${x.dove}${x.v.length ? `\n     🙋 ${x.v.length}: ${x.v.map(j => bot.nome(j)).join(', ')}` : ''}`
  const scheda = u => `📍 *CHE FACCIAMO?*\n\n${u.l.map(testo).join('\n\n')}\n\n👉 Reagisci col numero o scrivi *voto 1*. Anche più di uno.\nAltra idea? *${P()}usciamo bowling sabato 21 in centro*\n\nSi decide ${quando(u.fine, fuso())}.`
  const mostra = async (chat, u, prima = '') => { const r = await bot.manda(chat, prima + scheda(u), { auto: true, preciso: 1 /* i posti li ha scritti la gente: non si cambiano */ }); if (r?.key?.id) u.ids = [...(u.ids || []), r.key.id].slice(-6); bot.db.tocca('usciamo', chat) }
  const vota = (chat, i, k, togli) => { const u = U(chat), x = u?.l[k]; if (!x) return false; const c = x.v.includes(i); if (togli ? !c : c) return false; x.v = togli ? x.v.filter(j => j !== i) : [...x.v, i]; bot.db.tocca('usciamo', chat); return true }
  const locandina = async (e, emo) => { try { const v = e.si.filter(i => bot.parte(e.chat, i)); return await bot.carta?.locandinaUscita({ titolo: e.titolo, dove: e.luogo, quando: quando(e.t, fuso()), n: v.length, facce: await Promise.all(v.slice(0, 12).map(async i => ({ id: i, nome: bot.nome(i), foto: await foto(i) }))), emo }) } catch (x) { bot.log('errore', 'locandina: ' + x.message); return null } }
  const manda = async (e, id, t, men = e.si) => { const img = await locandina(e); return bot.manda(e.chat, img ? { image: img, caption: t } : t, { menziona: men, auto: true, preciso: 1 }) }
  /** tira le somme: vince la proposta con più persone, ne servono almeno tre */
  bot.chiudiUsciamo = async chat => {
    const u = U(chat); if (!u) return; bot.db.elimina('usciamo', chat); const l = u.l.filter(x => x.q > Date.now() + 36e5).map(x => ({ ...x, v: x.v.filter(i => bot.parte(chat, i)) })).sort((a, b) => b.v.length - a.v.length || a.q - b.q), w = l[0]
    if (!w || w.v.length < 3) return bot.manda(chat, `Stavolta non siamo abbastanza${w?.v.length ? ` (${w.v.length} su 3)` : ''}, ci riproviamo un’altra volta 👍\n*${P()}usciamo*`, { auto: true })
    const n = bot.db.doc('conta', 'uscite', { n: 0 }), id = String(++n.n), e = bot.db.doc('uscita', id); bot.db.tocca('conta', 'uscite'); Object.assign(e, { chat, titolo: w.t, luogo: taglia(w.dove, 80), t: w.q, da: u.da, si: [...w.v], avvisi: 1, bot: 1, matt: bot.oraLocale(w.q).giorno === bot.oraLocale().giorno ? 1 : 0 }); bot.db.tocca('uscita', id)
    return manda(e, id, `${w.e} *SI ESCE!*\n\n*${w.t}*\n🕒 ${quando(w.q, fuso())}\n📍 ${w.dove}\n\nCi siete già in *${w.v.length}*: ${w.v.map(tag).join(' ')}\n\nTi aggiungi? *${P()}vengo ${id}* · Non puoi più? *${P()}nonvengo ${id}*\nIl punto preciso mettetelo voi, in un posto pubblico. Il giorno stesso ve lo ricordo io.\nChi viene davvero prende *500* ${d}`)
  }
  const apri = (chat, l, da, fine) => { const primo = Math.min(...l.map(x => x.q)), u = bot.db.doc('usciamo', chat); Object.assign(u, { l, da, dal: Date.now(), fine: Math.max(Date.now() + 6e5, Math.min(fine || Date.now() + 5 * 36e5, primo - 2 * 36e5)), ids: [], ric: 0, chiama: 0 }); bot.db.tocca('usciamo', chat); return u }
  /** il bot prende l'iniziativa: se nessuno propone, propone lui */
  const SCOSSA = ['Raga {g} usciamo? Votate cosa fare 👇', '{g} ci vediamo? Scegliete qui 👇', 'Allora, {g} che si fa? 👇']
  bot.proponiUscita = async (chat, domani = true, da = null) => { if (U(chat)) return false; const u = apri(chat, domani ? perDomani(chat) : proposte(chat), da, domani ? tra(1, 13, 30) : 0); await mostra(chat, u, `${scegli(SCOSSA).replace('{g}', domani ? 'domani' : 'sabato').replace(/^./, z => z.toUpperCase())}\n\n`); return true }
  /* chi scrive di più e non ha ancora votato: pochi alla volta, mai due volte la stessa persona */
  const chiama = async (chat, u) => { const gia = new Set([...u.l.flatMap(x => x.v), ...(u.chiamati || [])]), l = bot.membri(chat).filter(i => !bot.isIo(i) && !gia.has(i) && !bot.utente(i).noTag).map(i => [i, bot.db.leggi('membro', chat + '|' + i)?.ultimo || 0]).filter(x => Date.now() - x[1] < 4 * 864e5).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]); u.chiama = (u.chiama || 0) + 1; u.tChiama = Date.now(); u.chiamati = [...(u.chiamati || []), ...l]; bot.db.tocca('usciamo', chat); if (!l.length) return; const w = [...u.l].sort((a, b) => b.v.length - a.v.length)[0], n = w.v.length, k = u.l.indexOf(w) + 1
    await bot.manda(chat, `${l.map(tag).join(' ')} voi venite?${n ? ` Per *${w.t.toLowerCase()}* ${n === 1 ? 'c’è già una persona' : `sono già in ${n}`}.` : ''}\nPer dire sì: *voto ${n ? k : 1}*`, { menziona: l, auto: true }) }
  bot.cmd(['usciamo', 'cisivede', 'cisivediamo'], { cat: 'community', gruppo: 1, pausa: 15, desc: 'Chiede chi esce sabato, con un tag. «voto» apre una votazione, «tutti» avvisa tutti (admin)', uso: 'voto' }, async m => {
    let u = U(m.chat); const a = pulisci(m.resto)
    if (/^(chiudi|decidi|basta)$/.test(a)) { if (!u) stop(`Nessuna votazione aperta. Comincia con *${P()}usciamo*`); if (u.da !== m.chi && !m.vip) stop('La può chiudere chi l’ha aperta o un admin.'); return bot.chiudiUsciamo(m.chat) } if (a === 'annulla') { if (!u) stop('Non c’è niente da annullare.'); if (u.da !== m.chi && !m.vip) stop('La può annullare chi l’ha aperta o un admin.'); bot.db.elimina('usciamo', m.chat); return m.rispondi('❌ Votazione annullata.') }
    if (!a && !u) { const r = await bot.filoUscita(m.chat, { subito: 1 }); if (r) return; return m.rispondi(FILO(m.chat).fatta ? `📍 È già deciso. Guarda *${P()}sabato*` : `Guarda chi c’è: *${P()}sabato*\nPer una votazione: *${P()}usciamo voto*`) }
    if (a === 'tutti') { if (!m.vip) stop('Avvisare tutti lo può fare solo un admin.'); if (FILO(m.chat).fatta) stop(`📍 È già deciso. Guarda *${P()}sabato*`); return void await bot.filoUscita(m.chat, { subito: 1, tutti: 1 }) }
    if (a === 'voto' || a === 'domani') { if (u) return mostra(m.chat, u); return bot.proponiUscita(m.chat, a === 'domani', m.chi) }
    let mia = null; if (a) {
      const l = bot.oraLocale(), x = leggiQuando(m.resto, l); if (!x) stop(`Dimmi cosa, quando e dove. Per esempio:\n*${P()}usciamo pizza domani 20:30 in centro*`); let q; if (x.data) { q = istante(l.a, x.data[1], x.data[0], x.h, x.min, fuso()); if (q < Date.now()) q = istante(l.a + 1, x.data[1], x.data[0], x.h, x.min, fuso()) } else q = tra(x.piu, x.h, x.min); if (!(q > Date.now() + 36e5) || q > Date.now() + 45 * 864e5) stop('📆 Quel momento non va bene: almeno tra un’ora, al massimo tra un mese e mezzo.')
      let t = m.resto.replace(/[*_~`@\n]/g, ' '); for (const z of x.togli) t = t.replace(new RegExp(z.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/i$/, '[iì]'), 'i'), '§'); const [cosa, ...r] = t.split('§'), dove = r.join(' ').replace(/§/g, ' ').replace(/\b(alle|ore)\b/gi, ' ').replace(/\s+/g, ' ').trim().replace(/^(a|al|in|da|presso)\s+/i, ''), c = cosa.replace(/\b(alle|ore)\s*$/i, '').trim(); if (c.length < 3) stop('Manca cosa fare: pizza, caffè, cinema…'); if (/https?:|www\./i.test(t)) stop('Niente link qui.'); mia = { t: taglia(c[0].toUpperCase() + c.slice(1), 50), e: '💡', dove: taglia(dove || 'il posto lo decidiamo insieme', 70), q, v: [m.chi] }
    }
    if (!u) { const l = proposte(m.chat); if (mia) l.splice(0, 1, mia); u = apri(m.chat, l, m.chi); return mostra(m.chat, u) }
    if (mia) { if (u.l.length >= 5) stop('Ci sono già cinque proposte. Votatene una.'); u.l.push(mia); return mostra(m.chat, u) } return mostra(m.chat, u)
  })
  bot.su('reazione', async (m, id) => { const u = m.gruppo && U(m.chat); if (!u || !id || !u.ids?.includes(id) || bot.isIo(m.chi)) return; const k = NUM.findIndex(x => x[0] === (m.cont.reactionMessage.text || '')[0]); if (k >= 0) vota(m.chat, m.chi, k) })
  bot.ogniMessaggio(async m => { if (!m.gruppo || !m.testo || m.testo.startsWith(P())) return; const u = U(m.chat); if (!u) return; const x = /^(voto|tolgo) ([1-5])$/.exec(pulisci(m.testo)) || (u.ids?.includes(m.cit?.raw?.key?.id) && /^()([1-5])$/.exec(m.testo.trim())); if (!x) return; if (vota(m.chat, m.chi, x[2] - 1, x[1] === 'tolgo')) await m.reagisci(x[1] === 'tolgo' ? '👋' : '🙋') })

  /* ---------- il filo: domande facili durante la settimana, con due o tre persone taggate, per arrivare a vedersi il sabato ---------- */
  const SABATO = () => { const g = new Date(bot.oraLocale().giorno + 'T12:00:00Z'), n = (6 - g.getUTCDay() + 7) % 7; g.setUTCDate(g.getUTCDate() + n); return { n, g: g.toISOString().slice(0, 10) } }
  const VUOTO = () => ({ v: 2, si: [], forse: [], no: [], cosa: {}, dove: {}, ora: {}, ids: {}, chiesti: [], aria: [], detti: [], passo: '', g: '', oggi: 0, segui: 0, t: 0, fatta: '' })
  const FILO = c => { const s = SABATO().g, x = bot.db.doc('filo', c, {}); if (x.sab !== s || x.v !== 2) { for (const q in x) delete x[q]; Object.assign(x, VUOTO(), { sab: s }); bot.db.tocca('filo', c) } return x }
  /* quante volte al giorno ne parla da solo, contando quanti giorni mancano a sabato: la domenica mai */
  const VOLTE = { 6: 0, 5: 1, 4: 1, 3: 1, 2: 1, 1: 2, 0: 1 }
  const DOMANDE = {
    aria: ['{t} voi il sabato che fate di solito?', '{t} il sabato uscite o state a casa?', '{t} pizza o aperitivo il sabato?', '{t} posto preferito per il sabato sera?', '{t} sabato avete già programmi?'],
    chi: ['{t} sabato uscite?', 'Sabato si esce? {t}', '{t} sabato ci siete? Così ci vediamo un po’ tutti', '{t} se sabato usciamo venite?'],
    ancora: ['Sabato {n}. {t} voi venite?', '{t} sabato {n}. Vi unite?'],
    cosa: ['{t} che facciamo sabato? Pizza, aperitivo o un giro?', '{t} sabato pizza o aperitivo?'],
    dove: ['{t} centro o Rende?', '{t} dove ci vediamo, in centro o a Rende?'], zona: ['{t} in che zona ci vediamo?', '{t} dove vi viene comodo?'],
    ora: ['{t} per le 8 o per le 9?', '{t} a che ora? Le 9 vanno bene?']
  }
  const COSE = [['pizza', /\bpizz/], ['aperitivo', /\baperitiv|\bspritz\b|\bape\b/], ['sushi', /\bsushi\b/], ['bowling', /\bbowling\b/], ['birra', /\bbirr|\bpub\b/], ['panino', /\bpanin|\bhamburger|\bkebab/], ['cinema', /\bcinema\b|\bfilm\b/], ['caffè', /\bcaff/], ['karaoke', /\bkaraoke\b/], ['a ballare', /\bballa|\bdiscotec/], ['un giro', /\bgiro\b|\bpassegg/]]
  const POSTI = [['in centro', /\bcentro\b|\bcorso mazzini\b|\bbilotti\b/], ['a Rende', /\brende\b|\bcommenda\b|\bquattromiglia\b/], ['a Cosenza', /\bcosenza\b/], ['a Castrolibero', /\bcastrolibero\b|\bandreotta\b/], ['a Montalto', /\bmontalto\b|\btaverna\b/]]
  const VERO = /\b(?:io )?(?:ci sto|ci sono|ci saro|vengo|verrei|esco|io si|mi unisco|mi aggiungo)\b/
  /** cosa vuol dire una risposta: { s: 'si' | 'no' | 'forse', cosa, dove, ora } oppure null */
  const capisci = (testo, passo, casa) => {
    const t = pulisci(testo).replace(/['’]/g, ' ').replace(/[^\p{L}\p{N}:. ]+/gu, ' ').replace(/\s+/g, ' ').trim(), r = {}; if (!t || t.length > 90) return null
    if (/\bperche no\b/.test(t)) r.s = 'si'; else if (/\b(?:forse|magari|dipende|non so|non lo so|boh|vediamo|devo vedere|vi dico|ti dico)\b/.test(t)) r.s = 'forse'; else if (/^(?:no+|nah|nono)\b|\bnon (?:posso|ci sono|ci saro|esco|vengo|riesco|mi va|ce la faccio)\b/.test(t)) r.s = 'no'; else if (VERO.test(t)) r.s = 'si'; else if (/\blavoro\b|\bsto male\b|\ba casa\b/.test(t)) r.s = 'no'; else if (/^(?:si+|certo|ok|okay|okk+|va bene|dai|presente|eccomi|yes|ovvio|volentieri|assolutamente|andiamo|io)\b/.test(t)) r.s = 'si'
    const c = COSE.find(x => x[1].test(t)), p = POSTI.find(x => x[1].test(t)); if (c && r.s !== 'no') r.cosa = c[0]; if (p && casa && r.s !== 'no') r.dove = p[0]
    if (passo === 'dove' && !casa && !r.s && t.length > 2 && t.length < 26 && !/\d|\bvia\b|\bcas[ae]\b|\bmi[ao]\b|https?/.test(t)) r.dove = /^(?:a|al|in|da|ai)\b/.test(t) ? t : /^(?:centro|piazza|montagna|pizzeria|palestra|birreria|discoteca|campagna)\b/.test(t) ? `in ${t}` : `a ${t}`
    const h = /(?:^|\b(?:alle|per le|verso le|le|ore) )(\d{1,2})(?:[:.](\d{2})| e (mezza|mezzo|un quarto))?\b/.exec(t); if (h && (passo === 'ora' || /\b(?:alle|per le|verso le)\b/.test(t))) { let q = +h[1]; if (q >= 4 && q <= 11) q += 12; if (q >= 15 && q <= 23) r.ora = `${q}:${h[2] && +h[2] < 60 ? h[2] : h[3] ? h[3] === 'un quarto' ? '15' : '30' : '00'}` }
    return Object.keys(r).length ? r : null
  }
  bot.capisciUscita = capisci
  const piu = v => { const n = {}; for (const z of Object.values(v)) n[z] = (n[z] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || '' }, basta = (x, k) => Object.keys(x[k]).length >= 2
  const passo = (x, n) => n >= 4 && !x.si.length ? 'aria' : x.si.length < (n <= 1 ? 2 : 3) ? 'chi' : !basta(x, 'cosa') ? 'cosa' : !basta(x, 'dove') ? 'dove' : !basta(x, 'ora') ? 'ora' : x.si.length < 3 ? 'chi' : 'fatto'
  /* chi scrive in questi giorni e non ha ancora risposto. Mai chi non vuole i tag, mai i minorenni, mai il proprietario */
  const gente = (c, fuori, q) => bot.membri(c).filter(i => !bot.isIo(i) && !bot.isOwner(i) && !fuori.includes(i)).filter(i => { const u = bot.db.leggi('utente', i); return !u?.noTag && !(u?.profilo?.eta < 18) }).map(i => [i, bot.db.leggi('membro', c + '|' + i)?.ultimo || 0]).filter(z => Date.now() - z[1] < 6 * 864e5).sort((a, b) => b[1] - a[1]).slice(0, q).map(z => z[0])
  const elenco = l => l.length > 3 ? `${l.slice(0, 3).map(i => bot.nome(i)).join(', ')} e altri ${l.length - 3}` : l.map(i => bot.nome(i)).join(l.length === 2 ? ' e ' : ', '), giornoDi = n => n === 0 ? 'stasera' : n === 1 ? 'domani' : 'sabato'
  const decidi = async (c, x, n) => {
    const cosa = piu(x.cosa) || 'un giro', dove = piu(x.dove) || (bot.luogo(c).casa ? 'in centro' : 'posto da decidere qui'), ora = piu(x.ora) || '21:00', [a, m, g] = x.sab.split('-').map(Number), [hh, mm] = ora.split(':').map(Number), q = istante(a, m, g, hh, mm, fuso()); if (!(q > Date.now() + 18e5)) return false
    const z = bot.db.doc('conta', 'uscite', { n: 0 }), id = String(++z.n); bot.db.tocca('conta', 'uscite'); x.fatta = id; Object.assign(bot.db.doc('uscita', id), { chat: c, titolo: cosa[0].toUpperCase() + cosa.slice(1), luogo: taglia(dove, 80), t: q, da: x.si[0], si: [...x.si], avvisi: 1, bot: 1, matt: n === 0 ? 1 : 0 }); bot.db.tocca('uscita', id)
    const r = await bot.manda(c, `Ok allora ${giornoDi(n)} alle *${ora}*, *${cosa}*, ${dove} 👍\nPer ora siete in ${x.si.length}: ${x.si.map(tag).join(' ')}\n\nChi si aggiunge risponde *ci sono*.`, { menziona: x.si, auto: true, preciso: 1 }); if (r?.key?.id) x.ids[r.key.id] = 'fatto'; bot.db.tocca('filo', c); return true
  }
  /** fa la prossima domanda. subito = l'ha chiesta qualcuno; tutti = avvisa tutto il gruppo; seguito = continua un discorso già aperto */
  bot.filoUscita = async (c, { subito, tutti, seguito } = {}) => {
    const x = FILO(c), { n } = SABATO(); if (x.fatta || corre.has(c)) return false; corre.add(c); try {
      let k = passo(x, n); if (subito && k === 'aria') k = 'chi'; if (k === 'fatto') return await decidi(c, x, n)
      /* a venerdì sera inoltrato o a sabato non si fanno più mille domande: se sono in tre si decide */
      if (x.si.length >= 3 && !seguito && !subito && (n === 0 || n === 1 && x.oggi > 0)) return await decidi(c, x, n)
      const casa = bot.luogo(c).casa, risposto = [...x.si, ...x.no], primo = k === 'chi' && x.si.length ? 'ancora' : k === 'dove' && !casa ? 'zona' : k, l = tutti ? bot.membri(c).filter(i => !bot.isIo(i)) : k === 'aria' ? gente(c, x.aria, 3) : k === 'chi' ? gente(c, [...risposto, ...x.chiesti], 5) : x.si.slice(-5); if (!l.length && k === 'chi' && !subito) return false
      const lista = DOMANDE[primo], nuove = lista.filter(y => !x.detti.includes(y)), y = scegli(nuove.length ? nuove : lista), t = y.replace('{t}', tutti ? 'Raga' : l.map(tag).join(' ')).replace('{n}', `${x.si.length === 1 ? 'c’è' : 'ci sono'} ${elenco(x.si)}`).replace(/\s+/g, ' ').trim().replace(/^./, z => z.toUpperCase())
      const r = await bot.manda(c, k === 'chi' && !x.chiesti.length ? `${t}\nBasta un sì o un no 🙂` : t, { menziona: l, auto: true }); if (!r) return false
      x.passo = k; x.t = Date.now(); x.detti = [...x.detti, y].slice(-9); if (k === 'aria') x.aria.push(...l); if (k === 'chi') x.chiesti = [...new Set([...x.chiesti, ...l])]; if (r.key?.id) { x.ids[r.key.id] = k; const kk = Object.keys(x.ids); if (kk.length > 14) delete x.ids[kk[0]] } if (seguito) x.segui++; else if (!subito) x.oggi++; x.ora1 = l; bot.db.tocca('filo', c); return true
    } finally { corre.delete(c) }
  }
  /* una risposta vale se cita la sua domanda, se arriva da uno dei taggati, oppure se dice chiaro che viene */
  const legge = m => {
    if (!m.gruppo || !m.testo || m.testo.startsWith(P())) return null; const x = bot.db.leggi('filo', m.chat); if (!x || x.v !== 2 || x.sab !== SABATO().g) return null; const suo = m.cit?.io ? x.ids[m.cit.raw?.key?.id] : null, fresca = Date.now() - x.t < 15 * 6e4 && !m.cit && !m.citati?.length; if (!suo && (!fresca || x.fatta)) return null
    const k = suo || x.passo, r = capisci(m.testo, k, bot.luogo(m.chat).casa); if (!r) return null; if (suo) return { x, r, k }; const mio = (x.ora1 || []).includes(m.chi); if (r.s && k !== 'chi' && !VERO.test(pulisci(m.testo)) || r.s && !mio && !VERO.test(pulisci(m.testo))) delete r.s; if (k !== 'aria' && k !== 'cosa' && !r.s) delete r.cosa; if (k !== 'dove' && !r.s) delete r.dove; if (k !== 'ora' && !r.s) delete r.ora; return Object.keys(r).length ? { x, r, k } : null
  }
  const segna = (c, i, x, r, k) => {
    if (r.s && k !== 'aria') { for (const q of ['si', 'no', 'forse']) x[q] = x[q].filter(j => j !== i); x[r.s].push(i); if (x.fatta) { const e = bot.db.leggi('uscita', x.fatta); if (e) { e.si = e.si.filter(j => j !== i); if (r.s === 'si') e.si.push(i); bot.db.tocca('uscita', x.fatta) } } }
    for (const q of ['cosa', 'dove', 'ora']) if (r[q]) x[q][i] = r[q]; bot.db.tocca('filo', c)
    /* il discorso va avanti solo se la risposta ha chiuso la domanda di prima */
    if (x.fatta || k === 'aria') return; const { n } = SABATO(); if (passo(x, n) === x.passo || x.segui >= 5 || bot.oraLocale().h < 9) return; clearTimeout(attese.get(c)); const f = setTimeout(() => { attese.delete(c); if (!bot.partite.has(c)) bot.filoUscita(c, { seguito: 1 }).catch(e => bot.log('errore', 'filo: ' + e.message)) }, bot.attesaFilo ?? 20000 + Math.random() * 20000); f.unref?.(); attese.set(c, f)
  }
  bot.filoPrende = m => !!legge(m)
  bot.ogniMessaggio(async m => { if (m.raw.key.fromMe || bot.partite.has(m.chat)) return; const y = legge(m); if (!y) return; segna(m.chat, m.chi, y.x, y.r, y.k); await m.reagisci(y.k === 'aria' ? '👀' : y.r.s === 'no' ? '👌' : y.r.s === 'forse' ? '🤞' : '👍') })
  bot.su('reazione', async (m, id) => { const x = m.gruppo && bot.db.leggi('filo', m.chat), k = x?.v === 2 && x.ids?.[id]; if (!k || k === 'aria' || x.sab !== SABATO().g || bot.isIo(m.chi)) return; const e = m.cont.reactionMessage.text || '', s = /^(👍|❤|🔥|🙋|💪|😍|✅|🥳|👌)/u.test(e) ? 'si' : /^(👎|❌|😢|😭)/u.test(e) ? 'no' : ''; if (s) segna(m.chat, m.chi, x, { s }, k) })
  /* da solo: una domanda al giorno, di pomeriggio o di sera; il sabato entro le cinque */
  bot.giroFilo = async () => { const o = bot.oraLocale(), { n } = SABATO(); if (n === 0 ? o.h < 11 || o.h >= 17 : o.h < 17 || o.h >= 22) return; for (const c of bot.gruppi.keys()) { if (!bot.daSolo(c, 'animatore') || !bot.suo(c) || bot.db.leggi('chat', c)?.ragazzi || bot.zittoFino?.(c) > Date.now() || bot.partite.has(c) || bot.teso?.(c) || bot.db.leggi('usciamo', c)) continue; const x = FILO(c); if (x.g !== o.giorno) { x.g = o.giorno; x.oggi = 0; x.segui = 0; bot.db.tocca('filo', c) } const ferma = Date.now() - (bot.vivace?.(c) ?? Date.now()); if (x.fatta || x.oggi >= (VOLTE[n] || 0) || Date.now() - x.t < (bot.passoFilo ?? 100 * 6e4) || ferma > (o.h >= 20 ? 6 * 36e5 : 6e5)) continue; if (bot.db.tutti('uscita').some(([, e]) => e.chat === c && e.t > Date.now())) continue; await bot.filoUscita(c) } }
  bot.ogniMinuto(() => bot.lib.reale ? bot.giroFilo() : null)
  bot.cmd(['sabato', 'chicesabato'], { cat: 'community', gruppo: 1, pausa: 8, desc: 'Chi c’è sabato, dove e a che ora. Per segnarti: sì, forse o no', uso: 'sì' }, async m => {
    const x = FILO(m.chat), { n } = SABATO(), a = capisci(m.resto, 'ora', bot.luogo(m.chat).casa); if (m.resto && !a) stop(`Scrivi *${P()}sabato sì*, *${P()}sabato forse* o *${P()}sabato no*`); if (a) { segna(m.chat, m.chi, x, a, 'chi') }
    const e = x.fatta && bot.db.leggi('uscita', x.fatta), si = e ? e.si : x.si, cosa = e ? e.titolo : piu(x.cosa), dove = e ? e.luogo : piu(x.dove), ora = e ? '' : piu(x.ora); return m.rispondi(`📍 *${n === 0 ? 'STASERA' : 'SABATO'}*\n\n✅ ${si.length ? si.map(i => bot.nome(i)).join(', ') : 'ancora nessuno'}${x.forse.length ? `\n🤞 ${x.forse.map(i => bot.nome(i)).join(', ')}` : ''}\n\nCosa: *${cosa || 'da decidere'}*\nDove: *${dove || 'da decidere'}*\nOra: *${e ? quando(e.t, fuso()) : ora || 'da decidere'}*\n\nTu vieni? *${P()}sabato sì*`)
  })

  /* ---------- il giorno dopo ---------- */
  bot.cmd(['cero', 'eroli'], { cat: 'community', gruppo: 1, pausa: 5, desc: 'Sei andato all’uscita? Prendi il premio' }, async m => {
    const l = bot.db.tutti('uscita').filter(([, e]) => e.chat === m.chat && e.t < Date.now() && e.t > Date.now() - 2.5 * 864e5 && e.si.includes(m.chi)); if (!l.length) stop('Non risulti in nessuna uscita degli ultimi due giorni.'); const x = l.find(([, e]) => !(e.cera || []).includes(m.chi)); if (!x) stop('Il premio l’hai già preso.'); const e = x[1]; e.cera = [...(e.cera || []), m.chi]; bot.db.tocca('uscita', x[0]); m.u.soldi += 500; m.u.xp += 100; m.u.uscite = (m.u.uscite || 0) + 1
    return m.rispondi(`🤝 *${m.nome}* c’era davvero a *${e.titolo}*: *+500* ${d}\nUscite fatte col gruppo: *${m.u.uscite}*${m.u.uscite === 1 ? '. La prima non si scorda.' : ''}`)
  })
  bot.giroUscite = async () => {
    const o = bot.oraLocale()
    for (const [chat, u] of bot.db.tutti('usciamo')) if (bot.gruppi.has(chat) && (u.chiama || 0) < 1 && o.h >= 10 && o.h < 23 && Date.now() < u.fine && Date.now() - (u.tChiama || u.dal || 0) > (bot.passoChiama ?? 5 * 6e5) && !bot.partite.has(chat)) await chiama(chat, u)
    for (const [chat, u] of bot.db.tutti('usciamo')) { if (!bot.gruppi.has(chat)) continue; if (Date.now() > u.fine) { await bot.chiudiUsciamo(chat); continue } if (!u.ric && u.fine - Date.now() < 36e5 && u.fine - Date.now() > 6e5 && o.h >= 9 && o.h < 23) { u.ric = 1; bot.db.tocca('usciamo', chat); const w = [...u.l].sort((a, b) => b.v.length - a.v.length)[0]; await bot.manda(chat, `⏳ Manca meno di un’ora per decidere l’uscita. ${w.v.length ? `In testa: *${w.t}* con ${w.v.length}.` : 'Nessuno ha ancora votato.'}\nScrivi *voto 1*, *voto 2* o *voto 3*.`, { auto: true }) } }
    for (const [id, e] of bot.db.tutti('uscita')) if (e.bot && bot.gruppi.has(e.chat)) {
      const l = bot.oraLocale(e.t); if (!e.matt && l.giorno === o.giorno && o.h >= 10 && e.t - Date.now() > 3 * 36e5) { e.matt = 1; bot.db.tocca('uscita', id); if (e.si.length) await manda(e, id, `☀️ *Oggi si esce!*\n\n*${e.titolo}*, ${quando(e.t, fuso())}\n📍 ${e.luogo}\n\n${e.si.map(tag).join(' ')}\n\nSe qualcuno non può più: *${P()}nonvengo ${id}*`) }
      if (!e.dopo && Date.now() - e.t > 12 * 36e5 && Date.now() - e.t < 2 * 864e5 && o.h >= 11 && o.h < 22) { e.dopo = 1; bot.db.tocca('uscita', id); if (e.si.length > 1) await bot.manda(e.chat, `📸 Com’è andata ieri? ${e.si.map(tag).join(' ')}\n\nChi c’era scriva *${P()}cero* e prende *500* ${d}. Se avete foto mandatele 📸`, { menziona: e.si, auto: true }) }
    }
  }
  bot.ogniMinuto(() => bot.giroUscite())
}
