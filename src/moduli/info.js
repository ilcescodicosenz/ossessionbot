import { stop } from '../core.js'
import { durata, num, pulisci, distanza, taglia } from '../util.js'
export const CATEGORIE = { serate: ['🍸', 'Serate', 'Delitto, pronostici, borsa delle persone'], gruppo: ['👥', 'Gruppo', 'Regole, link, note, scheda del gruppo'], community: ['🤝', 'Community', 'Schede, uscite, cotte segrete, compleanni'], unici: ['🌋', 'Solo su Ossession', 'Giornale, conquista dell’Italia, boss, spia'], giochi: ['🎮', 'Giochi', 'Quiz, impiccato, tris, bomba…'], soldi: ['💎', 'Soldi', 'Lavoro, miniera, negozio, casinò'], classifiche: ['🏆', 'Classifiche', 'Chi scrive, chi è ricco, livelli'], relazioni: ['💍', 'Coppie e clan', 'Matrimoni e squadre'], divertimento: ['🎭', 'Divertimento', 'Scherzi e percentuali'], ia: ['🧠', 'Intelligenza artificiale', 'Chat, riassunti, vocali in testo'], sticker: ['✨', 'Sticker', 'Foto, scritte, citazioni, meme'], effetti: ['🎨', 'Effetti', 'Per foto e audio'], utilita: ['🧰', 'Utilità', 'Meteo, musica, Wikipedia, QR'], admin: ['🛡️', 'Admin', 'Gestire persone e gruppo'], protezioni: ['🔐', 'Protezioni', 'Antilink, antispam, antinuke…'], proprietario: ['👑', 'Proprietario', 'Solo per te'] }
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
/* il menu in un messaggio solo: [simbolo, titolo, quali comandi, chi lo vede] */
const DURANTE = new Set('fine salta pausagioco riprendigioco piutempo chigioca rigioca votagioco programmagioco nientegiochi mossa arrendi combatti sopravvivi nomina scommetto accettocarte attacca carta stai mano'.split(' '))
const GESTO = /facce che si muovono|^(?:Piangi, con|Ti rotoli|Coriandoli|La tua faccia che trema|Ti metti a dormire|La mano in faccia|Scappi via)/, PERC = /^(?:Quanto sei |I 5 più )/, VOCE = /audio|vocale|voce/i
export const GRUPPI = [
  ['🎮', 'GIOCHI', c => c.cat === 'giochi' && !DURANTE.has(c.nome)], ['🍸', 'GIOCHI DI GRUPPO E SERATE', c => c.cat === 'serate' && !DURANTE.has(c.nome)], ['🕹️', 'TELECOMANDO DEI GIOCHI', c => DURANTE.has(c.nome) && !c.admin], ['🌋', 'SOLO SU OSSESSION', c => c.cat === 'unici' && !DURANTE.has(c.nome)], ['🎬', 'LE VOSTRE FACCE SI MUOVONO', c => c.cat === 'divertimento' && GESTO.test(c.desc)],
  ['😂', 'SCHERZI E FRASI', c => c.cat === 'divertimento' && !GESTO.test(c.desc) && !PERC.test(c.desc)], ['📊', 'QUANTO SEI… E TOP 5', c => c.cat === 'divertimento' && PERC.test(c.desc)], ['💎', 'GEMME E CASINÒ', c => c.cat === 'soldi' && !DURANTE.has(c.nome)], ['🏆', 'CLASSIFICHE', c => c.cat === 'classifiche'], ['💍', 'COPPIE E CLAN', c => c.cat === 'relazioni'], ['🤝', 'CONOSCERSI E USCIRE', c => c.cat === 'community'],
  ['✨', 'STICKER', c => c.cat === 'sticker'], ['🖼️', 'EFFETTI FOTO E SCRITTE', c => c.cat === 'effetti' && !VOCE.test(c.desc)], ['🎙️', 'EFFETTI VOCE', c => c.cat === 'effetti' && VOCE.test(c.desc)], ['🎵', 'MUSICA', c => c.cat === 'musica'], ['🧠', 'INTELLIGENZA ARTIFICIALE', c => c.cat === 'ia'], ['🧰', 'UTILITÀ', c => c.cat === 'utilita'], ['👥', 'GRUPPO', c => c.cat === 'gruppo'],
  ['🛡️', 'ADMIN', c => c.cat === 'admin', 'vip'], ['🔐', 'PROTEZIONI', c => c.cat === 'protezioni', 'vip'], ['👑', 'SOLO TUOI', c => c.cat === 'proprietario', 'owner'],
]
const SCORCIATOIE = new Set(['menuadmin', 'menugruppo', 'menugiochi', 'menuowner', 'funzionitotali']), SEGRETI = new Set(['trucchi', 'vinco', 'dritte', 'chiaveia'])
export default bot => {
  const P = () => bot.cfg.prefisso, I = { cat: 'gruppo' }, aperti = new Map()
  const viste = m => SEZIONI.filter((x, i) => i < 7 || i === 7 && m.vip || i === 8 && m.owner)
  const corto = t => { t = t.replace(/\s*\([^)]*\)$/, ''); return t.length <= 56 ? t : t.slice(0, 54).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '') + '…' }, nome = x => '`' + P() + x.nome + '`'
  /* prima quelli che vale la pena provare, poi gli altri */
  const PRIMA = 'parolasegreta indovinapartite esplora bestie gesti lancia frulla mischia saggio post timbro briscola blocchi sogno telefonosenzafili tamburo smorfia cartomante effetto attp fuochi cronometro fune scommetto poker blackjack arena tierlist sequenza intruso tastiera verifica cassa conti lista scudo elezioni rivista incopertina chiepiu tg fakehack fakedox multa pagella inedito talpa granpremio autoscontri squalo razzo cascata scanner pacco saga giro vocemisteriosa fotogiorno ombra sfocato parallelo nonhomai fazioni nomicosecitta tela palio staffetta minoranza telecronaca villa thriller avventura indagine fuga disinnesco infezione nascondino mercante pacchi setteemezzo pallate spirito eliminazione cassaforte riflessi missionegruppo bingochat trappola ultimo quantomiconosci giraruota figurina tesoro catena chilhadetto emojifilm  atlante podio nuvola puntata scrigno galassia portaamico tombola fanta processo cacciafoto cincin legame fiamme annunci passaggio delitto pronostico intervistadoppia chidivoi accoppiata borsa stasera conosci iosono modifica profilo setig uscita boss conquista quiz spia impiccato indovinacanzone duello forza4 paghetta lavoro crimine slot blackjack top rank sposa play radio s cita brat bot parole memoria riassunto trascrivi meteo voce regole percorso errore idea animatore ognigiorno community aggiorna'.split(' '), peso = c => { const i = PRIMA.indexOf(c.nome); return i < 0 ? 999 : i }
  /* nel menu restano quelli usati almeno una volta e quelli scelti; gli altri funzionano lo stesso e si vedono con «menu tutto» */
  const SEMPRE = new Set(['gruppo', 'admin', 'protezioni', 'proprietario', 'community']), recenti = () => new Set(bot.nuovi?.() || []), inVista = (c, N) => SEMPRE.has(c.cat) || peso(c) < 999 || !!bot.db.leggi('usi', 'comandi')?.[c.nome] || N.has(c)
  const righe = (k, tutto) => {
    const N = recenti(), c = [...bot.comandi.values()].filter(c => c.cat === k && !NASCOSTI.has(c.nome) && !bot.spentoOra(c) && (tutto || inVista(c, N))).sort((a, b) => peso(a) - peso(b)), fila = [['Quanto sei…', x => x.desc.startsWith('Quanto sei ')], ['Fallo a qualcuno', x => k === 'divertimento' && / qualcuno$/.test(x.desc)], ['La top 5 di oggi', x => x.desc.startsWith('I 5 più ')], ['Con una foto', x => x.desc.endsWith('(con una foto)')]], r = [], presi = new Set()
    for (const [t, f] of fila) { const l = c.filter(x => f(x) && !presi.has(x)); if (l.length > 3) { l.forEach(x => presi.add(x)); r.push({ t, nomi: l.map(x => P() + x.nome), p: 1 + Math.ceil(l.length / 5) }) } }
    const altri = c.filter(x => !presi.has(x)).map(x => ({ n: P() + x.nome, d: corto(x.desc), p: 1 })); return k === 'divertimento' ? [...r, ...altri] : [...altri, ...r]
  }
  /* una sezione intera: tutte le righe numerate di fila, divise in foto da una ventina di righe. Niente pagine da sfogliare */
  const elenco = (z, tutto) => { const tutte = z[4].flatMap(k => righe(k, true).map(x => ({ ...x, k }))), P1 = tutte.filter(x => x.n).sort((a, b) => peso({ nome: a.n.slice(P().length) }) - peso({ nome: b.n.slice(P().length) })), con = new Set(P1.slice(0, P1.length > 46 ? 40 : 46)), r = []; let i = 0; void tutto
    /* i migliori spiegati uno per uno, gli altri solo col nome: così anche le sezioni enormi stanno in tre foto */
    for (const k of z[4]) { const l = tutte.filter(x => x.k === k && con.has(x)); if (!l.length) continue; if (z[4].length > 1) r.push({ capo: CATEGORIE[k][1], p: 1 }); for (const x of l) r.push({ ...x, i: ++i }) }
    const altri = tutte.filter(x => x.n && !con.has(x)).map(x => x.n); for (const x of tutte.filter(x => x.nomi)) r.push({ ...x, p: 1 + Math.ceil(x.nomi.length / 4) * .72 }); if (altri.length) r.push({ t: 'Ci sono anche', nomi: altri, p: 1 + Math.ceil(altri.length / 4) * .72 }); return r }
  const foto = (l, max) => { const p = [[]]; let w = 0; for (const [k, x] of l.entries()) { if (w + x.p + (x.capo ? 2 : 0) > max && w) { p.push([]); w = 0 } p.at(-1).push(x); w += x.p; void k } return p }
  const segna = (m, n, pag, tutto) => { if (aperti.size > 2000) aperti.clear(); aperti.set(m.chat + m.chi, { t: Date.now(), n, pag, tutto: tutto ?? aperti.get(m.chat + m.chi)?.tutto }) }, intero = m => !!aperti.get(m.chat + m.chi)?.tutto
  const testoRighe = l => l.map(r => r.capo ? `\n*${r.capo}*` : r.n ? `*${r.i}* \`${r.n}\` ${r.d}` : `*${r.t}*: ${r.nomi.map(x => '`' + x + '`').join(' ')}`).join('\n').trim()
  const manda = async (m, imgs, t) => { const prima = bot.saluteMedia?.ko || 0; await m.rispondi({ image: imgs[0], caption: t, riserva: `${t}\n\n${bot.menuVisto}` }); if ((bot.saluteMedia?.ko || 0) > prima) return; for (const x of imgs.slice(1)) await m.scrivi({ image: x }).catch(() => { }) }
  const apri = async (m, n) => {
    const z = viste(m)[n]; if (!z) return; const l = elenco(z, intero(m)), tot = l.filter(x => x.n).length + l.reduce((a, x) => a + (x.nomi?.length || 0), 0); segna(m, n, 0); bot.menuVisto = `${z[1]}\n${testoRighe(l)}`
    const p = foto(l, 23), t = `▌ *${z[1]}*: ${tot} comandi\nScrivi *il numero* e parte subito, *0* per tornare al menu.\nCome si usa: \`${P()}aiuto nome\``, img = bot.carta ? await Promise.all(p.map((r, i) => bot.carta.menuSezione(z[1], z[3], r, i + 1, p.length))).catch(e => { bot.log('errore', 'menu: ' + e.message); return null }) : null
    return img ? manda(m, img, t) : m.rispondi(`${t}\n\n${testoRighe(l)}`)
  }
  /* proprio tutti, solo i nomi: poche foto grandi */
  const tutti = async m => {
    const l = []; let n = 0; for (const z of viste(m)) { const c = [...new Set(z[4].flatMap(k => [...bot.comandi.values()].filter(c => c.cat === k && !NASCOSTI.has(c.nome) && !bot.spentoOra(c))))].sort((a, b) => peso(a) - peso(b)).map(c => P() + c.nome); if (!c.length) continue; n += c.length; l.push({ capo: z[1], col: z[3], p: 1.5 }); for (let i = 0; i < c.length; i += 4) l.push({ nomi: c.slice(i, i + 4), p: 1 }) }
    segna(m, -1, 0, true); bot.menuVisto = l.map(x => x.capo || x.nomi.join(' ')).join('\n'); const p = foto(l, 44), t = `▌ *TUTTI I COMANDI*: ${n}\nCosa fa uno: \`${P()}aiuto nome\`\nNe cerchi uno: \`${P()}cerca foto\``, img = bot.carta ? await Promise.all(p.map((r, i) => bot.carta.menuNomi(r, i + 1, p.length))).catch(e => { bot.log('errore', 'menu: ' + e.message); return null }) : null
    return img ? manda(m, img, t) : m.rispondi(`${t}\n\n${bot.menuVisto}`)
  }
  /* cosa sta succedendo adesso nel gruppo */
  const vivo = m => { if (!m.gruppo) return ''; const l = [], o = bot.db.leggi('ombra', m.chat), s = bot.db.leggi('saga', m.chat), f = bot.db.leggi('fotogiorno', m.chat); if (bot.partite.has(m.chat)) l.push('🎮 C’è una partita in corso'); if (o?.fine > Date.now()) l.push(`🌑 L’Ombra è a ${Math.max(0, Math.round(o.dist))} metri`); if (s?.ep?.length && !s.fine) l.push(`🎬 Serie, puntata ${s.ep.length} di 7: si vota con ${nome({ nome: 'saga 1' })}`); if (f?.fine > Date.now()) l.push(`📸 Foto del giorno: ${f.tema}`); return l.length ? `\n\n🔴 *Adesso*\n${l.join('\n')}` : '' }
  /* tre consigli diversi per ognuno: l'ora che è, quello che piace qui, quello che non ha mai provato */
  const ORE = [[[22, 23, 0, 1, 2, 3], 'villa ombra spirito nascondino nonhomai bluff'], [[18, 19, 20, 21], 'inedito talpa granpremio squalo razzo autoscontri cascata stasera saga giro tombola fazioni ruotamatta'], [[5, 6, 7, 8, 9, 10, 11], 'oroscopo fatto indole quiz tris'], [[12, 13, 14, 15, 16, 17], 'scanner fotogiorno sfocato parallelo nomicosecitta trailer']]
  bot.consigli = m => { const ok = n => { const c = bot.alias.get(n); return c && !c.owner && !c.admin && (m.gruppo || !c.gruppo) && !bot.spentoOra?.(c) && !NASCOSTI.has(c.nome) ? c : null }, gia = new Set(m.u.prov || []), r = [], metti = l => { const c = l.map(ok).filter(c => c && !r.includes(c)); const q = c.filter(c => !gia.has(c.nome)), s = q.length ? q : c; if (s.length) r.push(s[Math.floor(Math.random() * Math.min(s.length, 6))]) }, h = bot.oraLocale().h
    metti((ORE.find(x => x[0].includes(h)) || ORE[3])[1].split(' ')); metti((bot.uso?.riassunto(14).top || []).map(x => x.nome).filter(n => ['divertimento', 'giochi', 'serate', 'unici', 'relazioni'].includes(bot.alias.get(n)?.cat))); metti(PRIMA.filter(n => n && !gia.has(n)).slice(0, 40).sort(() => Math.random() - .5)); if (r.length < 3) metti(['parallelo', 'indole', 'oroscopo', 'quiz', 'fatto']); return r.slice(0, 3) }
  const home = async (m, tutto = false) => {
    const v = viste(m), L = bot.livello(m.u.xp), pr = bot.percorso?.(m.u), g = bot.oraLocale(); segna(m, -1, 0, tutto)
void L; void pr; void g; const con = bot.consigli(m); aperti.get(m.chat + m.chi).con = con.map(c => c.nome)
    const z = v.map(z => { const l = z[4].flatMap(k => [...bot.comandi.values()].filter(c => c.cat === k && !NASCOSTI.has(c.nome) && !bot.spentoOra(c) && !/^(I 5 più |Quanto sei )/.test(c.desc))).sort((a, b) => peso(a) - peso(b)); return { t: z[1], col: z[3], l: l.slice(0, 12).map(c => P() + c.nome) } }); bot.menuVisto = z.map((s, i) => `${i + 1} ${s.t.toLowerCase()}: ${s.l.join(' ')}`).join('\n')
    const img = await bot.carta?.menuTutti(z).catch(e => { bot.log('errore', 'menu: ' + e.message); return null }), giorno = bot.delGiorno?.(), adesso = vivo(m).trim().split('\n')[1]
    const t = `▌ *${bot.cfg.nome.toUpperCase()}*\nScrivi *un numero* da 1 a ${v.length} e vedi tutta la sezione.\nTutti i nomi insieme: \`${P()}menu tutto\`\n\n✨ Per te: ${con.map((c, i) => `*${'abc'[i]}* ${nome(c)}`).join('  ')}${giorno ? `\n🎯 Oggi +300 💎 se provi ${nome(giorno)}` : ''}${adesso ? `\n${adesso}` : ''}`
    return m.rispondi(img ? { image: img, caption: t, riserva: `${t}\n\n${bot.menuVisto}` } : `${t}\n\n${bot.menuVisto}`)
  }
  const BREVI = { GIOCHI: 'Giochi', 'GIOCHI DI GRUPPO E SERATE': 'Giochi di gruppo', 'TELECOMANDO DEI GIOCHI': 'Pausa, salta, ferma', 'SOLO SU OSSESSION': 'Solo su Ossession', 'LE VOSTRE FACCE SI MUOVONO': 'Video con le facce', 'SCHERZI E FRASI': 'Scherzi e frasi', 'QUANTO SEI… E TOP 5': 'Quanto sei…', 'GEMME E CASINÒ': 'Gemme e casinò', CLASSIFICHE: 'Classifiche', 'COPPIE E CLAN': 'Coppie e clan', 'CONOSCERSI E USCIRE': 'Conoscersi, uscire', STICKER: 'Sticker', 'EFFETTI FOTO E SCRITTE': 'Foto e scritte', 'EFFETTI VOCE': 'Effetti voce', MUSICA: 'Musica', 'INTELLIGENZA ARTIFICIALE': 'Chiedi all’IA', UTILITÀ: 'Utilità', GRUPPO: 'Il gruppo', ADMIN: 'Admin', PROTEZIONI: 'Protezioni', 'SOLO TUOI': 'Solo tuoi' }
  const BLOCCHI = [['GIOCARE', 5], ['RIDERE E CONOSCERSI', 6], ['CREARE', 6], ['GRUPPO', 4]],
    /* le parti in ordine, sotto il titolo del loro blocco */
    blocchi = (g, riga, fra = '\n', titolo = t => `*${t}*`) => { let k = 0; return BLOCCHI.map(([t, n]) => { const l = GRUPPI.slice(k, k += n).map(z => g.findIndex(x => x.t === z[1])).filter(i => i >= 0).map(i => riga(g[i], i)); return l.length ? `${fra === '\n' ? '' : '\n'}${titolo(t)}\n${fra === '\n' ? '' : '\n'}${l.join(fra)}` : '' }).filter(Boolean).join('\n\n') }, quanti = () => `${bot.comandi.size} comandi`
  /* ---------- il menu vero: un messaggio solo, con dentro tutto ---------- */
  const gruppi = m => GRUPPI.filter(g => !g[3] || m[g[3]]).map(g => ({ e: g[0], t: g[1], l: [...bot.comandi.values()].filter(c => g[2](c) && !SCORCIATOIE.has(c.nome) && !(m.gruppo && SEGRETI.has(c.nome)) && !bot.spentoOra(c) && !(m.gruppo && m.c.bloccati?.includes(c.nome) && !m.vip)).sort((a, b) => a.nome.localeCompare(b.nome, 'it')) })).filter(g => g.l.length)
  const lista = async m => {
    const g = gruppi(m), n = g.reduce((a, x) => a + x.l.length, 0), nuovi = [...recenti()].filter(c => !c.owner && !c.admin && !bot.spentoOra(c)).slice(0, 6); aperti.set(m.chat + m.chi, { t: Date.now(), n: -1, testo: true })
    /* il titolo in neretto, sotto i comandi in un riquadro grigio: prima quelli che piacciono di più */
    const t = `👁️ *TUTTI I COMANDI* · ${n}\n\nVuoi sapere cosa fanno?\nScrivi *il numero* della parte.\n${nuovi.length ? `\n🆕 *Appena arrivati*\n> ${nuovi.map(c => P() + c.nome).join('  ')}\n` : ''}${blocchi(g, (x, i) => `*${i + 1}*  ${x.e}  *${BREVI[x.t] || x.t}* · ${x.l.length}\n> ${[...x.l].sort((a, b) => peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'it')).map(c => P() + c.nome).join('  ')}`, '\n\n', t => `▬▬  *${t}*  ▬▬`)}\n\n🔎 Ne cerchi uno? *${P()}cerca foto*`
    bot.menuVisto = t; return m.rispondi(t)
  }
  bot.menuTesto = lista
  /* una parte spiegata: ogni comando con cosa fa */
  const dettaglio = (m, i) => { const g = gruppi(m)[i]; if (!g) return null; aperti.set(m.chat + m.chi, { t: Date.now(), n: -1, testo: true }); const l = [...g.l].sort((a, b) => peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'it')), t = `${g.e} *${g.t}*\n${l.length} comandi · *0* per tornare\n\n${l.map(c => `▸ *${P()}${c.nome}*  ${taglia(c.desc.replace(/, con le vostre facce che si muovono$/, ''), 110)}`).join('\n')}`; bot.menuVisto = t; return m.rispondi(t) }
  /* ---------- la casa del menu: l'occhio che gira e sotto le parti numerate. Righe corte: su nessun telefono una parola va a capo a metà ---------- */
  const casa = async m => {
    const g = gruppi(m), L = bot.livello(m.u.xp), ig = bot.cfg.instagram, adesso = vivo(m).trim().split('\n')[1], giorno = bot.delGiorno?.(); bot.viaManifesto?.(m.chat); aperti.set(m.chat + m.chi, { t: Date.now(), n: -1, testo: true })
    const f = bot.carta?.testata ? await bot.carta.testata(bot.cfg.nome, quanti()).catch(e => { bot.log('errore', 'menu: ' + e.message); return null }) : null, corpo = blocchi(g, (x, i) => `*${i + 1}*  ${x.e}  ${BREVI[x.t] || x.t}`)
    const t = `${f ? '' : `👁️ *${bot.cfg.nome.toUpperCase()}*\n\n`}Ciao *${taglia(m.nome, 18)}* 👋\nLivello *${L.n}* · *${num(m.u.soldi + m.u.banca)}* 💎\n\n👇 *Scrivi un numero*\n\n${corpo}\n${giorno ? `\n🎯 Oggi *+300* 💎 con *${P()}${giorno.nome}*` : ''}${adesso ? `\n${adesso}` : ''}\n🔥 Che faccio? *${P()}sfide*\n📜 Tutti: *${P()}menu tutto*\n\n👑 *${bot.cfg.creatore}*${ig ? `\ninstagram.com/${ig}` : ''}`
    bot.menuVisto = t; return m.rispondi(f?.video ? { video: f.video, gifPlayback: true, mimetype: 'video/mp4', caption: t, riserva: t } : f ? { image: f.ferma, caption: t, riserva: t } : t)
  }
  /* appena collegato prepara la testata, così il primo menu la trova pronta */
  bot.su('collegato', () => { if (bot.lib.reale) setTimeout(() => { bot.carta?.testata?.(bot.cfg.nome, quanti()).catch(() => { }) }, 20000).unref?.() })
  bot.cmd(['mioinstagram', 'instagramcapo'], { cat: 'proprietario', owner: 1, desc: 'Il tuo Instagram nel menu e nella presentazione. Per toglierlo: off', uso: 'ceschino5_' }, m => { const x = String(m.arg[0] || '').replace(/^.*instagram\.com\//i, '').replace(/[/?].*$/, '').replace(/^@/, ''); if (!x) return m.rispondi(`📸 Adesso mostro *${bot.cfg.instagram || 'niente'}*.\nPer cambiarlo: *${P()}mioinstagram nome*`); if (!/^(off|[\w.]{1,30})$/i.test(x)) stop('Scrivi solo il nome, per esempio *ceschino5_*'); bot.cfg.instagram = /^off$/i.test(x) ? '' : x; bot.salvaCfg(); return m.rispondi(bot.cfg.instagram ? `📸 Fatto: instagram.com/${x}` : '📸 Tolto.') })
  bot.cmd(['sfide', 'chefaccio', 'cosafaccio'], { ...I, pausa: 3, desc: 'Tre cose da fare subito, scelte per te: scrivi il numero e parte' }, m => { aperti.delete(m.chat + m.chi); return bot.manifesto(m) })
  const cercaGruppo = (m, q) => { const g = gruppi(m); if (/^\d{1,2}$/.test(q)) return g[q - 1] ? q - 1 : -1; const net = x => pulisci(x).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(), k = g.findIndex(x => net(x.t) === q || x.l.some(c => c.cat === q)); if (k >= 0) return k; const s = q.length > 2 ? g.findIndex(x => net(x.t).split(' ').some(w => w.startsWith(q) || w.length > 4 && distanza(w, q) < 2)) : -1; return s }
  bot.ogniMessaggio(async m => {
    const w = aperti.get(m.chat + m.chi), y = m.testo.trim(); if (w?.testo && /^\d{1,2}$/.test(y) && !(m.gruppo && bot.partite.has(m.chat)) && Date.now() - w.t < 18e4) { if (y === '0') { await casa(m); return false } if (dettaglio(m, y - 1)) return false; return }
    const a = aperti.get(m.chat + m.chi), t = m.testo.trim(); if (!a || !/^(\d{1,3}|[abc])$/i.test(t) || m.gruppo && bot.partite.has(m.chat)) return
    if (Date.now() - a.t > 18e4) { aperti.delete(m.chat + m.chi); return }
    /* le lettere sono i consigli; dentro una pagina il numero fa partire il comando */
    const via = c => { if (!c) return false; if (c.owner || c.admin || ['admin', 'protezioni', 'proprietario', 'gruppo'].includes(c.cat)) { spiega(m, c); return false } aperti.delete(m.chat + m.chi); m.testo = P() + c.nome; bot.log('menu', m.testo); return true }
    if (/^[abc]$/i.test(t)) { const n = a.con?.['abc'.indexOf(t.toLowerCase())]; if (!n || a.n >= 0) return; if (via(bot.alias.get(n))) return; return false }
    if (/^[1-9]\d*$/.test(t) && a.n >= 0) { const z = viste(m)[a.n], r = z && elenco(z, a.tutto).find(r => r.i === +t); if (!r) return; if (via(bot.alias.get(r.n.slice(P().length)))) return; return false }
    if (t === '0') await home(m, a.tutto); else if (viste(m)[t - 1]) await apri(m, t - 1); else return
    return false
  }, true)
  const cerca = (m, t) => { const q = pulisci(t), v = viste(m); if (/^[1-9]$/.test(q)) return v[q - 1] ? q - 1 : -1; const i = v.findIndex(z => pulisci(z[1]) === q || z[4].some(k => k === q || pulisci(CATEGORIE[k]?.[1]) === q)); return i >= 0 ? i : v.findIndex(z => q.length > 2 && z[4].some(k => k.startsWith(q) || distanza(k, q) < 2)) }
  bot.cmd(['menu', 'comandi', 'help', 'start'], { ...I, pausa: 3, desc: 'Tutte le sezioni: scrivi il numero e vedi i comandi', uso: 'giochi' }, m => {
    const q = pulisci(m.resto); if (!q) return casa(m); bot.viaManifesto?.(m.chat); if (/^(tutto|tutti|completo|lista|comandi)$/.test(q)) return lista(m); if (/^vecchio\b/.test(q)) { const r = q.replace(/^vecchio\s*/, ''); if (!r) return home(m); if (/^tutt/.test(r)) return tutti(m); segna(m, -1, 0, false); const i = cerca(m, r); if (i >= 0) return apri(m, i) }
    const g = cercaGruppo(m, q); if (g >= 0) return dettaglio(m, g)
    const c = bot.alias.get(pulisci(m.arg[0])); if (c && (!c.owner || m.owner)) return spiega(m, c); stop(`Non esiste. Scrivi solo *${P()}menu*`)
  })
  const spiega = (m, c) => m.rispondi(`📖 *${P()}${c.nome}*\n\n${c.desc}\n${c.uso ? `\n✍️ Esempio: *${P()}${c.nome} ${c.uso}*` : ''}${c.alias.length ? `\n🔁 Vale anche: ${c.alias.map(a => P() + a).join(', ')}` : ''}${c.owner ? '\n👑 Solo proprietario' : c.admin ? '\n🛡️ Solo admin' : ''}${c.privato ? '\n🤫 Si usa in privato' : ''}`)
  bot.cmd(['aiuto', 'come'], { ...I, desc: 'Spiega un comando', uso: 'quiz' }, m => { const c = bot.alias.get(pulisci(m.arg[0] || '').replace(/^\W+/, '')); if (!c || c.owner && !m.owner) stop(`Esempio: *${P()}aiuto quiz*`); return spiega(m, c) })
  for (const [n, k] of [['menuadmin', 'admin'], ['menugruppo', 'gruppo'], ['menugiochi', 'giochi'], ['menuowner', 'proprietario']]) bot.cmd(n === 'menuadmin' ? [n, 'menuadm', 'admin'] : [n], { ...I, desc: `Scorciatoia per il menu ${k}` }, m => { const i = cercaGruppo(m, k), c = k === 'admin' || k === 'proprietario' ? k : null; if (i < 0 || c === 'admin' && !m.vip || c === 'proprietario' && !m.owner) stop('🔒 Non è per te.'); return dettaglio(m, i) })
  bot.cmd(['ping', 'stato', 'info', 'botinfo', 'speed'], { ...I, pausa: 5, desc: 'Se il bot è sveglio e come sta' }, async m => { const t = Date.now(); await m.reagisci('🏓'); return m.rispondi(`🏓 *${Date.now() - t} ms*\n⏱️ Acceso da ${durata(Date.now() - bot.avvio)}\n👥 Gruppi: ${bot.gruppi.size}\n💬 Messaggi letti: ${num(bot.conta.messaggi)}\n⚡ Comandi eseguiti: ${num(bot.conta.comandi)}\n🧠 IA: ${bot.ai?.attiva ? 'accesa' : 'spenta'}\n💾 Memoria: ${Math.round(process.memoryUsage().rss / 1048576)} MB`) })
  bot.cmd(['funzionitotali', 'functions'], { ...I, desc: 'Quanti comandi ha il bot' }, m => m.rispondi(`⚡ *${bot.comandi.size}* comandi, più ${bot.alias.size - bot.comandi.size} nomi alternativi.`))
  bot.cmd(['supporto', 'creatore'], { ...I, desc: 'Chi gestisce il bot' }, m => bot.presentaCapo(m.chat, { m }))
  bot.cmd(['ticket'], { ...I, pausa: 300, desc: 'Scrivi al proprietario', uso: 'non funziona il quiz' }, async m => { if (m.resto.length < 5) stop('Descrivi il problema.'); await bot.avvisaOwner(`🎫 *Ticket* da ${m.nome}${m.gruppo ? ' in ' + bot.gruppi.get(m.chat)?.subject : ''}\n\n${m.resto.slice(0, 800)}`); await m.rispondi('🎫 Inviato, grazie!') })
  bot.cmd(['id', 'gcid'], { ...I, desc: 'Codice interno del gruppo o di una persona' }, m => m.rispondi(m.persona(false) || m.chat))
}
