// Cosa si usa davvero: solo numeri, mai chi o cosa ha scritto. Serve a capire quali funzioni migliorare e quali copiare.
export class Uso {
  constructor(bot) {
    this.bot = bot; bot.uso = this
    bot.su('comando', (m, c) => { if (c.owner) return; const s = this.oggi(), x = s.c[c.nome] ??= { n: 0, p: [] }; x.n++; const k = this.segno(m.chi); if (!x.p.includes(k)) x.p.push(k) })
    bot.su('vittoria', () => { this.oggi().vinte++ })
    bot.ogniMinuto(() => this.pulisci())
  }
  /* un segno che cambia ogni giorno: conta le persone diverse senza poter risalire a nessuno */
  segno(id) { const g = this.bot.oraLocale().giorno; let h = 7; for (const x of g + id) h = Math.imul(h, 31) + x.charCodeAt(0) >>> 0; return h % 1e6 }
  oggi() { return this.bot.db.doc('uso', this.bot.oraLocale().giorno, { c: {}, vinte: 0 }) }
  pulisci() { const limite = this.bot.oraLocale(Date.now() - 31 * 864e5).giorno; for (const [g] of this.bot.db.tutti('uso')) if (g < limite) this.bot.db.elimina('uso', g) }
  /** classifica dei comandi negli ultimi giorni */
  riassunto(giorni = 7) {
    const da = this.bot.oraLocale(Date.now() - (giorni - 1) * 864e5).giorno, t = {}; for (const [g, s] of this.bot.db.tutti('uso')) if (g >= da) for (const [k, x] of Object.entries(s.c)) { const y = t[k] ??= { n: 0, p: 0, g: 0 }; y.n += x.n; y.p = Math.max(y.p, x.p.length); y.g++ }
    const l = Object.entries(t).map(([nome, x]) => ({ nome, cat: this.bot.comandi.get(nome)?.cat || '', ...x })).sort((a, b) => b.p * 3 + b.n - a.p * 3 - a.n), mai = [...this.bot.comandi.values()].filter(c => !c.owner && !t[c.nome]).length, cat = {}; for (const x of l) cat[x.cat] = (cat[x.cat] || 0) + x.n
    return { giorni, usi: l.reduce((a, x) => a + x.n, 0), usati: l.length, mai, cat: Object.entries(cat).sort((a, b) => b[1] - a[1]), top: l }
  }
  /** tra questi, più spesso quelli che piacciono, ma ogni tanto anche gli altri */
  scegli(nomi) { const v = new Map(this.riassunto(14).top.map(x => [x.nome, x])), p = nomi.map(n => 2 + Math.min(12, (v.get(n)?.p || 0) * 2)); let r = Math.random() * p.reduce((a, b) => a + b, 0); for (const [i, n] of nomi.entries()) if ((r -= p[i]) < 0) return n; return nomi.at(-1) }
  /** una volta a settimana manda i soli numeri a chi cura il bot, se il codice GitHub è collegato */
  async manda() { const { bot } = this, S = bot.segnala, D = bot.db.doc('sistema', 'uso', { t: 0 }); if (!S?.attiva || Date.now() - D.t < 7 * 864e5) return false; const r = this.riassunto(7); if (r.usi < 20) return false; D.t = Date.now(); try { await S._('issues', { method: 'POST', body: JSON.stringify({ title: `[uso] ${bot.oraLocale().giorno}: ${r.usi} usi, ${r.usati} comandi`, body: `Conteggio automatico, solo numeri.\n\n| comando | tipo | usi | persone | giorni |\n|---|---|---|---|---|\n${r.top.slice(0, 60).map(x => `| ${x.nome} | ${x.cat} | ${x.n} | ${x.p} | ${x.g} |`).join('\n')}\n\nMai usati: ${r.mai}` }) }); return true } catch (e) { bot.log('github', e.message); return false } }
}
