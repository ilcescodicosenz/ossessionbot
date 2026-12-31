# Ossession Bot

Bot WhatsApp per gruppi italiani, creato da Cesco: più di mille comandi, protezioni, giochi, IA gratuita facoltativa e un pannello di controllo sul computer.

Versione attuale: **7.12.1** (branch `v3`).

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

IA con chiave gratuita che il bot sa usare: Groq, Google Gemini, Z.AI, OpenRouter (modelli `:free`), NVIDIA, Requesty (solo modelli a costo zero), Cohere, LLM7 e Cloudflare Workers AI.

In più, come rete di sicurezza, ci sono OVH e Kilo senza chiave: a loro va solo la domanda, non i messaggi del gruppo e non i ricordi sulle persone. Se sul computer c'è Ollama con un modello, il bot può usare anche quello, gratis e senza chiavi.

Il bot parla come uno del gruppo: italiano semplice, risposte brevi quando basta, battute quando ci stanno. Se gli chiedi se è una persona, ti dice onestamente che è un bot con l'intelligenza artificiale.

Le chiavi si mandano solo in privato, mai nel gruppo. Non pubblicare mai la cartella `dati` né `fondatore.json`: dentro ci sono accesso WhatsApp, impostazioni e chiavi.

## Protezioni nei gruppi

Per accendere quelle consigliate in un colpo solo, un admin scrive `.proteggi`. Con `.funzioni` vedi cosa è acceso e cosa è spento; con `.attiva nome` e `.disattiva nome` cambi una cosa alla volta.

- `antilink` cancella i link di altri gruppi. Il link di **questo** gruppo non viene punito.
- `anticanali` cancella messaggi inoltrati dai canali e link dei canali, anche se `antilink` è spento.
- `antispam` avvisa chi manda troppi messaggi di fila, poi lo silenzia 5 minuti.
- Quando il bot cancella qualcosa, dice il perché in breve, senza ripeterlo in continuazione.
- `.whitelist @persona` rende una persona esente da link, canali e troppi tag. Restano valide le altre protezioni: siti per adulti, parolacce, parole vietate e spam.
- `.link` e `.linkqr` possono essere usati da tutti i membri, se il bot è admin. Se il link gira troppo, un admin può cambiarlo con `.nuovolink`: il vecchio smette di funzionare.
- Se il proprietario chiude un gruppo con `.chiuso`, lo riapre solo lui: gli altri admin non possono riaprirlo con `.aperto`.
- La presentazione del gruppo del proprietario (sponsor) parte da sola **una volta al giorno**, solo dove lui è admin oppure un admin ha detto sì con `.ospita on`. Anche `.sponsor` a mano richiede lo stesso permesso.
- Nei gruppi nuovi l'interprete è acceso: traduce da solo chi scrive in altre lingue, lasciando stare l'italiano. Per spegnerlo: `.lingue off`. Chi l'ha spento a mano non se lo ritrova acceso.
- I comandi +18 sono spenti di base. In un gruppo di soli maggiorenni un admin li accende con `.hot on`; ogni persona deve anche dare il consenso con `.hotconsenso on` e avere l'età maggiorenne nella scheda. Nei gruppi ragazzi/scuola non si accendono. `.scopa` è il gioco di carte; la scena +18 è `.scopahot`.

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
- Musica: `.play artista titolo` oppure `.play link Spotify` è il comando unico: cerca il brano anche su Spotify, manda la card con link Spotify e YouTube e invia l'audio intero quando una fonte (YouTube, SoundCloud, archivio libero o API) lo restituisce. Spotify riconosce brano, artista e durata; l'audio intero non arriva da Spotify, che non lo fornisce via API. `.sp` e `.playsp` restano come alias che partono da Spotify. `.play` non invia anteprime da 30 secondi: controlla la durata attesa di Spotify/YouTube e quella dell'audio trovato, scarta gli audio troppo corti e prova la fonte successiva; se nessuna fonte dà l'audio intero, lo dice e lascia i link Spotify/YouTube. `.playlibera artista titolo` invia il brano intero solo se trova un MP3 con licenza Creative Commons BY, BY-SA o CC0. `.anteprima artista titolo` invia l'estratto breve ufficiale solo su richiesta. In gruppo: `.richiedibrano`, `.coda`, `.prossimabrano`, `.branoattuale`, `.votabrano 1-5`. Le conversioni audio non tagliano il contenuto in base alla durata; restano i limiti pratici di dimensione e invio di WhatsApp.
- Canzoni tue: pannello, scheda **Musica**. Arrivano intere con `.play`.
- Prove: `npm test`
- Dopo ogni modifica pronta da pubblicare: aggiorna la versione in `package.json`, poi `node prove/versione.js 7.12.1 "cosa cambia"` e carica anche `versione.json`.

## Attenzione

Usa un secondo numero: WhatsApp non ammette ufficialmente questi bot e può bloccarlo.

Foto dei giochi horror: Wikimedia Commons, immagini senza restrizioni. L'elenco dei file è in `src/fotoscena.js`.

Le faccine del comando `.mischia` sono di [Twemoji](https://github.com/jdecked/twemoji), licenza CC-BY 4.0.
