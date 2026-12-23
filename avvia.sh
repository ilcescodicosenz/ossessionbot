#!/usr/bin/env bash
cd "$(dirname "$0")" || exit 1
node -e "const v=process.versions.node.split('.').map(Number);process.exit(v[0]>22||(v[0]===22&&v[1]>=13)?0:1)" 2>/dev/null || { echo "Serve Node.js 22 o piu nuovo: https://nodejs.org"; exit 1; }
[ -d node_modules/baileys ] && [ -d node_modules/sharp ] || npm install --omit=dev --no-audit --no-fund || exit 1
node --no-warnings avvio.js
