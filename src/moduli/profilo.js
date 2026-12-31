// Il profilo personale: si modifica dal telefono scrivendo un numero, con Instagram, umore, mi piace e visite.
import { stop } from '../core.js'
import { tag, pulisci, taglia, scegli, barra, durata, num } from '../util.js'
export const COLORI = { azzurro: '#35e0f2', arancio: '#ff7a59', viola: '#a58bff', verde: '#5fe3a1', oro: '#ffd05c', rosa: '#ff6fa5', blu: '#4da3ff', rosso: '#ff5964' }
const social = (sito, via) => t => { let s = String(t).trim().replace(/^https?:\/\//i, '').replace(/^(www\.|m\.)/i, ''); if (s.toLowerCase().startsWith(sito)) s = s.slice(sito.length).replace(/^\/+/, ''); s = s.split(/[/?#\s]/)[0].replace(/^@/, '').toLowerCase(); if (!/^[a-z0-9._]{2,30}$/.test(s) || /^\.|\.$|\.\./.test(s)) stop(`Non sembra un nome ${via}. Scrivi solo il nome, per esempio *marco.rossi*`); return s }
const testo = n => t => { if (/https?:|www\.|\.(com|it|me|net)\b|(?:\d[\s.-]?){8,}/i.test(t)) stop('Qui niente link o numeri di telefono: per Instagram c’è la voce apposta.'); const s = taglia(String(t).replace(/[@*_~`\n]/g, ' ').replace(/\s+/g, ' ').trim(), n); if (s.length < 2) stop('Troppo corto.'); return s }
/* chiave: [icona, nome, domanda, controllo, solo maggiorenni] — 'base' = campo della scheda */
const CAMPI = [
  ['nome', '🪪', 'Nome', 'Come ti chiami?', testo(24), 0, 1], ['zona', '📍', 'Zona', 'Di che zona sei?', testo(30), 0, 1], ['interessi', '✨', 'Interessi', 'Cosa ti piace? Separa con le virgole: mare, palestra, cinema', t => { const l = [...new Set(t.split(',').map(x => x.trim()).filter(Boolean).map(x => testo(24)(x).toLowerCase()))].slice(0, 6); if (!l.length) stop('Scrivine almeno uno.'); return l }, 0, 1], ['bio', '💬', 'Frase', 'La tua frase?', testo(120), 0, 1],
  ['ig', '📸', 'Instagram', 'Il tuo nome Instagram? Va bene anche il link', social('instagram.com', 'Instagram'), 1], ['tt', '🎵', 'TikTok', 'Il tuo nome TikTok?', social('tiktok.com', 'TikTok'), 1],
  ['fai', '💼', 'Cosa fai', 'Lavoro o studio?', testo(40)], ['cerco', '🧭', 'Cosa cerchi', 'Cosa cerchi qui? Amicizie, uscite, qualcosa di serio, solo risate…', testo(50), 1], ['serata', '🌃', 'Serata ideale', 'La tua serata perfetta?', testo(60)], ['drink', '🍸', 'Da bere', 'Cosa ti offriamo?', testo(30)], ['canzone', '🎧', 'Canzone', 'La canzone che ti rappresenta?', testo(50)],
  ['verde', '🟢', 'Punto forte', 'Un motivo per conoscerti?', testo(60)], ['rosso', '🚩', 'Difetto dichiarato', 'Il difetto che confessi subito?', testo(60)], ['verita', '🎭', 'Curiosità', 'Una cosa di te che nessuno si aspetta?', testo(80)],
  ['colore', '🎨', 'Colore', `Di che colore vuoi la scheda? ${Object.keys(COLORI).join(', ')}`, t => { const k = pulisci(t); if (!Object.hasOwn(COLORI, k)) stop(`Scegli tra: ${Object.keys(COLORI).join(', ')}`); return k }],
]
const SEGNI = [[120, 'Capricorno'], [219, 'Acquario'], [321, 'Pesci'], [420, 'Ariete'], [521, 'Toro'], [621, 'Gemelli'], [723, 'Cancro'], [823, 'Leone'], [923, 'Vergine'], [1023, 'Bilancia'], [1122, 'Scorpione'], [1222, 'Sagittario'], [1232, 'Capricorno']]
const segno = n => { const x = /^(\d{2})\/(\d{2})$/.exec(n || ''); return x ? SEGNI.find(s => +(x[2] + x[1]) < s[0])?.[1] : '' }
const GHIACCIO = ['Chiedigli com’è andata l’ultima serata andata storta.', 'Domandagli dove porterebbe qualcuno al primo appuntamento.', 'Chiedigli l’ultima cosa che ha cercato su Google.', 'Proponigli un caffè e guarda quanto ci mette a rispondere.', 'Chiedigli il posto della zona che non dice a nessuno.', 'Domandagli cosa lo fa ridere sempre.']
const linkIg = x => `https://instagram.com/${x}/`, linkTt = x => `https://www.tiktok.com/@${x}/`
export default bot => {
  const P = () => bot.cfg.prefisso, C = { cat: 'community' }, d = '💎', prof = i => bot.db.leggi('utente', bot.id(i))?.profilo, adulto = p => p?.eta >= 18, X = p => p.x ??= {}
  const val = (p, c) => c[6] ? p[c[0]] : p.x?.[c[0]], mostra = (p, c) => { const v = val(p, c); return Array.isArray(v) ? v.join(', ') : c[0] === 'ig' || c[0] === 'tt' ? v && '@' + v : v }
  const campi = p => CAMPI.filter(c => !c[5] || adulto(p)), pieni = p => { const l = campi(p); return Math.round(l.filter(c => { const v = val(p, c); return Array.isArray(v) ? v.length : v }).length / l.length * 100) }
  const mia = m => { if (!m.u.profilo) stop(`Prima crea la scheda, quattro domande e via: *${P()}iosono*`); return m.u.profilo }
  /* quello che si aggiunge sotto alla scheda */
  bot.extraProfilo = i => {
    const u = bot.db.leggi('utente', bot.id(i)), p = u?.profilo; if (!p) return ''; const x = p.x || {}, r = [], s = segno(u.nato)
    if (u.umore && Date.now() - u.umore.t < 864e5) r.push(`🌡️ Oggi: ${u.umore.v}`)
    for (const c of campi(p)) if (!c[6] && !['ig', 'tt', 'colore'].includes(c[0]) && x[c[0]]) r.push(`${c[1]} ${c[2]}: ${x[c[0]]}`)
    if (s) r.push(`♈ ${s}`); if (adulto(p) && u.like?.n) r.push(`❤️ ${num(u.like.n)} mi piace`)
    return r.length ? '\n' + r.join('\n') : ''
  }
  /* i link, in fondo al profilo: si toccano e si aprono */
  bot.linkProfilo = i => { const p = prof(i), x = adulto(p) && p.x || {}; return `${x.ig ? `\n\n📸 *Instagram*\n${linkIg(x.ig)}` : ''}${x.tt ? `\n\n🎵 *TikTok*\n${linkTt(x.tt)}` : ''}` }
  const premio = async m => { const p = m.u.profilo; if (!m.u.profPieno && pieni(p) >= 100) { m.u.profPieno = 1; m.u.soldi += 1500; await m.rispondi(`🏅 Profilo completo! +1.500 ${d}`) } }
  const imposta = async (m, c, t) => { const p = mia(m); if (c[5] && !adulto(p)) stop('🔞 Questa voce è dai 18 anni.'); const via = /^(via|togli|niente|cancella)$/.test(pulisci(t)); if (via && ['nome', 'zona'].includes(c[0])) stop('Questa voce serve: puoi solo cambiarla.'); const v = via ? null : c[4](t); if (c[6]) p[c[0]] = v ?? (c[0] === 'interessi' ? [] : ''); else if (via) delete X(p)[c[0]]; else X(p)[c[0]] = v; await m.rispondi(via ? `🗑️ ${c[2]}: tolto.` : `${c[1]} *${c[2]}*: ${mostra(p, c)}${c[0] === 'ig' ? '\n' + linkIg(v) + '\n\n✅ Ora compare sotto al tuo profilo.' : c[0] === 'tt' ? '\n' + linkTt(v) + '\n\n✅ Ora compare sotto al tuo profilo.' : ''}\n\nProfilo al *${pieni(p)}%* · ancora: *${P()}modifica* · guardalo: *${P()}profilo*`); await premio(m) }

  const attese = new Map()
  bot.cmd(['modifica', 'modificaprofilo', 'editprofilo'], { ...C, desc: 'Cambia il tuo profilo: scegli un numero', uso: 'instagram marco.rossi' }, async m => {
    const p = mia(m), l = campi(p); if (m.arg[0]) { const q = pulisci(m.arg[0]), c = /^\d+$/.test(q) ? l[q - 1] : l.find(c => c[0] === q || pulisci(c[2]).split(' ').at(-1) === q || pulisci(c[2]).split(' ')[0] === q); if (!c) stop(`Non trovo questa voce. Scrivi solo *${P()}modifica*`); if (m.arg[1]) return imposta(m, c, m.resto.slice(m.arg[0].length).trim()); attese.set(m.chat + m.chi, { t: Date.now(), k: c[0] }); return m.rispondi(`${c[1]} ${c[3]}`) }
    attese.set(m.chat + m.chi, { t: Date.now() }); const k = pieni(p); return m.rispondi(`🪪 *IL TUO PROFILO* · ${k}%\n${barra(k, 100)}\n\n${l.map((c, i) => `*${i + 1}.* ${c[1]} ${c[2]}: ${mostra(p, c) ? taglia(mostra(p, c), 34) : '_vuoto_'}`).join('\n')}\n\nRispondi col *numero* da cambiare.${m.u.profPieno ? '' : `\nCompletalo tutto: +1.500 ${d}`}`)
  })
  /* la presentazione guidata: una domanda alla volta */
  const PASSI = [['Come ti chiami?', t => testo(24)(t).replace(/,/g, ' ')], ['Quanti anni hai?', t => { const n = +(/\d{1,3}/.exec(t)?.[0]); if (!(n >= 14 && n <= 99)) stop('Scrivi la tua età in numeri. Servono almeno 14 anni.'); return n }], ['Di che zona sei? (Cosenza, Rende, Montalto…)', t => testo(30)(t).replace(/,/g, ' ')], ['Cosa ti piace? Separa con le virgole: mare, palestra, vino, cinema', t => { const l = t.split(',').map(x => x.trim()).filter(Boolean); if (!l.length) stop('Scrivine almeno una.'); return l.slice(0, 6).map(x => testo(24)(x)).join(', ') }]]
  bot.guidaProfilo = m => { attese.set(m.chat + m.chi, { t: Date.now(), g: [] }); return m.rispondi(`👋 *Facciamo le presentazioni.* Quattro domande, mezzo minuto.\n\n*1/4* · ${PASSI[0][0]}\n\n_annulla per uscire_`) }
  const guida = async (m, k, a, t) => { try { a.g.push(PASSI[a.g.length][1](t)) } catch (e) { a.t = Date.now(); return bot.rispondiErrore(m, e, 'profilo') } a.t = Date.now(); if (a.g.length < 4) return m.rispondi(`*${a.g.length + 1}/4* · ${PASSI[a.g.length][0]}`); attese.delete(k); m.resto = a.g.join(', '); m.arg = m.resto.split(' '); try { await bot.comandi.get('iosono').fai(m) } catch (e) { await bot.rispondiErrore(m, e, 'profilo') } }
  bot.ogniMessaggio(async m => {
    const k = m.chat + m.chi, a = attese.get(k), t = m.testo.trim(); if (!a || !t || m.raw.key.fromMe && bot.inviati.has(m.raw.key.id)) return; if (t.startsWith(P()) || Date.now() - a.t > 18e4) { attese.delete(k); return }
    if (a.g && !/^(annulla|stop)$/i.test(t)) { await guida(m, k, a, t); return false }
    const p = m.u.profilo; if (!p && !a.g) return attese.delete(k), undefined; if (/^(annulla|stop)$/i.test(t)) { attese.delete(k); await m.rispondi('👌 Lasciato com’era.'); return false }
    if (!a.k) { const c = /^\d{1,2}$/.test(t) && campi(p)[t - 1]; if (!c) return; attese.set(k, { t: Date.now(), k: c[0] }); await m.rispondi(`${c[1]} *${c[2]}*\n${c[3]}\n\nScrivilo qui sotto. *via* per toglierlo, *annulla* per uscire.`); return false }
    try { await imposta(m, CAMPI.find(c => c[0] === a.k), t); attese.delete(k) } catch (e) { a.t = Date.now(); await bot.rispondiErrore(m, e, 'profilo') } return false
  }, true)

  const voce = k => CAMPI.find(c => c[0] === k)
  bot.cmd(['setig', 'setinstagram', 'setinsta', 'seting', 'setting'], { ...C, desc: 'Aggiunge il tuo Instagram al profilo, col link', uso: 'marco.rossi' }, m => { if (!m.resto) stop(`Così: *${P()}setig marco.rossi*\nPer toglierlo: *${P()}setig via*`); return imposta(m, voce('ig'), m.resto) })
  bot.cmd(['settiktok', 'settt'], { ...C, desc: 'Aggiunge il tuo TikTok al profilo, col link', uso: 'marco.rossi' }, m => { if (!m.resto) stop(`Così: *${P()}settiktok marco.rossi*`); return imposta(m, voce('tt'), m.resto) })
  bot.cmd(['ig', 'instagram'], { ...C, pausa: 3, desc: 'Il link Instagram tuo o di un altro', uso: '@persona' }, m => { const i = m.persona(false) || m.chi, p = prof(i), x = adulto(p) && p.x?.ig; return m.rispondi(x ? `📸 *${p.nome}*\n${linkIg(x)}` : i === m.chi ? `📸 Non l’hai ancora messo: *${P()}setig nome*` : '📸 Non l’ha messo nel profilo. Chiediglielo tu.') })
  bot.cmd(['umore', 'mood'], { ...C, pausa: 5, desc: 'Come stai oggi: resta sul profilo 24 ore', uso: 'voglia di uscire' }, m => { mia(m); if (!m.resto) stop(`Così: *${P()}umore voglia di uscire*`); if (pulisci(m.resto) === 'via') { delete m.u.umore; return m.rispondi('👌 Tolto.') } m.u.umore = { v: testo(50)(m.resto), t: Date.now() }; return m.rispondi(`🌡️ *${m.nome}* oggi: ${m.u.umore.v}`) })
  bot.cmd(['like', 'mipiace'], { ...C, gruppo: 1, pausa: 3, desc: 'Mette mi piace a un profilo (uno al giorno a testa)', uso: '@persona' }, async m => { const i = m.persona(), p = prof(i), g = bot.oraLocale().giorno, l = m.u.messi?.g === g ? m.u.messi : m.u.messi = { g, l: [] }; if (i === m.chi) stop('Troppo comodo.'); if (!p) stop('Non ha ancora un profilo.'); if (!adulto(p) || !adulto(m.u.profilo)) stop(`🔞 Serve un profilo da maggiorenne da entrambe le parti: *${P()}iosono*`); if (l.l.includes(i)) stop('Oggi gliel’hai già messo. Domani puoi insistere.'); l.l.push(i); const L = bot.utente(i).like ??= { n: 0 }; L.n++; bot.utente(i).soldi += 25; await m.scrivi(`❤️ A ${m.tag} piace il profilo di ${tag(i)} (${L.n} in tutto)`, { menziona: [i] }) })
  bot.cmd(['visite', 'chimiguarda'], { ...C, pausa: 5, desc: 'Chi ha aperto il tuo profilo nel gruppo' }, m => { const l = m.u.vis || []; return m.rispondi(l.length ? `👀 *HANNO GUARDATO IL TUO PROFILO*\n\n${l.map(([i, t]) => `▸ ${bot.nome(i)} · ${durata(Date.now() - t)} fa`).join('\n')}\n\nIn tutto: ${num(m.u.visN || 0)} visite` : '👀 Ancora nessuno. Aggiungi qualcosa di interessante: *' + P() + 'modifica*') })
  bot.visita = (m, i) => { if (!m.gruppo || i === m.chi) return; const u = bot.utente(i); u.visN = (u.visN || 0) + 1; u.vis = [[m.chi, Date.now()], ...(u.vis || []).filter(x => x[0] !== m.chi)].slice(0, 10) }
  bot.cmd(['conosci', 'incontra'], { ...C, gruppo: 1, pausa: 20, desc: 'Ti presenta una persona a caso del gruppo' }, m => { if (!adulto(mia(m))) stop('Disponibile dai 18 anni.'); const l = bot.membri(m.chat).filter(i => i !== m.chi && adulto(prof(i)) && !bot.db.leggi('utente', i)?.noTag); if (!l.length) stop('Non c’è ancora nessun altro profilo. Convinci gli altri a presentarsi!'); const nuovi = l.filter(i => !(m.u.conosciuti || []).includes(i)), i = scegli(nuovi.length ? nuovi : l), p = prof(i); m.u.conosciuti = [...(nuovi.length ? m.u.conosciuti || [] : []), i].slice(-60); return m.scrivi(`🫱 ${m.tag}, ti presento *${p.nome}*, ${p.eta} anni\n📍 ${p.zona || '—'}\n✨ ${p.interessi?.join(', ') || '—'}${p.bio ? '\n💬 ' + p.bio : ''}${bot.extraProfilo(i)}${bot.linkProfilo(i)}\n\n🧊 ${scegli(GHIACCIO)}`) })
  bot.cmd(['toplike', 'toppiaciuti'], { cat: 'classifiche', gruppo: 1, pausa: 4, desc: 'I profili più apprezzati' }, async m => {
    const tutti = bot.membri(m.chat).map(i => [i, bot.db.leggi('utente', i)?.like?.n || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), l = tutti.slice(0, 10), io = tutti.findIndex(x => x[0] === m.chi)
    if (!l.length) return m.rispondi(`❤️ Ancora nessun mi piace. Comincia tu: *${P()}like @persona*`)
    const t = `❤️ *I PIÙ APPREZZATI*\n\n${l.map(([i, n], k) => `${k + 1}. *${bot.nome(i)}* · ${n}${i === m.chi ? ' 👈 tu' : ''}`).join('\n')}${io > 9 ? `\n…\n${io + 1}. *${bot.nome(m.chi)}* · ${tutti[io][1]} 👈 tu` : ''}`
    const f = await bot.carta?.classificaTelefono?.({ titolo: 'I più apprezzati', sottotitolo: 'I profili con più mi piace del gruppo', icona: 'cuore', tema: 'rosa', unita: 'mi piace', voci: l.map(([i, n]) => ({ nome: bot.nome(i), valore: n, evidenza: i === m.chi })), posizione: io > 9 ? { posto: io + 1, nome: bot.nome(m.chi), valore: tutti[io][1] } : null, piede: `Metti mi piace con ${P()}like e tagga la persona.` }).catch(e => { bot.log('errore', 'toplike: ' + e.message); return null })
    return m.rispondi(f ? { image: f, caption: `❤️ *I più apprezzati*${io >= 0 ? ` · tu sei ${io + 1}°` : ''}\n*${P()}like @persona* · *${P()}profilo @persona*`, riserva: t, svelta: 20000 } : t)
  })

  /* la scheda profilo come schermata del telefono: didascalia breve, testo completo di riserva.
     Sostituisce il comando di community.js (caricato prima) senza cambiare nomi, alias o dati mostrati. */
  bot.comandi.delete('profilo'); for (const [k, v] of [...bot.alias]) if (v.nome === 'profilo') bot.alias.delete(k)
  bot.cmd(['profilo', 'scheda', 'userinfo', 'infoutente'], { ...C, pausa: 4, desc: 'La tua scheda o quella di un altro', uso: '@persona' }, async m => {
    const i = m.persona(false) || m.chi, u = bot.utente(i), p = u.profilo, L = bot.livello(u.xp); bot.visita?.(m, i)
    const scheda = p ? `🪪 *${p.nome}*${adulto(p) ? `, ${p.eta} anni\n📍 ${p.zona || '—'}` : ''}\n✨ ${p.interessi?.join(', ') || '—'}${p.bio ? '\n💬 ' + p.bio : ''}${bot.extraProfilo?.(i) || ''}\n🔖 Codice: *${p.codice}*` : `🪪 *${bot.nome(i)}*\n(non si è ancora presentato/a)`
    const t = `${scheda}\n\n⭐ Livello *${L.n}* · ${L.titolo}\n${barra(L.fatti, L.serve)} ${num(L.fatti)}/${num(L.serve)}\n💬 Messaggi: *${num(u.msg)}*\n💎 Patrimonio: *${num(u.soldi + u.banca)}*${u.sposo ? `\n💍 Con: ${bot.nome(u.sposo)}` : ''}${u.clan ? `\n🏰 Clan: ${bot.db.leggi('clan', u.clan)?.nome}` : ''}${m.gruppo ? `\n⚠️ Avvertimenti: ${bot.membro(m.chat, i).warn.length}/${m.c.maxwarn}` : ''}${bot.linkProfilo?.(i) || ''}`
    const completo = i === m.chi ? `${t}\n\n✏️ *${P()}modifica* per cambiarlo` : t
    const ruolo = bot.isOwner?.(i) ? 'Proprietario del bot' : m.gruppo ? (bot.isAdmin(m.chat, i) ? 'Admin del gruppo' : 'Membro del gruppo') : ''
    const righe = [...(u.sposo ? [{ etichetta: 'Con', valore: bot.nome(u.sposo) }] : []), ...(u.clan && bot.db.leggi('clan', u.clan)?.nome ? [{ etichetta: 'Clan', valore: bot.db.leggi('clan', u.clan).nome }] : [])]
    const foto = await Promise.resolve(bot.foto?.(i)).catch(() => null)
    const img = await bot.carta?.profilo?.(i, u, L, foto, { ruolo, righe, badge: u.profPieno ? ['Profilo completo'] : [], piede: i === m.chi ? `Cambialo con ${P()}modifica` : `Mi piace con ${P()}like` }).catch(e => { bot.log('errore', 'profilo: ' + e.message); return null })
    const breve = `🪪 *${bot.nome(i)}* · livello *${L.n}* ${L.titolo}${bot.extraProfilo?.(i) || ''}${i === m.chi ? `\n✏️ *${P()}modifica* · 🏆 *${P()}toplike*` : `\n❤️ *${P()}like @persona* · 🏆 *${P()}toplike*`}${bot.linkProfilo?.(i) || ''}`
    return m.rispondi(img ? { image: img, caption: breve, riserva: completo, svelta: 20000 } : completo)
  })
}
