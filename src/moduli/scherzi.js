// Scherzi «da film»: dossier, attacco hacker, telegiornale, pagella e multa. Dati tutti inventati e assurdi, scritto chiaro che è uno scherzo.
import { createHash } from 'node:crypto'
import { tag, tra, caso, scegli, num, pulisci, taglia, attendi } from '../util.js'
import { stop } from '../core.js'
import { BRUTTE } from '../giudizio.js'
import { FERITE } from './chiepiu.js'
/* accuse che sembrano vere, malattie, sesso, dati personali: qui non si scherza */
export const GRAVI = /\b(spacci\w*|droga|cocain\w*|rubat\w*|rubar\w*|furt[oi]|rapin\w*|truff\w*|violent\w*|violenz\w*|molest\w*|omicid\w*|assassin\w*|uccis\w*|ammazz\w*|mafi\w*|pestat\w*|picchia\w*|prostitut\w*|escort|incint\w*|abort\w*|sesso|sessual\w*|sieropositiv\w*|aids|hiv|coma|ricoverat\w*|tradit\w*|tradisc\w*|tradiment\w*|cornut\w*|nud[aeio]|porn\w*|terrorist\w*|bomb[ae]|licenziat\w*)\b/
export const DATI = /https?:|www\.|\b\d[\d .-]{6,}\d\b|\b(?:via|corso|piazza|viale) [a-z]+.{0,20}\b\d+/i
const PASSI_DOX = ['📡 Mi collego al satellite…', '🛰️ Il satellite ha chiesto il green pass…', '🔎 Interrogo la vicina del terzo piano…', '🗂️ Apro il cassetto dei segreti…', '🧓 Verifico tutto con una nonna…', '📼 Riavvolgo la videocassetta…']
const DOVE = ['Sotto il divano', 'Rende, davanti al kebabbaro', 'In fila alle Poste dal 2019', 'Nel parcheggio, cerca la macchina', 'A dieci metri dal frigo', 'In bagno con il telefono', 'Tra il letto e la buona volontà', 'Alla rotonda, terzo giro', 'In Sila, ma per sbaglio', 'Dietro di te. No, scherzo']
const IP = ['127.0.0.1 (casa sua)', '192.168.0.69', '999.999.9.9 (fuori scala)', '10 e lode', '404.non.pervenuto', '1.2.3.stella']
const PWD = ['forzajuve2012', 'nonna1234', 'password, ma con la P grande', 'chiedialvicino', 'cambiatadomani', 'pastaeforno88', 'lastessadisempre', 'nonmelaricordo1']
const REATO = ['Ha visualizzato senza rispondere {n} volte', 'Ha detto «sto arrivando» dal letto {n} volte', 'Possesso di {n} vocali mai ascoltati', 'Ha messo «ahah» restando serissimo in viso {n} volte', 'Ha finito il caffè e lasciato la moka vuota', 'Ha promesso {n} uscite e ne ha fatte 2', 'Spaccio di buongiorno con i glitter', 'Occupazione abusiva del posto davanti', 'Ha detto «offro io» e poi è andato in bagno']
const TESTI = ['Un cugino che preferisce restare anonimo', 'Il cane, che ha collaborato subito', 'Tre persone, tutte confuse', 'Il barista, con le lacrime agli occhi', 'Nessuno. Sospetto', 'La nonna, che nega tutto']
const ULTIMO = ['Ha guardato il frigo aperto per 4 minuti', 'Ha cercato il telefono usando il telefono', 'Ha riso da solo a un video di gatti', 'Ha scritto un messaggio, poi l’ha cancellato', 'Ha detto «ora mi alzo»', 'Ha controllato chi è online']
const FILE = ['chat_imbarazzanti.zip', 'foto_venute_male_2014.rar', 'vocali_mai_ascoltati.mp3', 'cronologia_ricette_mai_fatte.txt', 'screenshot_inutili(8412).zip', 'canzoni_cantate_in_doccia.wav', 'scuse_per_non_uscire_v7_finale.docx', 'selfie_con_occhi_chiusi.jpg', 'note_scritte_alle_3.txt', 'liste_della_spesa_segrete.pdf']
const FINE_HACK = ['Accesso negato: telefono al 2% di batteria.', 'Accesso riuscito. Trovati solo 4.312 screenshot e una foto del soffitto.', 'Operazione annullata: ha risposto la mamma.', 'Dentro! Ma c’è troppo disordine, esco.', 'Virus rilevato: era lui a hackerare me.', 'Memoria piena. Non c’è posto nemmeno per l’hacker.', 'Password corretta al primo colpo: era «password».', 'Connessione persa: ha il Wi-Fi del vicino.', 'Rubato un solo segreto: mette l’ananas sulla pizza.', 'Il firewall era una nonna con la ciabatta. Mi arrendo.']
const NOTIZIE = ['Sorpresa: ha risposto a un messaggio in meno di un’ora', 'Arriva puntuale, il gruppo chiede il controllo antidoping', 'Manda un vocale da sette minuti: evacuata la chat', 'Dice «scendo tra cinque minuti»: ricerche in corso da ieri', 'Trova parcheggio al primo colpo, i residenti chiedono un monumento', 'Ordina un’insalata, amici sotto shock', 'Avvistamento in palestra: gli esperti parlano di errore', 'Offre il caffè a tutti, il bar chiama i giornali', 'Annuncia la dieta, poi trova la pasta al forno', 'Legge tutto il gruppo e non commenta: è mistero']
const INVIATI = ['Dal nostro inviato, nascosto dietro una pianta', 'Servizio di uno che passava di lì', 'Fonte: il cugino di un amico', 'I testimoni: «Non ci credo nemmeno io»', 'Gli esperti: «Non eravamo pronti»', 'La Protezione Civile invita a restare calmi']
const MATERIE = ['Puntualità', 'Rispondere ai messaggi', 'Vocali sotto il minuto', 'Uso degli sticker', 'Presenza alle uscite', 'Offrire da bere', 'Scienza del divano', 'Battute a tavola', 'Karaoke', 'Trovare parcheggio', 'Leggere tutta la chat', 'Resistere al dolce', 'Alzarsi al primo suono', 'Scuse creative', 'Cucina senza vittime']
const GIUDIZI = [['Potrebbe fare di più, ma ha appena iniziato una serie.', 'Il consiglio di classe si è riunito, poi è andato a mangiare.', 'Si consiglia di ripetere l’anno, magari un altro.', 'Le capacità ci sono. Stiamo cercando dove.'], ['Rendimento discreto, scuse eccellenti.', 'Va bene così, non roviniamo niente.', 'Promosso il talento, rimandato tutto il resto.', 'Sufficienza piena, frigo pure.'], ['Un esempio per il gruppo. Il gruppo non ha capito.', 'Talento raro: qualcuno controlli.', 'Voti sospetti, aperta un’indagine sui bidelli.']]
const MOTIVI = ['Eccesso di sticker brutti in centro abitato', 'Spiegazioni non richieste alle 3 di notte', 'Vocale oltre il limite di velocità e di pazienza', 'Sosta vietata in chat: legge tutto e non scrive', 'Uso improprio della parola «arrivo»', 'Buongiorno senza caffè allegato', 'Mancata precedenza a chi stava scrivendo', 'Ha detto «poi ti spiego» e non ha spiegato', 'Guida contromano nella conversazione', 'Abbandono di discorso su suolo pubblico', 'Emergenza inesistente segnalata con dodici punti esclamativi']
const LUOGHI = ['Tra il terzo messaggio e il divano', 'All’incrocio fra una battuta e un silenzio', 'In zona a traffico di vocali limitato', 'Davanti al frigo, lato yogurt', 'Alla rotonda dei discorsi inutili']
const RICORSI = [[0, '⚖️ *Ricorso accolto.* Il giudice ha riso e ha strappato la multa.'], [0, '⚖️ *Ricorso accolto.* L’agente si era addormentato sul verbale.'], [.5, '⚖️ *Accolto a metà.* Il giudice ti crede, ma solo a giorni alterni.'], [1, '⚖️ *Respinto.* La scusa «ero in galleria» non vale a piedi.'], [1.5, '⚖️ *Respinto con aumento.* Hai disturbato il giudice durante la pennichella.']]
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', C = { cat: 'divertimento', gruppo: 1, pausa: 20 }, corre = new Set(), tg = new Map()
  const seme = (...x) => { let h = createHash('md5').update(x.join('|')).digest(), k = 0; return n => { if (k > 12) { h = createHash('md5').update(h).digest(); k = 0 } const v = h.readUInt16BE(k); k += 2; return v % n } }, da = (r, l) => l[r(l.length)]
  const foto = i => Promise.race([bot.foto(i).catch(() => null), attendi(bot.attesaFoto ?? 3000).then(() => null)])
  /** su chi cade lo scherzo: mai sul proprietario se a chiederlo è un altro, mai su chi non vuole essere tirato in mezzo */
  const bersaglio = m => {
    const io = m.citati.some(i => bot.isIo(i)) && !m.citati.some(i => !bot.isIo(i)), i = io ? m.chi : m.persona(false) || m.chi; if (i !== m.chi && !bot.parte(m.chat, i)) stop('👤 Non è in questo gruppo.')
    if (i !== m.chi && bot.isOwner(i)) stop('🛡️ Su questa persona gli scherzi non partono. Scegline un’altra.'); if (i !== m.chi && bot.db.leggi('utente', i)?.noTag) stop('🤫 Ha chiesto di non essere tirata in mezzo, e lo rispetto.'); return { i, nome: bot.nome(i), rimbalzo: io ? '🪞 Volevi farlo a me? Rimbalzato.\n\n' : '' }
  }
  const testo = (m, max) => { const t = taglia(m.resto.replace(/@\d+/g, '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim(), max), p = pulisci(t).replace(/\b(sticker|battut[ae]|vocal[ei]|foto|canzon[ei]|meme|gust[oi]|ide[ae]|cos[ae]|figur[ae]) brutt\w*/g, '$1'); if (t && (BRUTTE.test(t) || FERITE.test(p) || GRAVI.test(p) || DATI.test(t))) stop('🙅 Questa no: niente accuse che sembrano vere, offese o dati personali. Provane una più assurda.'); return t }
  const manda = async (m, fai, t, i) => { let img = null; try { img = await fai() } catch (e) { bot.log('errore', 'scherzi: ' + e.message) } return m.scrivi(img ? { image: img, caption: t } : t, { menziona: [i] }) }
  /** un messaggio solo che cambia: se WhatsApp non lo fa modificare, si passa subito al finale */
  const scena = async (m, passi, i, passo) => {
    if (corre.has(m.chat)) stop('🎬 Ne sto già facendo uno, un attimo.'); corre.add(m.chat)
    try { const r = await m.scrivi(passi[0], { menziona: [i] }); for (const p of passi.slice(1)) { await attendi(passo ?? bot.passoScherzo ?? 1000); if (!r?.key) break; try { await bot.manda(m.chat, { text: p, edit: r.key }, { menziona: [i] }) } catch (e) { bot.log('errore', 'scherzi: ' + e.message); break } } await attendi(passo ?? bot.passoScherzo ?? 1000) } finally { corre.delete(m.chat) }
  }

  bot.bersaglioScherzo = bersaglio; bot.scenaScherzo = scena; bot.testoScherzo = testo
  bot.cmd(['fakedox', 'dossier', 'schedatura'], { ...C, desc: 'Il dossier segreto, tutto inventato, di qualcuno', uso: '@persona' }, async m => {
    const { i, nome, rimbalzo } = bersaglio(m), r = seme('dox', i, bot.oraLocale().giorno), a = r(PASSI_DOX.length - 2); await scena(m, [`🕵️ *DOSSIER SU* ${tag(i)}\n\n${PASSI_DOX[0]}`, `🕵️ *DOSSIER SU* ${tag(i)}\n\n${PASSI_DOX[1 + a % 4]}`, `🕵️ *DOSSIER SU* ${tag(i)}\n\n${PASSI_DOX[5]}`], i)
    const voci = [['Indirizzo IP', da(r, IP)], ['Posizione attuale', da(r, DOVE)], ['Password del Wi-Fi', da(r, PWD)], ['Reato', da(r, REATO).replace('{n}', 12 + r(88))], ['Testimoni', da(r, TESTI)], ['Ultima attività', da(r, ULTIMO)]], livello = 40 + r(60)
    return manda(m, async () => bot.carta?.dossierFinto({ foto: await foto(i), id: i, nome, n: 1000 + r(9000), voci, livello }), `${rimbalzo}🗂️ *Dossier su* ${tag(i)}\n\n${voci.map(([k, v]) => `*${k}:* ${v}`).join('\n')}\n*Pericolosità:* ${livello}%\n\n_Tutto inventato, è uno scherzo._`, i)
  })
  bot.cmd(['fakehack', 'hack', 'hackera'], { ...C, desc: 'Finto attacco hacker, con la barra che si carica', uso: '@persona' }, async m => {
    const { i, rimbalzo } = bersaglio(m), f = [...FILE].sort(() => Math.random() - .5), barra = p => `[${'█'.repeat(Math.round(p / 10))}${'░'.repeat(10 - Math.round(p / 10))}] ${p}%`, su = `${rimbalzo}💻 *Attacco in corso su* ${tag(i)}\n\n`, p1 = tra(8, 20), p2 = tra(35, 50), p3 = tra(65, 80), log = n => f.slice(0, n).map(x => `✔ ${x}`).join('\n')
    await scena(m, [`${su}\`${barra(p1)}\`\nCerco una finestra aperta…`, `${su}\`${barra(p2)}\`\n${log(1)}\n⬇ ${f[1]}`, `${su}\`${barra(p3)}\`\n${log(2)}\n⬇ ${f[2]}`, `${su}\`${barra(99)}\`\n${log(3)}\nResta fermo al 99, come sempre…`], i)
    return m.scrivi(`💻 *Attacco a* ${tag(i)}*: finito*\n\n${scegli(FINE_HACK)}\n\n_È uno scherzo, il telefono sta benissimo._`, { menziona: [i] })
  })
  bot.cmd(['tg', 'notizia', 'telegiornale'], { ...C, desc: 'Finisce al telegiornale del gruppo, col titolo che scrivi tu', uso: '@persona titolo' }, async m => {
    const { i, nome, rimbalzo } = bersaglio(m), t = testo(m, 110), titolo = t.length > 3 ? t[0].toUpperCase() + t.slice(1) : scegli(NOTIZIE); tg.set(m.chat, { i, t: Date.now() })
    return manda(m, async () => bot.carta?.tgFinto({ foto: await foto(i), id: i, nome, titolo: `${nome}: ${titolo[0].toLowerCase()}${titolo.slice(1)}`, sotto: scegli(INVIATI), ora: bot.oraLocale().ora }), `${rimbalzo}📺 *EDIZIONE STRAORDINARIA*\n${tag(i)}: ${titolo}\n\n_Notizia inventata da ${m.nome}._ Vuoi rispondere? *${P()}smentita la tua versione*`, i)
  })
  bot.cmd(['smentita'], { ...C, desc: 'Rispondi al telegiornale con la tua versione', uso: 'ero solo di passaggio' }, m => {
    const x = tg.get(m.chat); if (!x || x.i !== m.chi || Date.now() - x.t > 36e5) stop(`📺 Di te il telegiornale non ha parlato nell’ultima ora. Prova *${P()}tg @persona titolo*`); const t = testo(m, 110); if (t.length < 3) stop(`Scrivi la tua versione: *${P()}smentita ero solo di passaggio*`); tg.delete(m.chat)
    return manda(m, async () => bot.carta?.tgFinto({ foto: await foto(m.chi), id: m.chi, nome: m.nome, titolo: `«${t}»`, sotto: `${m.nome}, uscendo di corsa dal retro`, ora: bot.oraLocale().ora, smentita: 1 }), `🎙️ *LA SMENTITA*\n${m.tag}: «${t}»\n\nGli credete? Reagite con 👍 o 👎`, m.chi)
  })
  bot.cmd(['pagella', 'valutazione', 'certificato'], { ...C, desc: 'La pagella di oggi, uguale fino a mezzanotte', uso: '@persona' }, m => {
    const { i, nome, rimbalzo } = bersaglio(m), l = bot.oraLocale(), r = seme('pagella', i, l.giorno), mat = [...MATERIE], voti = Array.from({ length: 6 }, () => [mat.splice(r(mat.length), 1)[0], 2 + r(9)]), media = Math.round(voti.reduce((a, x) => a + x[1], 0) / 6 * 10) / 10, giudizio = da(r, GIUDIZI[media < 5.5 ? 0 : media < 7 ? 1 : 2]), n = `${100 + r(900)}/${l.a}`
    return manda(m, async () => bot.carta?.pagellaFinta({ foto: await foto(i), id: i, nome, n, data: `${l.g}/${l.m}/${l.a}`, voti, media, giudizio }), `${rimbalzo}📋 *Pagella di* ${tag(i)}\n\n${voti.map(([k, v]) => `${v < 6 ? '🔴' : '🔵'} ${k}: *${v}*`).join('\n')}\n\n*Media ${String(media).replace('.', ',')}.* ${giudizio}\n_Domani cambia._`, i)
  })

  /* ---------- multe: si pagano in gemme solo se uno vuole ---------- */
  const M = c => bot.db.doc('verbali', c, { n: 0, l: [] }), mie = (c, i) => M(c).l.filter(x => x.i === i), salva = c => bot.db.tocca('verbali', c)
  bot.cmd(['multa', 'bando', 'sanzione'], { ...C, desc: 'Fai una multa del gruppo a qualcuno', uso: '@persona motivo' }, m => {
    const { i, nome, rimbalzo } = bersaglio(m), V = M(m.chat), l = bot.oraLocale(), motivo = testo(m, 100) || scegli(MOTIVI), costo = tra(3, 30) * 10, agente = m.nome; if (mie(m.chat, i).length >= 5) stop(`🚓 Ha già 5 multe aperte. Prima deve usare *${P()}pagamulta* o *${P()}ricorso*.`)
    const x = { id: ++V.n, i, motivo, costo, t: Date.now(), da: m.chi }; V.l = [...V.l, x].filter(y => Date.now() - y.t < 30 * 864e5).slice(-200); salva(m.chat)
    return manda(m, async () => bot.carta?.multaFinta({ foto: await foto(i), id: i, nome, n: x.id, data: `${l.g}/${l.m}/${l.a} ${l.ora}`, motivo, luogo: scegli(LUOGHI), costo: num(costo), agente }), `${rimbalzo}🚓 *MULTA n. ${x.id}* per ${tag(i)}\n${motivo}\n\n*${num(costo)}* ${d}\n*${P()}pagamulta* per pagarla, *${P()}ricorso* per tentare la sorte.\n_È uno scherzo: nessuno ti toglie niente._`, i)
  })
  bot.cmd(['multe', 'lemiemulte'], { ...C, pausa: 8, desc: 'Le tue multe aperte e i più multati' }, m => {
    const l = mie(m.chat, m.chi), c = {}; for (const x of M(m.chat).l) if (bot.parte(m.chat, x.i)) c[x.i] = (c[x.i] || 0) + 1; const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3)
    return m.rispondi(`🚓 *LE TUE MULTE*\n\n${l.map(x => `▸ n. ${x.id}: ${x.motivo}, *${num(x.costo)}* ${d}`).join('\n') || 'Nessuna. Sospetto.'}${top.length ? `\n\n*Più multati:* ${top.map(([i, n]) => `${bot.nome(i)} (${n})`).join(', ')}` : ''}${l.length ? `\n\n*${P()}pagamulta* o *${P()}ricorso*` : ''}`)
  })
  const prima = m => mie(m.chat, m.chi)[0] || stop('🚓 Non hai multe aperte. Goditela finché dura.'), togli = (c, x) => { const V = M(c); V.l = V.l.filter(y => y !== x); salva(c) }
  bot.cmd(['pagamulta'], { ...C, pausa: 5, desc: 'Paga la tua multa più vecchia in gemme' }, m => { const x = prima(m); if (m.u.soldi < x.costo) stop(`💸 Ti servono *${num(x.costo)}* ${d} e ne hai *${num(m.u.soldi)}*. Prova *${P()}ricorso*.`); m.u.soldi -= x.costo; m.u.xp += 20; togli(m.chat, x); return m.rispondi(`✅ Multa n. ${x.id} pagata: *-${num(x.costo)}* ${d}. Persona perbene, *+20* esperienza.`) })
  bot.cmd(['ricorso'], { ...C, pausa: 5, desc: 'Fai ricorso contro la multa: può andare bene, o peggio' }, m => {
    const x = prima(m); if (x.ric) stop(`⚖️ Per la n. ${x.id} hai già fatto ricorso. Resta *${P()}pagamulta*.`); const [k, t] = scegli(RICORSI); if (!k) togli(m.chat, x); else { x.costo = Math.round(x.costo * k); x.ric = 1; salva(m.chat) } return m.rispondi(`${t}${k ? `\nMulta n. ${x.id}: *${num(x.costo)}* ${d}.` : ''}`)
  })
}
