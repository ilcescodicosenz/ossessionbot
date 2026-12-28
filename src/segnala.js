// Quando qualcosa si rompe, il bot apre da solo una segnalazione tecnica su GitHub, così chi lo cura la trova e la corregge. Mai nomi, numeri o messaggi.
import { createHash } from 'node:crypto'
export const TOKEN_GH = /^(github_pat_\w{40,}|ghp_\w{30,})$/
/** toglie tutto ciò che può riguardare persone o segreti: il progetto è pubblico */
export const pulito = t => String(t ?? '').replace(/(github_pat_|ghp_|gsk_|AIza|sk-or-|nvapi-)[\w-]+/g, '[chiave]').replace(/\b[0-9a-f]{32}\.[\w-]{12,}/g, '[chiave]').replace(/\d{6,12}:[\w-]{30,}/g, '[chiave]').replace(/[\w.+-]+@[\w.-]+/g, '[contatto]').replace(/https?:\/\/[^\s)'"]+/g, u => { try { return new URL(u).origin } catch { return '[link]' } }).replace(/\+?\d[\d\s.-]{5,}\d/g, '[numero]').replace(/(?:file:\/\/\/|[A-Za-z]:\\|\/)[^\s:()]*?[\\/](?=(?:src|prove|node_modules)[\\/])/g, '').replace(/[«"“][^»"”\n]{12,}[»"”]/g, '[testo]').slice(0, 1800)
export class Segnala {
  constructor(bot, repo) { this.bot = bot; this.repo = repo; bot.segnala = this }
  get attiva() { return TOKEN_GH.test(this.bot.cfg.github || '') }
  async _(u, o = {}) { const r = await fetch(`https://api.github.com/repos/${this.repo}/${u}`, { ...o, headers: { accept: 'application/vnd.github+json', authorization: 'Bearer ' + this.bot.cfg.github, 'user-agent': 'ossession-bot', 'content-type': 'application/json' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) { const e = Error('GitHub ' + r.status); e.stato = r.status; throw e } return r.json() }
  async imposta(token) { token = String(token || '').trim(); if (!TOKEN_GH.test(token)) throw Error('Il codice non è completo'); const prima = this.bot.cfg.github; this.bot.cfg.github = token; try { await this._('issues?per_page=1&state=open') } catch (e) { this.bot.cfg.github = prima; throw Error([401, 403, 404].includes(e.stato) ? 'Il codice non è valido o non ha il permesso Issues su questo progetto' : 'GitHub non risponde, riprova') } this.bot.salvaCfg() }
  /** ogni guasto diverso viene mandato una volta sola per versione, al massimo 8 al giorno */
  async manda(dove, e) {
    const { bot } = this, ver = bot.aggiornatore?.qui().versione || '?', msg = pulito(e?.message || e), riga = pulito(String(e?.stack || '').split('\n').find(x => /src[\\/]/.test(x)) || '').trim(), id = createHash('sha1').update(dove + msg.replace(/\d+/g, '#') + riga.replace(/:\d+:\d+/, '')).digest('hex').slice(0, 10), D = bot.db.doc('guasti', id, { n: 0 }), g = bot.oraLocale().giorno
    Object.assign(D, { n: D.n + 1, dove, msg, riga, t: Date.now(), ver: D.ver }); if (!this.attiva || D.ver === ver) return false
    const O = bot.db.doc('sistema', 'segnala'); if (O.g !== g) Object.assign(O, { g, n: 0 }); if (O.n >= 8) return false; O.n++; D.ver = ver
    try { await this._('issues', { method: 'POST', body: JSON.stringify({ title: `[auto ${id}] ${pulito(dove)}: ${msg}`.slice(0, 120), body: `Segnalazione automatica del bot, senza dati personali.\n\n- Versione: ${ver}\n- Dove: ${pulito(dove)}\n- Volte: ${D.n}\n- Node ${process.version}, ${process.platform}\n\n\`\`\`\n${msg}\n${pulito(e?.stack || '')}\n\`\`\`` }) }); return true } catch (x) { D.ver = ''; bot.log('github', x.message); return false }
  }
}
