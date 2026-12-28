// Il motore dei giochi in video: si calcola dove sta ogni cosa in ogni fotogramma, ffmpeg la mette lì. Il suono si costruisce a mano, niente musiche di altri.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export const FPS = 25
/** suoni: [{ t, tipo, f, d, v, a }] secondi, frequenza, durata, volume, frequenza d'arrivo */
export function suono(tot, eventi) {
  const R = 22050, n = Math.ceil(tot * R), b = new Float32Array(n); let seme = 7; const caso = () => (seme = seme * 16807 % 2147483647) / 1073741823.5 - 1
  for (const e of eventi) { const da = Math.max(0, Math.floor(e.t * R)), l = Math.floor((e.d ?? .3) * R), v = e.v ?? .3; let fase = 0, basso = 0; for (let i = 0; i < l && da + i < n; i++) { const k = i / l, f = e.f + ((e.a ?? e.f) - e.f) * k, inv = e.tipo === 'lungo' ? Math.min(1, k * 12, (1 - k) * 12) : Math.exp(-4.5 * k) * Math.min(1, i / 60); fase += f / R; let x; if (e.tipo === 'rumore') { basso += (caso() - basso) * (e.f || .3); x = basso * 2 } else if (e.tipo === 'motore' || e.tipo === 'lungo') x = ((fase % 1) * 2 - 1) * .6 + Math.sin(fase * 6.283) * .4; else x = Math.sin(fase * 6.283); b[da + i] += x * v * inv } }
  const o = Buffer.alloc(44 + n * 2); o.write('RIFF', 0); o.writeUInt32LE(36 + n * 2, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(R, 24); o.writeUInt32LE(R * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) o.writeInt16LE(Math.round(Math.tanh(b[i]) * 30000), 44 + i * 2); return o
}
/** fondo: jpg · cose: [{ png, dove: (t) => [x, y] | null }] in ordine, le ultime stanno sopra */
/** o.leggero: metà fotogrammi e più piccolo, per i telefoni lenti · o.limite: dopo quanti millisecondi si rinuncia */
export async function gira(exe, { fondo, cose, wav, tot }, { leggero = false, limite = 9e4 } = {}) {
  const Q = leggero ? 12 : FPS
  const d = await mkdtemp(join(tmpdir(), 'oss-m-')), FUORI = [-3000, -3000]
  try {
    const righe = [], ult = cose.map(() => ''); for (let i = 0; i < tot * FPS; i++) { const t = i / FPS, c = []; cose.forEach((s, k) => { const [x, y] = s.dove(t) || FUORI, q = Math.round(x) + ' ' + Math.round(y); if (q !== ult[k]) { ult[k] = q; c.push(`overlay@o${k} x ${Math.round(x)}`, `overlay@o${k} y ${Math.round(y)}`) } }); if (c.length) righe.push(`${Math.max(0, t - .01).toFixed(3)} ${c.join(', ')};`) }
    /* si lavora dentro la cartella: così i percorsi di Windows, coi due punti, non danno fastidio */
    await Promise.all([writeFile(join(d, 'c.txt'), righe.join('\n')), writeFile(join(d, 'f.jpg'), fondo), writeFile(join(d, 's.wav'), wav), ...cose.map((s, k) => writeFile(join(d, `o${k}.png`), s.png))])
    const filtro = `[0:v]sendcmd=f=c.txt[p0];${cose.map((_, k) => `[p${k}][${k + 1}:v]overlay@o${k}=x=-3000:y=-3000:eval=init[p${k + 1}]`).join(';')};[p${cose.length}]${leggero ? 'scale=480:-2,' : ''}setsar=1[v]`
    const args = ['-y', '-hide_banner', '-loglevel', 'error', '-loop', '1', '-framerate', String(Q), '-i', 'f.jpg', ...cose.flatMap((_, k) => ['-loop', '1', '-framerate', String(Q), '-i', `o${k}.png`]), '-i', 's.wav', '-filter_complex', filtro, '-map', '[v]', '-map', `${cose.length + 1}:a`, '-t', tot.toFixed(2), '-c:v', 'libx264', '-preset', leggero ? 'ultrafast' : 'veryfast', '-crf', leggero ? '29' : '26', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', 'o.mp4']
    await new Promise((ok, no) => { const p = spawn(exe, args, { cwd: d, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }); let e = ''; let tardi = false; const t = setTimeout(() => { tardi = true; p.kill('SIGKILL') }, limite); p.stderr.on('data', x => { e = (e + x).slice(-500) }); p.on('error', x => { clearTimeout(t); no(x) }); p.on('close', c => { clearTimeout(t); tardi ? no(Error('video: troppo lento')) : c || c === null ? no(Error('video: ' + e.trim().slice(-240))) : ok() }) }); return await readFile(join(d, 'o.mp4'))
  } finally { await rm(d, { recursive: true, force: true }).catch(() => { }) }
}
const mischia = (l, r) => l.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
const liscio = (l, t) => { if (t <= l[0][0]) return l[0][1]; const i = l.findIndex(p => p[0] > t); if (i < 0) return l.at(-1)[1]; const [a, x] = l[i - 1], [b, y] = l[i], k = (t - a) / (b - a); return x + (y - x) * (3 * k * k - 2 * k * k * k) }
/* ---------- i conti dei giochi: escono le posizioni nel tempo e la classifica vera, quella che si vede ---------- */
/** gran premio: tutti nello schermo, la strada scorre; il traguardo entra da destra e li passa in ordine */
export function corsa(n, pesi, r, pari = 1) {
  const V = 760, T0 = 2.4, T1 = 11, ord = [...Array(n).keys()].map(i => [i, -Math.log(1 - r()) / pesi[i]]).sort((a, b) => a[1] - b[1]).map(x => x[0]), fine = []; let x = 500; ord.forEach((i, k) => { if (k) x -= 16 + r() * (k < 3 ? 34 : 60); fine[i] = Math.max(16, x) })
  const curve = [...Array(n).keys()].map(i => { const l = [[0, 24], [T0, 24]]; for (let k = 1; k < 7; k++) l.push([T0 + k * 1.2, 40 + r() * 400]); l.push([T1 - .4, fine[i]]); return l }), insieme = i => ord.indexOf(i) < pari, dove = (i, t) => { const x = liscio(curve[i], t); if (pari < 2 || !insieme(i) || i === ord[0]) return x; const q = Math.max(0, Math.min(1, (t - T1 + 3) / 2.4)), s = q * q * (3 - 2 * q); return x + (liscio(curve[ord[0]], t) - x) * s }, strada = t => t < T0 ? 0 : V * (t - T0 - .8 * (1 - Math.exp(-(t - T0) / .8))), arrivo = 690 + 40, passa = i => T1 + (arrivo - fine[insieme(i) ? ord[0] : i] - 150) / V, tempi = [...Array(n).keys()].map(i => passa(i) - T0), traguardo = t => t < T1 ? null : arrivo - V * (t - T1)
  return { ord, dove, strada, traguardo, tempi, T0, T1, tot: T1 + 1.25 + 3.6, taglio: T1 + 1.25, spinta: (i, t) => (dove(i, t + .15) - dove(i, t - .15)) / .3 }
}
/** arena: ci si urta su un disco che si stringe; chi esce è fuori */
export function arena(n, r, R0 = 300, pari = 1) {
  const C = [360, 520], L = 44, p = [...Array(n)].map((_, i) => { const a = i / n * 6.283 + r(); return { x: Math.cos(a) * 190, y: Math.sin(a) * 190, vx: 0, vy: 0, su: true } }), foto = [], usciti = [], urti = [], raggi = []; let t = 0, finito = 0; const dt = 1 / FPS, raggio = t => { const k = Math.floor(Math.max(0, t - 3) / 2.4); return Math.max(66, R0 - k * 42) }
  while (t < 26 && (!finito || t < finito + .9)) {
    const R = raggio(t), vivi = p.filter(q => q.su); for (const q of vivi) { if (t > 1.2 && r() < .034) { const z = vivi[Math.floor(r() * vivi.length)], dx = z === q ? -q.x : z.x - q.x, dy = z === q ? -q.y : z.y - q.y, m = Math.hypot(dx, dy) || 1, f = 150 + r() * 250; q.vx += dx / m * f; q.vy += dy / m * f } q.vx *= .975; q.vy *= .975; q.x += q.vx * dt; q.y += q.vy * dt }
    for (let i = 0; i < vivi.length; i++) for (let j = i + 1; j < vivi.length; j++) { const a = vivi[i], b = vivi[j], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1; if (m < L * 2) { const nx = dx / m, ny = dy / m, s = (L * 2 - m) / 2; a.x -= nx * s; a.y -= ny * s; b.x += nx * s; b.y += ny * s; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 0) { const k = v * 1.05; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; if (v > 120) urti.push(t) } } }
    if (vivi.length > pari) { const fuori = vivi.filter(q => Math.hypot(q.x, q.y) > R).sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y)); for (const q of fuori) if (p.filter(z => z.su).length > pari) { q.su = false; q.t = t; usciti.push(p.indexOf(q)) } } else if (!finito) finito = t; if (vivi.length <= pari) for (const q of vivi) { q.vx -= q.x * .12; q.vy -= q.y * .12 }
    for (const q of p) if (!q.su && t < q.t + .35) { const m = Math.hypot(q.x, q.y) || 1; q.x += q.x / m * 170 * dt; q.y += q.y / m * 170 * dt } foto.push(p.map(q => [C[0] + q.x - L, C[1] + q.y - L])); raggi.push(R); t += dt
  } const resta = p.map((q, i) => i).filter(i => p[i].su); return { ord: [...resta, ...usciti.reverse()], taglio: t, tot: t + 3.6, dove: (i, t) => p[i].t && t > p[i].t + .35 ? null : foto[Math.min(foto.length - 1, Math.round(t * FPS))][i], tonfo: i => p[i].t && p[i].t + .3, raggio: t => raggi[Math.min(raggi.length - 1, Math.round(t * FPS))], urti, cadute: p.filter(q => !q.su).map(q => q.t), L }
}
/** cascata: palline tra i chiodi; vince chi tocca il fondo per primo */
export const CHIODI = (() => { const l = []; for (let k = 0; k < 9; k++) for (let i = 0; i <= 6; i++) { const x = 60 + i * 100 + (k % 2 ? 50 : 0); if (x < 700) l.push([x, 250 + k * 66]) } return l })()
export function cascata(n, r, pari = 1) {
  const L = 28, dt = 1 / (FPS * 4), p = [...Array(n)].map((_, i) => ({ x: 360 + (i - (n - 1) / 2) * Math.min(64, 560 / n), y: 175 + r() * 10, vx: 0, vy: 0, t: 0 })), mis = mischia(p.map(q => q.x), r); p.forEach((q, i) => { q.x = mis[i] }); const foto = [], tocchi = [], ord = []; let t = 0, passo = 0, basta = 0
  while (t < 30 && !(basta && t > basta + .7)) {
    if (t > 1.6) for (const q of p) { if (q.t) { q.vx = q.vy = 0; continue } q.vy += 560 * dt; if (q.y > (q.giu ?? 0) + 6) { q.giu = q.y; q.da = t } else if (t > q.da + .7) { q.vx += (r() < .5 ? -1 : 1) * (150 + r() * 120); q.vy -= 60; q.da = t } q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < L + 8) { q.x = L + 8; q.vx = Math.abs(q.vx) * .6 } if (q.x > 712 - L) { q.x = 712 - L; q.vx = -Math.abs(q.vx) * .6 }
      for (const [cx, cy] of CHIODI) { const dx = q.x - cx, dy = q.y - cy, m = Math.hypot(dx, dy) || 1, min = L + 11; if (m < min) { const nx = dx / m, ny = dy / m, v = q.vx * nx + q.vy * ny; q.x = cx + nx * min; q.y = cy + ny * min; if (v < 0) { q.vx -= 1.58 * v * nx; q.vy -= 1.58 * v * ny; q.vx += (r() - .5) * 90; if (v < -90) tocchi.push(t) } } } if (q.y > 872) { q.y = 872; q.t = t; ord.push(p.indexOf(q)); if (ord.length === Math.min(3, n)) basta = t } }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = p[i], b = p[j]; if (a.t || b.t) continue; const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1; if (m < L * 2) { const nx = dx / m, ny = dy / m, s = (L * 2 - m) / 2, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; a.x -= nx * s; a.y -= ny * s; b.x += nx * s; b.y += ny * s; if (v > 0) { a.vx -= v * .9 * nx; a.vy -= v * .9 * ny; b.vx += v * .9 * nx; b.vy += v * .9 * ny } } }
    if (passo++ % 4 === 0) foto.push(p.map(q => [q.x - L, q.y - L])); t += dt
  } /* a pari merito il secondo fa la stessa strada allo specchio: i chiodi sono simmetrici */
  const specchio = i => pari > 1 && i === [...ord][1], mancano = p.map((q, i) => i).filter(i => !ord.includes(i)).sort((a, b) => p[b].y - p[a].y); return { ord: [...ord, ...mancano], tempi: p.map((q, i) => { const z = specchio(i) ? p[ord[0]] : q; return z.t ? z.t - 1.6 : 0 }), taglio: t, tot: t + 3.6, dove: (i, t) => { const f = foto[Math.min(foto.length - 1, Math.round(t * FPS))]; return specchio(i) ? [720 - 2 * L - f[ord[0]][0], f[ord[0]][1]] : f[i] }, tocchi, L }
}
/** squalo: chi resta indietro sparisce, uno alla volta */
export function squalo(n, r, pari = 1) {
  const ord = mischia([...Array(n).keys()], r), avvio = n < 4 ? 5 : 2.2, salvo = i => ord.indexOf(i) < pari, passo = Math.max(1.35, Math.min(2.3, 13 / n)), T = i => avvio + (n - 1 - ord.indexOf(i)) * passo + 1, curve = [...Array(n).keys()].map(i => { const l = [[0, 330 + r() * 60]], q = ord.indexOf(i), via = T(i); for (let t = 1.2; t < (q >= pari ? via - .8 : 40); t += 1.1) l.push([t, 270 + r() * 290]); if (q >= pari) l.push([via - .15, 225], [via, 165]); return l }), tot = avvio + (n - 1 - pari) * passo + 1 + 1.4
  return { ord, dove: (i, t) => !salvo(i) && t > T(i) ? null : liscio(curve[i], t), morsi: ord.slice(pari).map(i => [T(i), i]).sort((a, b) => a[0] - b[0]), bocca: t => { const m = ord.slice(pari).map(T).find(x => Math.abs(x - t) < .3); return m !== undefined }, taglio: tot, tot: tot + 3.6 }
}
/** razzo: scoppia a un'altezza a caso; chi è sceso prima si salva */
export const razzo = r => { const E = 1.6 + r() * 9.2, sale = 1.05, T0 = 2; return { E, T0, quota: t => t < T0 ? 0 : Math.min(E, (t - T0) * sale), quando: h => T0 + h / sale, boom: T0 + E / sale, taglio: T0 + E / sale + 1.5, tot: T0 + E / sale + 1.5 + 3.8 } }
