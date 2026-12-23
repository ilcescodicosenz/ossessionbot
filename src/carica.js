import { Carta } from './carta.js'
import protezioni from './moduli/protezioni.js'
import admin from './moduli/admin.js'
import soldi from './moduli/soldi.js'
import community from './moduli/community.js'
import giochi from './moduli/giochi.js'
import divertimento from './moduli/divertimento.js'
import strumenti from './moduli/strumenti.js'
import ia from './ai.js'
import extra from './moduli/extra.js'
import musica from './moduli/musica.js'
import vecchi from './moduli/vecchi.js'
import ritorni from './moduli/ritorni.js'
import unici from './moduli/unici.js'
import altri from './moduli/altri.js'
import serate from './moduli/serate.js'
import percorso from './moduli/percorso.js'
import animatore from './moduli/animatore.js'
import profilo from './moduli/profilo.js'
import memoria from './moduli/memoria.js'
import saluti from './moduli/saluti.js'
import salotto from './moduli/salotto.js'
import cronologia from './moduli/cronologia.js'
import nuovi from './moduli/nuovi.js'
import fondatore from './moduli/fondatore.js'
import info from './moduli/info.js'
import proprietario from './moduli/proprietario.js'
export function carica(bot) {
  bot.carta = Carta(bot)
  for (const f of [protezioni, admin, soldi, community, giochi, divertimento, strumenti, extra, musica, ia, info, proprietario, fondatore, vecchi, ritorni, unici, altri, nuovi, serate, percorso, animatore, profilo, memoria, saluti, salotto, cronologia]) f(bot)
  let g = ''; bot.ogniMinuto(() => { bot.pulizia(); const l = bot.oraLocale(); if (l.h >= 4 && g !== l.giorno) { g = l.giorno; bot.db.backup(g) } })
  return bot
}
