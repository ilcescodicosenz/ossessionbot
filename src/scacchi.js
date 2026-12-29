// Regole complete degli scacchi (arrocco, presa al varco, promozione a donna, scacco matto e stallo)
const VAI = { c: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], t: [[1, 0], [-1, 0], [0, 1], [0, -1]], a: [[1, 1], [1, -1], [-1, 1], [-1, -1]] }
VAI.d = VAI.r = [...VAI.t, ...VAI.a]
const bianco = p => p !== '.' && p === p.toUpperCase()
export const nuova = () => ({ b: 'tcadractpppppppp' + '.'.repeat(32) + 'PPPPPPPPTCADRACT', w: true, arr: 'RDrd', ep: -1 })
export const attaccata = (b, q, daBianco) => {
  const x = q % 8, y = q >> 3, mio = (X, Y, t) => { if (X < 0 || Y < 0 || X > 7 || Y > 7) return false; const p = b[Y * 8 + X]; return p.toLowerCase() === t && bianco(p) === daBianco && p !== '.' }
  const v = daBianco ? 1 : -1; if (mio(x - 1, y + v, 'p') || mio(x + 1, y + v, 'p')) return true
  if (VAI.c.some(([i, j]) => mio(x + i, y + j, 'c')) || VAI.r.some(([i, j]) => mio(x + i, y + j, 'r'))) return true
  for (const t of ['t', 'a']) for (const [i, j] of VAI[t]) for (let X = x + i, Y = y + j; X >= 0 && Y >= 0 && X < 8 && Y < 8; X += i, Y += j) { const p = b[Y * 8 + X]; if (p === '.') continue; if (bianco(p) === daBianco && [t, 'd'].includes(p.toLowerCase())) return true; break }
  return false
}
export const scacco = (s, w = s.w) => attaccata(s.b, s.b.indexOf(w ? 'R' : 'r'), !w)
export function muovi(s, da, a) {
  const b = [...s.b], p = b[da], t = p.toLowerCase(), w = s.w; b[a] = p; b[da] = '.'
  if (t === 'p' && a === s.ep) b[a + (w ? 8 : -8)] = '.'; if (t === 'p' && (a < 8 || a > 55)) b[a] = w ? 'D' : 'd'
  if (t === 'r' && Math.abs(a - da) === 2) { const dx = a > da; b[dx ? a - 1 : a + 1] = b[dx ? a + 1 : a - 2]; b[dx ? a + 1 : a - 2] = '.' }
  let arr = s.arr; const via = c => { arr = arr.replace(c, '') }; for (const q of [da, a]) { if (q === 60) { via('R'); via('D') } if (q === 4) { via('r'); via('d') } if (q === 63) via('R'); if (q === 56) via('D'); if (q === 7) via('r'); if (q === 0) via('d') }
  return { ...s, b: b.join(''), w: !w, arr, ep: t === 'p' && Math.abs(a - da) === 16 ? (a + da) / 2 : -1 }
}
export function mosse(s) {
  const r = [], { b, w } = s, su = (da, a) => { const n = muovi(s, da, a); if (!scacco(n, w)) r.push([da, a]) }
  for (let q = 0; q < 64; q++) {
    const p = b[q]; if (p === '.' || bianco(p) !== w) continue; const t = p.toLowerCase(), x = q % 8, y = q >> 3
    if (t === 'p') { const v = w ? -1 : 1; if (b[q + v * 8] === '.') { su(q, q + v * 8); if (y === (w ? 6 : 1) && b[q + v * 16] === '.') su(q, q + v * 16) } for (const i of [-1, 1]) if (x + i >= 0 && x + i < 8) { const a = q + v * 8 + i; if (a === s.ep || b[a] !== '.' && b[a] !== undefined && bianco(b[a]) !== w) su(q, a) } continue }
    for (const [i, j] of VAI[t]) for (let X = x + i, Y = y + j; X >= 0 && Y >= 0 && X < 8 && Y < 8; X += i, Y += j) { const a = Y * 8 + X; if (b[a] === '.') su(q, a); else { if (bianco(b[a]) !== w) su(q, a); break } if (t === 'c' || t === 'r') break }
    if (t === 'r' && !scacco(s)) { if (s.arr.includes(w ? 'R' : 'r') && b[q + 1] === '.' && b[q + 2] === '.' && !attaccata(b, q + 1, !w)) su(q, q + 2); if (s.arr.includes(w ? 'D' : 'd') && b[q - 1] === '.' && b[q - 2] === '.' && b[q - 3] === '.' && !attaccata(b, q - 1, !w)) su(q, q - 2) }
  }
  return r
}
export const casella = t => (8 - +t[1]) * 8 + 'abcdefgh'.indexOf(t[0])
export const nomeCasella = q => 'abcdefgh'[q % 8] + (8 - (q >> 3))

/* ---------- il consiglio: guarda qualche mossa avanti e si ferma allo scadere del tempo, così il telefono non si blocca ---------- */
const VAL = { p: 100, c: 320, a: 330, t: 500, d: 900, r: 0 }
const voto = s => { let v = 0, pezzi = 0; for (const p of s.b) if (!'.pPrR'.includes(p)) pezzi++; for (let q = 0; q < 64; q++) { const p = s.b[q]; if (p === '.') continue; const t = p.toLowerCase(), w = bianco(p), x = q % 8, y = w ? 7 - (q >> 3) : q >> 3, m = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); let k = VAL[t]; if (t === 'p') k += y * y * 2 + (x > 1 && x < 6 ? y * 4 : 0); else if (t === 'c' || t === 'a') k += m * 10 - (y === 0 ? 12 : 0); else if (t === 'r') k += pezzi > 6 ? (y === 0 ? (x > 5 || x < 3 ? 25 : 0) : -25 * y) : m * 10; else if (t === 'd') k += pezzi > 10 ? -y * 3 : m * 4; v += w === s.w ? k : -k } return v }
/** la mossa migliore trovata in ms millisecondi: { da, a, matto, scacco, mangia } */
export function migliore(s, ms = 700) {
  const fine = Date.now() + ms, BASTA = {}, peso = ([da, a], b) => b[a] !== '.' ? 10 * VAL[b[a].toLowerCase()] - VAL[b[da].toLowerCase()] + 1000 : 0
  const cerca = (z, d, al, be, giu) => {
    if (Date.now() > fine) throw BASTA; let l = mosse(z); if (!l.length) return scacco(z) ? -1e5 - d : 0; if (d <= 0) { const v = voto(z); if (v >= be || d < -3) return v; al = Math.max(al, v); l = l.filter(([, a]) => z.b[a] !== '.'); if (!l.length) return v } l.sort((x, y) => peso(y, z.b) - peso(x, z.b))
    let m = d <= 0 ? al : -1e9; for (const [da, a] of l) { const v = -cerca(muovi(z, da, a), d - 1, -be, -al, giu + 1); if (v > m) m = v; if (m > al) al = m; if (al >= be) break } return m
  }
  let l = mosse(s).sort((x, y) => peso(y, s.b) - peso(x, s.b)); if (!l.length) return null; let top = l[0], vale = 0
  try { for (let d = 0; d < 5; d++) { let al = -1e9; const r = []; for (const x of l) { const v = -cerca(muovi(s, ...x), d, -1e9, -al, 1); r.push([v, x]); if (v > al) al = v } r.sort((x, y) => y[0] - x[0]); l = r.map(x => x[1]); top = l[0]; vale = r[0][0]; if (r[0][0] > 9e4) break } } catch (e) { if (e !== BASTA) throw e }
  const n = muovi(s, ...top), sc = scacco(n); return { da: top[0], a: top[1], v: vale, scacco: sc, matto: sc && !mosse(n).length, mangia: s.b[top[1]] !== '.' || top[1] === s.ep && s.b[top[0]].toLowerCase() === 'p' }
}

/* ---------- le mosse dette a parole: «e4», «e2 e4», «cavallo f3», «arrocco», oppure solo il pezzo ---------- */
export const PEZZI = { p: 'pedone', t: 'torre', c: 'cavallo', a: 'alfiere', d: 'donna', r: 're' }, ARTICOLO = { p: 'il ', t: 'la ', c: 'il ', a: 'l’', d: 'la ', r: 'il ' }
const DETTI = { pedone: 'p', pedina: 'p', pedoni: 'p', torre: 't', cavallo: 'c', alfiere: 'a', donna: 'd', regina: 'd', re: 'r' }, NOME = Object.keys(DETTI).join('|')
/** null: non è una mossa. mossa: si fa. scelte: ce n'è più d'una. pezzo: ha scelto un pezzo. no: spiega perché non si può */
export function leggiMossa(s, testo) {
  const t = String(testo).toLowerCase().replace(/[→>–—]/g, ' ').replace(/[.!+#]+$/, '').replace(/\s+/g, ' ').trim(), L = mosse(s), tipo = q => s.b[q].toLowerCase(), mia = q => s.b[q] !== '.' && bianco(s.b[q]) === s.w; let r
  const uscite = q => { const l = L.filter(x => x[0] === q); return l.length ? { pezzo: q, scelte: l } : { no: `${ARTICOLO[tipo(q)]}${PEZZI[tipo(q)]} in ${nomeCasella(q)} adesso non si può muovere`, tutte: L } }, una = (l, no) => l.length === 1 ? { mossa: l[0] } : l.length ? { scelte: l } : { no, tutte: L }
  if (r = new RegExp(`^(?:(?:${NOME}) )?(?:da )?([a-h][1-8])\\s*-?\\s*(?:(?:a|in|su|x|mangia|prende) ?)?([a-h][1-8])$`).exec(t)) { const da = casella(r[1]), a = casella(r[2]); if (!mia(da)) return { no: `in ${r[1]} non c’è un tuo pezzo`, tutte: L }; if (L.some(x => x[0] === da && x[1] === a)) return { mossa: [da, a] }; const u = uscite(da); return u.no ? u : { ...u, no: `da ${r[1]} non puoi andare in ${r[2]}` } }
  if (/^(?:arrocco|o-o(?:-o)?|0-0(?:-0)?)(?: (?:corto|lungo))?$/.test(t)) { const l = L.filter(([da, a]) => tipo(da) === 'r' && Math.abs(a - da) === 2), lungo = /lungo|o-o-o|0-0-0/.test(t), corto = /corto|^o-o$|^0-0$/.test(t); return una(l.filter(([da, a]) => lungo ? a < da : corto ? a > da : true), 'l’arrocco adesso non si può fare') }
  if (r = new RegExp(`^(?:(${NOME}) ?(?:(?:a|in|su|x|mangia|prende) )?|([tcadr])x?)([a-h][1-8])$`).exec(t)) { const k = r[1] ? DETTI[r[1]] : r[2], a = casella(r[3]); return una(L.filter(x => x[1] === a && tipo(x[0]) === k), `${ARTICOLO[k]}${PEZZI[k]} non arriva in ${r[3]}`) }
  if (r = /^([a-h])x([a-h][1-8])$/.exec(t)) return una(L.filter(x => x[1] === casella(r[2]) && tipo(x[0]) === 'p' && x[0] % 8 === 'abcdefgh'.indexOf(r[1])), `nessun pedone mangia in ${r[2]}`)
  if (r = /^(?:in |su )?([a-h][1-8])$/.exec(t)) { const q = casella(r[1]); return mia(q) ? uscite(q) : una(L.filter(x => x[1] === q), `nessun tuo pezzo arriva in ${r[1]}`) }
  if (r = new RegExp(`^(${NOME})$`).exec(t)) { const k = DETTI[r[1]], l = L.filter(x => tipo(x[0]) === k); return l.length ? { scelte: l } : { no: `${ARTICOLO[k]}${PEZZI[k]} adesso non si può muovere`, tutte: L } }
  if (/^(?:mangio|mangia|prendo|cosa mangio|cosa posso mangiare)$/.test(t)) { const l = L.filter(x => s.b[x[1]] !== '.' || x[1] === s.ep && tipo(x[0]) === 'p'); return l.length ? { scelte: l } : { no: 'adesso non puoi mangiare niente', tutte: L } }
  if (/^(?:mosse|le mosse|che mosse ho|dove posso andare|cosa posso muovere)$/.test(t)) return { muovibili: [...new Set(L.map(x => x[0]))] }
  return null
}
