// Da dove parte ogni storia: posto, momento e imprevisto pescati a caso. Migliaia di incroci, così l'IA non ricomincia mai dallo stesso punto.
import { scegli } from './util.js'
const due = t => t.trim().split('\n').map(r => r.trim().split('|'))
export const SPUNTI = {
  villa: {
    posti: due(`Il faro spento|un faro abbandonato in mezzo al mare
      La funivia|una cabina della funivia ferma a metà nella nebbia
      Il teatro vuoto|un teatro chiuso dove il sipario è già alzato
      L’ospedale vecchio|un ospedale dismesso con una sola stanza illuminata
      La casa in affitto|una casa per le vacanze con una porta che nelle foto non c’era
      Il cinema di paese|un vecchio cinema che proietta un film senza titolo
      Il convento|un convento in montagna dove nessuno risponde
      Il museo delle cere|un museo delle cere dopo la chiusura
      La biblioteca|una biblioteca sotterranea con un libro sempre aperto
      Il supermercato|un supermercato di notte con le porte bloccate
      Il traghetto|un traghetto senza equipaggio nella nebbia
      La galleria|una galleria della vecchia ferrovia che sembra non finire
      Il palazzo a metà|un palazzo mai finito dove a un piano c’è gente
      La diga|la sala macchine di una diga abbandonata
      Il campeggio|un campeggio fuori stagione con una sola tenda accesa
      L’acquario|un acquario chiuso con le vasche ancora piene
      La lavanderia|una lavanderia aperta tutta la notte in una strada deserta
      Il paese vuoto|un paese disabitato con le tavole ancora apparecchiate
      La radio locale|gli studi di una radio che trasmette senza nessuno
      La cantina|una cantina più grande della casa che ha sopra
      Il parcheggio|un parcheggio sotterraneo dove manca il piano da cui siete scesi
      La serra|una serra enorme piena di piante che si spostano
      La stazione sciistica|un rifugio isolato da una bufera
      L’autogrill|un autogrill su un’uscita che non è sulla mappa`),
    cose: due(`Uno in più|vi contate e siete uno in più
      Qualcuno bussa|qualcuno bussa da dentro un armadio
      Le tre e dodici|tutti gli orologi sono fermi alla stessa ora
      Il messaggio vocale|ricevete un vocale mandato da uno di voi, tra un’ora
      Il custode|un custode gentile insiste perché restiate
      La stanza in più|una stanza cambia posto ogni volta che vi girate
      Non parlate|qualcosa vi trova solo se fate rumore
      La lista dei nomi|trovate un registro con i vostri nomi già scritti
      Il gioco dei bambini|dei giochi si accendono uno alla volta davanti a voi
      Luce verde|una luce si spegne ogni volta che qualcosa si avvicina
      Il vicino|qualcuno imita le vostre voci
      L’inquilino|una persona abita qui di nascosto da anni
      Il quadro|un quadro mostra quello che succederà tra poco
      Le impronte|delle impronte bagnate arrivano fino a voi e si fermano`)
  },
  avventura: {
    posti: due(`Il relitto|un relitto pieno di stanze ancora asciutte in fondo al mare
      La città nella sabbia|una città che riemerge dal deserto una volta ogni cento anni
      Il dirigibile|un dirigibile che perde quota sopra le montagne
      Il vulcano|la bocca di un vulcano che si sta svegliando
      La foresta sospesa|una foresta dove si cammina solo sui rami
      Il ghiacciaio|un ghiacciaio che si apre sotto i piedi
      La biblioteca segreta|una biblioteca scavata dentro una montagna
      Il mercato galleggiante|un mercato di barche dove si vende di tutto
      La luna di Giove|una base su una luna ghiacciata di Giove
      Il labirinto|un labirinto di siepi alto dieci metri
      Il fiume al contrario|un fiume che scorre verso la sorgente
      Il castello inclinato|un castello che scivola piano verso il mare
      La miniera di sale|una miniera di sale con un lago al centro
      L’isola che cammina|un’isola che ogni notte si sposta
      Il treno nel deserto|un treno carico d’oro fermo tra le dune
      La cascata|una grotta nascosta dietro una cascata
      Il passo di montagna|un passo di montagna chiuso da una tempesta
      Il tempio sommerso|un tempio che si riempie d’acqua con la marea
      La corsa in mongolfiera|una gara di mongolfiere finita fuori rotta
      La nave dei pirati|una nave pirata dove l’equipaggio ha appena litigato
      Il giardino gigante|un giardino dove siete diventati alti tre centimetri
      Il ponte infinito|un ponte antico lungo due giorni di cammino`),
    cose: due(`L’ultima chiave|serve una chiave che qualcuno di vicino a voi ha già preso
      La mappa bugiarda|la mappa cambia ogni volta che la aprite
      I rivali|un’altra squadra è arrivata un’ora prima
      Prima del tramonto|al tramonto si chiude tutto per un anno
      La guida|la vostra guida sa più di quello che dice
      Il peso giusto|per passare bisogna lasciare qualcosa
      L’animale strano|un animale mai visto ha deciso di seguirvi
      Il messaggio in bottiglia|qualcuno chiede aiuto da un posto vicino
      Scorte finite|avete acqua e luce per poche ore
      La leggenda|una leggenda del posto si sta rivelando vera
      Il guardiano|un guardiano fa domande e non accetta scuse
      Il guasto|si rompe la cosa che vi serviva per tornare`)
  },
  thriller: {
    posti: due(`Il casinò|un casinò durante la serata più ricca dell’anno
      L’ascensore|un grattacielo bloccato con gli ascensori fuori controllo
      Il treno blindato|un treno che trasporta qualcosa di cui nessuno parla
      L’ambasciata|un ricevimento in un’ambasciata
      La crociera|una nave da crociera senza segnale
      L’asta|un’asta privata dove si vendono segreti
      Il laboratorio|un laboratorio dove è sparita una provetta
      Il porto|un porto di notte, tra migliaia di container
      Lo studio televisivo|una diretta televisiva che non si può interrompere
      L’aeroporto|un aeroporto chiuso per neve
      La banca|il caveau di una banca nel fine settimana
      L’hotel di lusso|un hotel dove tutti usano un nome falso
      Il tribunale|un tribunale la notte prima della sentenza
      La metropolitana|una metropolitana ferma sotto il fiume
      Il matrimonio|un matrimonio dove uno degli invitati non è invitato
      La villa sul lago|una villa sorvegliata sul lago
      Il teatro dell’opera|un teatro dell’opera durante la prima
      La fabbrica|una fabbrica di orologi con una stanza che non risulta
      Il ristorante|un ristorante chiuso solo per voi
      Il confine|una strada di montagna a pochi chilometri dal confine`),
    cose: due(`La chiavetta|avete addosso una chiavetta che tutti cercano
      Undici minuti|tra undici minuti salta la corrente
      Il doppio gioco|uno dei contatti lavora per gli altri
      Nome sbagliato|vi hanno scambiati per altre persone
      La telefonata|qualcuno al telefono vi dice cosa fare, e finora ha avuto ragione
      Il testimone|dovete portare fuori una persona senza farla notare
      La copia|l’oggetto rubato è una copia, quello vero è ancora qui
      Il ricatto|qualcuno ha una vostra foto e vuole un favore
      La talpa|ogni vostra mossa la conoscono già
      Il codice|ogni ora cambia un codice, e voi avete quello vecchio
      Niente armi|dovete riuscirci senza farvi vedere da nessuno
      L’ultimo favore|era un lavoro facile, l’ultimo, e non lo è`)
  }
}
const QUANDO = ['di notte, sotto una pioggia fortissima', 'all’alba', 'durante un blackout', 'la notte di Capodanno', 'in pieno agosto, senza un’anima in giro', 'durante una festa che sta finendo', 'con la nebbia che non fa vedere niente', 'nell’ora in cui cambia il turno', 'un attimo prima della chiusura', 'mentre fuori nevica', 'in una domenica troppo silenziosa', 'con un temporale che si avvicina']
/** uno spunto mai usato di recente: `usati` sono i titoli già passati */
export const spunto = (tipo, usati = []) => { const S = SPUNTI[tipo], no = new Set(usati), tutti = [...S.posti, ...S.cose], liberi = tutti.filter(x => !no.has(x[0].toLowerCase())), k = scegli(liberi.length ? liberi : tutti), p = S.posti.includes(k) ? k : scegli(S.posti), c = p === k ? scegli(S.cose) : k, q = scegli(QUANDO), t = k[0], M = x => x[0].toUpperCase() + x.slice(1); return { titolo: t, luogo: `${p[1]}, ${q}`, imprevisto: c[1], sotto: `${M(p[1])}. ${M(c[1])}.` } }
