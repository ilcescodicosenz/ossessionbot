// Le insegne al neon: il nome di una persona che si accende davvero su un muro di mattoni. Carattere Anton (OFL).
import { anton } from './risorse.js'
const W = 720, H = 960
export const NEON = { rosa: '#ff2fa8', azzurro: '#22c8ff', verde: '#39ff6a', arancio: '#ff7a1a', viola: '#a65bff', giallo: '#ffd21a', rosso: '#ff3040' }
export const tintaNeon = i => { const k = Object.keys(NEON); let h = 7; for (const c of String(i)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return NEON[k[h % k.length]] }
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
export const insegne = ({ S, esc, puro, adatta, FONT }) => {
  let muri = new Map(); const larghe = new Map()
  /* i mattoni: tutti un po' diversi, illuminati dal colore dell'insegna */
  const muro = async (col, forza = 1) => {
    const k = col + forza; if (muri.has(k)) return muri.get(k); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, m = []; for (let y = 0, j = 0; y < H; y += 44, j++) for (let x = -(j % 2) * 52; x < W; x += 104) { const v = 22 + Math.round(r() * 16); m.push(`<rect x="${x + 2}" y="${y + 2}" width="100" height="40" rx="3" fill="rgb(${v + 14},${v},${v})"/>`) }
    const b = await (await S())(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="l" cx=".5" cy=".44" r=".62"><stop stop-color="${col}" stop-opacity="${.5 * forza}"/><stop offset=".55" stop-color="${col}" stop-opacity="${.16 * forza}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#0b0708"/>${m.join('')}<rect width="${W}" height="${H}" fill="url(#l)"/></svg>`)).png().toBuffer(); if (muri.size > 12) muri.clear(); muri.set(k, b); return b
  }
  /* il tubo: contorno delle lettere, con il cuore quasi bianco */
  const maschera = async (t, w, h) => { const s = await S(); let b; try { b = await s({ text: { text: `<span foreground="#fff">${esc(t)}</span>`, font: 'Anton 60', fontfile: anton(), rgba: true, dpi: 260 } }).png().toBuffer() } catch { b = await s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="260"><text x="10" y="200" font-family="${FONT}" font-size="${adatta(t, 1400, 200)}" font-weight="900" fill="#fff">${esc(t)}</text></svg>`)).png().toBuffer() } b = await s(b).trim().png().toBuffer(); const m = await s(b).metadata(), k = Math.min(w / m.width, h / m.height); return s(b).resize(Math.round(m.width * k), Math.round(m.height * k * (m.height * k < h ? Math.min(1.25, h / (m.height * k)) : 1)), { fit: 'fill' }).png().toBuffer() }
  const righe = t => { const p = t.split(/\s+/).filter(Boolean); if (p.length < 2 || t.length <= 9) return [t]; const n = Math.min(3, p.length, Math.ceil(t.length / 11)); if (n < 2) return p.length === 2 ? p : [t]; let best = null; const prova = (i, l) => { if (l.length === n - 1) { const q = [...l, p.slice(i).join(' ')], m = Math.max(...q.map(x => x.length)); if (q.at(-1) && (!best || m < best[0])) best = [m, q]; return } for (let j = i + 1; j < p.length; j++) prova(j, [...l, p.slice(i, j).join(' ')]) }; prova(0, []); return best[1] }
  /** { acceso, spento, muroAcceso, muroSpento }: strati grandi quanto lo schermo */
  const strati = async (testo, col, sotto) => {
    const s = await S(), l = righe(puro(testo).toLocaleUpperCase('it').slice(0, 34)), h = Math.min(300, 560 / l.length - 34), M = await Promise.all(l.map(x => maschera(x, 590, h))), mm = await Promise.all(M.map(x => s(x).metadata())), tot = mm.reduce((a, x) => a + x.height, 0) + (l.length - 1) * 44; let y = Math.round(410 - tot / 2); const pezzi = M.map((x, i) => { const q = { input: x, left: Math.round((W - mm[i].width) / 2), top: y }; y += mm[i].height + 44; return q })
    const piena = await s({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite(pezzi).greyscale().raw().toBuffer(), raw = { raw: { width: W, height: H, channels: 1 } }, sfuma = (b, q) => s(b, raw).blur(q).extractChannel(0).raw().toBuffer(), a = await sfuma(piena, 3.2)
    /* anello attorno al bordo delle lettere: dove la sfumatura passa per il grigio */
    const tubo = Buffer.alloc(W * H), cuore = Buffer.alloc(W * H); for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i] - 118); tubo[i] = Math.max(0, Math.min(255, (92 - v) * 5)); cuore[i] = Math.max(0, Math.min(255, (46 - v) * 7)) }
    const [g1, g2] = await Promise.all([sfuma(tubo, 9), sfuma(tubo, 34)]), [R, G, B] = rgb(col), su = Buffer.alloc(W * H * 4), giu = Buffer.alloc(W * H * 4)
    for (let i = 0, j = 0; i < a.length; i++, j += 4) { const c = cuore[i] / 255, luce = Math.min(1, tubo[i] / 255 + g1[i] / 255 * 1.05 + g2[i] / 255 * 1.5); su[j] = R + (255 - R) * c * .88; su[j + 1] = G + (255 - G) * c * .88; su[j + 2] = B + (255 - B) * c * .88; su[j + 3] = Math.round(luce * 255); giu[j] = 40 + R * .22; giu[j + 1] = 38 + G * .22; giu[j + 2] = 42 + B * .22; giu[j + 3] = Math.round(tubo[i] * .85) }
    const px = { raw: { width: W, height: H, channels: 4 } }, riga = sotto ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><text x="360" y="838" font-family="${FONT}" font-size="${adatta(sotto, 640, 44)}" font-weight="700" fill="#fff" text-anchor="middle">${esc(puro(sotto))}</text></svg>`) }] : []
    const accesa = await s(await muro(col)).composite([{ input: su, ...px }, ...riga]).png({ compressionLevel: 3 }).toBuffer(), spenta = await s(await muro(col, .06)).composite([{ input: giu, ...px }, ...riga]).png({ compressionLevel: 3 }).toBuffer(); return { accesa, spenta }
  }
  return {
    async insegna({ testo, col, sotto }) { const { accesa } = await strati(testo, col, sotto); return (await S())(accesa).jpeg({ quality: 88 }).toBuffer() },
    /** la testata del menu: solo la striscia con la scritta */
    async insegnaLarga({ testo, col }) { const k = testo + col; if (larghe.has(k)) return larghe.get(k); const { accesa } = await strati(testo.split(/\s+/)[0], col), f = await (await S())(accesa).extract({ left: 0, top: 215, width: W, height: 390 }).jpeg({ quality: 88 }).toBuffer(); if (larghe.size > 20) larghe.clear(); larghe.set(k, f); return f },
    /** i due fotogrammi per il video che si accende */
    async insegnaScena({ testo, col, sotto }) { const { accesa, spenta } = await strati(testo, col, sotto), s = await S(); return { fondo: await s(spenta).jpeg({ quality: 90 }).toBuffer(), accesa } },
    /** il muro delle firme: [{ nome, col }], i primi più grandi */
    async muroFirme(l, titolo) {
      const s = await S(), n = Math.min(l.length, 9), col = l[0]?.col || NEON.rosa, sopra = []; const alte = Math.min(200, 700 / (1 + (n - 1) * .78) - (n > 5 ? 26 : 38)); let y = 160 + Math.max(0, (740 - (alte * (1 + (n - 1) * .78) + (n - 1) * (n > 5 ? 24 : 34))) / 2)
      for (const [i, x] of l.slice(0, n).entries()) { const h = i ? alte * .78 : alte, m = await maschera(puro(x.nome).toLocaleUpperCase('it').slice(0, 16), i ? 460 : 560, h), md = await s(m).metadata(), B = 40, w = md.width + B * 2, hh = md.height + B * 2, p = await s({ create: { width: w, height: hh, channels: 3, background: '#000' } }).composite([{ input: m, left: B, top: B }]).greyscale().raw().toBuffer(), raw = { raw: { width: w, height: hh, channels: 1 } }, g = await s(p, raw).blur(16).extractChannel(0).raw().toBuffer(), g3 = await s(p, raw).blur(4).extractChannel(0).raw().toBuffer(), [R, G, Bb] = rgb(x.col), o = Buffer.alloc(w * hh * 4); for (let k = 0, j = 0; k < p.length; k++, j += 4) { const c = p[k] / 255 * .72; o[j] = R + (255 - R) * c; o[j + 1] = G + (255 - G) * c; o[j + 2] = Bb + (255 - Bb) * c; o[j + 3] = Math.min(255, p[k] + g3[k] * .7 + g[k] * .9) } sopra.push({ input: o, raw: { width: w, height: hh, channels: 4 }, left: Math.round((W - w) / 2), top: Math.round(y - B) }); y += md.height + (n > 5 ? 24 : 34) }
      const T = await maschera(titolo.toLocaleUpperCase('it'), 600, 56), t = await s(T).metadata(); return s(await muro(col, .6)).composite([{ input: T, left: Math.round((W - t.width) / 2), top: 50 }, ...sopra]).jpeg({ quality: 88 }).toBuffer()
    },
  }
}
