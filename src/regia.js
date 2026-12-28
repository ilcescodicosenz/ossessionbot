// Capisce cosa vuole il proprietario: «Luca primo, Sara seconda», «io terzo», «solo quaterna», «ambo e tombola». Niente rete, niente IA.
import { pulisci, distanza, mescola, scegli } from './util.js'
export const PREMI = { ambo: 0, terno: 1, quaterna: 2, cinquina: 3, tombola: 4 }
const POSTI = { primo: 1, prima: 1, vince: 1, vinco: 1, vinca: 1, vincere: 1, vincitore: 1, secondo: 2, seconda: 2, terzo: 3, terza: 3, quarto: 4, quarta: 4, quinto: 5, quinta: 5, sesto: 6, sesta: 6, ultimo: 99, ultima: 99, perde: 99, perdo: 99, perda: 99, perdere: 99, perdente: 99, perdono: 99, pari: 0, patta: 0, parita: 0, pareggio: 0, pareggia: 0, pareggi: 0, pareggiano: 0, pareggiare: 0, pareggino: 0, primi: 0, prime: 0 }
const VUOTE = new Set('voglio vorrei arrivare arrivi arriva fai fa far fare fammi solo soltanto che la il lo le gli un una al alla ai a e ed con per posto poi altri di del in questa questo quella partita bot lascia lasciamo deve devo devono faccio prendere prendo prende oppure o ma no non si ok va bene dai allora invece anche pure se ci sia tu lui lei noi loro adesso ora prossima gioco metti mettilo mettila facciamo fanno vincono arrivano sono e’ premio premi numero fallo falla fagli falle farlo farla fargli faccia facciano fanno finisca finiscano finire finiscono insieme merito tra fra cosi subito ora voglio che sia siano devono dopo mi raccomando per favore grazie bravo scusa partita gioca giocano esca escano prenda prendano dai dagli dalle dare tocca quello quella vincano vincerlo'.split(' '))
const LUI = new Set(['lui', 'lei', 'fallo', 'falla', 'fagli', 'farlo', 'farla', 'fargli', 'dagli'])
/* «Chri», «Kri» e «Cristian» devono trovarsi: si tolgono h, doppie e lettere straniere */
const suono = x => x.replace(/k|q/g, 'c').replace(/y|j/g, 'i').replace(/h/g, '').replace(/(.)\1+/g, '$1')
const IO = new Set(['io', 'me', 'mio', 'mia', 'vinco', 'perdo', 'arrivo'])
/** gente: [[id, nome, sta giocando]]. Restituisce { l: [{ chi: 'io' | id, n }] }, { ignota }, { dubbio } oppure null. Posto 0 = pari, 99 = ultimo; alla tombola -1 = non prende niente */
export function leggiRegia(testo, gente, tombola, ultimo) {
  const t = pulisci(testo).replace(/['’]/g, ' ').replace(/(\d+)\s*[°ºa]\b/g, '$1').replace(/[^a-z0-9@ ]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!t || t.length > 160) return null; const w = t.split(' '), nomi = gente.map(([id, n]) => [id, pulisci(n).split(/[^a-z0-9]+/).filter(x => x.length > 1)])
  /* il nome più lungo che combacia, anche di due parole; chi sta giocando passa davanti, e se due valgono uguale si chiede */
  let dubbio = null
  const persona = i => {
    const n = w[i].replace(/^@/, ''); if (/^\d{6,}$/.test(n)) { const x = gente.find(([id]) => id.startsWith(n)); return x ? [x[0], 1] : null } if (n.length < 2 || Object.hasOwn(POSTI, n) || Object.hasOwn(PREMI, n)) return null; const s = suono(n), vaga = VUOTE.has(n) || LUI.has(n) || n.length < 3; let m = null, pari = []
    const simile = x => x === n ? 6 : vaga ? 0 : suono(x) === s && s.length > 2 ? 5 : n.length > 4 && x.length > 4 && distanza(x, n) <= (n.length > 6 ? 2 : 1) ? 4 : s.length > 2 && suono(x).startsWith(s) ? 3 : 0
    nomi.forEach(([id, l], z) => { let k = -1, c = 0; l.forEach((x, j) => { const y = simile(x); if (y > c) { c = y; k = j } }); if (!c) return; let q = 1; while (w[i + q] && l[k + q] && l[k + q] === w[i + q]) q++; const v = q * 20 + c + (k ? 0 : 2) + (gente[z][2] ? 8 : 0) + (new Set(l).size === 1 ? 1 : 0); if (!m || v > m[2]) { m = [id, q, v]; pari = [id] } else if (v === m[2]) pari.push(id) })
    if (pari.length > 1) dubbio ??= { parola: w[i], l: pari }; return m
  }
  const E = [], ignote = []; for (let i = 0; i < w.length; i++) { const x = w[i]; if (IO.has(x)) E.push({ p: 'io' }); if (LUI.has(x) && ultimo && !persona(i)) { E.push({ p: ultimo }); continue } const pr = tombola && Object.hasOwn(PREMI, x) ? PREMI[x] : undefined; if (pr !== undefined) { E.push({ q: pr }); continue } if (tombola && /^(tutto|tutti|tutte)$/.test(x)) { for (let k = 0; k < 5; k++) E.push({ q: k }); continue } if (Object.hasOwn(POSTI, x)) { E.push(tombola ? POSTI[x] === 1 ? { q: 4, verbo: 1 } : POSTI[x] === 99 ? { q: -1 } : POSTI[x] === 0 ? { pari: 1, q: null } : { q: null } : { q: POSTI[x] }); continue } if (/^\d{1,2}$/.test(x) && +x > 0 && +x <= 20) { E.push({ q: tombola ? 5 - +x : +x }); continue } const p = persona(i); if (p) { i += p[1] - 1; E.push({ p: p[0], i }) } else if (!IO.has(x) && !VUOTE.has(x) && !LUI.has(x) && !(x.length > 3 && i && E.at(-1)?.p && E.at(-1).p !== 'io' && E.at(-1).i === i - 1)) ignote.push(x) }
  /* «vince il terno» vuol dire solo il terno */
  const preciso = E.some(x => x.q >= 0 && !x.verbo), pari = E.some(x => x.pari), e = E.filter((x, i) => (x.p ? !E.slice(0, i).some((y, j) => y.p === x.p && !E.slice(j, i).some(z => z.p && z.p !== x.p)) || E.slice(i).some(y => y.q !== undefined) && E[i - 1]?.p !== x.p : x.q !== null && !(x.verbo && preciso))); if (ignote.length > 1 || ignote.length && (!e.length || e.some(x => x.p && x.p !== 'io'))) return null; if (ignote.length) return { ignota: ignote[0] }; if (!e.length && !pari) return null; if (dubbio) return { dubbio }; if (pari && !e.some(x => x.q !== undefined)) e.push({ q: 4 }); if (tombola) return aTombola(e); if (e.some(x => x.q === 0)) return aPari(e); const l = []; if (!e.some(x => x.p)) for (const x of e) l.push({ chi: 'io', n: x.q }); else if (!e.some(x => x.q !== undefined)) { const p = [...new Set(e.map(x => x.p))]; p.forEach((chi, k) => { if (!tombola || !k) l.push({ chi, n: tombola ? 4 : k + 1 }) }) } else if (e[0].p) { let chi = null; for (const x of e) if (x.p) chi = x.p; else l.push({ chi, n: x.q }) } else { let q = []; for (const x of e) if (x.p) { if (q.length) { for (const n of q) l.push({ chi: x.p, n }); q = [] } else if (l.length) l.push({ chi: x.p, n: tombola ? 4 : Math.max(...l.map(y => y.n).filter(n => n < 99), 0) + 1 }) } else q.push(x.q); for (const n of q) l.push({ chi: l.at(-1)?.chi || 'io', n }) }
  const visti = new Set(), r = l.filter(x => { const k = tombola ? 'p' + x.n : x.chi; if (visti.has(k)) return false; visti.add(k); return true }); return r.length ? { l: r } : null
}
/** mette ognuno al suo posto e lascia gli altri nell'ordine di prima. voglie: [[id, posto]] */
export function ordina(l, voglie) { let z = 0; const n = l.length, v = voglie.filter(([i]) => l.includes(i)).map(([i, p]) => [i, p === 0 ? ++z : p]), r = Array(n).fill(null); for (const [i, p] of [...v].sort((a, b) => a[1] - b[1])) { let k = Math.min(p, n) - 1; if (r[k] !== null) { let s = k, g = k; while (r[s] !== null && s >= 0) s--; while (g < n && r[g] !== null) g++; k = s >= 0 ? s : g } r[k] = i } const resto = l.filter(x => !v.some(y => y[0] === x)); return r.map(x => x === null ? resto.shift() : x) }

/* alla tombola: «terno a Chri», «Chri e Sara terno», «Luca ambo, io tombola». Due persone sullo stesso premio = se lo dividono */
function aTombola(e) {
  const l = [], metti = (chi, n) => { if (!l.some(x => x.chi === chi && x.n === n)) l.push({ chi, n }) }
  if (!e.some(x => x.p)) e.forEach(x => metti('io', x.q)); else if (!e.some(x => x.q !== undefined)) metti(e.find(x => x.p).p, 4)
  else if (e[0].p) { let g = [], q = false; for (const x of e) if (x.p) { if (q) { g = []; q = false } g.push(x.p) } else { g.forEach(c => metti(c, x.q)); q = true } if (!q) g.forEach(c => { if (!l.some(x => x.chi === c)) metti(c, 4) }) }
  else { let q = [], p = false; for (const x of e) if (x.p) { q.forEach(n => metti(x.p, n)); p = true } else { if (p) { q = []; p = false } q.push(x.q) } if (!p) { const c = l.at(-1)?.chi || 'io'; q.forEach(n => metti(c, n)) } }
  const r = l.filter(x => x.n < 0 || !l.some(y => y.chi === x.chi && y.n < 0)); return r.length ? { l: r } : null
}
/* «pareggio tra Luca e Sara», «Luca e Sara pari, Marco perde» */
function aPari(e) {
  const m = new Map(); if (!e.some(x => x.p)) m.set('io', 0); let g = [], att = e[0].p ? undefined : e[0].q, q = false; for (const x of e) if (x.p) { if (q) { g = []; q = false } g.push(x.p); if (att !== undefined && !m.has(x.p)) m.set(x.p, att) } else if (x !== e[0]) { (x.q === 0 ? g : g.slice(-1)).forEach(c => m.set(c, x.q)); q = true; att = undefined }
  for (const x of e) if (x.p && !m.has(x.p)) m.set(x.p, 0)
  return { l: [...m].map(([chi, n]) => ({ chi, n })) }
}
const QUANTI = [2, 3, 4, 5, 15]
/** chi prende i premi con questo ordine di estrazione: [[id…] per ogni premio ancora da dare] */
export function vincitori(gio, sacco, usciti, fase = 0) { const us = new Set(usciti), r = Array(5).fill(null); let f = fase; for (let j = sacco.length - 1; j >= 0 && f < 5; j--) { us.add(sacco[j]); for (; f < 5;) { const q = QUANTI[f], v = [...gio].filter(([, c]) => q === 15 ? c.flat().every(z => !z || us.has(z)) : c.some(y => y.filter(z => z && us.has(z)).length >= q)).map(x => x[0]); if (!v.length) break; r[f++] = v; if (q !== 15) break } } return r }
/** cerca un ordine di estrazione in cui ogni premio va a chi deve andare, a cominciare da adesso. vuole: Map premio → [id]; mai: chi non deve prendere niente */
export function estrazione(gio, sacco, usciti, vuole, mai = [], fase = 0, tempo = 900) {
  const gente = [...gio.keys()], G = gente.length, dove = Array.from({ length: 91 }, () => []); gente.forEach((i, g) => gio.get(i).forEach((r, k) => { for (const n of r) if (n) dove[n].push([g, k]) }))
  const W = [0, 1, 2, 3, 4].map(p => (vuole.get(p) || []).map(i => gente.indexOf(i)).filter(x => x >= 0)), fermi = new Set([...W.flat(), ...mai.map(i => gente.indexOf(i)).filter(x => x >= 0)]); if (!fermi.size) return sacco
  const base = gente.map(() => [0, 0, 0, 0]); for (const n of usciti) for (const [g, k] of dove[n]) { base[g][k]++; base[g][3]++ }
  const righe = gente.map(i => gio.get(i).map(r => r.filter(Boolean))), fine = Date.now() + tempo; let best = sacco, meno = 1e9
  while (Date.now() < fine && meno > 0) {
    const c = base.map(x => [...x]), resto = new Set(mescola([...sacco])), ord = []; let male = 0
    const ha = (g, f) => f === 4 ? c[g][3] === 15 : Math.max(c[g][0], c[g][1], c[g][2]) >= QUANTI[f], esce = n => { resto.delete(n); ord.push(n); for (const [g, k] of dove[n]) { c[g][k]++; c[g][3]++ } }, prova = (n, f) => dove[n].filter(([g, k]) => f === 4 ? c[g][3] === 14 : c[g][k] === QUANTI[f] - 1).map(x => x[0])
    for (let f = fase; f < 5; f++) {
      const w = W[f]; let vinto = gente.map((_, g) => g).filter(g => ha(g, f))
      if (!vinto.length && !w.length) { /* decide il caso, ma non chi deve restare fuori */ for (const giro of [0, 1]) { for (const n of [...resto]) { const v = prova(n, f); if (v.length && !giro && v.some(g => fermi.has(g))) continue; esce(n); if (v.length) { vinto = v; break } } if (vinto.length) break } }
      else if (!vinto.length) {
        /* i numeri che servono, con quello decisivo per ultimo: a pari merito deve essere lo stesso per tutti */
        const liste = w.map(g => f === 4 ? [righe[g].flat()] : mescola([...righe[g]])), modi = []; const gira = (k, l) => { if (modi.length > 60) return; if (k === w.length) { modi.push(l); return } for (const r of liste[k]) gira(k + 1, [...l, r]) }; gira(0, []); let ok = false
        for (const m of mescola(modi)) {
          const com = m[0].filter(n => resto.has(n) && m.every(r => r.includes(n))); if (!com.length) continue; const z = scegli(com), serve = new Set(); let no = false; m.forEach((r, k) => { const fatti = r.filter(n => !resto.has(n)).length, manca = QUANTI[f] - 1 - fatti - r.filter(n => serve.has(n)).length; const lib = mescola(r.filter(n => resto.has(n) && n !== z && !serve.has(n))); if (manca < 0 || lib.length < manca) no = true; else lib.slice(0, manca).forEach(n => serve.add(n)); void k }); if (no) continue
          /* in mezzo ci vanno anche numeri qualunque, come in una partita vera */
          const lista = mescola([...serve]), largo = f === 4 ? 8 + Math.floor(Math.random() * 14) : Math.floor(Math.random() * 3), copia = c.map(x => [...x]), n0 = ord.length, tolti = []; let rotto = false; const fuori = n => { tolti.push(n); esce(n) }
          for (const n of lista) { if (prova(n, f).length) { rotto = true; break } fuori(n) } if (!rotto) { let q = largo; for (const n of [...resto]) { if (!q) break; if (n === z || prova(n, f).length || w.some(g => righe[g].flat().includes(n))) continue; fuori(n); q-- } const v = prova(z, f), u = [...new Set(v)]; if (u.length === w.length && w.every(g => u.includes(g))) { esce(z); vinto = u; ok = true } }
          if (ok) { const pezzo = ord.splice(n0, ord.length - n0 - 1), u = ord.pop(); ord.push(...sparpaglia(pezzo, copia, dove, f), u); break } ord.length = n0; tolti.forEach(n => resto.add(n)); copia.forEach((x, g) => { c[g] = x })
        }
        if (!ok) { male += 5; for (const n of [...resto]) { const v = prova(n, f); esce(n); if (v.length) { vinto = v; break } } }
      } else if (w.length) male += 5
      vinto = [...new Set(vinto)]; if (!w.length) male += vinto.filter(g => fermi.has(g)).length * 4
      /* chi ha già i numeri anche per il premio dopo lo prende al giro successivo */
      if (f < 4 && !resto.size) break
    }
    const s = [...ord, ...resto].reverse(), r = vincitori(gio, s, usciti, fase); male = 0; for (let f = fase; f < 5; f++) { const v = (r[f] || []).map(i => gente.indexOf(i)); if (W[f].length) male += W[f].filter(g => !v.includes(g)).length * 5 + v.filter(g => !W[f].includes(g)).length * 2; else male += v.filter(g => fermi.has(g)).length * 3 } if (male < meno) { meno = male; best = s } void G
  }
  return best
}
/* mescola i numeri di un pezzo senza che cambi chi vince */
function sparpaglia(l, c0, dove, f) { for (let k = 0; k < 6; k++) { const m = mescola([...l]), c = c0.map(x => [...x]); if (m.every(n => { for (const [g, r] of dove[n]) { c[g][r]++; c[g][3]++; if (f === 4 ? c[g][3] === 15 : c[g][r] >= QUANTI[f]) return false } return true })) return m } return l }
/* ---------- carte: la partita resta vera, si sceglie solo quale carta esce ---------- */
/** la carta giusta per chi deve vincere (senza sballare) o perdere (sballando, se si può) */
export function pesca(mazzo, mano, punti, cosa, max = 21) { if (cosa) { const l = mazzo.map((c, i) => [i, punti([...mano, c])]), sballa = l.filter(x => x[1] > max), ok = cosa === 'v' ? l.filter(x => x[1] <= max).sort((a, b) => b[1] - a[1]).slice(0, 6) : cosa === 'x' ? l.filter(x => x[1] <= max && x[1] >= max * .8).length ? l.filter(x => x[1] <= max && x[1] >= max * .8) : l.filter(x => x[1] <= max) : sballa.length ? sballa : l.sort((a, b) => a[1] - b[1]).slice(0, 8); if (ok.length) return mazzo.splice(scegli(ok)[0], 1)[0] } return mazzo.pop() }
/** le carte del banco: si riprova finché il risultato è quello voluto. Se non esiste, lascia fare al caso */
export function tiraBanco(mazzo, viste, punti, ok, soglia = 17) { for (let k = 0; k < 1500; k++) { const m = mescola([...mazzo]), b = [...viste]; while (punti(b) < soglia || b.length < Math.max(1, viste.length)) b.push(m.pop()); if (ok(punti(b), b)) return b } return null }
