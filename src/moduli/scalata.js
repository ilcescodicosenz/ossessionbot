// Tre cose nuove: la scalata (quiz a chi rischia di più), il weekend in due (uno decide, l'altro si lamenta) e il tuo anno nuovo.
import { stop } from '../core.js'
import { QUIZ } from '../dati.js'
import { tag, tra, scegli, mescola, num, taglia, vuole } from '../util.js'
/* a ogni tappa quanto vale scendere */
export const TAPPE = [['Parcheggio', 40], ['Primo tornante', 80], ['Fontana', 150], ['Rifugio', 250], ['Nebbia', 400], ['Cresta', 600], ['Ultimo bar', 850], ['Cima', 1200]], RIFUGIO = 100
const CADUTE = ['ha messo il piede su un sasso che non c’era', 'si è fidato della persona sbagliata', 'scende di schiena, con dignità', 'era sicurissimo, e si vede', 'ha guardato giù', 'aveva le scarpe da aperitivo']
const METE = ['a Scilla, stanza vista mare', 'a Camigliatello, col camino', 'a Tropea, fuori stagione', 'a Napoli, senza prenotare niente', 'a Lisbona, volo delle sei di mattina', 'a Parigi, e piove', 'a Matera, valigia con le ruote', 'a Roma, in macchina', 'in un agriturismo senza campo', 'a Praga, col bagaglio piccolo', 'alle terme, col buono in scadenza', 'a Palermo, a stomaco vuoto']
/* un imprevisto: cosa succede, e per ognuna delle due scelte come può andare: [racconto, gemme] */
const IMPREVISTI = [
  ['Il navigatore dice trenta minuti in più. Il cartello dice scorciatoia.', 'La scorciatoia', [['Panorama bellissimo e trattoria trovata per caso.', 120], ['Era il vialetto di una casa privata. Il cane non era d’accordo.', -90]], 'Il navigatore', [['Mezz’ora di coda, ma vi siete raccontati tutto.', 60], ['Coda di due ore. Silenzio di due ore.', -70]]],
  ['In albergo c’è una stanza sola, più piccola di quella in foto.', 'Protestare', [['Vi danno la suite pur di farvi smettere.', 150], ['Vi spostano. Accanto all’ascensore.', -60]], 'Fare finta di niente', [['Dopo dieci minuti è diventata accogliente.', 50], ['Il termosifone suona. In due tempi.', -40]]],
  ['Al ristorante il menu non ha i prezzi.', 'Chiedere quanto costa', [['Il cameriere apprezza e offre il dolce.', 100], ['Era caro lo stesso, ma adesso lo sapete prima.', -50]], 'Ordinare con disinvoltura', [['Conto onesto. Vi è andata di lusso.', 90], ['Il conto arriva in una busta chiusa.', -140]]],
  ['Il treno parte tra quattro minuti. Il bar è aperto.', 'Il caffè', [['Il treno era in ritardo. Avete vinto voi.', 130], ['Il treno è partito puntuale. Proprio oggi.', -110]], 'Il binario', [['Posti vicini, dal lato giusto.', 60], ['Era il binario sbagliato, ma ci siete arrivati primi.', -50]]],
  ['Una bancarella vende un oggetto orrendo a un prezzo ridicolo.', 'Comprarlo', [['Era antico. Lo rivendete al primo collezionista.', 160], ['Adesso va portato in mano per tutto il giorno.', -60]], 'Tirare dritto', [['Coi soldi risparmiati, due gelati.', 50], ['Uno dei due ci pensa ancora.', -20]]],
  ['Incontrate qualcuno che uno dei due conosce fin troppo bene.', 'Salutare', [['Vi offre da bere e se ne va dopo dieci minuti. Perfetto.', 100], ['Si unisce a voi. Fino a sera.', -80]], 'Studiare una vetrina', [['Non vi ha visti. Complicità alle stelle.', 80], ['Vi ha visti. Era un negozio di sanitari.', -50]]],
  ['Piove, e avete un ombrello solo.', 'Dividerlo', [['Mezza spalla bagnata a testa, ma che foto.', 90], ['Bagnati tutti e due, equamente.', -30]], 'Aspettare in un bar', [['Avete aspettato tre ore e nessuno ha guardato il telefono.', 110], ['Tre ore, sei consumazioni.', -90]]],
  ['La sveglia è alle sette per vedere l’alba.', 'Alzarsi', [['L’alba c’era davvero. E nessun altro.', 120], ['Nuvole. Però eravate svegli alle sette.', -40]], 'Dormire', [['Colazione a mezzogiorno: la parte migliore del viaggio.', 90], ['La colazione finiva alle dieci.', -50]]],
  ['Un tizio vi propone un giro in barca «quasi gratis».', 'Salire', [['Una baia tutta per voi, e lui sapeva pure cucinare.', 170], ['Quasi gratis l’andata.', -130]], 'Restare a riva', [['Dalla riva avete visto la barca tornare a remi.', 60], ['Vi siete scottati. In due punti diversi.', -40]]],
  ['La valigia è troppo pesante per l’aereo.', 'Pagare', [['L’addetta si commuove e chiude un occhio.', 70], ['Pagate più della vacanza.', -120]], 'Indossare tutto', [['Quattro maglioni addosso e zero spese.', 110], ['Ventotto gradi in aereo.', -30]]],
  ['La musica in macchina: uno dei due deve cedere.', 'Comanda chi guida', [['Playlist sorprendente. Si canta fino a casa.', 80], ['Un podcast di quattro ore sulle tasse.', -50]], 'Comanda chi sta accanto', [['Ha gusto. Nessuno se l’aspettava.', 80], ['Cambia canzone ogni venti secondi.', -50]]],
  ['Vi chiedono: «Siete una coppia?»', 'Dire di sì', [['Sconto coppie e spumante in camera.', 140], ['Adesso dovete raccontare come vi siete conosciuti.', -40]], 'Dire di no', [['Vi danno due dolci invece di uno.', 80], ['Cala un silenzio che dura fino al parcheggio.', -40]]]
]
const RITORNO = ['Qual è il posto dove tornereste domani mattina?', 'La cosa più scomoda che avete fatto pur di viaggiare?', 'Chi dei due sarebbe arrivato in ritardo alla partenza? Onesti.', 'Cosa non può mancare nella vostra valigia, anche se non serve?', 'Con chi del gruppo NON dividereste mai la macchina per sei ore?', 'Meglio programmare tutto o partire e vedere?', 'Qual è il viaggio che rimandate da più tempo, e per colpa di chi?', 'In vacanza chi siete: quello dei musei o quello del bar?']
const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre']
/* {a} è una persona del gruppo */
const FATTI_SOLI = `ti iscrivi in palestra. La palestra ti ricorda con affetto
trovi venti euro in un giubbotto e ti senti ricco per tre giorni
rispondi a un messaggio di otto mesi prima come se niente fosse
dici «basta, da oggi cambio». Il giorno dopo sei identico, ma più riposato
un parcheggio perfetto, sotto casa. Non lo sposti per una settimana
qualcuno ti fa un complimento e non sai dove mettere le mani
cambi taglio di capelli. Se ne accorge solo tua madre
compri una pianta. È una sfida tra voi due
vinci una discussione. Con uno che non c’era
ti offrono da bere e per una volta non è un favore da restituire
impari a cucinare un piatto. Lo cucini a tutti, sempre
spegni il telefono per una sera e il mondo va avanti benissimo
una persona che non ti aspettavi ti scrive. Ti va pure di rispondere
prenoti un viaggio alle due di notte. È la scelta migliore dell’anno
ammetti di avere torto. Una volta. Resta agli atti
fai ordine e ritrovi una cosa che avevi accusato altri di aver perso`.split('\n')
const FATTI_CON = `esci con {a} per un caffè veloce. Tornate a casa alle tre
{a} ti deve un favore. Conservalo per agosto
litighi con {a} per una sciocchezza e fate pace per una pizza
{a} ti presenta una persona. Tieniti libero il venerdì
tu e {a} avete un’idea geniale. Il giorno dopo un po’ meno
{a} racconta una cosa che dovevi raccontare tu
finisci in macchina con {a} e scopri che canta. Forte
{a} ti dà un consiglio. Lo ignori. Aveva ragione
tu e {a} vi vestite uguali alla stessa serata. Nessuno dei due va a cambiarsi
{a} si ricorda del tuo compleanno prima del telefono`.split('\n')
const PAROLE_ANNO = ['«vediamo»', '«arrivo»', 'pazienza', 'finalmente', 'coraggio', 'leggerezza', '«te l’avevo detto»', 'aperitivo', 'riposo', 'sorpresa', '«ancora cinque minuti»', 'fiducia']
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', dice = (m, t, men = []) => bot.manda(m.chat, t, { menziona: men, auto: true }), noTag = i => !!bot.db.leggi('utente', i)?.noTag
  const fra = (g, s, f, dove) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { g.via(); bot.guasto(dove, e) }) }, (bot.attesaCarte ?? s) * 1000); g.timer.unref?.() }

  /* ========== LA SCALATA: chi sale rischia, chi scende incassa. La risposta si può cambiare fino all'ultimo, quindi si può anche mentire ========== */
  bot.cmd(['scalata', 'lascalata', 'scalatore'], { cat: 'giochi', gruppo: 1, pausa: 20, desc: 'Quiz in salita: scendi col premio o rischi ancora?' }, m => bot.tavolo(m, {
    nome: 'scalata', emo: '🧗', min: 1, max: 30, testo: `🧗 *LA SCALATA*\nOtto domande, otto tappe. Chi risponde giusto sale, chi sbaglia cade. La prima si perdona.\n\n▸ Scrivi il *numero* della risposta. Puoi cambiarla fino alla fine: quindi puoi anche *mentire* a chi copia\n▸ Scrivi *scendo* e ti porti a casa il premio\n▸ Scrivi *corda* e tolgo due risposte sbagliate a tutti. Una sola a partita, e costa metà premio a chi la chiama\n\nIn cima ci sono *${num(TAPPE.at(-1)[1])}* ${d}.`
  }, async g => {
    const tutti = [...g.p.keys()], q = [bot.freschi(m.chat, 'quiz', QUIZ, TAPPE.length)].flat(), meta = new Set(), presi = new Map(); let su = [...tutti], k = 0, r = [], v = new Map(), aperta = false, corda = false; g.vivi = () => su
    const vale = i => { const x = k ? TAPPE[k - 1][1] : 0; return meta.has(i) ? Math.floor(x / 2) : x }, incassa = (i, n) => { presi.set(i, n); if (n) { bot.utente(i).soldi += n; bot.utente(i).xp += 15 } }, elenco = () => r.map((x, i) => x === null ? `~${i + 1}~` : `*${i + 1}* ${x}`).join('\n')
    const chiedi = async (testa = '') => { r = mescola([q[k].g, ...q[k].s]); v = new Map(); bot.dritta(m.chat, 'La scalata', `Scrivi *${r.indexOf(q[k].g) + 1}* (${q[k].g})`); aperta = true; await dice(m, `${testa}⛰️ *${k + 1}. ${TAPPE[k][0]}* · vale *${num(TAPPE[k][1])}* ${d}\n\n${q[k].d}\n\n${elenco()}\n\nIn parete: *${su.length}*. ${k ? `Chi scrive *scendo* adesso prende *${num(TAPPE[k - 1][1])}* ${d}.` : 'La prima è per scaldarsi: chi sbaglia resta su, chi non risponde torna a casa.'}`); fra(g, 35, vedi, 'scalata') }
    const fine = async t => { g.via(); const l = [...presi].filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 10); await dice(m, `${t}\n\n${l.length ? `🏕️ *TORNATI A CASA*\n${l.map(([i, n], j) => `${['🥇', '🥈', '🥉'][j] || '▸'} ${tag(i)} *+${num(n)}* ${d}`).join('\n')}` : '🏕️ Nessuno torna col premio. La montagna ringrazia.'}\n\nSi riprova? *${P()}scalata*`, l.map(x => x[0])); const w = l[0]; if (w && tutti.length > 1 && w[1] > (l[1]?.[1] || 0)) await bot.emetti('vittoria', { ...m, chi: w[0], u: bot.utente(w[0]) }) }
    const vedi = async () => {
      aperta = false; const giusta = r.indexOf(q[k].g), scesi = su.filter(i => v.get(i) === 'scendo' || !v.has(i)), graziati = k ? [] : su.filter(i => v.has(i) && v.get(i) !== giusta), saliti = su.filter(i => v.get(i) === giusta || graziati.includes(i)), caduti = su.filter(i => !scesi.includes(i) && !saliti.includes(i))
      for (const i of scesi) incassa(i, vale(i)); for (const i of caduti) incassa(i, k >= 4 ? RIFUGIO : 0); su = saliti; k++
      const t = `✅ Era *${q[k - 1].g}*.${saliti.length ? `\n🧗 Salgono: ${saliti.map(i => bot.nome(i)).join(', ')}` : ''}${graziati.length ? `\n🩹 Avevano sbagliato, ma la prima si perdona: ${graziati.map(i => bot.nome(i)).join(', ')}` : ''}${scesi.length ? `\n🎒 A casa: ${scesi.map(i => `${bot.nome(i)} (+${num(presi.get(i))})`).join(', ')}` : ''}${caduti.length ? `\n💥 Giù: ${caduti.map(i => bot.nome(i)).join(', ')}. ${caduti.length === 1 ? `${bot.nome(caduti[0])} ${scegli(CADUTE)}.` : 'Si sono fidati uno dell’altro.'}${k > 4 ? ` Il rifugio dà *${RIFUGIO}* ${d} di consolazione.` : ''}` : ''}`
      if (!su.length) return fine(t); if (k >= TAPPE.length) { for (const i of su) incassa(i, vale(i)); return fine(`${t}\n\n🚩 *IN CIMA!* ${su.map(i => bot.nome(i)).join(', ')}: da lassù si vede pure chi non risponde ai messaggi.`) }
      await dice(m, t); fra(g, 5, chiedi, 'scalata')
    }
    g.gioca = async (x, t) => {
      if (!aperta || !su.includes(x.chi)) return
      if (/^(scendo|scendi|basta|mi fermo)$/.test(t)) { if (!k) return x.reagisci('🥾'); v.set(x.chi, 'scendo'); await x.reagisci('🎒') }
      else if (t === 'corda') { if (corda) return x.reagisci('✂️'); if (!k) return x.rispondi('🪢 Alla prima domanda no. Dalla seconda in poi.'); corda = true; meta.add(x.chi); const via = mescola(r.filter(y => y !== q[k].g)).slice(0, 2); r = r.map(y => via.includes(y) ? null : y); for (const [i, y] of v) if (r[y] === null) v.delete(i); return dice(m, `🪢 *${x.nome}* lancia la corda: due in meno per tutti, e da qui in poi il suo premio vale metà.\n\n${q[k].d}\n\n${elenco()}\n\nChi aveva scelto una di quelle tolte, riscriva.`) }
      else if (/^[1-4]$/.test(t)) { if (r[t - 1] === null) return x.reagisci('✂️'); v.set(x.chi, t - 1); await x.reagisci('🧗') } else return
      if (su.length === 1 && v.has(x.chi)) fra(g, 2, vedi, 'scalata')
    }
    await chiedi()
  }))

  /* ========== IL WEEKEND: si parte in due, e chi scrive prima decide per tutti e due ========== */
  bot.cmd(['weekend', 'lunadimiele', 'viaggio', 'gita'], { cat: 'relazioni', gruppo: 1, pausa: 10, desc: 'Parti in due: chi scrive prima decide per entrambi', uso: '@persona' }, async m => {
    const suo = m.u.sposo || bot.coppie.di(m.chat, m.chi)?.con, con = m.citati.find(i => i !== m.chi && !bot.isIo(i)) || (m.cit && !m.cit.io ? m.persona(false) : null) || suo, invito = `Si parte in due: *${P()}weekend @persona*`
    if (!con || con === m.chi || bot.isIo(con)) stop(`🧳 ${invito}\nSe sei in coppia basta *${P()}weekend*.`); if (!bot.parte(m.chat, con)) stop(`🧳 Questa persona non è nel gruppo.\n${invito}`); if (noTag(con)) stop(`🔕 *${bot.nome(con)}* ha chiesto di non essere messo in mezzo.`)
    if ([m.chi, con].some(i => bot.db.leggi('utente', i)?.profilo?.eta < 18)) stop('🧳 Questo weekend è solo per maggiorenni.')
    const due = [m.chi, con], coppia = suo === con, meta = scegli(METE), storie = mescola(IMPREVISTI).slice(0, 3), scelto = new Map(due.map(i => [i, 0])); let cassa = 200, k = 0, aperta = false, partiti = false
    const g = bot.gara(m, 120, async () => { g.via(); await dice(m, `🧳 ${bot.nome(con)} non si è presentato alla partenza. *${m.nome}* disfa la valigia, con calma e rancore.`) }); g.nome = 'weekend'; g.apre = () => false
    const chiedi = async (testa = '') => { const [s, a, , b] = storie[k]; aperta = true; await dice(m, `${testa}📍 *Imprevisto ${k + 1} di 3*\n${s}\n\n*1* ${a}\n*2* ${b}\n\n${due.map(i => bot.nome(i)).join(' o ')}: chi scrive *prima* decide.`); fra(g, 45, () => esito(null, null), 'weekend') }
    const esito = async (chi, n) => {
      if (!aperta) return; aperta = false; let t; if (chi) { scelto.set(chi, scelto.get(chi) + 1); const [r, q] = scegli(storie[k][n === 1 ? 2 : 4]); cassa = Math.max(0, cassa + q); t = `*${bot.nome(chi)}* ha deciso: ${storie[k][n === 1 ? 1 : 3].toLowerCase()}.\n${r} *${q > 0 ? '+' : '−'}${num(Math.abs(q))}* ${d}` } else { cassa = Math.max(0, cassa - 60); t = `Nessuno dei due decide. Il tempo passa, il parcheggio si paga. *−60* ${d}` }
      k++; if (k < storie.length) { t += `\nIn cassa: *${num(cassa)}* ${d}\n\n`; await dice(m, t.trim()); return fra(g, 5, chiedi, 'weekend') }
      g.via(); const testa = Math.floor(cassa / 2) + (coppia ? 50 : 0); for (const i of due) { bot.utente(i).soldi += testa; bot.utente(i).xp += 20 } const [a, b] = due.map(i => scelto.get(i)), capo = a === b ? null : a > b ? due[0] : due[1]
      await dice(m, `${t}\n\n🏠 *SI TORNA A CASA*\n${due.map(tag).join(' e ')}: *+${num(testa)}* ${d} a testa${coppia ? ', compreso il regalo per la coppia' : ''}.\n${capo ? `Ha deciso quasi sempre *${bot.nome(capo)}*. Prendetene nota.` : 'Nessuno dei due comanda. Raro.'}\n\n💬 *Domanda del ritorno, per tutti e due:* ${scegli(RITORNO)}\n\nChi parte adesso? *${P()}weekend @persona*`, due)
    }
    g.testo = async (x, t) => {
      if (!partiti) { if (x.chi !== con) return; if (/^(no|non posso|non vengo|resto a casa)$/.test(t)) { g.via(); return dice(m, `🧳 *${bot.nome(con)}* ha un impegno improvviso. Tutto il weekend. Che coincidenza.`) } if (!/^(parto|partiamo|vengo|andiamo)$/.test(t) && !vuole(t)) return; partiti = true; await x.reagisci('🧳'); return chiedi(`🚗 *PARTITI!* Weekend ${meta}.\nIn cassa: *${num(cassa)}* ${d}. Quello che resta ve lo dividete.\n\n`) }
      if (aperta && due.includes(x.chi) && /^[12]$/.test(t)) { clearTimeout(g.timer); await esito(x.chi, +t) }
    }
    return m.scrivi(`🧳 ${tag(con)}, *${m.nome}* ti porta via per il weekend ${meta}.\n\nScrivi *parto* o *no*. Hai due minuti.\n\nTre imprevisti: chi dei due scrive prima decide per tutti e due.`, { menziona: [con] })
  })

  /* ========== IL TUO ANNO: uno a testa, resta quello. Se c'è un proposito, dice fin quando dura ========== */
  bot.annata = (chat, i, l = bot.oraLocale()) => {
    const a = l.m >= 9 ? l.a + 1 : l.a, x = bot.db.doc('annata', chat, {}); for (const y of Object.keys(x)) if (+y < a) delete x[y]; const tutti = x[a] ??= {}
    if (!tutti[i]) { const altri = mescola(bot.membri(chat).filter(y => y !== i && !bot.isIo(y) && !noTag(y) && (bot.db.leggi('membro', chat + '|' + y)?.msg || 0) > 0)).slice(0, 2), mesi = mescola([...MESI.keys()]).slice(0, 5).sort((p, q) => p - q), dove = mescola([0, 1, 2, 3, 4]).slice(0, altri.length), soli = mescola([...FATTI_SOLI.keys()]), insieme = mescola([...FATTI_CON.keys()]); tutti[i] = { m: mesi.map((q, k) => { const j = dove.indexOf(k); return j < 0 ? [q, soli[k]] : [q, insieme[j], altri[j]] }), p: tra(0, PAROLE_ANNO.length - 1), g: tra(3, 27) }; bot.db.tocca('annata', chat) }
    return { a, ...tutti[i] }
  }
  bot.cmd(['mioanno', 'annonuovo', 'ilmioanno'], { cat: 'divertimento', gruppo: 1, pausa: 5, desc: 'Cosa ti succede quest’anno, e con chi del gruppo', uso: '@persona' }, m => {
    const i = m.citati.find(y => !bot.isIo(y)) || m.chi, x = bot.annata(m.chat, i), p = bot.db.leggi('capodanno', m.chat)?.p?.[x.a]?.[i]
    return m.scrivi(`🔮 *IL ${x.a} DI ${bot.nome(i).toUpperCase()}*\n\n${x.m.map(([q, f, c]) => `*${MESI[q]}*: ${c ? FATTI_CON[f].replaceAll('{a}', `*${bot.nome(c)}*`) : FATTI_SOLI[f]}.`).join('\n\n')}\n\n🗝️ Parola dell’anno: *${PAROLE_ANNO[x.p]}*${p ? `\n🎯 Il proposito «${taglia(p, 60)}» regge fino al *${x.g} gennaio*. Smentiscimi.` : ''}\n\nÈ scritto: non si rifà. Vuoi il tuo? Scrivi *e io?*`, { menziona: i === m.chi ? [] : [i] })
  })
}
