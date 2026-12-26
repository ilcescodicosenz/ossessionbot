// Il menu che si legge in un colpo solo: tutto dentro l'immagine, caratteri grandi, niente «leggi tutto» da premere.
import { testata, alta } from './carta10.js'
export default ({ S, esc, puro, adatta, FONT }) => {
  const W = 1080, svg = (x, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" font-family="${FONT}"><rect width="${W}" height="${h}" fill="#0f1218"/>${x}</svg>`), T = (x, y, px, t, o = '') => `<text x="${x}" y="${y}" font-size="${px}" ${o}>${esc(t)}</text>`, jpg = async (x, h) => (await S())(svg(x, h)).jpeg({ quality: 86, chromaSubsampling: '4:4:4' }).toBuffer()
  const capo = (tit, dx, col) => `<rect width="${W}" height="132" fill="${col}"/>${testata(40, 30, 250, '#0f1218')}${T(40, 116, 24, 'Scrivi il nome col punto davanti', 'fill="#0f1218" font-weight="600"')}${T(1040, 84, adatta(puro(tit), 560, 64), tit, 'fill="#0f1218" font-weight="800" text-anchor="end"')}${dx ? T(1040, 116, 24, dx, 'fill="#0f1218" font-weight="600" text-anchor="end"') : ''}`
  return {
    /** la prima pagina: ogni sezione coi suoi comandi migliori già in vista */
    async menuTutti(z) {
      const alto = l => 74 + Math.ceil(l.length / 2) * 48 + 26, col = [170, 170], x = []; for (const [i, s] of z.entries()) {
        /* se sono dispari l'ultima prende tutta la larghezza: niente buchi */
        if (i === z.length - 1 && i % 2 === 0) { const y = Math.max(...col), h = 74 + Math.ceil(s.l.length / 4) * 48 + 26; col[0] = col[1] = y + h + 20; x.push(`<rect x="30" y="${y}" width="1020" height="${h}" fill="#1a1f29"/><rect x="30" y="${y}" width="1020" height="58" fill="${s.col}"/>${T(48, y + 43, 40, String(i + 1), 'fill="#0f1218" font-weight="800"')}${T(92, y + 41, 32, s.t, 'fill="#0f1218" font-weight="800"')}${s.l.map((n, k) => T(48 + (k % 4) * 254, y + 104 + (k >> 2) * 48, Math.min(31, adatta(puro(n), 236, 31)), n, 'fill="#fff" font-weight="600"')).join('')}`); continue }
        const c = col[0] <= col[1] ? 0 : 1, y = col[c], X = 30 + c * 520, h = alto(s.l); col[c] += h + 20; x.push(`<rect x="${X}" y="${y}" width="500" height="${h}" fill="#1a1f29"/><rect x="${X}" y="${y}" width="500" height="58" fill="${s.col}"/>${T(X + 18, y + 43, 40, String(i + 1), 'fill="#0f1218" font-weight="800"')}${T(X + 62, y + 41, 32, s.t, 'fill="#0f1218" font-weight="800"')}${s.l.map((n, k) => T(X + 18 + (k % 2) * 244, y + 104 + (k >> 1) * 48, Math.min(31, adatta(puro(n), 228, 31)), n, 'fill="#fff" font-weight="600"')).join('')}`) }
      const H = Math.max(...col) + 10; return jpg(capo('Menu', 'Scrivi un numero e vedi tutta la sezione', '#ffd9a0') + x.join(''), H)
    },
    /** una sezione: numero, comando e a cosa serve */
    async menuSezione(tit, col, r, pag, tot) {
      let y = 178; const x = []; for (const q of r) {
        if (q.capo) { x.push(T(40, y + 34, 34, q.capo, `fill="${col}" font-weight="800"`)); y += 60; continue }
        if (q.nomi) { x.push(T(40, y + 32, 30, q.t, `fill="${col}" font-weight="800"`)); y += 48; for (let k = 0; k < q.nomi.length; k += 4) { x.push(q.nomi.slice(k, k + 4).map((n, j) => T(40 + j * 254, y + 28, Math.min(30, adatta(puro(n), 240, 30)), n, 'fill="#fff" font-weight="600"')).join('')); y += 44 } y += 14; continue }
        x.push(`${T(82, y + 34, 28, String(q.i), `fill="${col}" font-weight="700" text-anchor="end"`)}${T(100, y + 35, Math.min(35, adatta(puro(q.n), 300, 35)), q.n, 'fill="#fff" font-weight="800"')}${T(410, y + 34, q.d.length > 43 ? 25 : 28, q.d.length > 52 ? q.d.slice(0, 50).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '') + '…' : q.d, 'fill="#c3cad6"')}<path d="M40 ${y + 54}h1000" stroke="#262d3a" stroke-width="2"/>`); y += 62
      }
      return jpg(capo(tit, tot > 1 ? `Foto ${pag} di ${tot}` : '', col) + x.join(''), y + 24)
    },
    /** proprio tutti i nomi, quattro colonne */
    async menuNomi(r, pag, tot) {
      let y = 176; const x = []; for (const q of r) { if (q.capo) { x.push(`<rect x="30" y="${y}" width="1020" height="46" fill="${q.col}"/>${T(46, y + 34, 30, q.capo, 'fill="#0f1218" font-weight="800"')}`); y += 62; continue } x.push(q.nomi.map((n, j) => T(40 + j * 256, y + 26, Math.min(29, adatta(puro(n), 244, 29)), n, 'fill="#fff" font-weight="600"')).join('')); y += 42 }
      return jpg(capo('Tutti i comandi', `Foto ${pag} di ${tot}`, '#ffd9a0') + x.join(''), y + 24)
    },
    /** qualcuno ha provato a toccare il capo */
    async scudo({ foto, id, nome, titolo, righe, tondo }) {
      const s = await S(), H = 900, h = alta(300); return s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${FONT}"><rect width="${W}" height="${H}" fill="#7a0f1c"/>${Array.from({ length: 14 }, (_, i) => `<path d="M${i * 160 - 400} ${H}L${i * 160} 0h80L${i * 160 - 320} ${H}z" fill="#8f1525"/>`).join('')}<path d="M540 60L880 170V430Q880 660 540 800Q200 660 200 430V170Z" fill="#f4ead2" stroke="#1a0d12" stroke-width="22"/>${testata(540 - 150, 150, 300, '#7a0f1c')}<rect y="600" width="${W}" height="236" fill="#1a0d12"/>${T(540, 676, adatta(puro(titolo), 1000, 66), titolo, 'fill="#ffd9a0" font-weight="800" text-anchor="middle"')}${righe.map((r, i) => T(540, 738 + i * 50, adatta(puro(r), 1000, 38), r, 'fill="#fff" font-weight="600" text-anchor="middle"')).join('')}</svg>`)).composite([{ input: await tondo(foto, 330, id, nome), left: 375, top: 150 + Math.round(h) + 30 }]).jpeg({ quality: 88 }).toBuffer()
    }
  }
}
