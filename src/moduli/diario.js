// Il diario dei gruppi: cosa cambia, chi l'ha deciso e perché, cosa fanno gli admin col bot. Lo legge solo il proprietario, in privato. Mai il testo dei messaggi.
import { stop } from '../core.js'
import { RISERVATI } from '../segnala.js'
import { num, pulisci, taglia } from '../util.js'
const GIORNI = 14, MAX = 600
const FATTO = { remove: ['🔴', 'ha tolto'], promote: ['👑', 'ha messo admin'], demote: ['📉', 'ha tolto da admin'], add: ['🟢', 'ha fatto entrare'] }
const CAMBI = { subject: ['✏️', 'ha cambiato il nome', v => `in «${v}»`], desc: ['📝', 'ha cambiato la descrizione', () => ''], announce: ['🔒', v => v ? 'ha chiuso il gruppo ai soli admin' : 'ha aperto il gruppo a tutti'], restrict: ['⚙️', v => v ? 'ha bloccato nome e foto ai soli admin' : 'ha lasciato cambiare nome e foto a tutti'], joinApprovalMode: ['🚪', v => v ? 'ha acceso l’approvazione per entrare' : 'ha tolto l’approvazione per entrare'], memberAddMode: ['➕', v => v ? 'ha permesso a tutti di aggiungere persone' : 'ha riservato agli admin l’aggiunta di persone'], inviteCode: ['🔗', 'ha cambiato il link del gruppo', () => ''], ephemeralDuration: ['⏱️', v => v ? 'ha acceso i messaggi che spariscono' : 'ha spento i messaggi che spariscono'], foto: ['🖼️', 'ha cambiato la foto del gruppo', () => ''] }
export default bot => {
  const P = () => bot.cfg.prefisso, O = { cat: 'proprietario', owner: 1 }, sub = c => bot.gruppi.get(c)?.subject || bot.db.leggi('presenti', c)?.n || 'gruppo', oggi = () => bot.oraLocale().giorno
  const chi = i => bot.isIo(i) ? 'il bot' : bot.isOwner(i) ? 'tu' : `${bot.nome(i)}${bot.numero(i) && !bot.nome(i).startsWith('+') ? ` (+${bot.numero(i)})` : ''}`, corto = i => bot.isIo(i) ? 'Il bot' : bot.isOwner(i) ? 'Tu' : bot.nome(i)
  const pagina = (c, g = oggi()) => bot.db.doc('diario', c + '|' + g, { l: [], uso: {} }), leggi = (c, g) => bot.db.leggi('diario', c + '|' + g) || { l: [], uso: {} }
  /** una riga del diario: { e: faccina, da: chi, t: cosa, su: [persone], n: in più } */
  bot.diario = (c, x) => { if (!c?.endsWith?.('@g.us') || bot.bacheca(c)) return; const D = pagina(c); D.l.push({ ora: Date.now(), ...x }); if (D.l.length > MAX) D.l = D.l.slice(-MAX); bot.db.tocca('diario', c + '|' + oggi()) }

  /* ---------- chi ha dato l'ordine: se WhatsApp dice «il bot», qui si sa per conto di chi e perché ---------- */
  const ordini = new Map(), ultimo = new Map()
  bot.ordine = (c, i, cosa) => { const x = ordini.get(`${c}|${i}|${cosa}`); return x && Date.now() - x.t < 12e4 ? x : null }
  const azione = bot.azione.bind(bot); bot.azione = async (c, ids, cosa, motivo) => { const s = bot.contesto.getStore(), k = s?.cmd ? { chi: s.chi, cmd: s.cmd, motivo: motivo || taglia(String(s.resto || '').replace(/@\d+/g, '').replace(/\+?\d{9,}/g, '').trim(), 100) } : { motivo: motivo || 'protezione automatica' }; for (const i of [ids].flat()) ordini.set(`${c}|${bot.id(i)}|${cosa}`, { ...k, t: Date.now() }); if (ordini.size > 500) for (const [q, x] of ordini) if (Date.now() - x.t > 12e4) ordini.delete(q); return azione(c, ids, cosa) }
  const perche = o => !o ? '' : o.cmd ? `con ${P()}${o.cmd}${o.motivo ? `: ${o.motivo}` : ''}` : o.motivo
  bot.percheOrdine = (c, i, cosa) => { const o = bot.ordine(c, i, cosa); return o ? { chi: o.chi || '', testo: perche(o) } : null }

  /* ---------- gli avvisi subito, uno solo se succedono più cose insieme ---------- */
  const coda = new Map(); bot.attesaDiario = 5000
  const livello = () => bot.db.leggi('sistema', 'avvisigruppi')?.l || 'tutto'
  const avvisa = (c, riga, forte) => { if (livello() === 'off' || livello() === 'importanti' && !forte) return; const q = coda.get(c); if (q) { q.push(riga); return } coda.set(c, [riga]); setTimeout(() => { const l = coda.get(c); coda.delete(c); bot.avvisaOwner(`📋 *${sub(c)}*\n\n${[...new Set(l)].slice(0, 15).join('\n')}`).catch(() => { }) }, bot.attesaDiario).unref?.() }

  /* ---------- persone: entrate, uscite, admin messi e tolti ---------- */
  bot.su('membri', ({ id, author, participants, action }) => {
    if (!FATTO[action] || bot.bacheca(id) || bot.chat(id).spento) return; const a = author ? bot.id(author) : '', v = participants.map(p => bot.id(p.id)), [e, f] = FATTO[action]
    if (action === 'add') { const altri = v.filter(i => !bot.isIo(i)); if (altri.length && a && !altri.includes(a)) bot.diario(id, { e, da: a, t: f, su: altri }); else if (altri.length) bot.diario(id, { e, t: altri.length > 1 ? 'sono entrati' : 'è entrato/a', su: altri }); return }
    if (action === 'remove' && a && v.length === 1 && v[0] === a) return bot.diario(id, { e: '⚪', t: 'è uscito/a', su: v })
    const o = a && bot.isIo(a) ? bot.ordine(id, v[0], action) : null, vero = o?.chi || a, con = perche(o); bot.diario(id, { e, da: vero || '', t: vero ? f : { remove: 'non c’è più', promote: 'è diventato/a admin', demote: 'non è più admin' }[action], su: v, n: con })
    if (action === 'remove' || !vero || bot.isOwner(vero)) return
    const io = v.some(i => bot.isIo(i)); if (io) return avvisa(id, action === 'promote' ? `✅ Adesso sono admin. L’ha deciso *${chi(vero)}*.` : `⚠️ *Non sono più admin.* L’ha deciso *${chi(vero)}*.\nQui non posso più cacciare, cancellare né riaprire.`, true)
    avvisa(id, `${e} *${chi(vero)}* ${f} *${v.map(chi).join(', ')}*${con ? `\n   ${con}` : ''}`, true)
  })
  /* ---------- il gruppo: nome, foto, descrizione, chiuso o aperto, link ---------- */
  bot.su('cambiato', ({ id, author, cambi }) => {
    if (bot.bacheca(id) || bot.chat(id).spento) return; const a = author ? bot.id(author) : '', u = ultimo.get(id), o = a && bot.isIo(a) && u && Date.now() - u.t < 3e4 ? u : null, vero = o?.chi || a
    for (const [k, v] of Object.entries(cambi)) { const C = CAMBI[k]; if (!C) continue; const frase = typeof C[1] === 'function' ? C[1](v) : `${C[1]} ${C[2](taglia(String(v ?? ''), 60))}`.trim(), e = k === 'announce' && !v ? '🔓' : C[0]; bot.diario(id, { e, da: vero, t: frase, n: o ? `con ${P()}${o.cmd}` : '' }); if (!vero || !bot.isOwner(vero) && !bot.isIo(vero)) avvisa(id, `${e} *${vero ? chi(vero) : 'Qualcuno'}* ${frase}${o ? `, con ${P()}${o.cmd}` : ''}`, ['announce', 'inviteCode', 'joinApprovalMode'].includes(k)) }
  })
  bot.su('botFuori', (g, author) => { const a = author ? bot.id(author) : ''; bot.db.doc('presenti', g.id, {}).n = g.subject; bot.db.tocca('presenti', g.id); bot.diario(g.id, { e: '⛔', da: a, t: a && !bot.isIo(a) ? 'ha tolto il bot dal gruppo' : 'il bot è uscito dal gruppo' }); if (a && bot.isIo(a)) return; bot.avvisaOwner(`⛔ *Mi hanno tolto da «${g.subject}»*\n${a ? `È stato *${chi(a)}*.` : 'WhatsApp non dice chi è stato.'}\n\nCom’era andata oggi: *${P()}diario*`).catch(() => { }) })

  /* ---------- i comandi: gli admin per intero, gli altri solo contati ---------- */
  const conta = (c, nome, i, ko) => { const D = pagina(c); D.uso ??= {}; const x = D.uso[nome] ??= { n: 0, ko: 0, p: {} }; ko ? x.ko++ : x.n++; if (i && !ko) x.p[i] = (x.p[i] || 0) + 1; bot.db.tocca('diario', c + '|' + oggi()) }
  for (const ev of ['comando', 'comandoNascosto']) bot.su(ev, (m, c) => {
    if (!m.gruppo || RISERVATI.test(c.nome) || c.privato || bot.bacheca(m.chat)) return; if (c.owner) return; conta(m.chat, c.nome, m.chi)
    if (!c.admin && !['admin', 'protezioni'].includes(c.cat)) return; ultimo.set(m.chat, { chi: m.chi, cmd: c.nome, t: Date.now() }); if (ultimo.size > 200) ultimo.delete(ultimo.keys().next().value)
    if (/^(kick|ban|promuovi|retrocedi|tempadmin|aggiungi)$/.test(c.nome) && m.persona?.(false) && bot.ordine(m.chat, m.persona(false), { kick: 'remove', ban: 'remove', promuovi: 'promote', tempadmin: 'promote', retrocedi: 'demote', aggiungi: 'add' }[c.nome])) return
    const su = [...new Set([...m.citati, ...(m.cit?.chi ? [m.cit.chi] : [])])].filter(i => !bot.isIo(i)).slice(0, 5); bot.diario(m.chat, { e: '🛡️', da: m.chi, t: `ha usato ${P()}${c.nome}`, su, n: taglia(m.resto.replace(/@\d+/g, '').replace(/\s+/g, ' ').trim(), 80) })
  })
  bot.contaErrore = (c, nome) => { if (c?.endsWith?.('@g.us') && nome && bot.alias.has(nome) && !RISERVATI.test(nome)) conta(c, nome, null, true) }

  /* ---------- come si legge ---------- */
  const riga = x => { const su = (x.su || []).map(corto); return `▸ ${bot.oraLocale(x.ora).ora} ${x.e} ${x.da ? `*${corto(x.da)}* ${corto(x.da) === 'Tu' ? x.t.replace(/^ha /, 'hai ') : x.t}${su.length ? ` *${su.slice(0, 6).join(', ')}${su.length > 6 ? ` e altri ${su.length - 6}` : ''}*` : ''}` : `${su.length ? `*${su.slice(0, 6).join(', ')}${su.length > 6 ? ` e altri ${su.length - 6}` : ''}* ` : ''}${x.t}`}${x.n ? `\n     ${x.n}` : ''}` }
  const usati = (D, q = 6) => Object.entries(D.uso || {}).sort((a, b) => b[1].n - a[1].n).slice(0, q), persone = D => new Set(Object.values(D.uso || {}).flatMap(x => Object.keys(x.p))), tot = D => Object.values(D.uso || {}).reduce((a, x) => a + x.n, 0), rotti = D => Object.entries(D.uso || {}).filter(x => x[1].ko)
  const contaDi = D => { const n = tot(D); return n ? `🤖 *${num(n)}* comandi da *${persone(D).size}* persone\n${usati(D).map(([k, x]) => `${P()}${k} ×${x.n}`).join('  ')}${rotti(D).length ? `\n⚠️ Non andati: ${rotti(D).slice(0, 5).map(([k, x]) => `${P()}${k} ×${x.ko}`).join('  ')}` : ''}` : '' }
  /** la parte per il riepilogo della sera: solo quello che hanno deciso gli admin, più i numeri dei comandi */
  bot.diarioSera = (c, g) => { const D = leggi(c, g), l = D.l.filter(x => x.da && !/^(🔴|🟢)$/u.test(x.e)); return [l.length ? `🛡️ *COSA HANNO FATTO GLI ADMIN* ${l.length}\n${l.slice(-25).map(riga).join('\n')}` : '', contaDi(D)].filter(Boolean).join('\n\n') }
  const giorno = t => { const a = pulisci(t); if (a === 'ieri') return bot.oraLocale(Date.now() - 864e5).giorno; const d = /\b(\d{1,2})\/(\d{1,2})\b/.exec(a); if (!d) return oggi(); const l = bot.oraLocale(), k = `-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`; return l.a + k > l.giorno ? l.a - 1 + k : l.a + k }, dd = g => g.split('-').reverse().slice(0, 2).join('/')
  const gruppi = () => [...bot.gruppi.values()].filter(g => !bot.bacheca(g.id)).sort((a, b) => (b.participants?.length || 0) - (a.participants?.length || 0))
  const quali = m => { const n = m.arg.map(x => /^\d{1,2}$/.test(x) ? +x : 0).find(Boolean); if (n) { const g = gruppi()[n - 1]; if (!g) stop('Numero sbagliato.'); return [g.id] } if (m.gruppo && !m.arg.includes('tutti')) return [m.chat]; return gruppi().map(g => g.id) }
  bot.cmd(['diario', 'cosasuccede'], { ...O, desc: 'Tutto quello che è successo in un gruppo: chi, cosa, quando e perché', uso: 'ieri' }, async m => {
    const g = giorno(m.resto), l = quali(m), una = l.length === 1; let detti = 0
    for (const c of l) { const D = leggi(c, g), u = contaDi(D); if (!D.l.length && !u) continue; detti++; const pezzi = D.l.slice(una ? -90 : -15).map(riga), t = [`📖 *${sub(c)}* · ${g === oggi() ? 'oggi' : dd(g)}`]; for (const r of pezzi) { if ((t.at(-1) + r).length > 3500) t.push(''); t[t.length - 1] += `\n${r}` } if (D.l.length > pezzi.length) t[0] = t[0].replace('\n', `\n_le ultime ${pezzi.length} di ${D.l.length}_\n`); if (u) t[t.length - 1] += `\n\n${u}`; for (const x of t) await m.rispondi(x) }
    if (!detti) return m.rispondi(`📖 ${g === oggi() ? 'Oggi' : `Il ${dd(g)}`} non ho segnato niente${una ? ` in *${sub(l[0])}*` : ''}.\nTengo gli ultimi ${GIORNI} giorni: *${P()}diario ieri*, *${P()}diario 24/12*`)
  })
  bot.cmd(['controllogruppo', 'tuttosu'], { ...O, desc: 'La scheda completa di un gruppo: admin, protezioni, movimenti, comandi, problemi', uso: '1' }, async m => {
    const l = quali(m); if (l.length > 1) return m.rispondi(`👥 *QUALE GRUPPO?*\n\n${l.slice(0, 40).map((c, i) => `*${i + 1}* · ${sub(c)}`).join('\n')}\n\nScrivi *${P()}controllogruppo 1*`)
    const c = l[0], g = bot.gruppi.get(c), C = bot.chat(c), sett = Array.from({ length: 7 }, (_, k) => leggi(c, bot.oraLocale(Date.now() - k * 864e5).giorno)), L = sett.flatMap(D => D.l), q = (e, f = () => 1) => L.filter(x => x.e === e && f(x)).reduce((a, x) => a + (x.su?.length || 1), 0), spente = ['antilink', 'antispam', 'antitrava', 'antinuke'].filter(k => k in C.on && !C.on[k]), er = [...bot.db.tutti('guasti')].map(x => x[1]).filter(x => x.gr?.[c] && Date.now() - x.t < 7 * 864e5), vivi = bot.membri(c).filter(i => Date.now() - (bot.db.leggi('membro', c + '|' + i)?.ultimo || 0) < 7 * 864e5).length, ad = bot.admin(c).filter(i => !bot.isIo(i))
    const uso = {}; for (const D of sett) for (const [k, x] of Object.entries(D.uso || {})) { const y = uso[k] ??= { n: 0, ko: 0, p: {} }; y.n += x.n; y.ko += x.ko; for (const i in x.p) y.p[i] = 1 } const u = contaDi({ uso })
    return m.rispondi(`🔎 *${g?.subject || 'gruppo'}*\n\n👥 *${bot.membri(c).length}* persone, *${vivi}* hanno scritto in 7 giorni\n${g?.announce ? '🔒 Chiuso ai soli admin' : '🔓 Aperto a tutti'}${g?.joinApprovalMode ? '\n🚪 Per entrare serve l’approvazione' : ''}\n${bot.ioAdmin(c) ? '✅ Io sono admin' : '⚠️ *Io non sono admin*: non posso proteggerlo'}${C.spento ? '\n💤 Bot spento qui' : ''}\n${spente.length ? `⚠️ Protezioni spente: ${spente.join(', ')}` : '🛡️ Protezioni principali accese'}\n\n👑 *Admin* ${ad.length}\n${ad.slice(0, 15).map(i => { const n = L.filter(x => x.da === i).length; return `▸ ${chi(i)}${n ? ` · *${n}* azioni` : ''}` }).join('\n') || 'nessuno'}\n\n📅 *Ultimi 7 giorni*\n🟢 Entrati *${q('🟢')}*  ⚪ Usciti *${q('⚪')}*  🔴 Tolti *${q('🔴')}*${u ? `\n\n${u}` : ''}${er.length ? `\n\n🔧 *Problemi*\n${er.slice(0, 5).map(x => `▸ *${x.id4}* ${x.dove} ×${x.gr[c]}`).join('\n')}` : ''}\n\nGiorno per giorno: *${P()}diario*`)
  })
  bot.cmd(['chicomanda', 'adminoggi'], { ...O, desc: 'Cosa ha fatto ogni admin negli ultimi 7 giorni', uso: '1' }, async m => {
    const l = quali(m); let detti = 0; for (const c of l) { const v = new Map(); for (let k = 0; k < 7; k++) for (const x of leggi(c, bot.oraLocale(Date.now() - k * 864e5).giorno).l) if (x.da && !bot.isIo(x.da)) { const y = v.get(x.da) || {}; const f = x.t.startsWith('ha usato') ? x.t.slice(9) : x.e; y[f] = (y[f] || 0) + (x.su?.length && !x.t.startsWith('ha usato') ? x.su.length : 1); v.set(x.da, y) } if (!v.size) continue; detti++; await m.rispondi(`👑 *CHI HA FATTO COSA*\n${sub(c)}, 7 giorni\n\n${[...v].map(([i, y]) => [i, Object.entries(y).sort((a, b) => b[1] - a[1])]).sort((a, b) => b[1].reduce((s, z) => s + z[1], 0) - a[1].reduce((s, z) => s + z[1], 0)).slice(0, 12).map(([i, y]) => `▸ *${corto(i)}*${bot.isAdmin(c, i) || bot.isOwner(i) ? '' : ' (non è admin)'}\n     ${y.slice(0, 7).map(([k, n]) => `${k} ×${n}`).join('  ')}`).join('\n')}\n\n🔴 tolti  👑 messi admin  📉 tolti da admin`) } if (!detti) return m.rispondi('👑 Negli ultimi 7 giorni nessun admin ha usato i suoi poteri mentre guardavo.')
  })
  bot.cmd(['avvisigruppi'], { ...O, desc: 'Cosa ti dico subito dei gruppi: tutto, importanti o off', uso: 'importanti' }, m => { const a = pulisci(m.arg[0]); if (a && !['tutto', 'importanti', 'off'].includes(a)) stop(`*${P()}avvisigruppi tutto*, *importanti* oppure *off*`); if (a) { bot.db.doc('sistema', 'avvisigruppi', {}).l = a; bot.db.tocca('sistema', 'avvisigruppi') } return m.rispondi(`🔔 Avvisi: *${livello()}*\n\n▸ *tutto*: anche nome, foto e descrizione\n▸ *importanti*: admin messi e tolti, gruppo chiuso, link cambiato\n▸ *off*: solo il riepilogo delle 23\n\nChi viene tolto dal gruppo te lo dico sempre.`) })
  /* chi sta nel gruppo ha diritto di sapere cosa si segna */
  bot.cmd(['cosavede', 'privacy'], { cat: 'gruppo', pausa: 20, desc: 'Cosa segna il bot e chi lo legge' }, m => m.rispondi(`👁️ *COSA SEGNA IL BOT*\n\nIl proprietario può vedere:\n▸ chi entra, chi esce, chi viene tolto e da chi\n▸ cosa cambiano gli admin, e i loro comandi da admin con quello che ci scrivono\n▸ quali altri comandi si usano, da chi e quante volte\n▸ se un comando si rompe: chi l’ha usato e com’era scritto\n\n*Nel diario non c’è:*\n▸ quello che scrivete in chat\n▸ confessioni, cotte e chat al buio\n\nIl diario si cancella da solo dopo ${GIORNI} giorni.\n\nA parte, il bot ricorda qualcosa delle chiacchiere per rispondere meglio. Se non vuoi: *${P()}nonimparare*`))
  bot.ogniMinuto(() => { const lim = bot.oraLocale(Date.now() - GIORNI * 864e5).giorno; for (const [k] of bot.db.tutti('diario')) if (k.split('|')[1] < lim) bot.db.elimina('diario', k) })
}
