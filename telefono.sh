#!/data/data/com.termux/files/usr/bin/bash
# Prepara Ossession Bot su un telefono Android, dentro Termux. Si puo rifare quante volte si vuole: non cancella i dati.
[ -n "$PREFIX" ] && command -v pkg >/dev/null || { echo "Questo va aperto dentro l'app Termux."; exit 1; }
R=$HOME/ossession-registro.txt; : > "$R"; export DEBIAN_FRONTEND=noninteractive
ko() { echo; echo "  FERMO AL PASSO: $1"; echo "  Manda a Claude una foto di queste righe:"; echo; tail -n 12 "$R"; exit 1; }
fai() { echo "  $1..."; shift; "$@" >> "$R" 2>&1 </dev/null; }
echo; echo "  OSSESSION BOT, preparo il telefono"; echo "  Ci vogliono 10-20 minuti. Tieni l'app aperta e il telefono in carica."; echo
command -v termux-wake-lock >/dev/null && termux-wake-lock
LIBERI=$(df -k "$HOME" | awk 'NR==2{print int($4/1048576)}'); [ "${LIBERI:-9}" -ge 3 ] || { echo "  Servono almeno 3 GB liberi, qui ce ne sono $LIBERI."; exit 1; }
OPZ="-y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confnew"
fai "1 di 5: aggiorno l'app" pkg update -y || fai "1 di 5: riprovo" pkg update -y || ko "1, aggiornamento"
fai "         finisco l'aggiornamento" apt-get $OPZ full-upgrade || ko "1, aggiornamento"
fai "2 di 5: scarico gli attrezzi" apt-get $OPZ install proot-distro || ko "2, attrezzi"
dentro() { proot-distro login debian -- /bin/bash -c "$1"; }
if ! dentro true >/dev/null 2>&1; then fai "3 di 5: scarico il sistema del bot" proot-distro install debian || ko "3, sistema"; else echo "  3 di 5: il sistema c'e gia"; fi
dentro true >> "$R" 2>&1 || ko "3, sistema"
fai "4 di 5: programmi per immagini e video, il passo piu lungo" dentro '
set -e; export DEBIAN_FRONTEND=noninteractive LC_ALL=C
apt-get update; apt-get install -y --no-install-recommends ca-certificates curl xz-utils ffmpeg fontconfig fonts-liberation fonts-dejavu-core fonts-noto-color-emoji
ok() { node -e "const v=process.versions.node.split(\".\").map(Number);process.exit(v[0]===22&&v[1]>=13?0:1)" 2>/dev/null; }
if ! ok; then
  case "$(uname -m)" in aarch64|arm64) A=arm64;; x86_64) A=x64;; *) echo "processore non adatto: $(uname -m)"; exit 1;; esac
  cd /tmp; U=https://nodejs.org/dist/latest-v22.x; curl -fsSL --retry 3 $U/SHASUMS256.txt -o somme.txt
  F=$(grep -o "node-v22[0-9.]*-linux-$A.tar.xz" somme.txt | head -n 1); [ -n "$F" ]
  curl -fsSL --retry 3 $U/$F -o $F; grep " $F\$" somme.txt | sha256sum -c -
  tar -xJf $F -C /usr/local --strip-components=1 --no-same-owner; rm -f $F somme.txt
fi
ok' || ko "4, programmi"
fai "5 di 5: scarico il bot" dentro '
set -e; B=/root/ossession; mkdir -p $B
if [ ! -f $B/index.js ]; then curl -fsSL --retry 3 https://codeload.github.com/ilcescodicosenz/ossessionbot/tar.gz/refs/heads/v3 -o /tmp/bot.tgz; tar -xzf /tmp/bot.tgz -C $B --strip-components=1 --no-same-owner; rm -f /tmp/bot.tgz; fi
cd $B; npm install --omit=dev --no-audit --no-fund; node --no-warnings prove/controllo.js
node -e "import(\"sharp\").then(s=>s.default(Buffer.from(\"<svg xmlns=\\\"http://www.w3.org/2000/svg\\\" width=\\\"90\\\" height=\\\"40\\\"><text y=\\\"30\\\">ok</text></svg>\")).png().toBuffer()).then(b=>process.exit(b.length>200?0:1))"' || ko "5, bot"
cat > "$PREFIX/bin/ossession" <<'X'
#!/data/data/com.termux/files/usr/bin/bash
D() { proot-distro login debian -- /bin/bash -c "cd /root/ossession && $1"; }
case "$1" in
  registro) D 'tail -n 30 dati/bot.log';;
  *) D 'test -s dati/sessione.db' 2>/dev/null || [ "$1" = nuovo ] || { echo; echo "  Qui non ci sono ancora i dati del PC: prima vanno spostati. Chiedi a Claude."; echo; exit 1; }
     termux-wake-lock 2>/dev/null; echo; echo "  Ossession Bot acceso. Non chiudere quest'app: premi solo il tasto Home."; echo "  Pannello, da questo telefono: http://localhost:3330"; echo
     while ! D 'NIENTE_BROWSER=1 node --no-warnings guardiano.js'; do echo "  Si e fermato, lo riaccendo..."; sleep 5; done; echo "  Spento.";;
esac
X
chmod +x "$PREFIX/bin/ossession"
echo; echo "  TUTTO PRONTO. Il bot non e ancora acceso: prima si spostano i dati dal PC."; echo "  Manda a Claude una foto di questo schermo."; echo
