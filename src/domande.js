// Domande di tutta Italia e di ogni argomento. Forma: domanda|giusta|sbagliata|sbagliata|sbagliata. Solo cose certe, che non cambiano nel tempo.
const leggi = t => t.trim().split('\n').map(r => { const [d, g, ...s] = r.split('|'); return { d, g, s } })
export const QUIZ_ITALIA = leggi(`In quale città si trova il Colosseo?|Roma|Verona|Napoli|Milano
In quale città si trova la Mole Antonelliana?|Torino|Genova|Milano|Bologna
In quale città si trova il Ponte di Rialto?|Venezia|Firenze|Verona|Pisa
In quale città si trova Ponte Vecchio?|Firenze|Roma|Venezia|Pavia
In quale città si trova Piazza del Plebiscito?|Napoli|Palermo|Bari|Roma
In quale città si trovano le due torri degli Asinelli e Garisenda?|Bologna|Modena|Siena|Parma
In quale città si corre il Palio in Piazza del Campo?|Siena|Arezzo|Pisa|Lucca
In quale città è ambientata la storia di Romeo e Giulietta?|Verona|Venezia|Padova|Mantova
Quale città è chiamata «città dei Sassi»?|Matera|Lecce|Alberobello|Ragusa
In quale paese si trovano i famosi trulli?|Alberobello|Ostuni|Polignano a Mare|Gallipoli
In quale regione si trova Alberobello?|Puglia|Basilicata|Sicilia|Campania
In quale città si trova la Valle dei Templi?|Agrigento|Siracusa|Catania|Paestum
Vicino a quale città si trova il vulcano Etna?|Catania|Palermo|Napoli|Messina
Quale vulcano distrusse Pompei?|Vesuvio|Etna|Stromboli|Vulcano
Qual è il capoluogo della Sardegna?|Cagliari|Sassari|Nuoro|Olbia
Qual è il capoluogo del Molise?|Campobasso|Isernia|Termoli|Pescara
Qual è il capoluogo della Basilicata?|Potenza|Matera|Melfi|Salerno
Qual è il capoluogo dell'Abruzzo?|L'Aquila|Pescara|Teramo|Chieti
Qual è il capoluogo dell'Umbria?|Perugia|Terni|Assisi|Orvieto
Qual è il capoluogo delle Marche?|Ancona|Pesaro|Macerata|Ascoli Piceno
Qual è il capoluogo della Calabria?|Catanzaro|Reggio Calabria|Cosenza|Crotone
Qual è il capoluogo del Friuli-Venezia Giulia?|Trieste|Udine|Gorizia|Pordenone
Qual è il fiume più lungo d'Italia?|Po|Tevere|Adige|Arno
Quale fiume attraversa Firenze?|Arno|Tevere|Po|Adige
Quale fiume attraversa Torino?|Po|Ticino|Adda|Tevere
Quale fiume attraversa Verona?|Adige|Po|Piave|Arno
Qual è il lago più grande d'Italia?|Lago di Garda|Lago Maggiore|Lago di Como|Trasimeno
Qual è la montagna più alta delle Alpi?|Monte Bianco|Monte Rosa|Cervino|Gran Sasso
Qual è la regione italiana più grande?|Sicilia|Piemonte|Sardegna|Lombardia
Qual è la regione italiana più piccola?|Valle d'Aosta|Molise|Liguria|Umbria
Qual è lo Stato più piccolo del mondo?|Città del Vaticano|San Marino|Monaco|Malta
Quale piccolo Stato si trova tra Emilia-Romagna e Marche?|San Marino|Città del Vaticano|Andorra|Liechtenstein
Quale stretto separa la Sicilia dalla Calabria?|Stretto di Messina|Stretto di Gibilterra|Canale di Otranto|Bocche di Bonifacio
In quale regione si trovano le Cinque Terre?|Liguria|Toscana|Sardegna|Campania
In quale regione si trova la Costa Smeralda?|Sardegna|Sicilia|Puglia|Liguria
In quale regione si trova il Salento?|Puglia|Sicilia|Calabria|Lazio
In quale regione si trova la Costiera Amalfitana?|Campania|Lazio|Puglia|Sicilia
A quale arcipelago appartiene Lampedusa?|Pelagie|Eolie|Tremiti|Egadi
A quale arcipelago appartiene Stromboli?|Eolie|Egadi|Pelagie|Tremiti
Di quale regione fa parte l'isola d'Elba?|Toscana|Lazio|Liguria|Sardegna
In quale città si trova la Fontana di Trevi?|Roma|Tivoli|Napoli|Bologna
In quale città si trova il Teatro alla Scala?|Milano|Venezia|Parma|Torino
In quale città si trova la Reggia più grande d'Italia, voluta dai Borbone?|Caserta|Monza|Torino|Mantova
Quale città è famosa per il carnevale con i carri di cartapesta giganti?|Viareggio|Rimini|Como|Trento
In quale città si tiene il Festival della Canzone Italiana?|Sanremo|Rimini|Genova|Taormina
In quale città è nata la pizza Margherita?|Napoli|Roma|Salerno|Palermo
Di quale città è tipico il pesto?|Genova|Napoli|Bari|Ancona
Di quale città è tipico il panettone?|Milano|Verona|Torino|Brescia
Quale città era la capitale d'Italia nel 1861?|Torino|Firenze|Roma|Milano
Quale città fu capitale d'Italia prima di Roma?|Firenze|Napoli|Milano|Venezia
In che anno è nata l'Italia unita?|1861|1870|1848|1915
In che anno gli italiani scelsero la Repubblica?|1946|1948|1945|1943
Quale giorno si festeggia la Repubblica Italiana?|2 giugno|25 aprile|1 maggio|4 novembre
Chi guidò la spedizione dei Mille?|Garibaldi|Cavour|Mazzini|Napoleone
Chi ha scritto la Divina Commedia?|Dante Alighieri|Petrarca|Boccaccio|Manzoni
Chi ha affrescato la volta della Cappella Sistina?|Michelangelo|Leonardo da Vinci|Giotto|Botticelli
Chi ha dipinto la Nascita di Venere?|Botticelli|Tiziano|Raffaello|Caravaggio
Chi ha scritto Pinocchio?|Carlo Collodi|Gianni Rodari|Edmondo De Amicis|Italo Calvino
Chi ha scritto Il fu Mattia Pascal?|Luigi Pirandello|Italo Svevo|Giovanni Verga|Umberto Eco
Chi ha composto l'Aida?|Giuseppe Verdi|Giacomo Puccini|Gioachino Rossini|Vincenzo Bellini
A chi è legata l'invenzione della radio?|Guglielmo Marconi|Alessandro Volta|Thomas Edison|Antonio Meucci
Chi fu costretto a rinnegare che la Terra gira intorno al Sole?|Galileo Galilei|Isaac Newton|Albert Einstein|Cristoforo Colombo
In quale città gioca la Fiorentina?|Firenze|Siena|Pisa|Livorno
Quale squadra è chiamata «la Vecchia Signora»?|Juventus|Inter|Milan|Torino
In quale città giocano Genoa e Sampdoria?|Genova|La Spezia|Savona|Torino
Quale squadra gioca in casa allo stadio Maradona?|Napoli|Roma|Salernitana|Lazio
Di che colore è la maglia del leader del Giro d'Italia?|Rosa|Gialla|Verde|Rossa
In quale città c'è un famoso circuito di Formula 1?|Monza|Bergamo|Verona|Perugia
Quale casa produce la Vespa?|Piaggio|Ducati|Fiat|Lambretta
In quale città è nata la Fiat?|Torino|Milano|Modena|Bologna
Qual è il simbolo della Ferrari?|Un cavallino rampante|Un toro|Un leone|Un tridente`)
export const QUIZ_MONDO = leggi(`Qual è la capitale della Francia?|Parigi|Lione|Marsiglia|Nizza
Qual è la capitale del Portogallo?|Lisbona|Porto|Madrid|Faro
Qual è la capitale del Canada?|Ottawa|Toronto|Montréal|Vancouver
Qual è la capitale del Brasile?|Brasilia|Rio de Janeiro|San Paolo|Salvador
Qual è la capitale della Turchia?|Ankara|Istanbul|Smirne|Antalya
In quale città si trova il Big Ben?|Londra|Dublino|Edimburgo|New York
In quale Paese si trova Machu Picchu?|Perù|Messico|Bolivia|Cile
In quale Paese si trovano le piramidi di Giza?|Egitto|Marocco|Turchia|Grecia
In quale continente si trova il deserto del Sahara?|Africa|Asia|Oceania|America
Qual è il Paese più grande del mondo?|Russia|Canada|Cina|Stati Uniti
Quanti sono gli Stati degli Stati Uniti?|50|52|48|51
Qual è il pianeta più vicino al Sole?|Mercurio|Venere|Terra|Marte
Quanti sono i pianeti del sistema solare?|8|9|7|10
Qual è l'animale più grande del mondo?|Balenottera azzurra|Elefante africano|Squalo balena|Giraffa
Quale animale è il più alto del mondo?|Giraffa|Elefante|Struzzo|Cammello
Quante zampe ha un ragno?|8|6|10|12
Quale uccello non sa volare?|Struzzo|Aquila|Gabbiano|Rondine
Quale organo pompa il sangue?|Cuore|Fegato|Polmoni|Reni
Qual è l'osso più lungo del corpo umano?|Femore|Tibia|Omero|Colonna vertebrale
Qual è la formula chimica dell'acqua?|H2O|CO2|O2|NaCl
A quanti gradi bolle l'acqua al livello del mare?|100|90|80|120
Quale metallo è liquido a temperatura ambiente?|Mercurio|Piombo|Ferro|Argento
Ogni quanti anni si tengono i Mondiali di calcio?|4|2|3|5
Quanti anelli ha il simbolo delle Olimpiadi?|5|4|6|7
In quale sport si usa la parola «ace»?|Tennis|Calcio|Nuoto|Ciclismo
Quanti giocatori ha in campo una squadra di basket?|5|6|7|11
Quante sono le note musicali, dal do al si?|7|8|6|9
Di quale città erano i Beatles?|Liverpool|Londra|Manchester|Dublino
Chi cantava nei Queen?|Freddie Mercury|David Bowie|Mick Jagger|Elton John
Chi ha dipinto Guernica?|Pablo Picasso|Salvador Dalí|Claude Monet|Joan Miró
Chi ha dipinto la Notte stellata?|Vincent van Gogh|Claude Monet|Paul Gauguin|Edvard Munch
Chi ha scritto Romeo e Giulietta?|William Shakespeare|Charles Dickens|Oscar Wilde|Victor Hugo
In quale anno Colombo arrivò in America?|1492|1498|1510|1453
In quale anno affondò il Titanic?|1912|1905|1920|1898
In quale anno finì la Seconda guerra mondiale?|1945|1943|1946|1939
Di quale nazione era Napoleone imperatore?|Francia|Italia|Austria|Spagna
Qual è la moneta del Giappone?|Yen|Yuan|Won|Dollaro
Qual è la moneta del Regno Unito?|Sterlina|Euro|Dollaro|Corona
Quanti colori ha di solito l'arcobaleno, per tradizione?|7|6|5|8
Quale colore si ottiene mescolando blu e giallo?|Verde|Viola|Arancione|Marrone
Quanti lati ha un esagono?|6|5|7|8
Quanto fa la somma degli angoli di un triangolo?|180 gradi|90 gradi|360 gradi|270 gradi
Quanti giorni ha un anno bisestile?|366|365|364|367
Quale mese può avere 29 giorni?|Febbraio|Aprile|Giugno|Novembre
Quale frutto cadde, secondo la leggenda, davanti a Newton?|Una mela|Una pera|Un fico|Un'arancia
Chi è il re degli dèi nella mitologia greca?|Zeus|Ares|Apollo|Poseidone
Chi uccise il Minotauro?|Teseo|Ercole|Achille|Ulisse
Come si chiama la moglie di Ulisse?|Penelope|Elena|Circe|Medea
Quale Paese ha regalato la Statua della Libertà agli Stati Uniti?|Francia|Inghilterra|Italia|Spagna
In quale Paese è nato il sushi come lo conosciamo?|Giappone|Cina|Thailandia|Corea del Sud
Quale strada famosa si attraversa sulle strisce nella copertina dei Beatles?|Abbey Road|Oxford Street|Penny Lane|Baker Street`)
/* posti d'Italia da indovinare con tre indizi: dal più difficile al più facile */
export const POSTI_ITALIA = `Colosseo||Ha ospitato folle immense e oggi è pieno di turisti|È un anfiteatro ovale|È il simbolo di Roma
Fontana di Trevi|trevi|Chi le dà le spalle spera di tornare|Ci finiscono dentro tantissime monete|È a Roma e c’è una scena famosa della Dolce Vita
Torre di Pisa|torre pendente,pisa|Il suo difetto l’ha resa famosa|Tutti fanno la stessa foto con le mani avanti|Pende da un lato, a Pisa
Venezia||Qui l’autobus galleggia|A volte per camminare servono gli stivali|Ha canali, gondole e un carnevale famoso
Ponte di Rialto|rialto|Un tempo era di legno|Attraversa il Canal Grande|È il ponte più famoso di Venezia
Ponte Vecchio||Ha le botteghe addosso|Vendono soprattutto gioielli|Attraversa l’Arno a Firenze
Duomo di Milano|duomo milano|Ci hanno messo secoli a finirlo|È pieno di guglie|In cima c’è la Madonnina
Teatro alla Scala|scala|Qui si applaude, ma si fischia anche|La prima è il 7 dicembre|È il teatro d’opera di Milano
Mole Antonelliana|mole|Doveva essere una sinagoga|Dentro c’è il Museo del Cinema|È il simbolo di Torino
Arena di Verona|arena|È romana ma ci cantano ancora|D’estate ospita opera e concerti|È nella città di Romeo e Giulietta
Balcone di Giulietta|giulietta|Ci vanno gli innamorati|Nel cortile c’è una statua di bronzo|È nella casa più romantica di Verona
Pompei||Il tempo qui si è fermato in un giorno|Era una città romana|L’ha sepolta il Vesuvio
Vesuvio||Dorme, ma lo controllano giorno e notte|Si vede da tutto il golfo|È il vulcano di Napoli
Etna||I catanesi la chiamano come una persona di famiglia|Ogni tanto sporca di nero le macchine|È il vulcano attivo più alto d’Europa
Stromboli||Di notte si accende|È un’isola delle Eolie|È un vulcano in mezzo al mare
Matera|sassi di matera,sassi|Ha fatto da set a tanti film|Le case sono scavate nella roccia|È famosa per i Sassi
Alberobello|trulli|Sembra un paese delle fiabe|I tetti sono a cono|È il paese dei trulli
Capri||Ci arrivi solo in barca|È famosa per una piazzetta|Ha i Faraglioni e la Grotta Azzurra
Cinque Terre||Si visitano bene in treno o a piedi|Sono paesi colorati a picco sul mare|Una si chiama Vernazza, un’altra Monterosso
Portofino||È piccolissima ma la conosce il mondo|Al porto ci sono più yacht che abitanti|È in Liguria, vicino a Santa Margherita
Piazza del Campo|siena|Ha la forma di una conchiglia|Due volte l’anno la riempiono di terra|Ci si corre il Palio di Siena
Torre degli Asinelli|asinelli,due torri|Chi studia lì dice che salirci porta sfortuna|Ha una compagna più bassa e storta|È a Bologna
Reggia di Caserta|reggia,caserta|Ha più di mille stanze|Il giardino è lungo chilometri|La vollero i Borbone vicino a Napoli
Valle dei Templi|agrigento|Qui la Grecia è in Italia|Le colonne al tramonto diventano d’oro|È ad Agrigento
Teatro Antico di Taormina|taormina|Dietro il palco c’è il panorama più bello|Lo iniziarono i Greci|È in Sicilia, con l’Etna sullo sfondo
Lampedusa||È più vicina all’Africa che alla Sicilia|Ha la spiaggia dei Conigli|È la più grande delle Pelagie
Costa Smeralda|porto cervo|D’estate un caffè costa come una cena|Il mare è di un verde famoso|È in Sardegna
Lago di Garda|garda|Bagna tre regioni diverse|Ci sono Sirmione e Riva|È il lago più grande d’Italia
Lago di Como|como|Ha la forma di una Y rovesciata|Ci hanno casa le star del cinema|Ci si specchia Bellagio
Cervino||È metà nostro e metà svizzero|Ha la forma di una piramide|Si vede da Breuil
Monte Bianco||Ci si passa sotto in macchina|È tra Italia e Francia|È la cima più alta delle Alpi
Tre Cime di Lavaredo|lavaredo,tre cime|Al tramonto diventano rosa|Sono tre e si fotografano insieme|Sono il simbolo delle Dolomiti
San Marino||Per entrarci cambi Stato senza accorgertene|Ha tre torri su un monte|È una repubblica dentro l’Italia
Piazza San Pietro|san pietro,vaticano|È abbracciata da un colonnato|La domenica qualcuno parla dalla finestra|È nel Vaticano
Castel del Monte||È finito su una moneta|È tutto ottagonale|È il castello di Federico II in Puglia
Polignano a Mare|polignano|Si tuffano dalle terrazze|È nato qui Domenico Modugno|È un paese pugliese a picco sul mare
Rimini||D’inverno dorme, d’estate non dorme mai|È la città di Fellini|È la capitale della riviera romagnola
Assisi||È un posto di pace|Ci vanno pellegrini da tutto il mondo|È la città di San Francesco
Ponte dei Sospiri|sospiri|Il nome sembra romantico ma non lo è|Lo attraversavano i prigionieri|È a Venezia, vicino a San Marco
Bronzi di Riace|bronzi|Li trovò un sub nel 1972|Sono due e non sono mai usciti insieme a cena|Sono i guerrieri di bronzo di Reggio Calabria
Tropea||Ha un santuario su uno scoglio|È sulla Costa degli Dei|È famosa anche per la cipolla rossa
Stadio San Siro|san siro,meazza|Ci litigano due tifoserie della stessa città|Si chiama anche Meazza|È lo stadio di Milano
Autodromo di Monza|monza|Lì si va più veloci che altrove|È dentro un parco|Ci si corre il Gran Premio d’Italia
Trinità dei Monti|piazza di spagna|Ci si sedevano tutti, adesso si prende la multa|Sotto c’è una fontana a forma di barca|È la scalinata di Piazza di Spagna`.split('\n').map(r => { const [n, a, ...i] = r.split('|'); return [n, a ? a.split(',') : [], ...i] })
export const STIME_ALTRE = [['Quante sono le province della Sicilia, contando le città metropolitane?', 9], ['In che anno è affondato il Titanic?', 1912], ['Quanti metri è alta la Torre di Pisa, più o meno?', 57], ['Quanti giorni impiega la Terra a girare intorno al Sole?', 365], ['Quante carte ha un mazzo da scopa?', 40], ['Quante carte ha un mazzo da poker, senza jolly?', 52], ['In che anno è nata la Repubblica Italiana?', 1946], ['In che anno l’Italia ha vinto il suo primo Mondiale di calcio?', 1934], ['Quanti metri è alto l’Etna, più o meno?', 3400], ['Quanti chilometri è lungo il Po?', 652], ['Quanti canti ha la Divina Commedia?', 100], ['Quanti denti da latte ha un bambino?', 20], ['Quanti chilometri quadrati è grande l’Italia?', 302000], ['In che anno è uscito il primo film di Star Wars?', 1977], ['Quanti metri è alto il Monte Bianco?', 4806], ['Quanti anni durò la Guerra dei cent’anni?', 116], ['In che anno è stata inventata la lampadina di Edison?', 1879], ['Quante lettere ha l’alfabeto italiano?', 21], ['Quanti metri è lungo un campo da basket?', 28], ['In che anno è nata la Ferrari, con la sua prima auto?', 1947], ['Quanti Stati fanno parte dell’Unione Europea?', 27], ['Quanti chilometri al secondo fa la luce?', 299792], ['Quante stelle ha la bandiera europea?', 12], ['Quanti metri è alta la Statua della Libertà, base compresa?', 93], ['In che anno è stato lanciato YouTube?', 2005], ['Quanti minuti ci sono in un giorno?', 1440]]
export const FATTI_ALTRI = `Torino è stata capitale d’Italia|v
La Sicilia è la regione più grande d’Italia|v
Il fiume che passa da Roma è l’Arno|f
Venezia si trova in Veneto|v
Matera si trova in Puglia|f
Il Vesuvio si trova in Sicilia|f
San Marino è uno Stato|v
Il Palio si corre a Siena|v
Il Lago di Garda è il più grande d’Italia|v
La Mole Antonelliana si trova a Milano|f
Gli struzzi mettono davvero la testa sotto la sabbia|f
I pipistrelli sono uccelli|f
Gli elefanti sono mammiferi|v
La Grande Muraglia si trova in Cina|v
L’oro è un metallo|v
Un anno bisestile ha 366 giorni|v
Gli squali sono mammiferi|f
La capitale della Spagna è Barcellona|f
La capitale della Svizzera è Zurigo|f
Il Sole è una stella|v
Il latino si parlava nell’antica Roma|v
Cristoforo Colombo era di Genova|v
Il pomodoro è arrivato in Europa dalle Americhe|v
Il diamante è fatto di carbonio|v
Leonardo da Vinci ha dipinto la Gioconda|v
L’Islanda è un’isola|v
Il violino ha quattro corde|v
Il koala è un orso|f
La Luna è più grande della Terra|f`.split('\n').map(r => r.split('|'))
/* zone da conquistare per i gruppi di tutta Italia: nome, quante gemme rendono */
export const CITTA = { roma: ['Roma', 300], milano: ['Milano', 300], napoli: ['Napoli', 290], torino: ['Torino', 260], palermo: ['Palermo', 260], genova: ['Genova', 230], bologna: ['Bologna', 240], firenze: ['Firenze', 270], venezia: ['Venezia', 280], bari: ['Bari', 220], catania: ['Catania', 230], cagliari: ['Cagliari', 210], verona: ['Verona', 220], rimini: ['Rimini', 200] }
