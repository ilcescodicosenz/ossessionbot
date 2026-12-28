// Il menu come un manifesto della sagra: colori fluorescenti, scritte enormi, e al posto dei cantanti ci siete voi.
// Il carattere è Anton (licenza OFL, media/anton-OFL.txt): è dentro al bot, così si vede uguale su ogni computer.
import { fileURLToPath } from 'node:url'
const ANTON = fileURLToPath(new URL('../media/anton.ttf', import.meta.url)), W = 1080, H = 1350
/* le tinte sfumano una nell'altra come nei manifesti veri */
export const TINTE = [['#fff000', '#ff7a00', '#ff1f7a'], ['#3dff4e', '#fff000', '#ff7a00'], ['#ff4fa3', '#ffe600', '#2ee6ff'], ['#fff000', '#7cff3a', '#19d3ff']]
export const manifesto = ({ S, tondo, esc, adatta, FONT }) => {
  /** una riga alta e larga quanto serve: si allunga un po' come sui manifesti, ma non si deforma troppo */
  const scritta = async (t, w, h, col = '#000') => {
    const s = await S(); let b; try { b = await s({ text: { text: `<span foreground="${col}">${esc(t)}</span>`, font: 'Anton 60', fontfile: ANTON, rgba: true, dpi: 300 } }).png().toBuffer() } catch { const px = adatta(t, 1800, 240); b = await s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1900" height="300"><text x="10" y="230" font-family="${FONT}" font-size="${px}" font-weight="900" fill="${col}">${esc(t)}</text></svg>`)).png().toBuffer() }
    b = await s(b).trim().png().toBuffer(); const m = await s(b).metadata(), k = Math.min(w / m.width, h / m.height); let x = m.width * k, y = m.height * k; if (y < h) y = Math.min(h, y * 1.45); else if (x < w) x = Math.min(w, x * 1.12)
    return { input: await s(b).resize(Math.round(x), Math.round(y), { fit: 'fill' }).png().toBuffer(), w: Math.round(x), h: Math.round(y) }
  }
  const stella = (d, n, col) => { const p = [], k = 14; for (let i = 0; i < k * 2; i++) { const r = d / 2 * (i % 2 ? .78 : 1), a = i / (k * 2) * 6.283 - .1; p.push(`${d / 2 + Math.cos(a) * r},${d / 2 + Math.sin(a) * r}`) } return `<polygon points="${p.join(' ')}" fill="#000"/>` }
  const bollo = async (n, d, col) => { const s = await S(), t = await scritta(String(n), d * .5, d * .5, col); return s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}">${stella(d, n, col)}</svg>`)).composite([{ input: t.input, left: Math.round((d - t.w) / 2), top: Math.round((d - t.h) / 2) }]).png().toBuffer() }
  /* le facce sono stampate in bianco e nero, come sulla carta fluorescente */
  const volto = async (v, d, gira = 0) => { const s = await S(), f = await tondo(v.foto, d - 28, v.id, v.nome), g = await s(f).grayscale().linear(1.25, -18).png().toBuffer(); const c = await s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}" fill="#000"/><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 9}" fill="#fff"/></svg>`)).composite([{ input: g, left: 14, top: 14 }]).png().toBuffer(); return gira ? s(c).rotate(gira, { background: '#0000' }).png().toBuffer() : c }
  return {
    /** atti: tre sfide, la prima in grande. Ognuna { righe: [sopra, sotto], volto: { id, nome, foto } } */
    async sagra({ quando, atti, tinta = 0 }) {
      const s = await S(), T = TINTE[tinta % TINTE.length], sopra = [], metti = (x, l, t) => sopra.push({ input: x.input || x, left: Math.round(l), top: Math.round(t) })
      const fondo = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".08" stop-color="${T[0]}"/><stop offset=".55" stop-color="${T[1]}"/><stop offset=".95" stop-color="${T[2]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="92" fill="#000"/><rect x="0" y="806" width="${W}" height="12"/><rect x="534" y="806" width="12" height="430"/><rect y="1230" width="${W}" height="120" fill="#000"/></svg>`
      const data = await scritta(quando, 1000, 54, T[0]); metti(data, (W - data.w) / 2, (92 - data.h) / 2)
      const a = atti[0], v = await volto(a.volto, 420), l1 = await scritta(a.righe[0], 560, 220), l2 = await scritta(a.righe[1], 1000, 240); metti(v, 628, 112); metti(l1, 40, 788 - l2.h - 20 - l1.h); metti(l2, (W - l2.w) / 2, 788 - l2.h); metti(await bollo(1, 168, T[0]), 36, 108)
      for (const [k, x] of atti.slice(1, 3).entries()) { const x0 = k * 546, L = 534, f = await volto(x.volto, 196), r1 = await scritta(x.righe[0], L - 64, 82), r2 = await scritta(x.righe[1], L - 64, 98); metti(await bollo(k + 2, 124, T[1]), x0 + 34, 836); metti(f, x0 + L - 34 - 196, 828); metti(r1, x0 + (L - r1.w) / 2, 1216 - r2.h - 14 - r1.h); metti(r2, x0 + (L - r2.w) / 2, 1216 - r2.h) }
      const p = await scritta('SCRIVI 1, 2 OPPURE 3', 1000, 76, T[0]); metti(p, (W - p.w) / 2, 1230 + (120 - p.h) / 2)
      return s(Buffer.from(fondo)).composite(sopra).jpeg({ quality: 88 }).toBuffer()
    },
  }
}
