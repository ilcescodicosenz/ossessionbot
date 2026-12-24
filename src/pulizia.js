// Toglie dai dati salvati quello che serviva a funzioni che non esistono più.
export function pulisciVecchi(bot) {
  const via = (tipo, campi) => { for (const [k, v] of bot.db.tutti(tipo)) { const l = campi.filter(c => v && c in v), on = v?.on && 'bestemmiometro' in v.on; if (!l.length && !on) continue; for (const c of l) delete v[c]; if (on) delete v.on.bestemmiometro; bot.db.tocca(tipo, k) } }
  via('chat', ['bt', 'btv']); via('membro', ['bt']); via('utente', ['bestemmie'])
}
