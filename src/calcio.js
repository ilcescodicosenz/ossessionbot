// Calcio vero da TheSportsDB (chiave gratuita pubblica 123, al massimo 30 richieste al minuto). Le giornate finite si tengono da parte: non cambiano più.
export const LEGHE = { a: ['Serie A', 4332], b: ['Serie B', 4394], champions: ['Champions League', 4480, 1], premier: ['Premier League', 4328], liga: ['Liga', 4335], bundesliga: ['Bundesliga', 4331], ligue: ['Ligue 1', 4334] }
const NOMI = { 'Inter Milan': 'Inter', 'AC Milan': 'Milan', 'AS Roma': 'Roma', 'SSC Napoli': 'Napoli', 'Hellas Verona': 'Verona' }, FINITA = /^(FT|AET|AP|PEN|AWD|WO|Match Finished)$/i, FERMA = /^(NS|TBD|PST|Postponed|Not Started|CANC|SUSP|ABD)?$/i
export const attesaCalcio = { ms: 21000 }
export function Calcio(bot) {
  const mem = new Map(), conta = []
  const api = async p => { const ora = Date.now(); while (conta.length && ora - conta[0] > 6e4) conta.shift(); if (conta.length >= 26) await new Promise(r => setTimeout(r, Math.min(attesaCalcio.ms, 6e4 - (ora - conta[0]) + 500))); conta.push(Date.now()); const r = await fetch('https://www.thesportsdb.com/api/v1/json/123/' + p, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error('codice ' + r.status); return r.json() }
  const poco = async (k, min, f) => { const x = mem.get(k); if (x && Date.now() - x.t < min * 6e4) return x.v; const v = await f(); mem.set(k, { t: Date.now(), v }); if (mem.size > 200) mem.delete(mem.keys().next().value); return v }
  const gol = v => v === null || v === undefined || v === '' ? null : +v
  const pulita = e => { const s = String(e.strStatus || '').trim(), gh = gol(e.intHomeScore), ga = gol(e.intAwayScore), t = Date.parse((e.strTimestamp || `${e.dateEvent}T${e.strTime || '12:00:00'}`).replace(' ', 'T').replace(/(?:Z|[+-]\d\d:?\d\d)?$/, 'Z')), fatta = gh !== null && ga !== null && (FINITA.test(s) || FERMA.test(s) && Date.now() - t > 3 * 36e5); return { id: String(e.idEvent), t, r: +e.intRound || 0, fatta, viva: !fatta && !FERMA.test(s), h: NOMI[e.strHomeTeam] || e.strHomeTeam, a: NOMI[e.strAwayTeam] || e.strAwayTeam, gh, ga } }
  const giornata = async (id, st, r) => { const k = `${id}|${st}|${r}`, d = bot.db.leggi('calcio', k); if (d?.l?.length && d.l.every(x => x.fatta)) return d.l; const l = await poco(k, d?.l?.some(x => Math.abs(x.t - Date.now()) < 3 * 36e5) ? 2 : 30, async () => ((await api(`eventsround.php?id=${id}&r=${r}&s=${st}`)).events || []).map(pulita)); if (l.length && l.some(x => x.fatta)) { bot.db.doc('calcio', k, {}).l = l; bot.db.tocca('calcio', k) } return l }
  const punti = id => poco('ora' + id, 20, async () => { const [n, p] = await Promise.all([api('eventsnextleague.php?id=' + id), api('eventspastleague.php?id=' + id)]), x = n.events?.[0], y = p.events?.[0]; return { dopo: x && { st: x.strSeason, r: +x.intRound }, prima: y && { st: y.strSeason, r: +y.intRound } } })
  return {
    dimentica() { mem.clear(); conta.length = 0 },
    /** le partite dell'ultima giornata e della prossima */
    async vicine(id) { const { dopo, prima } = await punti(id), g = [...new Map([prima, dopo].filter(x => x?.r).map(x => [x.st + x.r, x])).values()], l = (await Promise.all(g.map(x => giornata(id, x.st, x.r)))).flat(); return [...new Map(l.map(x => [x.id, x])).values()].sort((a, b) => a.t - b.t) },
    /** quante giornate mancano da scaricare: serve per avvisare che ci vuole un po' */
    async manca(id) { const { prima } = await punti(id); if (!prima?.r) return 0; let n = 0; for (let r = 1; r <= prima.r; r++) if (!bot.db.leggi('calcio', `${id}|${prima.st}|${r}`)?.l?.every(x => x.fatta)) n++; return n },
    /** la classifica, contata partita per partita */
    async classifica(id) {
      const { prima } = await punti(id); if (!prima?.r) return []; const T = {}; for (let r = 1; r <= prima.r; r += 5) for (const l of await Promise.all(Array.from({ length: Math.min(5, prima.r - r + 1) }, (_, i) => giornata(id, prima.st, r + i)))) for (const x of l) if (x.fatta) for (const [n, f, s] of [[x.h, x.gh, x.ga], [x.a, x.ga, x.gh]]) { const q = T[n] ??= { n, p: 0, g: 0, f: 0, s: 0 }; q.g++; q.f += f; q.s += s; q.p += f > s ? 3 : f === s ? 1 : 0 }
      try { for (const x of (await poco('top' + id, 60, () => api(`lookuptable.php?l=${id}&s=${prima.st}`))).table || []) { const q = T[NOMI[x.strTeam] || x.strTeam]; if (q && +x.intPlayed === q.g) q.p = +x.intPoints } } catch { /* restano i punti contati qui */ }
      return Object.values(T).sort((a, b) => b.p - a.p || b.f - b.s - a.f + a.s || b.f - a.f)
    }
  }
}
