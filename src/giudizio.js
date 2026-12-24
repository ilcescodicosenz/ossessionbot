// Il buon gusto del bot: una frase parte solo se ha un senso, è in italiano e non offende. Meglio zitto che a caso.
import { pulisci } from './util.js'
/* parole che lui non ripete mai, nemmeno se le hanno scritte gli altri */
export const BRUTTE = /\b(ricchion\w*|froci\w*|finocchi[oa]?|culatton\w*|negr[oaie]\w*|zingar\w*|mongol\w*|handicappat\w*|ritardat\w*|terron\w*|puttan\w*|troi[ae]|zoccol[ae]|bagasc\w*|porco ?d+io|dio ?(?:cane|porco|bestia|boia|merda)|porca ?madonna|madonna ?(?:puttana|troia)|mannaggia ?(?:a )?(?:dio|cristo|la madonna))\b/i
/* i giri di parole di chi non ha capito e fa finta */
const FUFFA = /è l[’'e]? ?equivalente di|come se fosse (?:un|una|il|la|lo)\b.*\bcome se\b|è la versione (?:live|umana|italiana|\w+) d|è la prova (?:che|vivente)|capolavoro di|facciamo il mix|livello (?:successivo|pro)\b|questione di timing|direi che siamo|sembra (?:proprio )?che (?:sia|stia)|in (?:un|una) sol[oa] letter|super[- ]?eroe d|paradiso in|come un(?:a)? dj\b|, lo stesso che fa|la tragedia è che|mi hai appena fatto il grande onore/i
const FUNZIONE = new Set('il lo la i gli le un uno una di a da in con su per tra e o ma se che chi cosa come quando dove perche non mi ti si ci vi ne io tu lui lei noi voi e del della dei al alla nel nella sul sulla ho hai ha avete hanno sei siete sono sta stai fa fai piu gia qui poi solo anche'.split(' '))
export function sensata(t, prima = '') {
  t = String(t || '').trim(); const p = pulisci(t), w = p.split(' ').filter(Boolean); if (!w.length || p.length < 2 || w.length > 34) return false
  if (BRUTTE.test(t) || FUFFA.test(t)) return false; if (/[:,;(]$/.test(t) || (t.match(/["“”«»]/g) || []).length % 2) return false; if (/^(risposta|battuta|capito|vince|testo|tono)\b\s*:/i.test(t)) return false
  /* lettere di altri alfabeti, simboli a caso, parole mozzate */
  if (/[\u0400-\u04FF\u0600-\u06FF\u4E00-\u9FFF]/.test(t) || /[|<>{}\\]/.test(t)) return false; if (w.length > 6 && !w.some(x => FUNZIONE.has(x))) return false
  if (w.length > 5 && new Set(w).size / w.length < .6) return false
  /* ripetere pari pari quello che ha detto l'altro non è una risposta */
  const q = pulisci(prima); return !(q.length > 8 && (p === q || w.length < 9 && q.includes(p)))
}
/* la risposta dell'IA: CAPITO, tre prove, VINCE. Torna solo quello che ha scelto */
export function scelta(t) {
  const prove = {}; for (const r of String(t).split('\n')) { const z = /^\W*([ABC])\s*[).:\-]\s*#?(\d{1,2})\s*[:.)\-]+\s*(.+)$/.exec(r.trim()); if (z) prove[z[1]] = [+z[2], z[3].trim()] }
  const v = /VINCE\W*\s*([ABC]|SALTA)\b/i.exec(t)?.[1]?.toUpperCase(), ord = v && v !== 'SALTA' ? [v, ...'ABC'.split('').filter(x => x !== v)] : v ? [] : ['A', 'B', 'C']; return { salta: v === 'SALTA', lista: ord.map(k => prove[k]).filter(Boolean) }
}
