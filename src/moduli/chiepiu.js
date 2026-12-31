// La cosa più usata del gruppo sono i «quanto sei…»: qui si fanno con qualsiasi parola, e chi legge si aggiunge scrivendo solo «e io?».
import { createHash } from 'node:crypto'
import { tag, pulisci, taglia, scegli } from '../util.js'
import { stop } from '../core.js'
import { BRUTTE } from '../giudizio.js'
/* caratteri e abitudini sì; corpo, salute, origine e fede no */
export const FERITE = /\b(grass\w*|ciccion\w*|brutt[oaie]|ness\w*|nan[oa]|down|malat\w*|cancr\w*|tumor\w*|depress\w*|autistic\w*|disabil\w*|storpi\w*|ner[oa]|ebre\w*|musulman\w*|arab\w*|rom|marocchin\w*|african\w*|stupr\w*|pedofil\w*|drogat\w*|suicid\w*|mort[oa]|trans\w*)\b/
const DOPO = ['Chi protesta ha torto.', 'I dati sono dati.', 'Ricorsi accettati fino a mezzanotte.', 'Lo sapevamo tutti.', 'Io mi limito a misurare.', 'Domani cambia, oggi no.']
export default bot => {
  const P = () => bot.cfg.prefisso, perc = (...x) => createHash('md5').update(x.sort().join('|') + bot.oraLocale().giorno).digest().readUInt16BE(0) % 101, ultimo = new Map()
  const parola = t => taglia(String(t || '').replace(/@\d+/g, '').replace(/[*_~?!`\n]/g, '').replace(/^\s*(?:il|la|l['’]|i|le|gli)?\s*(?:pi[uù])\s+/i, '').replace(/\b(del gruppo|qui dentro|tra (?:noi|voi)|di tutti)\b/gi, '').replace(/\s+/g, ' ').trim(), 30)
  bot.cmd(['chiepiu', 'ilpiu', 'classificadi'], { cat: 'divertimento', gruppo: 1, pausa: 6, desc: 'Chi è il più… quello che vuoi tu', uso: 'tirchio' }, m => {
    const p = parola(m.resto); if (p.length < 3) stop(`Esempio: *${P()}chiepiu tirchio*`); if (BRUTTE.test(p) || FERITE.test(pulisci(p))) stop('🙅 Questa no. Provane una sul carattere: geloso, tirchio, permaloso, in ritardo…')
    const l = bot.attivi(m).filter(i => !bot.isOwner(i) && !bot.utente(i).noTag).map(i => [i, perc(i, pulisci(p))]).sort((a, b) => b[1] - a[1]).slice(0, 3); if (l.length < 2) stop('Siamo troppo pochi per una classifica. Svegliate qualcuno.')
    return m.scrivi(`🏆 *Più ${p}* del gruppo, oggi\n\n${l.map(([i, v], k) => `${['🥇', '🥈', '🥉'][k]} ${tag(i)} *${v}%*`).join('\n')}\n\n${scegli(DOPO)} Non ci sei? Scrivi *e io?*`, { menziona: l.map(x => x[0]) })
  })
  /* «e io?», «e @luca?»: rifà l'ultima misura su un'altra persona, senza ricordarsi nessun comando */
  const MISURE = new Set(['quanto', 'gay', 'lesbica', 'etero', 'bisex', 'sexy', 'matto', 'ritardatario', 'romantico', 'famoso', 'coraggioso', 'bello', 'pigro', 'genio', 'chiepiu', 'mioanno'])
  bot.su('comando', (m, c) => { if (m.gruppo && MISURE.has(c.nome)) ultimo.set(m.chat, { t: Date.now(), cmd: c.nome === 'chiepiu' ? 'quanto' : c.nome, p: ['quanto', 'chiepiu'].includes(c.nome) ? parola(m.resto) : '' }) })
  bot.ogniMessaggio(m => {
    if (m.raw.key.fromMe || !m.gruppo || !m.testo || m.testo.startsWith(P()) || bot.partite.has(m.chat)) return; const x = ultimo.get(m.chat); if (!x || Date.now() - x.t > 20 * 6e4) return; const t = pulisci(m.testo).replace(/@\d+/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(), altro = m.citati.find(i => !bot.isIo(i))
    if (!(/^(?:e|ed) (?:io|me)$|^io$|^e a me$/.test(t) && !altro && (t !== 'io' || m.cit?.io)) && !(altro && /^e(?: tu)?$/.test(t))) return; m.testo = `${P()}${x.cmd} ${x.p}${altro ? ' @' + altro.split('@')[0] : ''}`.trim(); m.citati = altro ? [altro] : [m.chi]; m.cit = undefined
  }, true)
}
