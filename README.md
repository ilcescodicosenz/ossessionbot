# Ossession Bot 3

Bot WhatsApp per gruppi italiani: 350 comandi, protezioni, giochi, IA facoltativa e un pannello di controllo sul computer.

## Accenderlo (Windows)
1. In alto premi **Code**, poi **Download ZIP**, ed estrai tutto.
2. Doppio clic su `AVVIA.bat`. La prima volta scarica i pezzi.
3. Nel pannello, in **Impostazioni**, scrivi il tuo numero come proprietario.
4. Inquadra il QR con il numero che farà da bot, aggiungilo a un gruppo e fallo admin.
5. Scrivi `.menu`

Mac e Linux: `./avvia.sh`. Serve Node.js 22.13 o più nuovo.

## Aggiornarlo
Scrivi `.aggiorna` al bot: scarica i file nuovi da qui, li prova e si riavvia.

## Per chi modifica il codice
- `src/moduli/`: i comandi. `src/core.js`: il motore. `src/wa.js`: il collegamento a WhatsApp.
- Musica: `.play artista titolo` cerca il brano e non invia anteprime da 30 secondi. `.playlibera artista titolo` invia il brano intero solo se trova un MP3 con licenza Creative Commons BY, BY-SA o CC0. `.anteprima artista titolo` invia l’estratto breve ufficiale solo su richiesta. In gruppo: `.richiedibrano`, `.coda`, `.prossimabrano`, `.branoattuale`, `.votabrano 1-5`. Le conversioni audio non tagliano il contenuto in base alla durata; restano i limiti pratici di dimensione e invio di WhatsApp.
- Carte originali: `.pacchettocarte` apre due creature inventate con gemme virtuali, `.albumcarte` mostra la collezione e `.sfidacarte @persona` avvia un duello consensuale da accettare con `.accettacarte`. Nessun personaggio o marchio di terzi.
- Prove: `npm test`
- Dopo ogni modifica: `node prove/versione.js 3.6.0 "cosa cambia"`, poi carica anche `versione.json`.

## Attenzione
Usa un secondo numero: WhatsApp non ammette ufficialmente questi bot e può bloccarlo.
Non pubblicare mai la cartella `dati` né `fondatore.json`.
