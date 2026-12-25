// La spalla: il bot commenta i comandi appena usati, fa il tifo durante le partite e ogni tanto parte da solo mettendo in mezzo due persone. Senza che nessuno lo chiami.
import { tag, tra, caso, scegli, mescola, taglia } from '../util.js'
import { DELICATO } from './animatore.js'
const CATS = new Set(['divertimento', 'relazioni', 'giochi', 'serate', 'unici', 'community', 'classifiche', 'soldi'])
const NO = new Set(['giochi', 'novita', 'dipingi', 'quadretto', 'fine', 'compra', 'negozio', 'inventario', 'portafoglio', 'deposita', 'preleva', 'dimmi', 'segnala', 'segnalabuio', 'lasciabuio', 'attacca', 'mossa'])
/* {n} chi ha usato il comando, {b} un altro del gruppo, {c} il comando */
const DOPO = {
  coppie: ['{n}, adesso però glielo devi dire. Noi restiamo qui a guardare.', 'Io un caffè insieme lo prenderei, giusto per smentire i numeri. Quando?', 'Segno tutto. Se vi sposate voglio un tavolo vicino al buffet.', '{b}, tu che dici, ci credi a questa coppia?', '{n}, l’hai fatto per scherzo o speravi in un numero più alto?', 'Chi altro ha il coraggio? *{c}* e il nome. Quello vero, non un amico.', 'Il numero è una scusa. La domanda è: vi siete mai scritti in privato?', '{b}, provaci tu adesso, e niente scuse.'],
  scherzi: ['{n}, te lo aspettavi o ti sei offeso/a?', 'Secondo me è pure stato gentile. {b}, confermi?', 'Adesso voglio vedere quello di {b}. *{c}*, forza.', 'Screenshot fatto. Questa la tiro fuori tra un mese.', '{n}, puoi rifarlo quante volte vuoi, la verità non cambia.', 'Chi fa peggio di così? Avanti, uno alla volta.', 'Io non commento. Anzi sì: me lo aspettavo.', '{b}, ridi, ridi, che dopo tocca a te.'],
  soldi: ['{n}, e adesso con quelle gemme che ci fai? Offri?', '{b}, tu quante ne hai? Sincero/a.', 'Qui c’è gente che accumula e gente che ruba. {n}, tu da che parte stai?', 'Con questi ritmi {n} diventa ricco/a tra circa undici anni.', 'Chi ha più gemme offre da bere. L’ho appena deciso io.', '{b}, occhio che {n} ti sta raggiungendo.'],
  classifiche: ['Vedo nomi in basso che di solito parlano tanto. Niente da dichiarare?', '{b}, tu sei contento/a di dove stai?', 'Il primo posto si paga: chi è in testa adesso deve raccontare una cosa imbarazzante.', 'Chi manca da questa classifica sa benissimo perché.', '{n}, hai guardato solo la tua posizione, vero?'],
  altro: ['{n}, bella mossa. E adesso? Non lasciarci così.', '{b}, tu non dici niente?', 'Interessante. Chi non è d’accordo parli ora.', 'E questa la possiamo pure segnare. Avanti il prossimo.', '{b}, scommetto che tu avresti fatto diversamente.', '{n} ci ha provato. Applauso piccolo.']
}
const ENTRATA = ['Io lo dico: stavolta vince uno che di solito non scrive.', '{n} ha aperto le danze. Chi ha paura resti pure a guardare.', '{b}, ti vedo che leggi. Entra.', 'Meno siete, più {n} vince facile. Pensateci.', 'Scommetto su {b}. Non farmi fare brutta figura.', 'Chi arriva ultimo stasera porta i dolci.']
const TIFO = ['{b}, sei sparito/a proprio adesso?', 'Qui si comincia a sudare.', '{n}, ti vedo troppo tranquillo/a. Non mi piace.', 'Io so come va a finire ma non ve lo dico.', 'Mi sa che qualcuno sta chiedendo aiuto a casa.', 'Tengo per {b}, ma non ditelo a {n}.', 'Dai che il pubblico ha pagato il biglietto.', 'Ho visto partite di bocce più veloci. Muovetevi!', '{n} contro tutti. Mi sto divertendo solo io?', 'Silenzio sospetto. O state pensando o vi siete addormentati.', 'Chi perde poi non dica che era distratto/a.']
const FERMI = ['Oh, guardate che la partita è ancora aperta.', '{b}, basta una parola. Una.', 'Se continuate così vinco io, che non gioco nemmeno.', 'Pronto? C’è ancora qualcuno in campo?', '{n}, li hai spaventati tutti.']
/* parte lui: due nomi e una scintilla */
const COPPIE = ['Ho fatto due conti su {a} e {b}: compatibilità *{x}%*. Chi dei due nega per primo?', 'Domanda al gruppo: tra {a} e {b}, chi arriva più in ritardo a un appuntamento?', '{a} e {b} chiusi in ascensore per due ore. Chi crolla prima, e perché?', 'Se {a} e {b} aprissero un locale insieme, come si chiamerebbe? Vince il nome peggiore.', '{a}, dicci una cosa bella di {b}. Hai due minuti, poi la invento io.', 'Mi gioco dieci gemme che {a} risponde a questo messaggio prima di {b}.', 'Tra {a} e {b}, chi si perde andando da Rende a Cosenza? Votate.', '{a} deve convincere {b} a uscire stasera, in una frase sola. Il gruppo giudica.', 'Chi mente meglio, {a} o {b}? Voglio nomi e prove.', '{a} e {b} non si sono ancora mandati a quel paese. Bravi. Quanto può durare?', 'Viaggio in macchina di sei ore: guida {a}, musica di {b}. Chi scende prima?']
const SINGOLI = ['Oggi l’aura di {a} è a *{x}%*. Qualcuno sa cosa è successo?', '{a}, prima cosa che hai pensato stamattina. Senza abbellire.', '{a}, raccontaci una cosa che qui non sa nessuno. Anche piccola.', 'Oggi interrogo {a}: mare a Paola o montagna in Sila? E spiega bene.', '{a}, un voto da 1 a 10 alla tua settimana, e il motivo in tre parole.', 'Secondo voi cosa sta facendo {a} in questo momento? Chi indovina ha ragione per tutto il giorno.', '{a}, hai trenta secondi: ultima foto in galleria, descrivila.']
/* giochi senza risposte segrete: qui può improvvisare con l'IA */
const LIBERI = new Set(['ruotamatta', 'villa', 'thriller', 'avventura', 'pallate', 'nascondino', 'navale', 'palio', 'mercante', 'tombola', 'setteemezzo', 'pacchi', 'minoranza', 'staffetta', 're', 'ultimo', 'scrigno', 'asta', 'chidivoi', 'cincin'])
export default bot => {
  const P = () => bot.cfg.prefisso, stato = new Map(), viste = new WeakSet(), S = c => { let x = stato.get(c); if (!x) { /* le frasi già dette si ricordano anche dopo un riavvio, se no escono sempre le stesse */ const doc = bot.db.doc('spalla', c, { dette: [], ini: 0, g: '', n: 0 }); stato.set(c, x = { t: 0, da: 0, doc, get dette() { return doc.dette }, set dette(l) { doc.dette = l.slice(-60); bot.db.tocca('spalla', c) }, get ini() { return doc.ini }, set ini(v) { doc.ini = v; bot.db.tocca('spalla', c) } }) } return x }
  bot.spalla = { gap: 150000, attesa: [4000, 8000], ritmo: [45000, 80000], iniziativa: 90 * 6e4 }
  const puo = chat => bot.daSolo(chat, 'animatore') && ['sempre', 'scatenato', 'tanto'].includes(bot.livelloAnima(bot.chat(chat))) && bot.zittoFino(chat) < Date.now() && !(bot.storico.get(chat) || []).slice(-6).some(x => DELICATO.test(x))
  const libero = i => !bot.isIo(i) && !bot.isOwner(i) && !bot.db.leggi('utente', i)?.noTag, mb = (c, i) => bot.db.leggi('membro', c + '|' + i)
  /* chi ha scritto da poco, così il bot nomina gente che c'è */
  const presenti = (chat, senza = [], ore = 6) => bot.membri(chat).filter(i => libero(i) && !senza.includes(i) && Date.now() - (mb(chat, i)?.ultimo || 0) < ore * 36e5)
  const una = (chat, l, d) => { const s = S(chat), altri = presenti(chat, [d.chi]), b = d.b && libero(d.b) ? d.b : altri.length ? scegli(altri) : null, buone = l.filter(x => b || !x.includes('{b}')), f = scegli(buone.filter(x => !s.dette.includes(x)).length ? buone.filter(x => !s.dette.includes(x)) : buone); s.dette = [...s.dette, f]; return f.replaceAll('{n}', d.nome).replaceAll('{b}', b ? bot.nome(b) : '').replaceAll('{c}', P() + (d.c || '')) }
  const dillo = async (chat, cosa, riserva, cita) => { let t = ''; if (cosa && bot.ai?.attiva) try { t = await bot.pensa(chat, cosa) } catch { /* frase pronta */ } t ||= riserva(); if (t) { S(chat).t = Date.now(); await bot.dice(chat, t, [], cita) } }
  const dopo = (ms, f) => { const t = setTimeout(() => { bot.spallaUltima = f().catch(e => bot.log('errore', 'spalla: ' + e.message)) }, ms); t.unref?.(); return t }

  /* ---------- dopo un comando ---------- */
  bot.su('comando', (m, c) => {
    if (!m.gruppo || m.raw?.key?.fromMe || !CATS.has(c.cat) || c.admin || c.owner || NO.has(c.nome) || !puo(m.chat)) return; const s = S(m.chat), g = bot.partite.get(m.chat), d = { chi: m.chi, nome: m.nome, c: c.nome, b: m.citati?.find(i => !bot.isIo(i) && i !== m.chi) }
    if (g) { if (!viste.has(g)) { viste.add(g); segui(m.chat, g, d) } return } if (s.presto || Date.now() - s.t < bot.spalla.gap) return; s.presto = 1
    const u = bot.ultimaUscita?.get(m.chat), esito = u && Date.now() - u.t < 30000 ? taglia(u.x.replace(/[*_~]/g, '').replace(/\s+/g, ' '), 260) : ''
    dopo(tra(...bot.spalla.attesa), async () => { s.presto = 0; if (bot.partite.has(m.chat) || !puo(m.chat)) return; const tipo = c.cat === 'relazioni' || /amore|coppi|fusione|odio|fidanzat|cotta|legam/.test(c.nome) ? 'coppie' : c.cat === 'divertimento' ? 'scherzi' : c.cat === 'soldi' ? 'soldi' : c.cat === 'classifiche' ? 'classifiche' : 'altro'
      await dillo(m.chat, `${m.nome} ha appena usato il tuo comando ${P()}${c.nome}${esito ? ` ed è uscito: «${esito}»` : ''}. Non ripetere il risultato: commentalo come farebbe un amico al tavolo, su un dettaglio preciso, e chiudi mettendo in mezzo ${d.b ? bot.nome(d.b) : 'un’altra persona della chat'} con una domanda o una sfida a cui viene facile rispondere.`, () => una(m.chat, DOPO[tipo], d), m.raw) })
  })

  /* ---------- durante la partita ---------- */
  const segui = (chat, g, d) => {
    let n = 0, prima = Date.now(); const s = S(chat), giro = () => dopo(tra(...bot.spalla.ritmo), async () => {
      if (bot.partite.get(chat) !== g || !puo(chat)) return; const attivi = [...(g.dentro || [])].filter(libero), scritto = (s.ult || 0) > prima; prima = Date.now(); const apre = g.apre?.(), b = scegli([...attivi.filter(i => i !== d.chi), null]), q = { ...d, b }
      if (++n > 3 || s.muti >= 2) return; s.muti = scritto ? 0 : (s.muti || 0) + 1; if (Date.now() - s.t < bot.spalla.gap / 4) return giro()
      const L = apre ? ENTRATA : scritto ? TIFO : FERMI; await dillo(chat, !apre && scritto && LIBERI.has(d.c) && caso(2) ? `State giocando a ${P()}${d.c}${attivi.length ? `, in campo: ${attivi.slice(0, 8).map(bot.nome.bind(bot)).join(', ')}` : ''}. Fai il tifoso di parte: una battuta corta su come sta andando, prendendo in giro uno dei giocatori per nome. Non spiegare le regole, non dare risposte né indizi, non dire chi ha vinto.` : '', () => una(chat, L, q)); giro()
    }); s.muti = 0; giro()
  }
  bot.ogniMessaggio(m => { if (m.gruppo && !m.raw.key.fromMe) S(m.chat).ult = Date.now() }, true)

  /* ---------- parte lui, anche se nessuno usa i comandi ---------- */
  bot.iniziativa = async () => {
    const l = bot.oraLocale(); if (l.h < 10) return; for (const id of bot.gruppi.keys()) {
      if (!puo(id) || bot.partite.has(id) || bot.alMuro(id)) continue; const s = S(id), ora = Date.now(); if (s.doc.g !== l.giorno) Object.assign(s.doc, { g: l.giorno, n: 0 }); if (s.doc.n >= (bot.spalla.alGiorno ?? 6) || ora - s.ini < bot.spalla.iniziativa || ora - Math.max(s.t, bot.ultimaVoce(id)) < 5 * 6e4) continue; const p = mescola(presenti(id, [], 12)); if (!p.length) continue; s.ini = ora + tra(0, 10) * 6e4
      const L = p.length > 1 && caso(3) ? COPPIE : SINGOLI, f = scegli(L.filter(x => !s.dette.includes(x))) || scegli(L); s.dette = [...s.dette, f]; s.doc.n++; const men = f.includes('{b}') ? p.slice(0, 2) : p.slice(0, 1); s.t = ora
      await bot.dice(id, f.replaceAll('{a}', tag(men[0])).replaceAll('{b}', tag(men[1] || men[0])).replace('{x}', tra(7, 99)), men)
    }
  }
  bot.ogniMinuto(() => bot.iniziativa())
}
