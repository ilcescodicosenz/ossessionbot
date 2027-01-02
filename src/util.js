import { randomInt } from 'node:crypto'
export const caso = n => randomInt(0, n)                       // 0..n-1
export const tra = (a, b) => a + randomInt(0, b - a + 1)
/* quello che non c'entra col gruppo in cui si parla (i posti di Cosenza fuori da Cosenza) non si pesca: la regola la mette italia.js */
let fuoriLuogo = null; export const regolaLuogo = f => { fuoriLuogo = f }
export const delLuogo = a => { const l = fuoriLuogo ? a.filter(x => !fuoriLuogo(x)) : a; return l.length ? l : a }
export const scegli = a => { if (!a.length) return undefined; const x = a[caso(a.length)]; if (!fuoriLuogo?.(x)) return x; const l = a.filter(y => !fuoriLuogo(y)); return l.length ? l[caso(l.length)] : x }
export const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = caso(i + 1);[a[i], a[j]] = [a[j], a[i]] } return a }
export const num = n => Math.floor(n).toLocaleString('it-IT', { useGrouping: 'always' })
export const attendi = ms => new Promise(r => setTimeout(r, ms))
export const pulisci = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
/** quello che uno scrive giocando, senza faccine e punteggiatura attorno: «Io!! 🙋», «3)», «la 3» → «io», «3», «3» */
export const risposta = s => { const t = pulisci(s), p = t === '+1' ? t : t.replace(/[\ufe0f\u20e3\u200b-\u200f]/g, '').replace(/^(?!-\d)[^\p{L}\p{N}-]+|^-+(?!\d)|[^\p{L}\p{N}]+$/gu, '').replace(/\s+/g, ' ').trim(); return (p || t).replace(/^(?:(?:la|il|e|dico|e la|risposta|opzione|numero) )+(\d+)$/, '$1') }
const SI_GIOCO = /^(?:anch['’ ]?(?=io))?(?:(?:e|si|ok|dai|pure|anche|puru|allora|eccomi) )*(?:(?:a )?(?:io+|iu+|ioo+|me|mia)|gioc(?:o|hiamo)|(?:ci|c) (?:sto|sono|signu)|partecip(?:o|iamo)|presente|eccomi|dentro|entro|mi unisco|conta(?:te)?mi|segna(?:te)?mi|(?:una )?cartella|si|voglio (?:giocare|partecipare|una cartella)|\+ ?1|1 up|🙋.*|✋.*|☝.*|👍.*)(?: (?:pure|anche|puru|ci sto|ci sono|gioco|dai|si|ok|partecipo|presente|eccomi|voglio giocare|(?:voglio )?(?:una )?cartella|per favore|grazie|raga|ragazzi|guagliu|(?:a|h){3,}|io+))*$/u
/** vuole entrare nella partita, scritto come viene: io, IO!, anche io, ci sto, eccomi, 🙋 */
export const vuole = t => SI_GIOCO.test(t)
export const taglia = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s }
export const tag = id => '@' + String(id).split('@')[0].split(':')[0]
export function durata(ms) {
  let s = Math.max(0, Math.ceil(ms / 1000)); const g = Math.floor(s / 86400); s %= 86400
  const h = Math.floor(s / 3600); s %= 3600; const m = Math.floor(s / 60); s %= 60
  return [g && g + 'g', h && h + 'h', m && m + 'm', !g && !h && s && s + 's'].filter(Boolean).join(' ') || '0s'
}
/** "10m", "2h", "1g", "30s", "1h30m" -> ms (0 se non valido) */
export function leggiDurata(t) {
  t = String(t ?? '').toLowerCase().replace(/\s+/g, '')
  if (!/^(\d+(s|sec|m|min|h|ore|ora|g|gg|d|giorni|giorno))+$/.test(t)) return 0
  let tot = 0
  for (const [, n, u] of t.matchAll(/(\d+)(sec|s|min|m|ore|ora|h|giorni|giorno|gg|g|d)/g))
    tot += n * (u[0] === 's' ? 1e3 : u[0] === 'm' ? 6e4 : u[0] === 'h' || u[0] === 'o' ? 36e5 : 864e5)
  return Math.min(tot, 365 * 864e5)
}
/** ora locale nel fuso scelto */
export function adesso(tz = 'Europe/Rome', t = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value]))
  return { a: +p.year, m: +p.month, g: +p.day, h: +p.hour, min: +p.minute, giorno: `${p.year}-${p.month}-${p.day}`, ora: `${p.hour}:${p.minute}` }
}
/** data e ora italiane -> timestamp, gestendo l'ora legale */
export function istante(a, m, g, h, min, tz = 'Europe/Rome') {
  const voluto = Date.UTC(a, m - 1, g, h, min); let t = voluto
  for (let i = 0; i < 3; i++) { const l = adesso(tz, t); t += voluto - Date.UTC(l.a, l.m - 1, l.g, l.h, l.min) }
  const l = adesso(tz, t)
  return l.m === m && l.g === g ? t : NaN
}
export const quando = (t, tz = 'Europe/Rome') => new Intl.DateTimeFormat('it-IT', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(t)
export function distanza(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c }
  return p[b.length]
}
export const barra = (v, max, n = 10) => { const k = max > 0 ? Math.max(0, Math.min(n, Math.round(v / max * n))) : 0; return '▰'.repeat(k) + '▱'.repeat(n - k) }
/** calcolatrice sicura: niente eval, solo numeri e operazioni */
export function calcola(s) {
  const t = s.replace(/,/g, '.').replace(/[x×]/gi, '*').replace(/[:÷]/g, '/').match(/\d+(\.\d+)?|\*\*|[-+*/%^()]/g) || []
  if (t.join('').length !== s.replace(/\s/g, '').length || !t.length || t.length > 200) throw Error('espressione')
  let i = 0
  const espr = () => { let v = term(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + term() : v - term(); return v }
  const term = () => { let v = un(); while (['*', '/', '%'].includes(t[i])) { const o = t[i++], b = un(); v = o === '*' ? v * b : o === '/' ? v / b : v % b } return v }
  const un = () => t[i] === '-' ? (i++, -un()) : t[i] === '+' ? (i++, un()) : pot()
  const pot = () => { const b = atomo(); return t[i] === '^' || t[i] === '**' ? (i++, b ** un()) : b }
  const atomo = () => { if (t[i] === '(') { i++; const v = espr(); if (t[i++] !== ')') throw Error('parentesi'); return v } const n = parseFloat(t[i++]); if (Number.isNaN(n)) throw Error('numero'); return n }
  const v = espr(); if (i !== t.length || !Number.isFinite(v)) throw Error('risultato')
  return +v.toPrecision(12)
}

/** nessun comando fa aspettare più di dodici secondi: quanto manca, dato il momento in cui si riapre (le attese lunghe di una volta non valgono più) */
export const ATTESA = 12e3
export const manca = f => { const r = (f || 0) - Date.now(); return r > 0 && r <= ATTESA ? r : 0 }
