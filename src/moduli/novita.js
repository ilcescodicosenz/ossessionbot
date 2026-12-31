// Novità 7.13.0 (blocco giochi sociali + memoria del gruppo): parola del giorno,
// lettere a tempo, album dei ricordi del gruppo e report settimanale per gli admin.
// Idee generiche riscritte da zero, italiano nazionale, autore Cesco.
import { stop } from '../core.js'
import { tag, num, pulisci, taglia, mescola, scegli, vuole, istante } from '../util.js'
import { PAROLE, CINQUE } from '../dati.js'

/* parole di 5 lettere per la parola del giorno: lista pulita, scelta in casa */
const DEL_GIORNO = `amico piano porta gatto treno libro carta vento fuoco acqua terra cielo notte sogno cuore mondo tempo sedia pizza pasta latte mango barca bosco campo danza festa fiore forno gente gioco isola lampo leone lento linea lungo madre mamma mosca museo nonna palla panca pesce petto pugno punto radio regno ruota salsa santo scala segno sesto sette sonno sotto tetto tigre torre torta tuono turno verde video villa zebra zaino zucca vetro volpe bacio banca bocca borsa bravo calmo canto carne cassa colla collo conto corda corpo corsa corte costa crema croce curva dente dieta disco dolce donna drago falco fango fermo ferro fiume folla forma forte forza fossa gamba ghiro gomma grano gusto largo lente letto luogo magia magro manto marzo merlo messa metro miele monte morso mosso motto nervo ninna nuoto oliva onore opera ovest padre pazzo perla pesca peste piede pieno pigro pista pollo polso ponte prato prima prova pulce resto ricco rosso ruolo sacco saldo salto scopo scudo senso serra sfida siepe sopra sorte spada sport stile suono tasca tassa tazza testa trota unico valle vasca vigna viola vista volto vuoto`.split(' ')
/* dizionario extra per le lettere a tempo: parole comuni italiane, in più a PAROLE e CINQUE */
const EXTRA = `mare sole luna cane casa pane vino sale olio riso uovo mela pera uva fico noce rosa lago fiume neve pioggia vento nube stella terra erba albero foglia ramo fiore frutto seme orto campo prato bosco monte valle collina spiaggia isola porto nave barca vela onda pesce gatto cavallo pecora capra gallina anatra oca lupo volpe orso cervo leone tigre zebra giraffa elefante scimmia rana rospo serpente uccello aquila gufo corvo rondine ape farfalla formica ragno mosca zanzara libro penna matita foglio scuola classe maestro alunno banco sedia tavolo letto armadio porta finestra muro tetto scala cucina bagno camera salotto giardino strada piazza ponte mercato negozio bottega forno mulino chiesa torre castello palazzo villa cascina stalla fienile grano mais orzo avena farina zucchero miele burro formaggio latte yogurt gelato torta biscotto cioccolato caramella fragola ciliegia pesca albicocca prugna melone anguria arancia limone banana ananas kiwi mango papaya castagna nocciola mandorla pinolo oliva pomodoro patata cipolla aglio carota zucchina melanzana peperone insalata spinaci piselli fagioli lenticchie ceci fave cavolo broccolo finocchio sedano prezzemolo basilico rosmarino salvia menta origano pepe aceto treno aereo macchina moto bici autobus tram stazione aeroporto strada autostrada galleria semaforo marciapiede incrocio rotatoria parcheggio garage officina benzina motore ruota freno volante specchio faro clacson casco cintura chiave serratura campanello citofono ascensore balcone terrazza cantina soffitta camino stufa termosifone lampada lampadina candela torcia pila batteria caricatore telefono computer tastiera schermo mouse stampante fotocamera televisione radio cuffie altoparlante microfono chitarra pianoforte violino tamburo tromba flauto arpa fisarmonica orchestra concerto canzone musica danza ballo festa compleanno matrimonio battesimo laurea vacanza viaggio valigia zaino ombrello cappello guanti sciarpa maglione pantaloni camicia vestito gonna scarpe stivali sandali pigiama accappatoio asciugamano sapone shampoo spazzolino dentifricio pettine forbici ago filo bottone zip tasca orologio occhiali anello collana bracciale orecchini profumo rossetto smalto crema lozione ombrellone sdraio costume solare pinne maschera boccaglio salvagente canotto surf pesca rete amo esca secchio paletta sabbia conchiglia marina granchio medusa polpo calamaro gambero ostrica cozze vongole sardina acciuga tonno salmone branzino orata trota luccio carpa anguilla tartaruga coccodrillo ippopotamo rinoceronte leopardo ghepardo iena sciacallo panda koala canguro pinguino foca tricheco balena delfino squalo razza murena fine sera aria arte ala ago eco ora oro ira uso via rose risa resa rete rane tana tane tino tira tiro fila filo fico notte giorno anno mese settimana minuto secondo uomo donna bambino ragazzo ragazza amico nemico padre madre figlio figlia fratello sorella nonno nonna zio zia cugino nipote marito moglie sposo sposa signore signora dottore medico maestro professore studente alunno operaio pastore falegname fabbro muratore elettricista idraulico meccanico autista pilota marinaio soldato poliziotto pompiere giudice avvocato sindaco ministro presidente regina principe principessa vescovo prete frate suora monaco santo angelo anima spirito cuore mente corpo testa faccia occhio naso bocca orecchio collo spalla braccio mano dito gamba piede ginocchio gomito polso caviglia schiena petto pancia fianco coscia tallone unghia capello barba dente lingua labbro guancia fronte mento gola polmone fegato rene intestino stomaco cervello nervo vena osso muscolo pelle sangue sudore lacrima saliva tosse starnuto sbadiglio singhiozzo`.split(' ')
/* altre parole comuni: verbi, aggettivi e nomi di tutti i giorni */
const EXTRA2 = `amare andare aprire arrivare ascoltare aspettare aiutare ballare bere cadere cambiare cantare capire cercare chiamare chiedere chiudere cominciare comprare conoscere contare correre credere crescere cucinare dare decidere desiderare dire diventare dormire dovere entrare essere fare finire giocare guardare guidare imparare incontrare insegnare lasciare lavorare leggere mangiare mettere morire muovere nascere nuotare pagare parlare partire passare pensare perdere piacere piangere portare potere prendere preparare provare pulire restare ricevere ricordare ridere rimanere rispondere ritornare riuscire salire salutare sapere scrivere seguire sentire servire smettere sognare sperare spiegare stare studiare suonare svegliare tagliare tenere tornare trovare uscire usare vedere vendere venire vincere visitare vivere volare volere alto basso bello brutto buono cattivo grande piccolo lungo corto largo stretto pieno vuoto caldo freddo nuovo vecchio giovane felice triste allegro serio stanco malato sano forte debole veloce lento facile difficile semplice complicato chiaro scuro luminoso pulito sporco ricco povero caro libero occupato pronto sicuro pericoloso tranquillo rumoroso silenzioso famoso importante strano normale speciale diverso uguale simile vero falso giusto sbagliato possibile impossibile necessario utile inutile amore odio paura gioia dolore rabbia vergogna orgoglio invidia gelosia speranza fiducia rispetto onore gloria fama fortuna destino caso sorte miracolo mistero segreto bugia verita errore ragione torto diritto dovere legge regola ordine pace guerra battaglia vittoria sconfitta nemico alleato esercito capitano generale tempio moschea sinagoga basilica cappella altare croce campana organo coro preghiera messa funerale nascita morte vita api sai gia paga lava gala pino note foto telo feto rata tara cara falla alfa ara farla alla fante bollo morbo remo orlo casta asta cagna stanga targa ruga arata rugata lampada panda dalia palma loro giro logoro pollo colle capo pelo appello marcia amica spedale pesa grafo topo camera cera rima mena monta mago nota resta trina candito dicono resto maggio orale tempra opera rotta arto sauna radio sorda lavare calice passo sarto calendari maglio legno palato pianta talpa collo cesto salto ostello`.split(' ')
const DIZIONARIO = new Set([...PAROLE, ...CINQUE, ...EXTRA, ...EXTRA2].map(pulisci).filter(p => /^[a-z]{3,10}$/.test(p)))
const SEMI = 'finestra chitarra telefono montagna farfalla ombrello castagna tartaruga lampadina orologio cappello maglione pantaloni castello farmacia ospedale fotografo cameriere pescatore contadino formaggio temporale aeroporto dinosauro lavatrice passaporto calendario'.split(' ')

const conta = s => { const c = {}; for (const x of s) c[x] = (c[x] || 0) + 1; return c }
const formabile = (parola, lettere) => { const c = conta(lettere); for (const x of parola) { if (!c[x]) return false; c[x]-- } return true }
const puntiLettere = n => [0, 0, 0, 10, 20, 35, 55, 80, 110, 150, 200][n] || 200
const valideCon = lettere => [...DIZIONARIO].filter(p => p.length <= lettere.length && formabile(p, lettere))
/* indizi parola del giorno: 🟩 posto giusto, 🟨 c'è ma altrove, ⬛ non c'è (doppie gestite) */
const indizi = (tentativo, parola) => { const r = Array(5).fill('⬛'), resta = [...parola]; for (let i = 0; i < 5; i++) if (tentativo[i] === parola[i]) { r[i] = '🟩'; resta[i] = '' } for (let i = 0; i < 5; i++) if (r[i] === '⬛' && resta.includes(tentativo[i])) { r[i] = '🟨'; resta[resta.indexOf(tentativo[i])] = '' } return r.join('') }
const impronta = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
const parolaDelGiorno = (giorno, chat) => DEL_GIORNO[impronta(giorno + '|' + chat) % DEL_GIORNO.length]
const ieri = giorno => new Date(Date.parse(giorno + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10)
const lunediDi = giorno => { const t = Date.parse(giorno + 'T12:00:00Z'); return new Date(t - (new Date(t).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10) }

export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', G = { cat: 'giochi', gruppo: 1 }
  const fra = (g, sec, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { g.via(); bot.guasto('novita', e) }) }, sec * 1000); g.timer.unref?.() }
  bot.novita = { parolaDelGiorno, indizi, puntiLettere, formabile, valideCon, paroleGiorno: DEL_GIORNO, semiLettere: SEMI }

  /* ================= PAROLA DEL GIORNO =================
     Una parola per gruppo al giorno (diversa da gruppo a gruppo, così non si
     passa la soluzione), 6 tentativi a testa, una giocata conteggiata al giorno. */
  const PG = chat => bot.db.doc('parolagiorno', chat, { giorno: '', giocatori: {}, serie: {} })
  const pgOggi = chat => { const x = PG(chat), oggi = bot.oraLocale().giorno; if (x.giorno !== oggi) { x.giorno = oggi; x.giocatori = {}; bot.db.tocca('parolagiorno', chat) } return x }
  const classificaPG = x => Object.entries(x.giocatori).filter(([, v]) => v.finito).sort((a, b) => (b[1].vinto - a[1].vinto) || (a[1].tentativi.length - b[1].tentativi.length) || (a[1].t - b[1].t))
  bot.cmd(['paroladelgiorno', 'parolagiorno', 'pdg'], { ...G, pausa: 2, desc: 'La parola di oggi: 5 lettere, 6 tentativi, una giocata al giorno', uso: 'parola, oppure classifica' }, async m => {
    const x = pgOggi(m.chat), parola = parolaDelGiorno(x.giorno, m.chat), arg = pulisci(m.arg[0] || '')
    if (arg === 'classifica' || arg === 'top') { const l = classificaPG(x); return m.rispondi(l.length ? `🏆 *PAROLA DEL GIORNO · classifica di oggi*\n\n${l.slice(0, 15).map(([i, v], k) => `${['🥇', '🥈', '🥉'][k] || `${k + 1}.`} ${bot.nome(i)} · ${v.vinto ? `trovata in ${v.tentativi.length}` : 'non trovata'}${x.serie[i]?.n > 1 ? ` · 🔥 serie ${x.serie[i].n}` : ''}`).join('\n')}\n\nSi gioca con *${P()}paroladelgiorno*` : `🏆 Oggi non ha ancora finito nessuno.\nSi gioca con *${P()}paroladelgiorno*`) }
    const io = x.giocatori[m.chi] ||= { tentativi: [], finito: false, vinto: false, t: 0 }
    const quadro = () => io.tentativi.map(t => `${indizi(t, parola)}  ${t.toUpperCase()}`).join('\n')
    if (!arg) return m.rispondi(`🔤 *LA PAROLA DEL GIORNO*\n\n${io.tentativi.length ? quadro() + '\n\n' : ''}${io.finito ? (io.vinto ? `✅ Trovata in ${io.tentativi.length} tentativi. Domani una nuova parola!` : `😢 Era *${parola.toUpperCase()}*. Domani riprovi.`) : `Una parola di *5 lettere*, hai *${6 - io.tentativi.length} tentativi* rimasti.\nScrivi *${P()}paroladelgiorno* seguito dalla parola, per esempio *${P()}paroladelgiorno treno*\n🟩 posto giusto · 🟨 c’è ma altrove · ⬛ non c’è`}\n\nClassifica di oggi: *${P()}paroladelgiorno classifica*${x.serie[m.chi]?.n ? `\n🔥 La tua serie: ${x.serie[m.chi].n} ${x.serie[m.chi].n === 1 ? 'giorno' : 'giorni'} di fila` : ''}`)
    if (io.finito) return m.rispondi(`🔤 Hai già giocato oggi: ${io.vinto ? `trovata in ${io.tentativi.length}` : `era *${parola.toUpperCase()}*`}. Domani una nuova parola.`)
    if (!/^[a-z]{5}$/.test(arg)) return m.rispondi(`🔤 Serve una parola di *5 lettere*, per esempio *${P()}paroladelgiorno treno*`)
    if (io.tentativi.includes(arg)) return m.rispondi(`🔁 *${arg.toUpperCase()}* l’hai già provata: non conta come tentativo.`)
    io.tentativi.push(arg)
    if (arg === parola || io.tentativi.length >= 6) {
      io.finito = true; io.vinto = arg === parola; io.t = Date.now()
      const s = x.serie[m.chi] ||= { n: 0, ultimo: '' }
      if (io.vinto) { s.n = s.ultimo === ieri(x.giorno) ? s.n + 1 : 1; s.ultimo = x.giorno } else { s.n = 0; s.ultimo = '' }
      bot.db.tocca('parolagiorno', m.chat)
      if (io.vinto) { const premio = (7 - io.tentativi.length) * 50; m.u.soldi += premio; m.u.xp += 20; bot.db.tocca('utente', m.chi); await bot.emetti('vittoria', m); return m.rispondi(`${quadro()}\n\n🎉 *Trovata in ${io.tentativi.length}!* +${premio} ${d}${s.n > 1 ? `\n🔥 Serie: ${s.n} giorni di fila` : ''}\nClassifica: *${P()}paroladelgiorno classifica*`) }
      return m.rispondi(`${quadro()}\n\n😢 Era *${parola.toUpperCase()}*. Domani una nuova parola.\nClassifica: *${P()}paroladelgiorno classifica*`)
    }
    bot.db.tocca('parolagiorno', m.chat)
    return m.rispondi(`${quadro()}\n\nTentativi: ${io.tentativi.length}/6`)
  })

  /* ================= LETTERE A TEMPO =================
     Iscrizione 80 secondi (scrivi io), poi lettere date e 60 secondi per
     scrivere parole italiane vere formate con quelle lettere. Punti per lunghezza. */
  bot.cmd(['lettereatempo', 'sfidalettere', 'contoparole'], { ...G, pausa: 20, desc: 'Lettere a tempo: parole italiane con le lettere date, punti per lunghezza' }, async m => {
    const entrata = bot.ENTRATA ?? 80, gioco = bot.attesaLettere ?? 60, dentro = new Set([m.chi]); let fase = 'entra', lettere = '', valide = new Set()
    const punti = new Map(), parole = new Map()
    const fine = async () => {
      fase = 'finito'; g.via(); const l = [...punti].sort((a, b) => b[1] - a[1]), migliore = [...valide].sort((a, b) => b.length - a.length)[0]
      if (!l.length || !l[0][1]) return diceFine(`⏳ *TEMPO!* Nessuna parola valida.\nLa più lunga possibile era *${migliore}* (${puntiLettere(migliore.length)} punti).`)
      const premio = Math.min(400, l[0][1]), u = bot.utente(l[0][0]); u.soldi += premio; u.xp += 25; bot.db.tocca('utente', l[0][0])
      await bot.emetti('vittoria', { ...m, chi: l[0][0], u, nome: bot.nome(l[0][0]) })
      return diceFine(`⏳ *TEMPO! LETTERE A TEMPO*\n\n${l.slice(0, 10).map(([i, p], k) => `${['🥇', '🥈', '🥉'][k] || '▸'} ${tag(i)} · *${p}* punti (${(parole.get(i) || []).join(', ')})`).join('\n')}\n\n🏆 ${tag(l[0][0])} vince +${premio} ${d}\nLa più lunga possibile era *${migliore}*.`, l.slice(0, 10).map(x => x[0]))
    }
    const diceFine = (t, men = []) => bot.manda(m.chat, t, { menziona: men, auto: true })
    const parti = async () => {
      if (!g.vivo()) return; fase = 'gioco'
      let seme = scegli(SEMI); for (let i = 0; i < 10 && valideCon(seme).length < 8; i++) seme = scegli(SEMI); if (valideCon(seme).length < 8) seme = 'finestra'
      lettere = mescola([...seme]).join(''); valide = new Set(valideCon(seme))
      fra(g, gioco, fine)
      await diceFine(`🔠 *LETTERE A TEMPO · VIA!*\n\nLettere: *${[...lettere.toUpperCase()].join(' ')}*\n\nScrivete parole italiane formate con queste lettere (ogni lettera al massimo una volta per parola, minimo 3 lettere). Avete *${gioco} secondi*.\nPunti: 3 lettere 10 · 4→20 · 5→35 · 6→55 · 7→80 · 8→110 · 9→150\nSiete in ${dentro.size}: ${[...dentro].slice(0, 20).map(i => bot.nome(i)).join(', ')}`)
    }
    const g = bot.gara(m, entrata, parti); g.nome = 'lettereatempo'; g.apre = () => fase === 'entra'; g.g = [...dentro]
    g.testo = async (x, t) => {
      if (!g.vivo()) return
      if (fase === 'entra') { if (!vuole(t) && t !== 'io') return; if (!dentro.has(x.chi)) { dentro.add(x.chi); g.g = [...dentro] } return x.reagisci('🔠') }
      if (fase !== 'gioco' || !/^[a-z]{3,10}$/.test(t)) return
      if (!dentro.has(x.chi)) return x.reagisci('🙋')
      if (!valide.has(t)) return
      let mie = parole.get(x.chi); if (!mie) parole.set(x.chi, mie = []); if (mie.includes(t)) return x.reagisci('🔁')
      mie.push(t); punti.set(x.chi, (punti.get(x.chi) || 0) + puntiLettere(t.length))
      return x.reagisci(t.length >= 7 ? '🔥' : '✅')
    }
    g.annuncio = (await m.scrivi(`🔠 *LETTERE A TEMPO*\nScrivi *io* per entrare: hai *${entrata} secondi*. Poi vi do le lettere e avete ${gioco} secondi per scrivere parole italiane vere. Più sono lunghe, più punti valgono.`))?.key?.id
    if (entrata >= 60) bot.richiamo?.(m.chat, g, () => dentro, '🔠')
  })

  /* ================= ALBUM DEI RICORDI =================
     Solo frasi/momenti salvati apposta da un admin: niente chat intere, niente
     foto scaricate (delle foto si tiene solo il riferimento al messaggio). */
  const ALBUM = chat => bot.db.doc('albumgruppo', chat, { v: [], fuori: [], anniversari: false, ultimoAnn: '' })
  const dataIt = t => new Date(t).toLocaleDateString('it-IT', { timeZone: bot.cfg.fuso || 'Europe/Rome', day: 'numeric', month: 'long', year: 'numeric' })
  const rigaRicordo = (x, r, k) => `${k + 1}. «${r.testo}»\n     ${dataIt(r.quando)}${x.fuori.includes(r.da) ? '' : ` · salvato da ${bot.nome(r.da)}`}${r.foto ? ' · 📷 foto (riferimento al messaggio, non la conservo)' : ''}`
  const anniversariOggi = (chat, x) => { const o = bot.oraLocale(); return x.v.map((r, k) => [r, k]).filter(([r]) => { const p = bot.oraLocale(r.quando); return p.m === o.m && p.g === o.g && p.a < o.a && !x.fuori.includes(r.da) }) }
  const listaRicordi = (m, x) => x.v.length ? `📖 *L’ALBUM DEL GRUPPO* · ${x.v.length} ${x.v.length === 1 ? 'ricordo' : 'ricordi'}\n\n${x.v.slice(-30).map((r, i) => rigaRicordo(x, r, x.v.length - Math.min(30, x.v.length) + i)).join('\n')}${x.v.length > 30 ? `\n\n…e altri ${x.v.length - 30} più vecchi.` : ''}\n\nUn admin ne salva uno con *${P()}ricordo salva* seguito dalla frase.` : `📖 L’album è vuoto.\nUn admin salva un momento con *${P()}ricordo salva* seguito dalla frase, oppure rispondendo a un messaggio.`
  bot.cmd(['ricordo', 'ricordigruppo', 'albumgruppo'], { cat: 'gruppo', gruppo: 1, pausa: 5, desc: 'Album del gruppo: momenti e frasi salvati dagli admin', uso: 'salva frase, lista, togli 2, no' }, async m => {
    const x = ALBUM(m.chat), [prima, ...resto] = m.resto.split(/\s+/).filter(Boolean), a = pulisci(prima || ''), testo = resto.join(' ').trim()
    if (!a || a === 'lista' || a === 'album') return m.rispondi(listaRicordi(m, x))
    if (a === 'no' || a === 'nonvoglio') { if (!x.fuori.includes(m.chi)) x.fuori.push(m.chi); bot.db.tocca('albumgruppo', m.chat); return m.rispondi('🙈 Fatto: non ti salvo nell’album e il tuo nome non compare nei ricordi. Per ripensarci: *' + P() + 'ricordo sì*') }
    if (a === 'si') { x.fuori = x.fuori.filter(i => i !== m.chi); bot.db.tocca('albumgruppo', m.chat); return m.rispondi('📖 Fatto: puoi di nuovo finire nell’album.') }
    if (a === 'anniversari') {
      if (/^(on|si|accendi)$/.test(pulisci(testo)) || /^(off|no|spegni)$/.test(pulisci(testo))) { if (!m.vip) stop('🛡️ Gli anniversari automatici li decide un admin.'); x.anniversari = /^(on|si|accendi)$/.test(pulisci(testo)); bot.db.tocca('albumgruppo', m.chat); return m.rispondi(x.anniversari ? '🎂 Anniversari automatici accesi: la mattina vi ricordo i momenti di questo giorno, degli anni passati.' : '🎂 Anniversari automatici spenti. A mano: *' + P() + 'anniversari*') }
      const l = anniversariOggi(m.chat, x); return m.rispondi(l.length ? `🎂 *OGGI, NEGLI ANNI PASSATI*\n\n${l.map(([r, k]) => rigaRicordo(x, r, k)).join('\n')}` : '🎂 Oggi nessun anniversario nell’album.')
    }
    if (a === 'salva') {
      if (!m.vip) stop('🛡️ Nell’album salva solo un admin.')
      if (x.fuori.includes(m.chi)) stop('🙈 Hai chiesto di non finire nell’album: prima scrivi *' + P() + 'ricordo sì*')
      const citato = m.cit?.chi; if ((citato && x.fuori.includes(citato)) || m.citati.some(i => x.fuori.includes(i))) stop('🙈 Questa persona ha chiesto di non finire nell’album.')
      const foto = /image/i.test(m.tipo || m.cit?.tipo || '') ? { id: (m.tipo ? m.raw?.key?.id : m.cit?.raw?.key?.id) || '', chi: citato || m.chi } : null
      const frase = taglia((testo || m.cit?.testo || '').replace(/\s+/g, ' ').trim(), 280)
      if (!frase && !foto) stop(`📖 Scrivi la frase da salvare: *${P()}ricordo salva* seguito dal testo, oppure rispondi a un messaggio.`)
      if (/https?:\/\/|chat\.whatsapp\.com/i.test(frase) || /\d{9,}/.test(frase.replace(/\s/g, ''))) stop('📖 Nell’album niente link o numeri di telefono: solo la frase.')
      if (x.v.length >= 200) stop('📖 L’album è pieno (200 ricordi): togliene uno con *' + P() + 'ricordo togli* e il numero.')
      x.v.push({ testo: frase || 'Foto del gruppo', da: m.chi, quando: Date.now(), ...(foto ? { foto } : {}) }); bot.db.tocca('albumgruppo', m.chat)
      return m.rispondi(`📖 Salvato nell’album, ricordo numero *${x.v.length}*.\n«${frase || 'Foto del gruppo'}»${foto ? '\n📷 Della foto tengo solo il riferimento al messaggio: non la scarico e non posso rimostrarla.' : ''}`)
    }
    if (a === 'togli' || a === 'cancella' || a === 'elimina') {
      if (!m.vip) stop('🛡️ Dall’album toglie solo un admin.')
      const n = parseInt(testo, 10); if (!x.v[n - 1]) stop(`📖 Quale? Guarda i numeri con *${P()}ricordigruppo*`)
      const [via] = x.v.splice(n - 1, 1); bot.db.tocca('albumgruppo', m.chat); return m.rispondi(`🗑️ Tolto dall’album: «${via.testo}»`)
    }
    return m.rispondi(`📖 *ALBUM DEL GRUPPO*\n▸ *${P()}ricordigruppo* la lista\n▸ *${P()}ricordo salva* e la frase (admin)\n▸ *${P()}ricordo togli 2* (admin)\n▸ *${P()}ricordo no* non voglio finirci · *${P()}ricordo sì* ripensamento\n▸ *${P()}anniversari* i momenti di oggi, anni fa`)
  })
  bot.cmd(['anniversari', 'unannofa'], { cat: 'gruppo', gruppo: 1, pausa: 10, desc: 'I ricordi dell’album di questo giorno, negli anni passati' }, m => {
    const x = ALBUM(m.chat), l = anniversariOggi(m.chat, x)
    return m.rispondi(l.length ? `🎂 *OGGI, NEGLI ANNI PASSATI*\n\n${l.map(([r, k]) => rigaRicordo(x, r, k)).join('\n')}` : '🎂 Oggi nessun anniversario nell’album. I ricordi si salvano con *' + P() + 'ricordo salva* (admin).')
  })

  /* ================= REPORT SETTIMANALE ADMIN =================
     Solo contatori che esistono già: messaggi della settimana (membro.sw),
     entrate (membro.entrato), avvertimenti con data, giochi/vittorie della
     sfida gruppi (gruppisett). Le gemme sono una foto di adesso, non un flusso:
     un contatore settimanale dell’economia non esiste e non lo invento. */
  const report = (chat, lunedi, etichetta) => {
    const [a, me, gi] = lunedi.split('-').map(Number), da = istante(a, me, gi, 0, 0, bot.cfg.fuso), fino = da + 7 * 864e5
    let messaggi = 0, attivi = 0, contati = 0, gemme = 0; const top = [], nuovi = []; let warn = 0, warnPersone = 0
    for (const i of bot.membri(chat)) {
      if (bot.isIo(i)) continue
      const mb = bot.db.leggi('membro', chat + '|' + i), u = bot.db.leggi('utente', i)
      if (u) gemme += (u.soldi || 0) + (u.banca || 0)
      if (!mb) continue
      if (mb.sw?.s === lunedi) { contati++; messaggi += mb.sw.n || 0; if (mb.sw.n >= 3) attivi++; if (mb.sw.n) top.push([i, mb.sw.n]) }
      if (mb.entrato >= da && mb.entrato < fino) nuovi.push(i)
      const w = (mb.warn || []).filter(x => x.t >= da && x.t < fino).length; warn += w; if (w) warnPersone++
    }
    top.sort((x, y) => y[1] - x[1])
    const gs = bot.db.leggi('gruppisett', chat), giochi = gs?.s === lunedi ? gs : null
    const consigli = []
    if (attivi < 3) consigli.push('Poca gente attiva: un gioco insieme riaccende la chat, prova *' + P() + 'votagioco* o *' + P() + 'lettereatempo*.')
    if (nuovi.length) consigli.push(`${nuovi.length === 1 ? 'C’è una persona nuova' : `Ci sono ${nuovi.length} persone nuove`}: un benvenuto e le regole aiutano a restare.`)
    if (warn >= 3) consigli.push('Avvertimenti in crescita: controlla le protezioni con *' + P() + 'funzioni* e chi li ha presi con *' + P() + 'listawarn*.')
    if (giochi && !giochi.giochi) consigli.push('Nessun gioco questa settimana: la parola del giorno è un buon inizio, *' + P() + 'paroladelgiorno*.')
    if (!consigli.length) consigli.push('Settimana tranquilla: niente da sistemare. Un ricordo nell’album ogni tanto fa bene al gruppo.')
    return `📊 *REPORT ${etichetta}*\nSettimana dal ${lunedi.split('-').reverse().join('/')}\n\n💬 Messaggi: *${contati ? num(messaggi) : 'non conteggiati'}* · persone attive (almeno 3 messaggi): *${attivi}*\n👋 Nuovi membri: *${nuovi.length}*${nuovi.length ? ` (${nuovi.slice(0, 10).map(i => bot.nome(i)).join(', ')})` : ''}\n⚠️ Avvertimenti: *${warn}*${warnPersone ? ` a ${warnPersone} ${warnPersone === 1 ? 'persona' : 'persone'}` : ''}\n🎮 Giochi aperti: *${giochi ? giochi.giochi : 'non conteggiati'}* · vittorie: *${giochi ? giochi.vinte : '—'}*\n💎 Gemme dei membri adesso (foto del momento, non della settimana): *${num(gemme)}*\n${top.length ? `\n🏅 Chi ha scritto di più: ${top.slice(0, 3).map(([i, n]) => `${bot.nome(i)} (${num(n)})`).join(' · ')}\n` : ''}\n💡 *Consigli*\n${consigli.map(c => '▸ ' + c).join('\n')}`
  }
  bot.cmd(['reportsettimana', 'reportsettimanale', 'reportgruppo'], { cat: 'admin', gruppo: 1, admin: 1, pausa: 10, desc: 'Report della settimana per gli admin: attività, nuovi, avvertimenti, giochi', uso: 'on, off' }, m => {
    const a = pulisci(m.arg[0] || ''), x = bot.db.doc('reportsett', m.chat, { on: false, ultimo: '' })
    if (/^(on|si|accendi)$/.test(a) || /^(off|no|spegni)$/.test(a)) { x.on = /^(on|si|accendi)$/.test(a); bot.db.tocca('reportsett', m.chat); return m.rispondi(x.on ? '📊 Report automatico acceso: il lunedì mattina vi mando il report della settimana appena finita. Per spegnerlo: *' + P() + 'reportsettimana off*' : '📊 Report automatico spento. A mano quando vuoi: *' + P() + 'reportsettimana*') }
    return m.rispondi(report(m.chat, lunediDi(bot.oraLocale().giorno), 'DELLA SETTIMANA IN CORSO') + `\n\n_Invio automatico del lunedì: ${x.on ? 'acceso' : 'spento'} (${P()}reportsettimana ${x.on ? 'off' : 'on'})_`)
  })

  /* lavori automatici: anniversari e report del lunedì, solo se un admin li ha accesi (spenti di base) */
  bot.ogniMinuto(async () => {
    const o = bot.oraLocale(); if (o.h < 9) return
    const lunedi = lunediDi(o.giorno), scorsa = new Date(Date.parse(lunedi + 'T12:00:00Z') - 7 * 864e5).toISOString().slice(0, 10)
    for (const chat of bot.gruppi.keys()) {
      if (bot.bacheca?.(chat) || bot.db.leggi('chat', chat)?.spento) continue
      const alb = bot.db.leggi('albumgruppo', chat)
      if (alb?.anniversari && alb.ultimoAnn !== o.giorno) { const l = anniversariOggi(chat, alb); alb.ultimoAnn = o.giorno; bot.db.tocca('albumgruppo', chat); if (l.length) await bot.manda(chat, `🎂 *OGGI, NEGLI ANNI PASSATI*\n\n${l.map(([r, k]) => rigaRicordo(alb, r, k)).join('\n')}`, { auto: true }) }
      const rep = bot.db.leggi('reportsett', chat)
      if (rep?.on && o.giorno === lunedi && rep.ultimo !== lunedi) { rep.ultimo = lunedi; bot.db.tocca('reportsett', chat); await bot.manda(chat, report(chat, scorsa, 'DELLA SETTIMANA APPENA FINITA'), { auto: true }) }
    }
  })
}
