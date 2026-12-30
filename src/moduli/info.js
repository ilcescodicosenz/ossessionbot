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
const DURANTE = new Set('penitenza fine salta pausagioco riprendigioco piutempo chigioca rigioca votagioco programmagioco nientegiochi mossa arrendi combatti sopravvivi nomina scommetto accettocarte attacca carta stai mano'.split(' '))
const GESTO = /facce che si muovono|^(?:Piangi, con|Ti rotoli|Coriandoli|La tua faccia che trema|Ti metti a dormire|La mano in faccia|Scappi via)/, PERC = /^(?:Quanto sei |I 5 più )/, VOCE = /audio|vocale|voce/i
const nomi = t => new Set(t.split(' ')), GIOCO = new Set(['giochi', 'serate', 'unici'])
const QUIZ = nomi('quiz bandiera matematica anagramma numero impiccato parola indovinacanzone quizcalcio centopersone patente proverbio stima chilhadetto catena emojifilm nomicosecitta sfocato vocemisteriosa verifica intruso telefonosenzafili parolasegreta indovinapartite indovinello rebus capitali luogo eliminazione cassaforte derby indovinafilm calciatore chimica chisono leggimente')
const TAVOLO = nomi('tris forza4 uno navale dama othello scacchi memory 2048 blocchi labirinto mine briscola setteemezzo mercante altobasso seiprende congiura serpenti scopetta rubamazzo domino tombola scf')
const HORROR = nomi('villa avventura thriller nascondino spirito indagine disinnesco fuga infezione delitto ombra saga lupus lupo spia talpa tamburo rouletteban')
const GARE = nomi('rigore basket freccette bowling duello riflessi tastiera cronometro sequenza fuochi fune garapesca arena granpremio garage officina campionato autoscontri cascata squalo razzo pallate bomba palio ruotamatta staffetta minoranza ultimo trappola pacchi fazioni')
const EROI = nomi('mascotte esplora bestie evolvi squadrabestie sfidabestie regalabestia eroe fabbro sotterraneo sfidaeroi isola conquista boss pacchetto album regalacarta vendicarte duellocarte torneo trofei montepremi inedito asta tesoro scrigno figurina pacco slitta creatura palestre mercatocarte')
const RACCONTA = nomi('wrapped giornale capsula stickervocale storia notiziario nuvola temperatura tela dipingi telecronaca mosaico citta trailer proposito parallelo indole filmsettimana rivista incopertina palinsesto fotogiorno puntata frasi incornicia censimento borsa azioni fanta pronostico punto esito oroscopo')
const CASINO = nomi('slot testacroce dadi roulette cavalli gratta blackjack poker calcioscommesse casino forziere ruota')
const ROMPI = nomi('sudoku quindici allaga provette spegniluci numeroamemoria vistaonuova cercaparole serpente'), CAMPAGNA = nomi('cucina dispensa faispesa ricettario fattoria orto raccogli annaffia')
const gioco = f => c => GIOCO.has(c.cat) && !DURANTE.has(c.nome) && f(c.nome), presi = [ROMPI, QUIZ, TAVOLO, HORROR, GARE, EROI, RACCONTA]
/* [simbolo, titolo, quali comandi, chi lo vede, comando che la apre, due parole nel menu, altri modi di chiamarla] */
export const GRUPPI = [
  ['🧩', 'QUIZ E PAROLE', gioco(n => QUIZ.has(n)), '', 'menuquiz', 'domande e parole', 'indovina domande'],
  ['🃏', 'CARTE E TAVOLO', gioco(n => TAVOLO.has(n)), '', 'menucarte', 'carte, scacchi', 'tavolo scacchi dama'],
  ['👻', 'HORROR E MISTERI', gioco(n => HORROR.has(n)), '', 'menuhorror', 'paura e delitti', 'misteri paura thriller avventure'],
  ['🏁', 'GARE E SFIDE', gioco(n => GARE.has(n)), '', 'menugare', 'corse e riflessi', 'corse sport'],
  ['⚔️', 'EROI, BESTIE E CARTE DA COLLEZIONE', gioco(n => EROI.has(n)), '', 'menueroi', 'bestie, boss', 'bestie collezione boss'],
  ['🎉', 'IN COMPAGNIA E SERATE', gioco(n => !presi.some(x => x.has(n))), '', 'menuserate', 'giochi insieme', 'compagnia party serata'],
  ['🧮', 'ROMPICAPI', gioco(n => ROMPI.has(n)), '', 'menurompicapo', 'sudoku e simili', 'rompicapi sudoku logica'],
  ['🕹️', 'TELECOMANDO DEI GIOCHI', c => DURANTE.has(c.nome) && !c.admin, '', 'menupartita', 'pausa, salta', 'telecomando pausa'],
  ['😂', 'SCHERZI E FRASI', c => c.cat === 'divertimento' && !GESTO.test(c.desc) && !PERC.test(c.desc), '', 'menuscherzi', 'insulti e risate', 'divertimento frasi'],
  ['🎬', 'LE VOSTRE FACCE SI MUOVONO', c => c.cat === 'divertimento' && GESTO.test(c.desc), '', 'menufacce', 'video con le facce', 'gesti'],
  ['📊', 'QUANTO SEI… E TOP 5', c => c.cat === 'divertimento' && PERC.test(c.desc), '', 'menuquanto', 'quanto sei…', 'percentuali'],
  ['📰', 'IL GRUPPO RACCONTATO', gioco(n => RACCONTA.has(n)), '', 'menustorie', 'giornale, film', 'racconti giornale ricordi'],
  ['💍', 'COPPIE E CLAN', c => c.cat === 'relazioni', '', 'menucoppie', 'nozze e clan', 'amore relazioni'],
  ['🤝', 'CONOSCERSI E USCIRE', c => c.cat === 'community', '', 'menuuscite', 'amici e uscite', 'conoscersi amici'],
  ['💎', 'GEMME E LAVORO', c => c.cat === 'soldi' && !DURANTE.has(c.nome) && !CASINO.has(c.nome) && !CAMPAGNA.has(c.nome), '', 'menusoldi', 'lavoro e banca', 'gemme banca lavoro'],
  ['🚜', 'CUCINA, ORTO E FATTORIA', c => CAMPAGNA.has(c.nome), '', 'menufattoria', 'cucina e animali', 'cucina orto animali ricette'],
  ['🎰', 'CASINÒ', c => CASINO.has(c.nome) && c.cat === 'soldi', '', 'menucasino', 'slot e poker', 'casino scommesse'],
  ['🏆', 'CLASSIFICHE', c => c.cat === 'classifiche', '', 'menuclassifiche', 'chi è primo', 'podio'],
  ['🧠', 'INTELLIGENZA ARTIFICIALE', c => c.cat === 'ia', '', 'menuai', 'chiedi a me', 'ia'],
  ['✨', 'STICKER', c => c.cat === 'sticker', '', 'menusticker', 'crea sticker', 'adesivi'],
  ['🖼️', 'EFFETTI FOTO E SCRITTE', c => c.cat === 'effetti' && !VOCE.test(c.desc), '', 'menufoto', 'effetti foto', 'effetti immagini'],
  ['🎙️', 'EFFETTI VOCE', c => c.cat === 'effetti' && VOCE.test(c.desc), '', 'menuvoce', 'cambia i vocali', 'audio vocali'],
  ['🎵', 'MUSICA', c => c.cat === 'musica', '', 'menumusica', 'canzoni', 'canzoni'],
  ['🧰', 'UTILITÀ', c => c.cat === 'utilita', '', 'menuutili', 'meteo, partite', 'utilita strumenti'],
  ['👥', 'GRUPPO', c => c.cat === 'gruppo', '', 'menugruppo', 'regole, link', 'regole'],
  ['🛡️', 'ADMIN', c => c.cat === 'admin', 'vip', 'menuadmin', 'gestire', 'menuadm admin'],
  ['🔐', 'PROTEZIONI', c => c.cat === 'protezioni', 'vip', 'menuprotezioni', 'antilink e altro', 'antilink sicurezza'],
  ['👑', 'SOLO TUOI', c => c.cat === 'proprietario', 'owner', 'menuowner', 'solo tuoi', 'proprietario'],
]
/* le famiglie: nome, simbolo, quante parti, parola che la apre */
export const FAMIGLIE = [['GIOCARE', '🎮', 8, 'giocare'], ['RIDERE', '😂', 4, 'ridere'], ['PERSONE E GEMME', '💎', 6, 'persone'], ['CREARE E CHIEDERE', '🎨', 6, 'creare'], ['GRUPPO', '👥', 4, 'gestione']]
/* le parti lunghe divise in blocchetti */
const DENTRO = {
  menuserate: [['Conoscersi', nomi('giro nonhomai quantomiconosci intervistadoppia chidivoi accoppiata trovate albuio lasciabuio segnalabuio bluff preferisci interrogatorio cincin stasera arrostiscimi')], ['Obbligo o verità', nomi('bottiglia obbligo verita piccante')], ['Si vota e si crea', nomi('tierlist processo cacciafoto completa rap re pentolone sequestro bingochat')], ['Fortuna e altro', null]],
  menusoldi: [['Premi da prendere', nomi('paghetta oraria settimanale mensile annuale regalounico premio missioni obiettivi')], ['Guadagnare', nomi('lavoro miniera pesca elemosina impresa incassa assumi licenzia')], ['Banca', nomi('portafoglio banca deposita preleva autodeposito estratto iban vincolo salvadanaio miglioraconto fondo prestito ripaga')], ['Tra di voi', nomi('bonifico regala busta presta salda debiti condona sollecita cercoprestito affidabilita')], ['Rubare', nomi('crimine ruba scassina colpo arresta cauzione antifurto taglia cattura')], ['Comprare', null]],
  menuutili: [['Tempo e date', nomi('meteo orario oranelmondo calendario festivita giornonascita faselunare tramonto timer pomodoro turni')], ['Conti', nomi('calcola tabelline converti cambio sconto romano calorie quotazioni')], ['Cercare', nomi('wiki significato paese libro infofilm telefilm notizie terremoti mappe')], ['Sport e giochi', nomi('partite classificacalcio f1 giochigratis')], ['Link, foto e codici', nomi('accorcia espandi controllalink screenshot qr leggiqr codiceabarre pdf pic password')], ['Scrivere', nomi('stile simboli spoiler morse braille binario codifica cifra decifra leet voce contaparole')], ['Altro', null]],
  menufoto: [['Con la tua scritta', nomi('saggio post timbro effetto quaderno titolofoto')], ['Video', nomi('boomerang comprimi mutovideo videotondo togif')], ['Scherzi con la foto', nomi('allargata arcobaleno bocciato promosso brucia carcere cartellone cellulare cuoricini eliminato ricercato tesserainnamorato tifoso vetrorotto')], ['Effetti', null]],
  menuadmin: [['Persone', nomi('kick ban unban aggiungi promuovi retrocedi tempadmin warn unwarn listawarn muta smuta listamuti inattivi nonadmin mod nuovoruolo togliruolo autoruolo ruolireazione candidature')], ['Messaggi e tag', nomi('tagall hidetag elimina clear fissa defissa programma impara cronologia giveaway autoreazioni stickercomando statogruppo')], ['Il gruppo', nomi('aperto chiuso notte slowmode nuovolink nomegruppo fotogruppo setregole setbenvenuto setaddio provabenvenuto provaaddio richieste effimeri bloccainfo cittagruppo configura regoleadmin sempreaperto spengo riapro')], ['Bot e giochi', null]],
  menuowner: [['Far parlare il bot', nomi('chiamagruppo scherzi scherzo chitagga autoadmin scrivi regia invisibile soprannome annuncio ognigiorno community')], ['Giochi e gemme', nomi('infinito vinco dritte trucchi dimmitutto addmoney credito')], ['Accendere e aggiornare', nomi('aggiorna autoaggiorna tornaindietro riavvia spegni accendi tienisveglio backup trasloco collauda diagnosi errori connessione')], ['Sapere tutto', nomi('gruppi iagruppi miogruppo sponsor sponsortutti ospitatutti ospitachiedi diario controllogruppo chicomanda avvisigruppi ispeziona comandiusati segnalazioni richiestebot avvisami storie movimenti')], ['Altro', null]],
}
export const SCORCIATOIE = new Set([...GRUPPI.map(g => g[4]), 'menugiochi', 'funzionitotali']), SEGRETI = new Set(['trucchi', 'vinco', 'dritte', 'chiaveia'])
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
  const quanti = () => `${bot.comandi.size} comandi`
  /* ogni famiglia con le sue parti che questa persona può vedere */
  const famiglie = g => { let k = 0; return FAMIGLIE.map(([t, e, n, apre]) => { const di = GRUPPI.slice(k, k += n).map(z => z[4]); return { t, e, apre, l: g.map((x, i) => ({ ...x, i })).filter(x => di.includes(x.cmd)) } }).filter(f => f.l.length) }
  /* ---------- il menu vero: un messaggio solo, con dentro tutto ---------- */
  const gruppi = m => GRUPPI.filter(g => !g[3] || m[g[3]]).map(g => ({ e: g[0], t: g[1], cmd: g[4], breve: g[5], altri: g[6], l: [...bot.comandi.values()].filter(c => g[2](c) && !SCORCIATOIE.has(c.nome) && !(m.gruppo && SEGRETI.has(c.nome)) && !bot.spentoOra(c) && !(m.gruppo && m.c.bloccati?.includes(c.nome) && !m.vip)).sort((a, b) => a.nome.localeCompare(b.nome, 'it')) })).filter(g => g.l.length)
  const lista = async m => {
    const g = gruppi(m), n = g.reduce((a, x) => a + x.l.length, 0), nuovi = [...recenti()].filter(c => !c.owner && !c.admin && !bot.spentoOra(c)).slice(0, 6); aperti.set(m.chat + m.chi, { t: Date.now(), n: -1, testo: true })
    /* il titolo in neretto, sotto i comandi in un riquadro grigio: prima quelli che piacciono di più */
    const t = `👁️ *TUTTI I COMANDI* · ${n}\n\nVuoi sapere cosa fanno?\nScrivi *il numero* della parte.\n${nuovi.length ? `\n🆕 *Appena arrivati*\n> ${nuovi.map(c => P() + c.nome).join('  ')}\n` : ''}${famiglie(g).map(f => `▬▬  *${f.t}*  ▬▬\n\n${f.l.map(x => `*${x.i + 1}*  ${x.e}  *${P()}${x.cmd}* · ${x.l.length}\n> ${[...x.l].sort((a, b) => peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'it')).map(c => P() + c.nome).join('  ')}`).join('\n\n')}`).join('\n\n')}\n\n🔎 Ne cerchi uno? *${P()}cerca foto*`
    bot.menuVisto = t; return m.rispondi(t)
  }
  bot.menuTesto = lista
  /* una parte spiegata: ogni comando con cosa fa */
  const dettaglio = (m, i) => {
    const g = gruppi(m)[i]; if (!g) return null; aperti.set(m.chat + m.chi, { t: Date.now(), n: -1, testo: true }); const l = [...g.l].sort((a, b) => peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'it')), riga = c => `▸ *${P()}${c.nome}*  ${taglia(c.desc.replace(/, con le vostre facce che si muovono$/, ''), 110)}`
    const visti = new Set(), pezzi = DENTRO[g.cmd]?.map(([t, s]) => { const p = l.filter(c => !visti.has(c) && (!s || s.has(c.nome))); p.forEach(c => visti.add(c)); return p.length ? `*${t}*\n${p.map(riga).join('\n')}` : '' }).filter(Boolean).join('\n\n')
    const t = `${g.e} *${g.t}*\n${l.length} comandi · *0* per tornare\n\n${pezzi || l.map(riga).join('\n')}\n\n💡 Come si usa uno: *${P()}aiuto ${l[0].nome}*`; bot.menuVisto = t; return m.rispondi(t)
  }
  /* una famiglia: i suoi comandi piccoli, ognuno apre i suoi */
  const famiglia = async (m, q) => {
    const f = famiglie(gruppi(m)).find(f => f.apre === q); if (!f) return null; aperti.set(m.chat + m.chi, { t: Date.now(), n: -1, testo: true })
    const t = `${f.e} *${f.t}*\nScrivine uno e vedi tutti i suoi comandi.\n\n${f.l.map(x => `${x.e} *${P()}${x.cmd}*\n     ${x.breve} · ${x.l.length} comandi`).join('\n')}\n\n*0* per tornare`; bot.menuVisto = t
    const l = f.l.map(x => ({ fa: x.cmd, t: `${x.e} ${x.cmd === 'menuai' ? 'IA' : x.cmd === 'menucasino' ? 'Casinò' : x.cmd.slice(4).replace(/^./, c => c.toUpperCase())}` }))
    /* il testo dentro ai tasti solo quando si sa che si vedono: qualcuno ne ha già toccato uno */
    if (bot.db.leggi('sistema', 'tasti')?.visti && await bot.tasti(m.chat, t, l, m)) return true
    await m.rispondi(t); if (!bot.db.leggi('sistema', 'tasti')?.visti) await bot.tasti(m.chat, '👇 *Oppure tocca*', l, m); return true
  }
  /* ---------- la casa del menu: l'occhio che gira e sotto le parti numerate. Righe corte: su nessun telefono una parola va a capo a metà ---------- */
  const casa = async m => {
    const g = gruppi(m), L = bot.livello(m.u.xp), ig = bot.cfg.instagram, adesso = vivo(m).trim().split('\n')[1], giorno = bot.delGiorno?.(); bot.viaManifesto?.(m.chat); aperti.delete(m.chat + m.chi); const fam = famiglie(g)
    const f = bot.carta?.testata ? await bot.carta.testata(bot.cfg.nome, quanti()).catch(e => { bot.log('errore', 'menu: ' + e.message); return null }) : null, corpo = fam.map(f => `*${f.t}*\n${f.l.map(x => `${x.e} *${P()}${x.cmd}*${x.cmd.length + x.breve.length < 26 ? ` ${x.breve}` : ''}`).join('\n')}`).join('\n\n')
    /* lo schermo di telefono coi dati di chi scrive; se non riesce c'è l'occhio di sempre */
    const tel = f?.ferma && bot.cfg.stileMenu !== 'occhio' && bot.carta.telefono ? await bot.carta.telefono({ bot: bot.cfg.nome, testata: f.ferma, nome: m.nome, livello: L.n, gemme: bot.infinito?.(m.chi) ? '∞' : num(m.u.soldi + m.u.banca), comandi: quanti(), ora: bot.oraLocale().ora }).catch(e => { bot.log('errore', 'menu telefono: ' + e.message); return null }) : null
    const t = `${f ? '' : `👁️ *${bot.cfg.nome.toUpperCase()}*\n\n`}Ciao *${taglia(m.nome, 18)}* 👋\nLivello *${L.n}* · *${num(m.u.soldi + m.u.banca)}* 💎\n\n👇 *Scrivi uno di questi:*\nsi aprono tutti i suoi comandi\n\n${corpo}\n${giorno ? `\n🎯 Oggi *+300* 💎 con *${P()}${giorno.nome}*` : ''}${adesso ? `\n${adesso}` : ''}\n🔥 Che faccio? *${P()}sfide*\n📜 Tutti: *${P()}menu tutto*\n\n👑 *${bot.cfg.creatore}*${ig ? `\ninstagram.com/${ig}` : ''}${bot.cfg.tiktok ? `\ntiktok.com/@${bot.cfg.tiktok}` : ''}`
    bot.menuVisto = t; await m.rispondi(tel ? { image: tel, caption: t, riserva: t } : f?.video ? { video: f.video, gifPlayback: true, mimetype: 'video/mp4', caption: t, riserva: t } : f ? { image: f.ferma, caption: t, riserva: t } : t)
    /* i tasti arrivano sotto, in più: se un telefono non li mostra, il menu scritto c'è già */
    await bot.tasti?.(m.chat, '👇 *Oppure tocca*', [...fam.map(f => ({ fa: 'menu ' + f.apre, t: `${f.e} ${f.t[0] + f.t.slice(1).toLowerCase()}` })), { fa: 'sfide', t: '🎲 Scegli tu' }, { fa: 'creatore', t: '👑 Owner' }], m); return true
  }
  /* appena collegato prepara la testata, così il primo menu la trova pronta */
  bot.su('collegato', () => { if (bot.lib.reale) setTimeout(() => { bot.carta?.testata?.(bot.cfg.nome, quanti()).then(f => bot.carta.telefono?.({ bot: bot.cfg.nome, testata: f.ferma, nome: 'x', livello: 1, gemme: '0', comandi: '', ora: '' })).catch(() => { }) }, 20000).unref?.() })
  bot.cmd(['stilemenu', 'temamenu'], { cat: 'proprietario', owner: 1, desc: 'Come si vede il menu: lo schermo di un telefono o l’occhio che gira', uso: 'telefono' }, m => { const a = pulisci(m.arg[0] || ''); if (['telefono', 'iphone', 'occhio'].includes(a)) { bot.cfg.stileMenu = a === 'occhio' ? 'occhio' : 'telefono'; bot.salvaCfg() } const o = bot.cfg.stileMenu === 'occhio'; return m.rispondi(`📱 Il menu adesso è *${o ? 'l’occhio che gira' : 'lo schermo del telefono'}*.\nPer cambiarlo: *${P()}stilemenu ${o ? 'telefono' : 'occhio'}*`) })
  bot.cmd(['miotiktok', 'tiktokcapo'], { cat: 'proprietario', owner: 1, desc: 'Il tuo TikTok nel menu e nella presentazione. Per toglierlo: off', uso: 'ceschino5_' }, m => { const x = String(m.arg[0] || '').replace(/^.*tiktok\.com\//i, '').replace(/[/?].*$/, '').replace(/^@/, ''); if (!x) return m.rispondi(`🎵 Adesso mostro *${bot.cfg.tiktok || 'niente'}*.\nPer cambiarlo: *${P()}miotiktok nome*`); if (!/^(off|[\w.]{2,30})$/i.test(x)) stop('Scrivi solo il nome del profilo, senza spazi.'); bot.cfg.tiktok = /^off$/i.test(x) ? '' : x; bot.salvaCfg(); return m.rispondi(bot.cfg.tiktok ? `🎵 Fatto: tiktok.com/@${x}` : '🎵 Tolto.') })
  bot.cmd(['mioinstagram', 'instagramcapo'], { cat: 'proprietario', owner: 1, desc: 'Il tuo Instagram nel menu e nella presentazione. Per toglierlo: off', uso: 'ceschino5_' }, m => { const x = String(m.arg[0] || '').replace(/^.*instagram\.com\//i, '').replace(/[/?].*$/, '').replace(/^@/, ''); if (!x) return m.rispondi(`📸 Adesso mostro *${bot.cfg.instagram || 'niente'}*.\nPer cambiarlo: *${P()}mioinstagram nome*`); if (!/^(off|[\w.]{1,30})$/i.test(x)) stop('Scrivi solo il nome, per esempio *ceschino5_*'); bot.cfg.instagram = /^off$/i.test(x) ? '' : x; bot.salvaCfg(); return m.rispondi(bot.cfg.instagram ? `📸 Fatto: instagram.com/${x}` : '📸 Tolto.') })
  bot.cmd(['sfide', 'chefaccio', 'cosafaccio'], { ...I, pausa: 3, desc: 'Tre cose da fare subito, scelte per te: scrivi il numero e parte' }, m => { aperti.delete(m.chat + m.chi); return bot.manifesto(m) })
  const cercaGruppo = (m, q) => { const g = gruppi(m); if (/^\d{1,2}$/.test(q)) return g[q - 1] ? q - 1 : -1; const net = x => pulisci(x).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(), s = net(q).replace(/^(?:dei|degli|delle|del|della|di|su|gli|i|le|la|il) /, ''), w = g.map(x => [x.cmd.slice(4), ...net(x.altri).split(' '), ...net(x.t).split(' ').filter(y => y.length > 3)]), k = g.findIndex((x, i) => x.cmd === s || w[i][0] === s || net(x.t) === s); if (k >= 0) return k; const e = w.findIndex(l => l.includes(s)); if (e >= 0) return e; const c = g.findIndex(x => x.l.some(c => c.cat === s)); if (c >= 0) return c; return s.length > 2 ? w.findIndex(l => l.some(y => y.startsWith(s) || y.length > 4 && distanza(y, s) < 2)) : -1 }
  const cercaFamiglia = q => ({ giocare: 'giocare', giochi: 'giocare', gioco: 'giocare', ridere: 'ridere', persone: 'persone', creare: 'creare', gestione: 'gestione' })[q]
  bot.ogniMessaggio(m => { if (m.cont && bot.toccato(m.cont) && !TA().visti) { TA().visti = Date.now(); bot.db.tocca('sistema', 'tasti') } }, true)
  bot.ogniMessaggio(async m => { /* «menuhorror» vale anche senza punto */
    const t = m.testo.trim().toLowerCase(); if (!/^menu[a-z]{2,14}$/.test(t) || m.gruppo && m.c.on.modoadmin && !m.vip) return; const i = gruppi(m).findIndex(g => g.cmd === t); if (i < 0) return; await dettaglio(m, i); return false
  }, true)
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
  bot.cmd(['menu', 'comandi', 'help', 'start'], { ...I, pausa: 3, desc: 'Il menu: ogni comando piccolo apre tutti i suoi', uso: 'horror' }, m => {
    const q = pulisci(m.resto); if (!q) return casa(m); bot.viaManifesto?.(m.chat); if (/^(tutto|tutti|completo|lista|comandi)$/.test(q)) return lista(m); if (/^vecchio\b/.test(q)) { const r = q.replace(/^vecchio\s*/, ''); if (!r) return home(m); if (/^tutt/.test(r)) return tutti(m); segna(m, -1, 0, false); const i = cerca(m, r); if (i >= 0) return apri(m, i) }
    const fa = cercaFamiglia(q); if (fa) return famiglia(m, fa); const g = cercaGruppo(m, q); if (g >= 0) return dettaglio(m, g)
    const c = bot.alias.get(pulisci(m.arg[0])); if (c && (!c.owner || m.owner)) return spiega(m, c); stop(`Non esiste. Scrivi solo *${P()}menu*`)
  })
  const spiega = (m, c) => m.rispondi(`📖 *${P()}${c.nome}*\n\n${c.desc}\n${c.uso ? `\n✍️ Esempio: *${P()}${c.nome} ${c.uso}*` : ''}${c.alias.length ? `\n🔁 Vale anche: ${c.alias.map(a => P() + a).join(', ')}` : ''}${c.owner ? '\n👑 Solo proprietario' : c.admin ? '\n🛡️ Solo admin' : ''}${c.privato ? '\n🤫 Si usa in privato' : ''}`)
  bot.cmd(['aiuto', 'come'], { ...I, desc: 'Spiega un comando', uso: 'quiz' }, m => { const c = bot.alias.get(pulisci(m.arg[0] || '').replace(/^\W+/, '')); if (!c || c.owner && !m.owner) stop(`Esempio: *${P()}aiuto quiz*`); return spiega(m, c) })
  for (const g of GRUPPI) bot.cmd(g[4] === 'menuadmin' ? [g[4], 'menuadm', 'admin'] : g[4] === 'menuai' ? [g[4], 'menuia'] : g[4] === 'menufattoria' ? [g[4], 'menucucina'] : g[4] === 'menurompicapo' ? [g[4], 'menurompicapi'] : [g[4]], { ...I, desc: `Tutti i comandi: ${g[1].toLowerCase()}` }, m => { const i = gruppi(m).findIndex(x => x.cmd === g[4]); if (g[3] && !m[g[3]]) stop('🔒 Non è per te.'); if (i < 0) stop('Qui questa parte è spenta.'); return dettaglio(m, i) })
  bot.cmd(['menugiochi'], { ...I, desc: 'I giochi divisi per tipo' }, m => famiglia(m, 'giocare'))
  /* ---------- i tasti da toccare ---------- */
  const TA = () => bot.db.doc('sistema', 'tasti', {}); let fermi = 0
  /** manda un messaggio coi tasti; dice false se non è partito, così chi chiama manda il testo */
  bot.tasti = async (chat, testo, l, m) => { if (TA().off || fermi > Date.now() || bot.bacheca(chat)) return false; try { const r = await bot.manda(chat, { replyButtons: { body: testo, buttons: l.slice(0, 10).map(x => ({ id: 'oss:' + x.fa, text: x.t })) } }, m ? { rispondi: m.raw } : {}); return !!r } catch (e) { fermi = Date.now() + 6e5; bot.log('errore', 'tasti: ' + e.message); return false } }
  bot.cmd(['tasti', 'pulsanti'], { cat: 'proprietario', owner: 1, desc: 'I tasti da toccare sotto al menu', uso: 'off' }, async m => {
    const a = pulisci(m.arg[0]); if (a && !['on', 'off'].includes(a)) stop(`*${P()}tasti on* oppure *off*`); if (a) { TA().off = a === 'off'; bot.db.tocca('sistema', 'tasti'); fermi = 0 }
    if (TA().off) return m.rispondi(`⌨️ *Tasti spenti.* Resta il menu scritto.\nPer riaccenderli: *${P()}tasti on*`); await m.rispondi(`⌨️ *Tasti accesi.* Qui sotto devi vederne due.\nSe non li vedi, il tuo WhatsApp non li mostra: *${P()}tasti off*`); if (!await bot.tasti(m.chat, '👇 *Prova a toccare*', [{ fa: 'menu', t: '📜 Menu' }, { fa: 'ping', t: '🏓 Funziona?' }], m)) return m.rispondi('⚠️ WhatsApp non li ha fatti partire. Il menu scritto funziona lo stesso.')
  })
  bot.cmd(['ping', 'stato', 'info', 'botinfo', 'speed'], { ...I, pausa: 5, desc: 'Se il bot è sveglio e come sta' }, async m => { const t = Date.now(); await m.reagisci('🏓'); return m.rispondi(`🏓 *${Date.now() - t} ms*\n⏱️ Acceso da ${durata(Date.now() - bot.avvio)}\n👥 Gruppi: ${bot.gruppi.size}\n💬 Messaggi letti: ${num(bot.conta.messaggi)}\n⚡ Comandi eseguiti: ${num(bot.conta.comandi)}\n🧠 IA: ${bot.ai?.attiva ? 'accesa' : 'spenta'}\n💾 Memoria: ${Math.round(process.memoryUsage().rss / 1048576)} MB`) })
  bot.cmd(['funzionitotali', 'functions'], { ...I, desc: 'Quanti comandi ha il bot' }, m => m.rispondi(`⚡ *${bot.comandi.size}* comandi, più ${bot.alias.size - bot.comandi.size} nomi alternativi.`))
  bot.cmd(['supporto', 'creatore', 'presentazione', 'chitihafatto'], { ...I, desc: 'Il bot dice chi l’ha fatto, con Instagram e TikTok' }, m => bot.presentaCapo(m.chat, { m }))
  bot.cmd(['ticket'], { ...I, pausa: 300, desc: 'Scrivi al proprietario', uso: 'non funziona il quiz' }, async m => { if (m.resto.length < 5) stop('Descrivi il problema.'); await bot.avvisaOwner(`🎫 *Ticket* da ${m.nome}${m.gruppo ? ' in ' + bot.gruppi.get(m.chat)?.subject : ''}\n\n${m.resto.slice(0, 800)}`); await m.rispondi('🎫 Inviato, grazie!') })
  bot.cmd(['id', 'gcid'], { ...I, desc: 'Codice interno del gruppo o di una persona' }, m => m.rispondi(m.persona(false) || m.chat))
}
