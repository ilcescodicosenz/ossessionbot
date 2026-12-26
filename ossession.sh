#!/data/data/com.termux/files/usr/bin/bash
# Comandi del bot sul telefono: ossession (accende), ossession importa, ossession registro
D() { proot-distro login debian -- /bin/bash -c "cd /root/ossession && $1"; }
accendi() {
  D 'test -s dati/sessione.db' 2>/dev/null || [ "$1" = nuovo ] || { echo; echo "  Qui non ci sono ancora i dati del PC. Scrivi: ossession importa"; echo; exit 1; }
  if curl -s -m 3 -o /dev/null http://127.0.0.1:3330/; then echo "  Il bot e gia acceso su questo telefono."; exit 0; fi
  termux-wake-lock 2>/dev/null; echo; echo "  OSSESSION BOT ACCESO."; echo "  Non chiudere quest'app: premi solo il tasto Home."; echo "  Pannello, da questo telefono: http://localhost:3330"; echo
  while ! D 'NIENTE_BROWSER=1 node --no-warnings guardiano.js'; do echo "  Si e fermato, lo riaccendo..."; sleep 5; done; echo "  Spento."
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
case "$1" in importa) importa;; registro) D 'tail -n 30 dati/bot.log';; *) accendi "$1";; esac
