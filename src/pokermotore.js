// Le regole del poker texano, senza niente di WhatsApp: valore delle mani, giri di puntate, piatti divisi. Si prova da solo.
export const NOMI = ['Carta alta', 'Coppia', 'Doppia coppia', 'Tris', 'Scala', 'Colore', 'Full', 'Poker', 'Scala colore']
export const mazzo = () => ['p', 'c', 'q', 'f'].flatMap(s => Array.from({ length: 13 }, (_, i) => ({ v: i + 2, s })))
const cinque = h => { const v = h.map(c => c.v).sort((a, b) => b - a), n = {}; for (const x of v) n[x] = (n[x] || 0) + 1; const g = Object.entries(n).map(([a, b]) => [+a, b]).sort((a, b) => b[1] - a[1] || b[0] - a[0]), col = h.every(c => c.s === h[0].s), u = [...new Set(v)], sc = u.length === 5 ? (u[0] - u[4] === 4 ? u[0] : u.join() === '14,5,4,3,2' ? 5 : 0) : 0, k = g.map(x => x[0]); return sc && col ? [8, sc] : g[0][1] === 4 ? [7, ...k] : g[0][1] === 3 && g[1]?.[1] === 2 ? [6, ...k] : col ? [5, ...v] : sc ? [4, sc] : g[0][1] === 3 ? [3, ...k] : g[0][1] === 2 && g[1][1] === 2 ? [2, ...k] : g[0][1] === 2 ? [1, ...k] : [0, ...v] }
export const confronta = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d } return 0 }
/** la mano migliore di cinque carte tra quelle che ha */
export const valuta = c => { let m = null; const n = c.length; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let d = b + 1; d < n; d++) for (let e = d + 1; e < n; e++) for (let f = e + 1; f < n; f++) { const x = cinque([c[a], c[b], c[d], c[e], c[f]]); if (!m || confronta(x, m) > 0) m = x } return m }
/** una mano intera. giocatori: [{ i, chips }] già in ordine di posto, il primo è il mazziere */
export class Mano {
  constructor(giocatori, buio, carte) {
    this.g = giocatori.map(x => ({ i: x.i, chips: x.chips, giro: 0, tot: 0, via: false, detto: false })); this.buio = buio; this.carte = carte; this.comuni = []; this.fase = 0; this.minimo = buio
    for (const p of this.g) p.mano = [this.carte.pop(), this.carte.pop()]
    const n = this.g.length, sb = n === 2 ? 0 : 1, bb = (sb + 1) % n; this.metti(this.g[sb], buio / 2); this.metti(this.g[bb], buio); this.alto = buio; this.t = bb; this.finita = false
  }
  metti(p, q) { q = Math.min(Math.floor(q), p.chips); p.chips -= q; p.giro += q; p.tot += q; return q }
  get piatto() { return this.g.reduce((a, p) => a + p.tot, 0) }
  get dentro() { return this.g.filter(p => !p.via) }
  serve(p) { return Math.min(p.chips, this.alto - p.giro) }
  /** a chi tocca; null se il giro è finito */
  prossimo() { if (this.dentro.length < 2) return null; for (let k = 1; k <= this.g.length; k++) { const p = this.g[(this.t + k) % this.g.length]; if (!p.via && p.chips > 0 && (!p.detto || p.giro < this.alto) && !(this.dentro.filter(x => x.chips > 0).length === 1 && p.giro >= this.alto)) { return p } } return null }
  /** cosa: vedo, lascio, rilancio (q = quanto in più), tutto. Torna cosa è successo davvero */
  agisci(p, cosa, q = 0) {
    this.t = this.g.indexOf(p); p.detto = true; const manca = this.alto - p.giro
    if (cosa === 'lascio') { p.via = true; return { cosa } }
    if (cosa === 'tutto') q = p.chips - manca
    if (cosa === 'vedo' || q <= 0) { const m = this.metti(p, manca); return { cosa: m ? p.chips ? 'vede' : 'tutto' : 'passa', q: m } }
    q = Math.max(this.minimo, Math.floor(q)); this.metti(p, manca + q); if (p.giro > this.alto) { this.minimo = Math.max(this.minimo, p.giro - this.alto); this.alto = p.giro; for (const x of this.g) if (x !== p) x.detto = false } return { cosa: p.chips ? 'rilancia' : 'tutto', q: p.giro }
  }
  /** scopre le carte del giro dopo; falso se si è alla fine */
  avanti() { for (const p of this.g) { p.giro = 0; p.detto = false } this.alto = 0; this.minimo = this.buio; this.t = 0; if (this.dentro.length < 2 || this.comuni.length === 5) return false; const n = this.comuni.length ? 1 : 3; for (let k = 0; k < n; k++) this.comuni.push(this.carte.pop()); return true }
  /** divide i piatti: chi ha messo meno può vincere solo la sua parte */
  chiudi() {
    const vinto = new Map(), val = new Map(); if (this.dentro.length === 1) vinto.set(this.dentro[0].i, this.piatto); else { for (const p of this.dentro) val.set(p.i, valuta([...p.mano, ...this.comuni])); let gia = 0; for (const l of [...new Set(this.dentro.map(p => p.tot))].sort((a, b) => a - b)) { const q = this.g.reduce((a, p) => a + Math.max(0, Math.min(p.tot, l) - gia), 0), c = this.dentro.filter(p => p.tot >= l), top = c.reduce((a, p) => !a || confronta(val.get(p.i), a) > 0 ? val.get(p.i) : a, null), w = c.filter(p => !confronta(val.get(p.i), top)); w.forEach((p, k) => vinto.set(p.i, (vinto.get(p.i) || 0) + Math.floor(q / w.length) + (k < q % w.length ? 1 : 0))); gia = l } const resto = this.g.reduce((a, p) => a + Math.max(0, p.tot - gia), 0); if (resto) { const [k] = [...vinto].sort((a, b) => b[1] - a[1])[0]; vinto.set(k, vinto.get(k) + resto) } }
    for (const [i, v] of vinto) this.g.find(p => p.i === i).chips += v; this.finita = true; return { vinto, val }
  }
}
