#!/data/data/com.termux/files/usr/bin/bash
# Comandi del bot sul telefono: ossession (accende), ossession importa, ossession registro, ossession guardia (lo riaccende da solo), ossession senzaguardia, ossession stato (cosa fotografare se si spegne)
SPENTO=$HOME/.ossession-spento; G=$HOME/ossession-guardia.sh
D() { proot-distro login debian -- /bin/bash -c "cd /root/ossession && $1"; }
accendi() {
  D 'test -s dati/sessione.db' 2>/dev/null || [ "$1" = nuovo ] || { echo; echo "  Qui non ci sono ancora i dati del PC. Scrivi: ossession importa"; echo; exit 1; }
  if curl -s -m 3 -o /dev/null http://127.0.0.1:3330/; then echo "  Il bot e gia acceso su questo telefono."; exit 0; fi
  rm -f "$SPENTO"; termux-wake-lock 2>/dev/null; echo; echo "  BOT DI CESCO ACCESO."; echo "  Non chiudere quest'app: premi solo il tasto Home."; echo "  Pannello, da questo telefono: http://localhost:3330"; echo
  while ! D 'NIENTE_BROWSER=1 node --no-warnings guardiano.js'; do echo "  Si e fermato, lo riaccendo..."; sleep 5; done; touch "$SPENTO"; echo "  Spento."
}
importa() {
  if ! ls /sdcard/ >/dev/null 2>&1; then echo; echo "  Il telefono chiede un permesso: premi CONSENTI."; termux-setup-storage; for i in $(seq 40); do ls /sdcard/ >/dev/null 2>&1 && break; sleep 1.5; done; fi
  ls /sdcard/ >/dev/null 2>&1 || { echo "  Senza quel permesso non vedo i file. Riscrivi: ossession importa"; exit 1; }
  F=$(find /sdcard/ -maxdepth 4 -name 'ossession-trasloco*.tgz' -not -path '*/Android/*' -printf '%T@ %p\n' 2>/dev/null | sort -rn | head -n 1 | cut -d' ' -f2-)
  [ -n "$F" ] || { echo; echo "  Non trovo ossession-trasloco.tgz sul telefono."; echo "  Copialo dal PC nella cartella Download, poi riscrivi: ossession importa"; echo; exit 1; }
  if curl -s -m 3 -o /dev/null http://127.0.0.1:3330/; then echo "  Il bot e acceso: prima spegnilo dal pannello."; exit 1; fi
  echo; echo "  Trovato. Sposto i dati..."
  if D 'set -e; cat > /tmp/t.tgz; tar -tzf /tmp/t.tgz 2>/dev/null | grep -q "^dati/sessione.db$"; rm -rf /tmp/t; mkdir /tmp/t; tar -xzf /tmp/t.tgz -C /tmp/t --no-same-owner 2>/dev/null; test -s /tmp/t/dati/sessione.db; if [ -d dati ]; then rm -rf dati.prima; mv dati dati.prima; fi; mv /tmp/t/dati dati; [ ! -f /tmp/t/fondatore.json ] || cp /tmp/t/fondatore.json .; [ ! -d /tmp/t/musica ] || cp -r /tmp/t/musica/. musica/; rm -rf /tmp/t /tmp/t.tgz' < "$F"; then
    rm -f "$F"; echo "  Dati arrivati. Ho cancellato il pacco dal telefono, cosi non resta in giro."; accendi
  else echo; echo "  Il pacco non si legge: forse la copia non era finita. Ricopialo e riscrivi: ossession importa"; exit 1; fi
}
metti() {
  # il comando si aggiorna da solo con quello appena scaricato, senza disturbare il bot acceso
  if [ "$(readlink -f "$0")" != "$(readlink -f "$PREFIX/bin/ossession")" ]; then cp "$0" "$PREFIX/bin/ossession.n" && chmod +x "$PREFIX/bin/ossession.n" && mv -f "$PREFIX/bin/ossession.n" "$PREFIX/bin/ossession"; fi
  ln -sf "$PREFIX/bin/ossession" "$PREFIX/bin/botcesco"
  touch "$HOME/.bashrc"; grep -q 'ossession auto' "$HOME/.bashrc" || echo 'ossession auto' >> "$HOME/.bashrc"
}
# aprire l'app basta: se il bot e spento parte da solo
auto() {
  if curl -s -m 3 -o /dev/null http://127.0.0.1:3330/; then echo; echo "  Il bot e ACCESO. Questa finestra e libera: premi Home."; echo; exit 0; fi
  if [ -f "$SPENTO" ]; then echo; echo "  Il bot l'hai spento tu. Per riaccenderlo scrivi: ossession"; echo; exit 0; fi
  if pgrep -f 'guardiano[.]js' >/dev/null; then echo "  Il bot si sta gia accendendo."; exit 0; fi
  accendi
}
# da dove viene questo Termux: le versioni nuove hanno cambiato nome alla variabile
da_dove() { local x="${TERMUX_APP__APK_RELEASE:-$TERMUX_APK_RELEASE}"; echo "${x:-non si sa}"; }
# scarica Termux:API dallo stesso posto di Termux: se vengono da posti diversi Android dice "App non installata"
sveglia() {
  local X U F=/sdcard/Download/termux-api.apk; X=$(da_dove | tr '[:lower:]' '[:upper:]'); echo; echo "  Il tuo Termux viene da: $X"
  pm path com.termux.api 2>/dev/null | grep -q '^package:/' && { echo; echo "  Termux:API c'e gia su questo telefono."; echo "  Se la guardia non parte: disinstalla SOLO Termux:API (mai Termux) e riscrivi: ossession sveglia"; echo "  Altrimenti scrivi: ossession guardia"; echo; exit 0; }
  case "$X" in
    *GITHUB*) U=$(curl -fsSL -m 30 https://api.github.com/repos/termux/termux-api/releases | grep -o 'https://github.com/termux/termux-api/releases/download/[^"]*\.apk' | head -n 1);;
    *DROID*) U=https://f-droid.org/repo/com.termux.api_$(curl -fsSL -m 30 https://f-droid.org/api/v1/packages/com.termux.api | grep -o '"suggestedVersionCode":[0-9]*' | grep -o '[0-9]*$').apk;;
    *) echo; echo "  Questo Termux non viene ne da GitHub ne da F-Droid."; echo "  Fai una foto a questo schermo. Non disinstallare Termux."; echo; exit 1;;
  esac
  if ! touch /sdcard/Download/.o 2>/dev/null; then echo "  Il telefono chiede un permesso: premi CONSENTI."; termux-setup-storage; for i in $(seq 40); do touch /sdcard/Download/.o 2>/dev/null && break; sleep 1.5; done; fi; rm -f /sdcard/Download/.o
  echo "  Scarico l'app giusta..."; curl -fsSL -m 180 --retry 2 "$U" -o "$F" && [ "$(head -c 2 "$F")" = PK ] || { echo; echo "  Non riesco a scaricarla. Fai una foto a questo schermo."; echo "  $U"; echo; exit 1; }
  echo; echo "  SCARICATA. Adesso premi INSTALLA."; echo "  Se non si apre da sola: app File, cartella Download, tocca termux-api.apk"; echo "  Poi aprila una volta, torna qui e scrivi: ossession guardia"; echo
  termux-open --content-type application/vnd.android.package-archive "$F" 2>/dev/null; exit 0
}
stato() {
  echo; echo "  Android $(getprop ro.build.version.release 2>/dev/null), Termux ${TERMUX_VERSION:-?} da $(da_dove)"
  curl -s -m 3 -o /dev/null http://127.0.0.1:3330/ && echo "  Bot: ACCESO" || echo "  Bot: SPENTO"
  [ -f "$HOME/.ossession-spento" ] && echo "  Spento da te"; grep -qs 'ossession auto' "$HOME/.bashrc" && echo "  Parte aprendo l'app: SI" || echo "  Parte aprendo l'app: NO"
  timeout 20 termux-job-scheduler --pending 2>/dev/null | grep -q 'Job 77:' && echo "  Guardia ogni 15 minuti: SI" || echo "  Guardia ogni 15 minuti: NO"
  echo "  Cadute:"; tail -n 5 "$HOME/ossession-guardia.txt" 2>/dev/null || echo "  nessuna segnata"; echo "  Ultime righe:"; D 'tail -n 6 dati/bot.log' 2>/dev/null | cut -c1-110; echo
}
guardia() {
  metti
  echo; echo "  1. FATTO: se il bot e spento, basta aprire Termux e parte da solo."
  echo; echo "  2. Preparo la guardia..."; pkg install -y termux-api >/dev/null 2>&1 </dev/null || { echo "  Non riesco a scaricare: controlla internet e riscrivi: ossession guardia"; exit 1; }
  mkdir -p "$HOME/.termux/boot"; cat > "$G" <<'X'
#!/data/data/com.termux/files/usr/bin/bash
# ogni quarto d'ora: se il bot e caduto lo riaccende, se l'hai spento tu lo lascia stare
export PATH=/data/data/com.termux/files/usr/bin:$PATH HOME=/data/data/com.termux/files/home; R=$HOME/ossession-guardia.txt
[ -f "$HOME/.ossession-spento" ] && exit 0
curl -s -m 8 -o /dev/null http://127.0.0.1:3330/ && exit 0
pgrep -f 'guardiano[.]js' >/dev/null && exit 0
echo "$(date '+%d/%m %H:%M') era spento, lo riaccendo" >> "$R"; tail -n 60 "$R" > "$R.n" && mv "$R.n" "$R"
exec ossession >/dev/null 2>&1
X
  printf '#!/data/data/com.termux/files/usr/bin/bash\nrm -f "$HOME/.ossession-spento"; sleep 20; exec bash "$HOME/ossession-guardia.sh"\n' > "$HOME/.termux/boot/ossession"; chmod +x "$G" "$HOME/.termux/boot/ossession"
  # la risposta vera e' "Scheduling Job 77: ... - response 1" e poi "Pending Job 77: ...": conta che il lavoro sia davvero in lista
  RISP=$(timeout 40 termux-job-scheduler --job-id 77 --period-ms 900000 --persisted true --script "$G" 2>&1); LISTA=$(timeout 40 termux-job-scheduler --pending 2>&1)
  if echo "$LISTA" | grep -q 'Job 77:'; then echo; echo "  GUARDIA ATTIVA. Se il bot si spegne, entro 15 minuti si riaccende da solo."; echo; curl -s -m 3 -o /dev/null http://127.0.0.1:3330/ || echo "  Adesso il bot e spento: scrivi ossession"
  else echo; echo "  LA GUARDIA NON E PARTITA. Termux viene da: $(da_dove)"; echo "  Risposta: ${RISP:-nessuna}" | cut -c1-400; echo "  In lista: ${LISTA:-niente}" | cut -c1-300; echo "  Fai una foto a questo schermo."; echo; exit 1; fi
}
case "$1" in auto) auto;; sveglia) metti; sveglia;; stato) stato;; guardia) guardia;; senzaguardia) timeout 20 termux-job-scheduler --cancel --job-id 77 >/dev/null 2>&1; rm -f "$HOME/.termux/boot/ossession"; echo "  Guardia tolta.";; cadute) cat "$HOME/ossession-guardia.txt" 2>/dev/null || echo "  Nessuna caduta.";; importa) importa;; registro) D 'tail -n 30 dati/bot.log';; *) accendi "$1";; esac
