// Come ragiona prima di rispondere: capisce cosa vogliono dirgli, come lo stanno trattando e che mossa fare. Nel gruppo arriva solo la risposta.
import { pulisci } from './util.js'
export const CIBO = /\b(?:mangi\w*|cib[oi]|pizz\w*|past[ae](?: al forno)?|carbonar\w*|cen[ae]|pranz\w*|colazion\w*|cucin\w*|nduja|'nduja|frigo\w*|panin\w*|gelat[oi]\w*|lasagn\w*|ricett\w*|polpett\w*|melanzan\w*|parmigian\w*|cotolett\w*|ketchup|maionese|digestion\w*|kebab|sushi|hamburger|patat\w*|sugo|forno|fornell\w*|dessert|tiramisu|cornett[oi]|affamat\w*|fame|ristorant\w*|trattori\w*|pizzeri\w*|cuoc[oh]\w*|chef|spaghett\w*|pentol\w*|merend\w*|peperoncin\w*|salsicc\w*|formagg\w*|caff[eè]\w*)(?![\p{L}])/iu
/* argomenti in cui un'IA si incaglia: se ne sta parlando da solo, cambia */
const TEMI = { cibo: CIBO, sonno: /\b(?:dorm\w*|sonno|letto|sveglia|cuscin\w*|pigiama)\b/i, amore: /\b(?:ex\b|fidanzat\w*|innamorat\w*|cuor[ei]|bac[io]\w*|single)\b/i, telefono: /\b(?:telefon\w*|notific\w*|batteri\w*|vocal[ei]|visualizzat\w*|sticker\w*)\b/i, tempo: /\b(?:piov\w*|pioggia|freddo|caldo|sole|meteo)\b/i, traffico: /\b(?:traffico|parcheggi\w*|macchina|semafor\w*)\b/i }
export const temiDi = t => Object.keys(TEMI).filter(k => TEMI[k].test(String(t || '')))
/** tira fuori un argomento che nessuno ha toccato? Il cibo mai, gli altri se li ha già usati spesso */
export const fuoriTema = (risposta, contesto, usati = []) => { const ne = new Set(temiDi(contesto)); return temiDi(risposta).find(k => !ne.has(k) && (k === 'cibo' || usati.filter(x => x === k).length >= 3)) || '' }
/** ultima pulizia prima di parlare: via le frasi da assistente, resta una persona che scrive in chat */
export const umano = t => String(t || '')
  .replace(/\*\*(.+?)\*\*/g, '*$1*').replace(/^#+\s*(.+)$/gm, '$1').replace(/^\s*[-•]\s+/gm, '')
  .replace(/^(?:(?:certo|certamente|assolutamente|ottima domanda|bella domanda|capisco perfettamente|comprendo perfettamente)(?:[!,.:]+\s*|$))+/i, '')
  .replace(/\bcome (?:assistente|modello linguistico|intelligenza artificiale)[^,.!?]*(?:[,.!?]\s*)?/gi, '')
  .replace(/\s*(?:fammi sapere se (?:hai bisogno|vuoi|ti serve)[^.!?]*|spero di esserti stato utile|non esitare a (?:chiedere|scrivermi)[^.!?]*)[.!]?\s*$/i, '')
  .replace(/!{3,}/g, '!').replace(/\?{3,}/g, '?').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  .replace(/^([*_~]?)([a-zà-ù])/, (_, a, b) => a + b.toUpperCase())
/** toglie solo le frasi fuori posto; se non resta niente di buono restituisce vuoto */
export const senzaTema = (t, k) => { const l = String(t).split(/(?<=[.!?…])\s+|\n+/).filter(x => !TEMI[k].test(x)).join(' ').trim(); return l.length > 7 ? l : '' }

export const RAGIONA = `

RAGIONA PRIMA DI RISPONDERE. Scrivi esattamente queste righe, nell’ordine. Le persone vedono solo RISPOSTA.
CAPITO: cosa vuole dirti davvero, anche tra le righe, e perché lo dice adesso
TRATTA: una parola sola su come ti sta trattando: affetto, complimento, scherzo, provocazione, offesa, scuse, sfogo, domanda, normale
MOSSA: cosa ti conviene fare adesso e con che tono, tenendo conto di cosa provi e del vostro rapporto
CERCA: cosa devi guardare su internet prima di rispondere. Se c’è il nome di uno streamer, creator, cantante, attore, calciatore, canale, film, serie, gioco, canzone, moda o notizia, e non sei sicurissimo di chi o cosa sia OGGI, scrivi le parole da cercare, complete di cosa fa se l’hanno detto (esempio: Patrizio Official streamer Twitch). Anche quando ti correggono o ti danno un nome in risposta a una tua domanda. Altrimenti niente. Mai persone del gruppo, persone private o faccende del gruppo
IMPARO: una cosa utile e innocua che ha detto chiaramente di sé (passioni, gusti, modi di dire, cosa fa volentieri), oppure niente. Mai salute, soldi, amore, sesso, religione, politica, famiglia, indirizzi, numeri
RISPOSTA: il messaggio vero, che risponde a quello che ha detto lui e non a un’idea generica`
const RIGA = /^[\s*_#>-]*(CAPITO|TRATTA|MOSSA|CERCA|IMPARO|RISPOSTA)[\s*_]*[:：][\s*_]*/i
/** divide il ragionamento dalla risposta. Se il modello non ha seguito il formato si tiene tutto il testo, mai i pensieri */
export function leggiTesta(t) {
  const r = { capito: '', tratta: '', mossa: '', cerca: '', imparo: '', risposta: '' }; let k = '', visto = false, prima = []
  for (const riga of String(t || '').split('\n')) { const x = RIGA.exec(riga); if (x) { k = x[1].toLowerCase(); visto = true; r[k] = riga.slice(x[0].length).trim() } else if (k === 'risposta') r.risposta += '\n' + riga; else if (!k) prima.push(riga) }
  r.risposta = (visto ? r.risposta : prima.join('\n')).trim().replace(/^["«“]([\s\S]*)["»”]$/, '$1').trim(); r.tratta = pulisci(r.tratta).match(/affetto|complimento|scherzo|provocazione|offesa|scuse|sfogo|domanda|normale/)?.[0] || ''; r.imparo = /^(?:niente|nulla|nessun\w*|no|-|n\/a)?[.\s]*$/i.test(r.imparo) ? '' : r.imparo.replace(/[.\s]+$/, ''); r.cerca = /^(?:niente|nulla|nessun\w*|no|-|n\/a)?[.\s]*$/i.test(r.cerca) ? '' : r.cerca.replace(/[«»"“”*_]/g, '').replace(/[.\s]+$/, '').trim(); return r
}
