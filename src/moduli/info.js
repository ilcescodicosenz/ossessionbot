import { stop } from '../core.js'
import { durata, num, pulisci, distanza } from '../util.js'
export const CATEGORIE = { serate: ['🍸', 'Serate', 'Delitto, pronostici, borsa delle persone'], gruppo: ['👥', 'Gruppo', 'Regole, link, note, scheda del gruppo'], community: ['🤝', 'Community', 'Schede, uscite, cotte segrete, compleanni'], unici: ['🌋', 'Solo su Ossession', 'Giornale, conquista di Cosenza, boss, spia'], giochi: ['🎮', 'Giochi', 'Quiz, impiccato, tris, bomba…'], soldi: ['💎', 'Soldi', 'Lavoro, miniera, negozio, casinò'], classifiche: ['🏆', 'Classifiche', 'Chi scrive, chi è ricco, livelli'], relazioni: ['💍', 'Coppie e clan', 'Matrimoni e squadre'], divertimento: ['🎭', 'Divertimento', 'Scherzi e percentuali'], ia: ['🧠', 'Intelligenza artificiale', 'Chat, riassunti, vocali in testo'], sticker: ['✨', 'Sticker', 'Foto, scritte, citazioni, meme'], effetti: ['🎨', 'Effetti', 'Per foto e audio'], utilita: ['🧰', 'Utilità', 'Meteo, musica, Wikipedia, QR'], admin: ['🛡️', 'Admin', 'Gestire persone e gruppo'], protezioni: ['🔐', 'Protezioni', 'Antilink, antispam, antinuke…'], proprietario: ['👑', 'Proprietario', 'Solo per te'] }
/* il menu: poche sezioni grandi, si aprono scrivendo il numero */
export const SEZIONI = [
  ['serate', 'SERATE', 'delitto, borsa, profili', '#ff6fa5', ['serate', 'community']],
  ['giochi', 'SFIDE', 'giochi, boss, conquista', '#5fe3a1', ['unici', 'giochi']],
  ['soldi', 'GEMME', 'colpi, casinò, classifiche', '#ffd05c', ['soldi', 'classifiche', 'relazioni']],
  ['giochi', 'PROVOCA', 'percentuali e scherzi', '#ff7a59', ['divertimento']],
  ['musica', 'MEDIA', 'musica, sticker, effetti', '#4da3ff', ['musica', 'sticker', 'effetti']],
  ['ia', 'CERVELLO', 'IA, voce, ricerche', '#a58bff', ['ia', 'utilita']],
  ['community', 'GRUPPO', 'regole, link, percorso', '#35e0f2', ['gruppo']],
  ['admin', 'CONTROLLO', 'admin e protezioni', '#ff9d3c', ['admin', 'protezioni']],
  ['admin', 'FONDATORE', 'solo tu', '#dfe9ee', ['proprietario']],
]
/* funzionano ancora, ma non riempiono più il menu */
export const NASCOSTI = new Set('winx animale teletrasporto bus saluta solletico coccola cuscinata capovolgi morse labirinto mascotte sayan puzza clown menuadmin menugruppo menugiochi menuowner funzionitotali id contaparole dado accetto rifiuto carta stai combatti accettocarte vabene attacca fine mossa arrendi lasciabuio segnalabuio'.split(' '))
export default bot => {
  const P = () => bot.cfg.prefisso, I = { cat: 'gruppo' }, aperti = new Map()
  const viste = m => SEZIONI.filter((x, i) => i < 7 || i === 7 && m.vip || i === 8 && m.owner)
  const corto = t => { if (t.length <= 58) return t; const i = t.search(/[:(,]/); return i > 14 && i <= 58 ? t.slice(0, i).trim() : t.slice(0, 56).replace(/\s+\S*$/, '') + '…' }, nome = x => '`' + P() + x.nome + '`'
  /* prima quelli che vale la pena provare, poi gli altri */
  const PRIMA = 'elezioni rivista incopertina chiepiu tg fakehack fakedox multa pagella inedito talpa granpremio autoscontri squalo razzo cascata scanner pacco saga giro vocemisteriosa fotogiorno ombra sfocato parallelo nonhomai fazioni nomicosecitta tela palio staffetta minoranza telecronaca villa thriller avventura indagine fuga disinnesco infezione nascondino mercante pacchi setteemezzo pallate spirito eliminazione cassaforte riflessi missionegruppo bingochat trappola ultimo quantomiconosci giraruota figurina tesoro catena chilhadetto emojifilm  atlante podio nuvola puntata scrigno galassia portaamico tombola fanta processo cacciafoto cincin legame fiamme annunci passaggio delitto pronostico intervistadoppia chidivoi accoppiata borsa stasera conosci iosono modifica profilo setig uscita boss conquista quiz spia impiccato indovinacanzone duello forza4 paghetta lavoro crimine slot blackjack top rank sposa play radio s cita brat bot parole memoria riassunto trascrivi meteo voce regole percorso errore idea animatore ognigiorno community aggiorna'.split(' '), peso = c => { const i = PRIMA.indexOf(c.nome); return i < 0 ? 999 : i }
  /* nel menu restano quelli usati almeno una volta e quelli scelti; gli altri funzionano lo stesso e si vedono con «menu tutto» */
  const SEMPRE = new Set(['gruppo', 'admin', 'protezioni', 'proprietario', 'community']), recenti = () => new Set(bot.nuovi?.() || []), inVista = (c, N) => SEMPRE.has(c.cat) || peso(c) < 999 || !!bot.db.leggi('usi', 'comandi')?.[c.nome] || N.has(c), nascosti = (N = recenti()) => [...bot.comandi.values()].filter(c => !NASCOSTI.has(c.nome) && !bot.spentoOra(c) && !inVista(c, N))
  const righe = (k, tutto) => {
    const N = recenti(), c = [...bot.comandi.values()].filter(c => c.cat === k && !NASCOSTI.has(c.nome) && !bot.spentoOra(c) && (tutto || inVista(c, N))).sort((a, b) => peso(a) - peso(b)), fila = [['Quanto sei…', x => x.desc.startsWith('Quanto sei ')], ['Fallo a qualcuno', x => k === 'divertimento' && / qualcuno$/.test(x.desc)], ['La top 5 di oggi', x => x.desc.startsWith('I 5 più ')], ['Con una foto', x => x.desc.endsWith('(con una foto)')]], r = [], presi = new Set()
    for (const [t, f] of fila) { const l = c.filter(x => f(x) && !presi.has(x)); if (l.length > 3) { l.forEach(x => presi.add(x)); r.push({ t, nomi: l.map(x => P() + x.nome), p: 1 + Math.ceil(l.length / 5) }) } }
    const altri = c.filter(x => !presi.has(x)).map(x => ({ n: P() + x.nome, d: corto(x.desc), p: 1 })); return k === 'divertimento' ? [...r, ...altri] : [...altri, ...r]
  }
  /* una pagina = un solo argomento, massimo otto righe: si legge senza strizzare gli occhi */
  const pagine = (z, tutto) => { const p = []; for (const k of z[4]) { let q = null, w = 0; for (const r of righe(k, tutto)) { if (!q || w + r.p > 8 && w) { q = { k, r: [] }; w = 0; p.push(q) } q.r.push(r); w += r.p } } return p }
  const segna = (m, n, pag, tutto) => { if (aperti.size > 2000) aperti.clear(); aperti.set(m.chat + m.chi, { t: Date.now(), n, pag, tutto: tutto ?? aperti.get(m.chat + m.chi)?.tutto }) }, intero = m => !!aperti.get(m.chat + m.chi)?.tutto
  const apri = async (m, n, pag = 0) => {
    const z = viste(m)[n]; if (!z) return; const p = pagine(z, intero(m)); if (pag >= p.length) pag = 0; segna(m, n, pag)
    const q = p[pag], tit = z[4].length > 1 && pulisci(CATEGORIE[q.k][1]) !== pulisci(z[1]) ? CATEGORIE[q.k][1] : '', nav = `${p.length > 1 ? `*+* ${pag + 1 < p.length ? 'avanti' : 'da capo'}  ·  ` : ''}*0* menu`, testa = `▌ *${z[1]}*${tit ? ` · ${tit}` : ''}   ${pag + 1}/${p.length}`
    const f = bot.archivioFoto?.leggi(z[1]), num1 = q.r.filter(r => r.n), img = await (f ? bot.carta?.paginaFoto(z, tit, q.r, pag + 1, p.length, f) : bot.carta?.pagina(z, tit, q.r, pag + 1, p.length)).catch(e => { bot.log('errore', 'pagina: ' + e.message); return null })
    if (img) return m.rispondi({ image: img, caption: `${testa}\n\n${q.r.map(r => r.n ? `${num1.indexOf(r) + 1} \`${r.n}\`` : r.nomi.map(x => '`' + x + '`').join(' ')).join('  ')}\n\n${num1.length ? 'Scrivi *il numero* e parte subito.\n' : ''}${nav}\nCome si usa: \`${P()}aiuto nome\`` })
    return m.rispondi(`${testa}\n\n${q.r.map(r => r.n ? `*${num1.indexOf(r) + 1}.* *${r.n}*\n> ${r.d}` : `*${r.t}*\n${r.nomi.map(x => '`' + x + '`').join(' ')}`).join('\n\n')}\n\n${nav}\nCome si usa: \`${P()}aiuto nome\``)
  }
  const paginaDi = (m, i, t) => { const q = pulisci(t), z = viste(m)[i], k = z[4].find(k => k === q || pulisci(CATEGORIE[k]?.[1]) === q || q.length > 2 && k.startsWith(q)); return k ? Math.max(0, pagine(z, intero(m)).findIndex(p => p.k === k)) : 0 }
  /* cosa sta succedendo adesso nel gruppo */
  const vivo = m => { if (!m.gruppo) return ''; const l = [], o = bot.db.leggi('ombra', m.chat), s = bot.db.leggi('saga', m.chat), f = bot.db.leggi('fotogiorno', m.chat); if (bot.partite.has(m.chat)) l.push('🎮 C’è una partita in corso'); if (o?.fine > Date.now()) l.push(`🌑 L’Ombra è a ${Math.max(0, Math.round(o.dist))} metri`); if (s?.ep?.length && !s.fine) l.push(`🎬 Serie, puntata ${s.ep.length} di 7: si vota con ${nome({ nome: 'saga 1' })}`); if (f?.fine > Date.now()) l.push(`📸 Foto del giorno: ${f.tema}`); return l.length ? `\n\n🔴 *Adesso*\n${l.join('\n')}` : '' }
  /* tre consigli diversi per ognuno: l'ora che è, quello che piace qui, quello che non ha mai provato */
  const ORE = [[[22, 23, 0, 1, 2, 3], 'villa ombra spirito nascondino nonhomai bluff'], [[18, 19, 20, 21], 'inedito talpa granpremio squalo razzo autoscontri cascata stasera saga giro tombola fazioni ruotamatta'], [[5, 6, 7, 8, 9, 10, 11], 'oroscopo fatto indole quiz tris'], [[12, 13, 14, 15, 16, 17], 'scanner fotogiorno sfocato parallelo nomicosecitta trailer']]
  bot.consigli = m => { const ok = n => { const c = bot.alias.get(n); return c && !c.owner && !c.admin && (m.gruppo || !c.gruppo) && !bot.spentoOra?.(c) && !NASCOSTI.has(c.nome) ? c : null }, gia = new Set(m.u.prov || []), r = [], metti = l => { const c = l.map(ok).filter(c => c && !r.includes(c)); const q = c.filter(c => !gia.has(c.nome)), s = q.length ? q : c; if (s.length) r.push(s[Math.floor(Math.random() * Math.min(s.length, 6))]) }, h = bot.oraLocale().h
    metti((ORE.find(x => x[0].includes(h)) || ORE[3])[1].split(' ')); metti((bot.uso?.riassunto(14).top || []).map(x => x.nome).filter(n => ['divertimento', 'giochi', 'serate', 'unici', 'relazioni'].includes(bot.alias.get(n)?.cat))); metti(PRIMA.filter(n => n && !gia.has(n)).slice(0, 40).sort(() => Math.random() - .5)); if (r.length < 3) metti(['parallelo', 'indole', 'oroscopo', 'quiz', 'fatto']); return r.slice(0, 3) }
  const home = async (m, tutto = false) => {
    const v = viste(m), L = bot.livello(m.u.xp), pr = bot.percorso?.(m.u), g = bot.oraLocale(); segna(m, -1, 0, tutto)
    const dati = { nome: m.nome, livello: L.n, titolo: L.titolo, prog: L.fatti / L.serve, gemme: m.u.soldi + m.u.banca, provati: pr ? `${pr.n}/${pr.tot}` : '', ora: g.ora }
    const foto = {}; for (const k of ['CASA', ...v.map(z => z[1])]) { const b = bot.archivioFoto?.leggi(k); if (b) foto[k] = b } const con = bot.consigli(m); aperti.get(m.chat + m.chi).con = con.map(c => c.nome)
    const img = await (foto.CASA && Object.keys(foto).length >= 4 ? bot.carta?.menuFoto(dati, v, foto) : bot.carta?.menu(dati, v)).catch(e => { bot.log('errore', 'menu: ' + e.message); return null }), giorno = bot.delGiorno?.()
    const t = `▌ *${bot.cfg.nome.toUpperCase()}*\n${v.map((z, i) => `*${i + 1}* ${z[1].toLowerCase()}`).join(' · ')}\n\nScrivi *un numero* e si apre.${vivo(m)}\n\n✨ *Per te, adesso*\n${con.map((c, i) => `*${'abc'[i]}*  ${nome(c)} ${corto(c.desc)}`).join('\n')}\nScrivi la lettera e parte.\n${giorno ? `\n🎯 Oggi +300 💎 se provi ${nome(giorno)}` : ''}\n🔎 Cerchi qualcosa? \`${P()}cerca foto\`${tutto ? '' : `\n📚 Ne vedi solo i migliori: altri ${nascosti().length} con \`${P()}menu tutto\``}\n🎲 Non sai che fare? \`${P()}sorprendimi\`\n🛠️ Un errore o un’idea? \`${P()}errore .comando cosa non va\` · \`${P()}idea ...\``
    return m.rispondi(img ? { image: img, caption: t } : `${t}\n\n${v.map((z, i) => `*${i + 1}* ${z[1]}: ${z[2]}`).join('\n')}`)
  }
  bot.ogniMessaggio(async m => {
    const a = aperti.get(m.chat + m.chi), t = m.testo.trim(); if (!a || !/^([0-9abc]|\+)$/i.test(t) || m.gruppo && bot.partite.has(m.chat)) return
    if (Date.now() - a.t > 18e4) { aperti.delete(m.chat + m.chi); return }
    /* le lettere sono i consigli; dentro una pagina il numero fa partire il comando */
    const via = c => { if (!c) return false; if (c.owner || c.admin || ['admin', 'protezioni', 'proprietario', 'gruppo'].includes(c.cat)) { spiega(m, c); return false } aperti.delete(m.chat + m.chi); m.testo = P() + c.nome; bot.log('menu', m.testo); return true }
    if (/^[abc]$/i.test(t)) { const n = a.con?.['abc'.indexOf(t.toLowerCase())]; if (!n || a.n >= 0) return; if (via(bot.alias.get(n))) return; return false }
    if (/^[1-9]$/.test(t) && a.n >= 0) { const r = pagine(viste(m)[a.n], a.tutto)[a.pag]?.r.filter(r => r.n)[t - 1]; if (!r) return; if (via(bot.alias.get(r.n.slice(P().length)))) return; return false }
    if (t === '0') await home(m, a.tutto); else if (t === '+') { if (a.n >= 0) await apri(m, a.n, a.pag + 1) } else if (viste(m)[t - 1]) await apri(m, t - 1); else return
    return false
  }, true)
  const cerca = (m, t) => { const q = pulisci(t), v = viste(m); if (/^[1-9]$/.test(q)) return v[q - 1] ? q - 1 : -1; const i = v.findIndex(z => pulisci(z[1]) === q || z[4].some(k => k === q || pulisci(CATEGORIE[k]?.[1]) === q)); return i >= 0 ? i : v.findIndex(z => q.length > 2 && z[4].some(k => k.startsWith(q) || distanza(k, q) < 2)) }
  bot.cmd(['menu', 'comandi', 'help', 'start'], { ...I, pausa: 3, desc: 'Il menu: scrivi un numero e si apre', uso: '2' }, m => {
    if (!m.arg[0]) return home(m); if (/^(tutto|tutti|completo)$/.test(pulisci(m.resto))) return home(m, true); segna(m, -1, 0, false); const i = cerca(m, m.resto); if (i >= 0) return apri(m, i, paginaDi(m, i, m.resto))
    const c = bot.alias.get(pulisci(m.arg[0])); if (c && (!c.owner || m.owner)) return spiega(m, c); stop(`Non esiste. Scrivi solo *${P()}menu*`)
  })
  const spiega = (m, c) => m.rispondi(`📖 *${P()}${c.nome}*\n\n${c.desc}\n${c.uso ? `\n✍️ Esempio: *${P()}${c.nome} ${c.uso}*` : ''}${c.alias.length ? `\n🔁 Vale anche: ${c.alias.map(a => P() + a).join(', ')}` : ''}${c.owner ? '\n👑 Solo proprietario' : c.admin ? '\n🛡️ Solo admin' : ''}${c.privato ? '\n🤫 Si usa in privato' : ''}`)
  bot.cmd(['aiuto', 'come'], { ...I, desc: 'Spiega un comando', uso: 'quiz' }, m => { const c = bot.alias.get(pulisci(m.arg[0] || '').replace(/^\W+/, '')); if (!c || c.owner && !m.owner) stop(`Esempio: *${P()}aiuto quiz*`); return spiega(m, c) })
  for (const [n, k] of [['menuadmin', 'admin'], ['menugruppo', 'gruppo'], ['menugiochi', 'giochi'], ['menuowner', 'proprietario']]) bot.cmd(n === 'menuadmin' ? [n, 'menuadm', 'admin'] : [n], { ...I, desc: `Scorciatoia per il menu ${k}` }, m => { const i = cerca(m, k); if (i < 0) stop('🔒 Non è per te.'); return apri(m, i, paginaDi(m, i, k)) })
  bot.cmd(['ping', 'stato', 'info', 'botinfo', 'speed'], { ...I, pausa: 5, desc: 'Se il bot è sveglio e come sta' }, async m => { const t = Date.now(); await m.reagisci('🏓'); return m.rispondi(`🏓 *${Date.now() - t} ms*\n⏱️ Acceso da ${durata(Date.now() - bot.avvio)}\n👥 Gruppi: ${bot.gruppi.size}\n💬 Messaggi letti: ${num(bot.conta.messaggi)}\n⚡ Comandi eseguiti: ${num(bot.conta.comandi)}\n🧠 IA: ${bot.ai?.attiva ? 'accesa' : 'spenta'}\n💾 Memoria: ${Math.round(process.memoryUsage().rss / 1048576)} MB`) })
  bot.cmd(['funzionitotali', 'functions'], { ...I, desc: 'Quanti comandi ha il bot' }, m => m.rispondi(`⚡ *${bot.comandi.size}* comandi, più ${bot.alias.size - bot.comandi.size} nomi alternativi.`))
  bot.cmd(['supporto', 'creatore'], { ...I, desc: 'Chi gestisce il bot' }, m => m.rispondi(`👑 *${bot.cfg.nome}* è gestito da *${bot.cfg.creatore}*.\nPer un problema: *${P()}ticket messaggio*`))
  bot.cmd(['ticket'], { ...I, pausa: 300, desc: 'Scrivi al proprietario', uso: 'non funziona il quiz' }, async m => { if (m.resto.length < 5) stop('Descrivi il problema.'); await bot.avvisaOwner(`🎫 *Ticket* da ${m.nome}${m.gruppo ? ' in ' + bot.gruppi.get(m.chat)?.subject : ''}\n\n${m.resto.slice(0, 800)}`); await m.rispondi('🎫 Inviato, grazie!') })
  bot.cmd(['id', 'gcid'], { ...I, desc: 'Codice interno del gruppo o di una persona' }, m => m.rispondi(m.persona(false) || m.chat))
}
