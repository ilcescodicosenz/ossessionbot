# Ossession Bot

Bot WhatsApp per gruppi italiani, creato da Cesco: più di mille comandi, protezioni, giochi, IA gratuita facoltativa e un pannello di controllo sul computer.

Versione attuale: **7.23.1** (branch `v3`).

## Accenderlo (Windows)

1. In alto premi **Code**, poi **Download ZIP**, ed estrai tutto.
2. Doppio clic su `AVVIA.bat`. La prima volta scarica i pezzi: ci vogliono alcuni minuti.
3. Nel pannello, in **Impostazioni**, scrivi il tuo numero come proprietario.
4. Inquadra il QR con il numero che farà da bot.
5. Aggiungi quel numero a un gruppo, fallo admin e scrivi `.menu`.

Mac e Linux: `./avvia.sh`. Serve Node.js 22.13 o più nuovo.

Telefono Android: si può preparare con Termux e `telefono.sh`, ma è la strada più lunga e il telefono deve restare acceso e in carica. Per la maggior parte delle persone il computer è più semplice.

La finestra nera si chiude da sola: il bot resta acceso finché il computer è acceso. Per spegnerlo o farlo partire insieme al computer: pannello, **Impostazioni**.

## Intelligenza artificiale gratuita

Scrivi al bot **in privato**: `.chiaveia`

Ti guida lui, una IA alla volta. Le chiavi sono gratuite e facoltative: se ne metti più di una, quando una finisce il limite gratuito il bot passa da solo alla prossima. Con `.statoia` vedi quali vanno e quali sono finite. Se hai una sola chiave, il bot avvisa il proprietario prima che le risposte gratuite finiscano del tutto.

IA con chiave gratuita che il bot sa usare: Groq, Google Gemini, Z.AI, OpenRouter (modelli `:free`), NVIDIA, Requesty (solo modelli a costo zero), Cohere, LLM7, Cloudflare Workers AI, SiliconFlow (solo modelli segnati gratuiti, mai i `Pro/` a pagamento), Novita AI (solo se nel catalogo vivo c'è un modello chat con prezzo di ingresso e uscita esattamente $0; se non c'è, la chiave non viene salvata e non si spendono crediti), CLōD (50 richieste e 200K token al giorno sui modelli testo gratuiti), Vaaya (solo modelli `:free`, GitHub di almeno 90 giorni), Gonka Broker (circa 1M token al mese dopo verifica SMS) e dl.new (DeepSeek gratuito settimanale con GitHub). Per Vaaya, Gonka e dl.new va solo la domanda, non i messaggi del gruppo; non ricaricare saldo su questi servizi, così finito il gratis si fermano.

In più, come rete di sicurezza, ci sono OVH, Kilo e Pollinations Classic senza chiave: a loro va solo la domanda, non i messaggi del gruppo e non i ricordi sulle persone. Pollinations è l'ultima riserva perché gratis dà pochissime risposte per rete: il bot aspetta 45 secondi tra una e l'altra. Se sul computer c'è Ollama con un modello, il bot può usare anche quello, gratis e senza chiavi.

Il bot parla come uno del gruppo: italiano semplice, risposte brevi quando basta, battute quando ci stanno. Se gli chiedi se è una persona, ti dice onestamente che è un bot con l'intelligenza artificiale.

Le chiavi si mandano solo in privato, mai nel gruppo. Non pubblicare mai la cartella `dati` né `fondatore.json`: dentro ci sono accesso WhatsApp, impostazioni e chiavi.

## Novità 7.23.3

- **Altre quattro IA gratuite:** CLōD, Vaaya solo `:free`, Gonka Broker con quota mensile dopo SMS e dl.new DeepSeek settimanale con GitHub. Guida `.chiaveia` a 15 IA con chiave e pannello aggiornato; sola domanda per Vaaya/Gonka/dl.new e avviso di non ricaricare saldo.

## Novità 7.23.2

- **GitHub Models tolto:** il servizio è stato ritirato il 30 luglio 2026 e non risponde più, quindi non viene più proposto in `.chiaveia` né nel pannello; un'eventuale chiave già salvata viene ignorata. Restano SiliconFlow (solo modelli gratuiti), Novita AI (solo modelli chat a $0 veri) e Pollinations senza chiave come ultima riserva.

## Novità 7.23.1

- **Più IA gratuite in riserva:** aggiunti SiliconFlow (solo modelli gratuiti) e Novita AI (solo modelli chat a $0 veri nel catalogo, altrimenti chiave non salvata) alla guida `.chiaveia` e al pannello con campi mascherati; Pollinations Classic senza chiave come ultima riserva, sola domanda e pausa di 45 secondi tra le risposte. Rotazione, fallback, pausa sui limiti e avviso prima dell'esaurimento restano quelli di sempre. Integra la 7.23.0 di Cesco senza sovrascriverla.

## Novità 7.21.1

- **`.play`/`.sp` caricamento → vocale, meglio dei competitor:** niente poster e niente scelta obbligatoria. Reazione immediata, un solo messaggio “Caricamento in corso” entro circa un secondo che si modifica nelle fasi reali (cerco, trovato/Spotify letto, scarico, preparo il vocale, pronto/errore), presenza “sta registrando”, barra senza percentuali inventate e link Spotify con anteprima. YouTube e SoundCloud partono in parallelo con varianti pulite della ricerca, poi API/official audio/archivio; vince la prima fonte con audio intero verificato, anteprime scartate. Cache audio 6 ore, coda per chat con posizione, richieste uguali non scaricate due volte, vocale Opus con forma d’onda/nome/durata e riprova in formato normale se WhatsApp rifiuta. Alla fine testo canzone e menu musica con pulsanti se il telefono li mostra, altrimenti comandi scritti. `.sp` resta rigoroso: Spotify letto/non letto nello stesso messaggio, niente YouTube al posto di Spotify. Integra la 7.21.0 di Cesco senza sovrascriverla.

## Novità 7.21.0

- Il bot segue il discorso, capisce `sts` e abbreviazioni, mostra chi scrive in privato con `.posta` e `.rispondi`, con `.gergo` per elenco/correzioni.

## Novità 7.20.2

- **`.spotify` e `.play` più belli:** schede pulite stile Bot di Cesco con copertina Spotify quando disponibile, titolo, artista, durata e link cliccabile. `.spotify` dice chiaro **Spotify letto / verifica pubblica / non letto**, senza link di ricerca YouTube nella scheda iniziale e senza messaggi duplicati prima dell’audio. `.play` resta il comando unico Spotify + YouTube/SoundCloud, con scheda “Brano trovato” e audio intero in arrivo; se l’audio non arriva, avviso breve e link di ricerca solo alla fine.

## Novità 7.20.0

- Il bot guarda foto e sticker e risponde come a un messaggio normale. Si spegne con `.disattiva occhi`.

## Novità 7.20.1

- **Spotify 403, meno dipendenza dai motori:** sul telefono Bing può dare 0 link, DuckDuckGo può rispondere 202 e MusicBrainz 503 per limite di richieste. Ora `.spotify titolo` identifica prima il brano con iTunes/Deezer, poi prova conversioni pubbliche da ID Apple/Deezer e ISRC con pagine song.link, Wikidata, TheAudioDB e Kworb dai brani dell’artista, song.link API se c'è `ODESLI_API_KEY`, MusicBrainz con attesa e riprove sul 503, motori alternativi Mojeek/Brave/Ecosia/Yahoo/Startpage/Marginalia, ricerca pubblica Spotify e solo alla fine Bing/DuckDuckGo. Ogni candidato resta da verificare con oEmbed/embed Spotify. I successi verificati restano in cache persistente per 30 giorni. Diagnostica strade compatta, senza ripetizioni. Se tutto fallisce, la strada affidabile resta app Spotify Developer autorizzata, proprietario Premium/quota e chiavi valide nel pannello Musica.

## Novità 7.19.4

- **Spotify 403, catena pubblica forte:** se l'API Spotify rifiuta token o ricerca con 401/403/429, `.spotify titolo` non si ferma più a una sola ricerca Bing. Prova varianti Bing RSS e Bing HTML, DuckDuckGo, identifica il brano con iTunes, Deezer e MusicBrainz, usa l'ISRC Deezer per cercare in MusicBrainz le relazioni con link Spotify e, se è impostata `ODESLI_API_KEY`, converte link Apple/Deezer con song.link. Ogni link candidato viene verificato con oEmbed o pagina embed pubblica Spotify, con punteggio su titolo, artista e durata per scartare omonimi, remix e live non chiesti. Solo dopo la verifica dice **Spotify letto (verifica pubblica)**. Se tutte le strade falliscono, elenca in semplice le strade provate e la prossima azione del proprietario. Cache pubblica per non ripetere le stesse ricerche. `.play` resta con fallback YouTube/SoundCloud e audio intero; `.spotify` non spaccia YouTube per Spotify.

## Novità 7.19.3

- **Correzione Spotify 403:** `.spotify` distingue token, ricerca e link oEmbed negli errori 401/403/429, rinnova una volta il token in cache se Spotify lo rifiuta e cerca con `market=IT`. Se la ricerca API risponde 401/403, prova una lettura pubblica di riserva: trova un link Spotify pubblico e lo verifica con oEmbed prima di dire **Spotify letto (verifica pubblica)**. Se non verifica, resta **Spotify non letto** e spiega al proprietario di controllare app Spotify Developer, Premium/quota e chiavi. Nel pannello **Musica** si possono salvare Client ID e Client Secret Spotify nuovi, mascherati e solo sul computer. `.play` continua con fallback YouTube/SoundCloud; `.spotify` non usa YouTube al posto di Spotify.

## Novità 7.19.2

- **`.spotify` distinto da `.play`:** `.spotify artista titolo` oppure `.spotify link Spotify` dice subito **Spotify letto** con artista, durata e link, oppure **Spotify non letto** con il motivo semplice. Non usa YouTube al posto di Spotify se Spotify non legge; se Spotify legge, cerca l'audio intero fuori da Spotify e scarta le anteprime troppo corte. `.sp` e `.playsp` sono alias dello stesso comando. `.play` resta il comando unico Spotify + YouTube.

- **`.play` anche in privato per tutti:** chi scrive al bot in chat privata può usare `.play artista titolo`, gli alias come `.canzone` e `.sp`/`.playsp`, senza essere proprietario. Restano pausa anti-spam, antiflood e limiti delle risposte private. `.anteprima` resta solo su richiesta esplicita e `.play` continua a scartare le anteprime troppo corte cercando l'audio intero.
- **Base 7.19.0 integrata:** IA che cerca su internet nomi e notizie che non conosce, `.tendenze` e lavoro di Cesco restano intatti.

## Novità 7.17.1

Integra la 7.17.0 di Cesco (`.colonnasonora`, `.titolovideo`, `.appunti`, `.chearia`, `.ordinealle`) con i punti 4-12 della proposta, per scelta di Francesco. Esclusi in questa versione: `.guida <comando>`, `.lite` e `.antinuke ripristina`.

- **Errori proprietario più chiari:** `.errori diagnostica`, `.errori comando play`, `.errori avvio`, `.errori lenti`. Integra `.errori` già presente: ultimo errore per comando, messaggio mascherato, fingerprint, report avvio e comandi lenti, senza segreti/numeri/testi delle persone.
- **Trasparenza:** `.regolebot` spiega autore Cesco, crediti Manuel/Arianne/Carola/Chri/Loki, IA gratuita, dati/opt-out, sponsor una volta al giorno solo con consenso, Instagram permesso e altri link bloccati, hot fuori minori/età sconosciuta/chi dice no, `.play` audio intero e banca PIN senza limite giornaliero.
- **Badge positivi:** `.badge` e `.badge @persona` mostrano traguardi raggiunti e prossimi obiettivi. Niente classifiche umilianti.
- **Pet leggero:** `.pet`, `.pet cura`, `.pet gioca`, `.pet riposa` con streak giornaliera anti-farm, collegato a `.mascotte`/`.animaletto` e alle bestie di `.bestie` senza duplicarle.
- **Lupus extra:** `.lupusextra` una-notte e `.lupusextra caos` con bot dichiarati se siete in pochi, ruoli semplici lupo/veggente/guardia/paesani e sindaco nel caos, timeout chiari e pareggio senza eliminazione. `.lupus` e `.lupusia` restano.
- **Carta divertente:** `.cartadivertente` carte italiane originali e pulite con votazione 1-4, niente offensivo fuori hot e niente marchi/nomi copiati.
- **Note e recap:** `.note aggiungi testo`, `.note lista`, `.note togli numero` per note fissate admin; `.recap` solo su richiesta admin con note, regole, eventi e attività, senza testi privati. Integra `.nota`, `.ricordo` e `.riassunto`, che restano.
- **Stickerpack personali:** `.stickerpack crea risate risata,ciao`, `.stickerpack lista`, `.stickerpack manda risate`, `.stickerpack togli risate`. Usa gli sticker già salvati con `.salvasticker`/`.stk`, massimo 5 alla volta anti-raffica.
- **Riassunto link sicuro:** `.riassumilink https://…` riassume solo pagine pubbliche testuali, dichiara la fonte e blocca link interni/locali/privati, credenziali, adulti e pirata, con timeout, reindirizzamenti controllati e dimensione limitata. Niente download.

## Novità 7.16.0

- **Ricerca comandi intelligente:** `.checomando voglio fare un sondaggio` capisce la frase libera e propone i comandi giusti, senza eseguirli da solo. `.cerca foto` resta la ricerca breve già presente.
- **Primi passi gruppo nuovo:** un admin scrive `.primipassi` e vede una guida con bot admin, protezioni forti, regole, benvenuto, presentazione/sponsor e comandi +18 da decidere. Niente approvazione nuovi membri e niente quarantena imposte; Instagram permesso, altri link bloccati con `.proteggi`.
- **Reputazione positiva:** `.reputazione grazie @persona` una volta al giorno, `.reputazione @persona`, `.reputazione classifica`. Solo punti positivi, niente voti negativi o diffamazione.
- **Missioni cooperative:** `.missionicoop` e `.missionicoop fatto`: se partecipate in tanti durante il giorno, premio per tutti una volta. Integra `.missionegruppo`, non la sostituisce.
- **Eventi con presenze:** `.presenzeevento crea Pizzata | sabato 21:00 | piazza`, poi `.cisono`, `.forsevento`, `.noncisono`, `.presenzeevento lista`. Integra `.uscita`/`.evento` e `.appello`, che restano.
- **Baratto sicuro:** `.baratto offri @persona 100 50 | mio oggetto | suo oggetto`, `.baratto accetta N`, `.baratto conferma N`, `.baratto annulla N`. Le gemme stanno in deposito e si scambiano solo con doppia conferma; il bot garantisce le gemme, gli oggetti sono dichiarati dalle persone. `.mercatoserio` resta per carte e proprietà.
- **Parole:** `.cruciverba` mini cruciverba italiano di gruppo con definizioni, indizi e premi; `.scarabeo` lettere date, parole italiane del dizionario del gioco, punti per lettera e bonus lunghezza.
- **Anime, manga, podcast:** `.anime`, `.manga`, `.podcast` danno consigli e schede locali oneste. Niente download, niente link pirata e niente trame inventate se il titolo non è nel catalogo locale.
- **Salute bot:** `.salutebot` per il proprietario riassume moduli rotti, errori, coda, IA, comandi lenti e consigli, integrando `.collauda`, `.velocita` e `.modulistato` senza mostrare segreti.
- **Base 7.15.5 mantenuta:** verifica di chi entra spenta in tutti i gruppi (chi entra viene salutato e può scrivere subito; un admin può riaccenderla con `.attiva captcha`, 12 ore e 3 tentativi), `.togligemme @persona 500` del proprietario anche dalla banca e `.ping` che misura davvero andata e ritorno fino a WhatsApp.

## Novità 7.15.0

Niente anti-porno/gore in questa versione, per scelta del proprietario.

- **Affidabilità:** se un modulo si rompe in caricamento, il bot parte lo stesso e lo segna (`.modulistato`). Se WhatsApp cade, riprova con attese crescenti e avvisa il proprietario quando cade e quando torna. `.velocita` mostra comandi lenti, tempi IA, coda e gruppi pesanti. `.realme` ricorda wake-lock, guardia Termux:Boot, batteria senza ottimizzazione e avvio sul telefono.
- **Backup cifrato:** in privato il proprietario scrive `.backupcifrato password-lunga` e riceve un documento cifrato dei dati (niente sessione WhatsApp, niente chiavi IA). Per ripristinare risponde al documento con `.ripristinacifrato password`, vede il riepilogo e conferma con un codice entro 5 minuti. Senza password il backup non si riapre.
- **Identità e registro:** `.controllalid` conta quanti partecipanti hanno LID e numero collegati, senza mostrare numeri. `.logadminesporta` manda il registro admin come documento di testo con numeri e link mascherati. `.pannellofile` manda una fotografia HTML del pannello; il pannello web vero resta solo su `127.0.0.1`, non da internet.
- **Economia e RPG:** `.raidboss apri/entra/attacca` boss di gruppo con premi divisi per danno e clan in mostra. `.proprieta` case, auto e oggetti da comprare, affittare, riscuotere e rivendere. `.collezioneitalia` carte originali di città, animali, mestieri e leggende, con pacchetti, doppioni e scambi. `.mercatoserio` annunci di carte e proprietà con deposito a garanzia, offerte, aste a tempo e storico prezzi.
- **Giochi:** `.floodcolori` allarga la zona dall'angolo in poche mosse. `.tombolabot` tombola col bot seduto al tavolo e cartella pubblica: se vince lui, la sua quota torna nel piatto. `.torneogruppi iscrivi` solo con consenso admin, punti da flood, tombola e raid, senza messaggi ad altri gruppi. Restano 2048, memory e labirinto già presenti.
- **IA:** `.personaggio crea Nome | carattere` e `.parlacon Nome testo` personaggi inventati dichiarati del bot. `.riassumidocumento` riassume testo o documento senza salvarlo (PDF scansionati come foto possono non leggersi). `.studioguidato argomento` piano e domande. `.chevedi` descrive una foto come `.leggi`, se c'è la chiave Gemini gratuita; senza chiave lo dice.

## Novità 7.14.0

- **Dashboard del proprietario:** in privato `.dashboard` (anche `.pannello`) mostra gruppi, stato IA senza chiavi, protezioni, errori recenti e comandi più usati. Nel gruppo non espone dati: la manda in privato.
- **Congela il gruppo a tempo:** un admin scrive `.congela 10m` e il gruppo si riapre da solo; `.scongela` riapre subito. Non tocca la chiusura del proprietario con `.chiuso`.
- **Filtri auto-risposta:** `.filtro aggiungi ciao | Ciao a te!`, `.filtro lista`, `.filtro togli ciao`, `.filtro off`. Cooldown anti-spam, niente risposte che iniziano come comandi, link bloccati tranne Instagram vero. `.impara` continua a funzionare.
- **Cestino del gruppo:** `.cestino lascia un ombrello rotto`, `.cestino lascia gemme 50`, `.cestino prendi 2`, `.cestino lista`, `.cestino classifica`. Le gemme prese sono quelle lasciate dagli altri; piccolo premio dichiarato per gli oggetti, con limiti giornalieri.
- **Fantacalcio simulato:** `.fantacalcio lista`, `.fantacalcio formazione 1 4 8 10 12 capitano 12`, `.fantacalcio classifica`. Giocatori inventati e voti simulati uguali per tutti, montepremi in gemme, niente risultati veri e niente soldi veri.
- **Cirulla:** `.cirulla` contro il bot o `.cirulla @persona`. Variante di casa dichiarata della scopa: asso piglia tutto, tre carte uguali appena distribuite valgono un punto.
- **Lupus con bot:** `.lupusia` o `.lupusia 9`. Se siete in pochi, riempiono giocatori bot dichiarati (Bot-Luna, Bot-Rocco…); in privato vedi il ruolo e scegli di notte con `.lupusia` e il numero.
- **Che canzone è:** rispondi a un vocale cantato con `.checcanzone`, oppure scrivi un pezzo di testo. Lavora sulle parole capite, non è Shazam: senza parole non riconosce la melodia. Poi suggerisce `.play titolo artista`.
- Giochi e strumenti nuovi: `.memoriaflash`, `.scaricacarte` contro il bot, `.hash testo` per l’impronta SHA-256.

## Novità 7.13.2

- **Instagram si può mandare, gli altri link no.** `.proteggi` lascia `antiinsta` spento (se era acceso lo spegne) e blocca gli altri link: Telegram, TikTok, YouTube, Facebook, X, Discord, Twitch, altri gruppi/canali WhatsApp, link accorciati sospetti e siti generici. I falsi Instagram (per esempio `evilinstagram.com` o `instagram.com.evil.example`) non passano. Un admin che in quel gruppo vuole bloccare anche Instagram scrive `.attiva antiinstagram`.

## Novità 7.13.1

- Contro raid e link spam: `.proteggi` accende insieme `antilink`, `anticanali`, antiflood (`antispam`), anti-link per piattaforma (TikTok, Telegram, YouTube, Facebook, X, Discord, Twitch; Instagram resta permesso, vedi 7.13.2). Non impone approvazione nuovi membri e non impone quarantena.
- Se un nuovo membro manda subito link spam, il bot cancella il messaggio, registra il motivo in `.logadmin` e avvisa il proprietario in privato senza ripubblicare il link. Rimozione solo per spam chiaro (altro gruppo, canale, siti per adulti, link accorciato sospetto) o ripetizione; se è un errore si può contestare con `.contesta`. Il prefisso telefonico da solo non conta: conta il comportamento.
- Link accorciati sospetti (per esempio `bit.ly`) vengono cancellati quando `antilink` è acceso. Il link del proprio gruppo resta permesso e `.whitelist @persona` resta rispettata.
- Consigli pratici: non aprire link sporchi, segnalare e bloccare chi li manda su WhatsApp; se il link d'invito gira troppo, un admin lo cambia con `.nuovolink`.

## Novità 7.13.0

- Protezioni più precise: `.protezioni` mostra i link vietati per piattaforma (Instagram, Telegram, TikTok, WhatsApp, YouTube, Facebook, X, Discord, Twitch). Esempio: `.attiva antiinstagram` oppure `.disattiva antiinstagram`. Il link del proprio gruppo resta sempre permesso.
- `anticall` rifiuta le chiamate private al numero del bot; l'antiflood distingue messaggi e comandi. La verifica di chi entra è spenta (`.attiva captcha` per accenderla): chiede solo un numero, con 12 ore e 3 tentativi.
- `.logadmin` mostra le ultime azioni admin con motivo, senza numeri di telefono. Chi prende warn, silenzio, rimozione o ban può scrivere `.contesta motivo`; gli admin decidono con `.contesta accetta` o `.contesta respingi`.
- Anti-porno/gore sulle foto: è spento e non si può accendere finché non viene collegato un vero servizio di controllo immagini. Senza quel servizio il bot lo dice chiaramente e suggerisce `antifoto`/`antiadulti`; non finge di controllare le foto da solo.
- Se sbagli un comando, il bot propone “Forse intendevi…?” senza eseguirlo da solo. Esempio: `.bancaa` propone `.banca`.
- Banca sicura: in privato `.pinbanca imposta 2468` scegli un PIN di 4–6 cifre. Sopra 5.000 gemme (bonifici, regali, prestiti a persone e prelievi) il bot chiede conferma in privato con `.conferma PIN`; il PIN non va mai scritto nel gruppo e non viene salvato in chiaro. Senza PIN non si muovono più di 10.000 gemme in una volta finché non lo imposti. Verso altre persone non c'è nessun limite giornaliero: con il PIN mandi quanto vuoi, saldo permettendo. Dopo 3 PIN sbagliati scatta un blocco temporaneo; il proprietario può azzerare il PIN senza vederlo.
- Profilo, banca e classifiche principali arrivano come schermata telefono verticale; se l'immagine non riesce, arriva il testo completo.
- Giochi nuovi o migliorati: `.forza4 bot`, `.forza4 @persona`, `.navale @persona`, `.navale bot`, `.paroladelgiorno`, `.paroladelgiorno treno`, `.paroladelgiorno classifica`, `.lettereatempo` (iscrizione 1 minuto e 20, poi parole con le lettere date).
- Album del gruppo: un admin salva un momento con `.ricordo salva la sera della pizza`; tutti lo vedono con `.ricordigruppo`, un admin lo toglie con `.ricordo togli 2`. Chi non vuole finirci scrive `.ricordo no`. `.anniversari` mostra i ricordi di oggi negli anni passati, solo se erano stati salvati.
- Report admin: `.reportsettimana` mostra attività, nuovi membri, avvertimenti e giochi della settimana. L'invio automatico del lunedì è spento di base; un admin lo accende con `.reportsettimana on`.

## Protezioni nei gruppi

Per accendere quelle consigliate in un colpo solo, un admin scrive `.proteggi`: antilink, anticanali, antiflood, anti-link per piattaforma. Instagram si può mandare, gli altri link no. Senza approvazione nuovi membri e senza quarantena imposte. Con `.funzioni` vedi cosa è acceso e cosa è spento; con `.attiva nome` e `.disattiva nome` cambi una cosa alla volta.

- `antilink` cancella i link di altri gruppi. Il link di **questo** gruppo non viene punito.
- `anticanali` cancella messaggi inoltrati dai canali e link dei canali, anche se `antilink` è spento.
- `antispam` avvisa chi manda troppi messaggi di fila, poi lo silenzia 5 minuti.
- Quando il bot cancella qualcosa, dice il perché in breve, senza ripeterlo in continuazione.
- `.whitelist @persona` rende una persona esente da link, canali e troppi tag. Restano valide le altre protezioni: siti per adulti, parolacce, parole vietate e spam.
- `.link` e `.linkqr` possono essere usati da tutti i membri, se il bot è admin. Se il link gira troppo, un admin può cambiarlo con `.nuovolink`: il vecchio smette di funzionare.
- Se il proprietario chiude un gruppo con `.chiuso`, lo riapre solo lui: gli altri admin non possono riaprirlo con `.aperto`.
- La presentazione del gruppo del proprietario (sponsor) parte da sola **una volta al giorno**, solo dove lui è admin oppure un admin ha detto sì con `.ospita on`. Anche `.sponsor` a mano richiede lo stesso permesso.
- Nei gruppi nuovi l'interprete è acceso: traduce da solo chi scrive in altre lingue, lasciando stare l'italiano. Per spegnerlo: `.lingue off`. Chi l'ha spento a mano non se lo ritrova acceso.
- I comandi +18 sono spenti di base. In un gruppo di soli maggiorenni un admin li accende con `.hot on`: niente consenso singolo da dare prima, basta l'età maggiorenne nella scheda. Chi non vuole scrive `.hotconsenso off` e resta fuori; minori ed età sconosciuta restano fuori sempre. Nei gruppi ragazzi/scuola non si accendono. `.scopa` è il gioco di carte; la scena +18 è `.scopahot`.

## Aggiornarlo

Controlla ogni notte questo ramo: qualsiasi modifica al codice viene provata e installata da sola, poi il proprietario riceve un messaggio. Subito: `.aggiorna`. Per spegnerlo: `.autoaggiorna off`. Per tornare alla versione di prima: `.tornaindietro`.

## Se non va

- Il bot non risponde nel gruppo: controlla che sia admin e scrivi `.funzioni`.
- L'IA non risponde: scrivi in privato `.statoia`. Se sono finite le risposte gratuite, ripartono da sole; con `.chiaveia` ne aggiungi un'altra.
- Il QR non si legge: ingrandisci la pagina del pannello e riprova con buona luce.
- Il computer si è spento o riavviato: riapri il bot con `AVVIA.bat` o `./avvia.sh`.

## Per chi modifica il codice

- Il bot parla solo italiano: niente dialetto nelle frasi, nei giochi e nelle istruzioni per l'IA (deciso dal proprietario).
- `src/moduli/`: i comandi. `src/core.js`: il motore. `src/wa.js`: il collegamento a WhatsApp. `src/ai.js`: le IA gratuite e il carattere. `src/moduli/protezioni.js`: le protezioni dei gruppi.
- Musica: `.play artista titolo` oppure `.play link Spotify` è il comando unico: cerca il brano anche su Spotify, manda la card con link Spotify e YouTube e invia l'audio intero quando una fonte (YouTube, SoundCloud, archivio libero o API) lo restituisce. Spotify riconosce brano, artista e durata; l'audio intero non arriva da Spotify, che non lo fornisce via API. `.spotify` è distinto: dice se Spotify legge o no, con artista/durata/link; se l’API Spotify risponde 401/403 prova la verifica pubblica via oEmbed e, se non basta, spiega token/ricerca e controllo app/chiavi nel pannello; `.sp` e `.playsp` sono alias di `.spotify`. `.play`, `.canzone`, `.spotify`, `.sp` e `.playsp` funzionano anche in chat privata per tutti, con pausa anti-spam. `.play` non invia anteprime da 30 secondi: controlla la durata attesa di Spotify/YouTube e quella dell'audio trovato, scarta gli audio troppo corti e prova la fonte successiva; se nessuna fonte dà l'audio intero, lo dice e lascia i link Spotify/YouTube. `.playlibera artista titolo` invia il brano intero solo se trova un MP3 con licenza Creative Commons BY, BY-SA o CC0. `.anteprima artista titolo` invia l'estratto breve ufficiale solo su richiesta. In gruppo: `.richiedibrano`, `.coda`, `.prossimabrano`, `.branoattuale`, `.votabrano 1-5`. Le conversioni audio non tagliano il contenuto in base alla durata; restano i limiti pratici di dimensione e invio di WhatsApp.
- Canzoni tue: pannello, scheda **Musica**. Arrivano intere con `.play`.
- Prove: `npm test`
- Dopo ogni modifica pronta da pubblicare: aggiorna la versione in `package.json`, poi `node prove/versione.js 7.19.2 "cosa cambia"` e carica anche `versione.json`.

## Attenzione

Usa un secondo numero: WhatsApp non ammette ufficialmente questi bot e può bloccarlo.

Foto dei giochi horror: Wikimedia Commons, immagini senza restrizioni. L'elenco dei file è in `src/fotoscena.js`.

Le faccine del comando `.mischia` sono di [Twemoji](https://github.com/jdecked/twemoji), licenza CC-BY 4.0.
