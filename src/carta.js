// Immagini del bot: benvenuto, scheda livello, coppia, citazione. Se qualcosa manca, il bot risponde col solo testo.
import { esc, righe } from './moduli/strumenti.js'
import { num, taglia } from './util.js'
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, 'Liberation Sans', sans-serif"
/* tiene solo caratteri che ogni computer sa disegnare (i nomi pieni di simboli diventerebbero quadratini) */
const puro = s => (String(s).normalize('NFKC').replace(/[^\p{Script=Latin}\p{N}\p{P}+ ]/gu, '').replace(/\s+/g, ' ').trim() || 'Utente')
const TINTE = ['#35e0f2', '#ff7a59', '#a58bff', '#5fe3a1', '#ffd05c', '#ff6fa5']
const tinta = id => TINTE[[...String(id)].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % TINTE.length]
const sfondo = (w, h, t) => `<defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#0a141c"/><stop offset="1" stop-color="#04080c"/></linearGradient><radialGradient id="l"><stop stop-color="${t}" stop-opacity=".42"/><stop offset="1" stop-color="${t}" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#b)"/><ellipse cx="${w * .16}" cy="${h * .5}" rx="${w * .42}" ry="${h * .95}" fill="url(#l)"/><g stroke="${t}" stroke-opacity=".28" stroke-width="2" fill="none"><path d="M${w} ${h * .14}h-150l-34 34h-110"/><path d="M${w} ${h * .2}h-120l-34 34h-60"/><path d="M${w} ${h * .9}h-220l-26-26h-90"/></g><g fill="${t}" fill-opacity=".7"><circle cx="${w - 298}" cy="${h * .14 + 34}" r="5"/><circle cx="${w - 218}" cy="${h * .2 + 34}" r="5"/><circle cx="${w - 340}" cy="${h * .9 - 26}" r="5"/></g>`
export function Carta(bot) {
  let sharp; const S = async () => sharp ??= (await import('sharp')).default
  const tondo = async (foto, d, id, nome) => {
    const s = await S(), masc = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}"/></svg>`)
    if (foto) try { return await s(await s(foto).resize(d, d, { fit: 'cover' }).ensureAlpha().png().toBuffer()).composite([{ input: masc, blend: 'dest-in' }]).png().toBuffer() } catch { /* foto rovinata */ }
    return s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}" fill="${tinta(id)}"/><text x="50%" y="${d * .66}" font-family="${FONT}" font-weight="700" font-size="${d * .46}" text-anchor="middle" fill="#06121a">${esc([...puro(nome)][0].toUpperCase())}</text></svg>`)).png().toBuffer()
  }
  const fai = async (w, h, svg, sopra) => (await S())(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="${FONT}">${svg}</svg>`)).composite(sopra).jpeg({ quality: 90 }).toBuffer()
  const adatta = (t, max, dim) => Math.min(dim, max / (Math.max(1, t.length) * .56))
  const marchio = esc(puro(bot.cfg.nome).toUpperCase())
  return {
    async benvenuto(id, g, foto) {
      const t = tinta(id), n = puro(taglia(bot.nome(id), 22)), gr = puro(taglia(g?.subject || 'gruppo', 34))
      return fai(1200, 500, `${sfondo(1200, 500, t)}<circle cx="250" cy="250" r="152" fill="none" stroke="${t}" stroke-width="7"/><text x="460" y="180" font-size="34" fill="${t}" font-weight="600">Benvenuto/a</text><text x="457" y="${268}" font-size="${adatta(n, 690, 82)}" fill="#fff" font-weight="800">${esc(n)}</text><text x="460" y="328" font-size="${adatta(gr, 690, 34)}" fill="#a9c0cb">in ${esc(gr)}</text><text x="460" y="392" font-size="27" fill="#7d96a3">Membro n. ${num(g?.participants?.length || 1)}</text><text x="1160" y="466" font-size="20" fill="#5f7885" text-anchor="end">${marchio}</text>`, [{ input: await tondo(foto, 280, id, n), left: 110, top: 110 }])
    },
    async profilo(id, u, L, foto) {
      const t = tinta(id), n = puro(taglia(bot.nome(id), 22)), f = Math.max(.02, Math.min(1, L.fatti / L.serve))
      return fai(1200, 460, `${sfondo(1200, 460, t)}<circle cx="220" cy="215" r="132" fill="none" stroke="${t}" stroke-width="7"/><text x="410" y="140" font-size="${adatta(n, 480, 64)}" fill="#fff" font-weight="800">${esc(n)}</text><text x="412" y="188" font-size="29" fill="${t}" font-weight="600">${esc(L.titolo)}</text><text x="1140" y="150" font-size="110" fill="#fff" font-weight="800" text-anchor="end">${L.n}</text><text x="1140" y="190" font-size="25" fill="#7d96a3" text-anchor="end">livello</text><rect x="410" y="232" width="730" height="30" rx="15" fill="#16262f"/><rect x="410" y="232" width="${730 * f}" height="30" rx="15" fill="${t}"/><text x="410" y="302" font-size="25" fill="#a9c0cb">${num(L.fatti)} su ${num(L.serve)} punti</text><g font-size="38" fill="#fff" font-weight="700"><text x="410" y="376">${num(u.msg)}</text><text x="680" y="376">${num(u.soldi + u.banca)}</text><text x="950" y="376">${u.ob.length}</text></g><g font-size="23" fill="#7d96a3"><text x="410" y="410">messaggi</text><text x="680" y="410">gemme</text><text x="950" y="410">trofei</text></g>`, [{ input: await tondo(foto, 240, id, n), left: 100, top: 95 }])
    },
    async coppia(a, b, p, fa, fb) {
      const t = '#ff6fa5', na = puro(taglia(bot.nome(a), 16)), nb = puro(taglia(bot.nome(b), 16))
      return fai(1200, 500, `${sfondo(1200, 500, t)}<g fill="none" stroke="${t}" stroke-width="7"><circle cx="230" cy="220" r="132"/><circle cx="970" cy="220" r="132"/></g><path d="M600 345C470 250 430 190 470 135c38-52 104-38 130 14 26-52 92-66 130-14 40 55 0 115-130 210z" fill="${t}"/><text x="600" y="243" font-size="66" font-weight="800" fill="#fff" text-anchor="middle">${p}%</text><g font-size="38" font-weight="700" fill="#fff" text-anchor="middle"><text x="230" y="420">${esc(na)}</text><text x="970" y="420">${esc(nb)}</text></g>`, [{ input: await tondo(fa, 240, a, na), left: 110, top: 100 }, { input: await tondo(fb, 240, b, nb), left: 850, top: 100 }])
    },
    async scacchi(b, ult, gira) {
      const N = { r: 'R', d: 'D', t: 'T', a: 'A', c: 'C', p: 'P' }, q = 110, o = 50, s = [`<rect width="980" height="980" fill="#101c24"/>`]
      for (let i = 0; i < 64; i++) { const k = gira ? 63 - i : i, x = o + i % 8 * q, y = o + (i >> 3) * q, sc = (i % 8 + (i >> 3)) % 2; s.push(`<rect x="${x}" y="${y}" width="${q}" height="${q}" fill="${ult?.includes(k) ? '#35e0f2' : sc ? '#4a6b7c' : '#c9dbe3'}"/>`); const p = b[k]; if (p !== '.') { const w = p === p.toUpperCase(), t = p.toLowerCase(), r = t === 'p' ? 30 : 43; s.push(`<circle cx="${x + 55}" cy="${y + 55}" r="${r}" fill="${w ? '#ffffff' : '#0a1218'}" stroke="${w ? '#0a1218' : '#ffffff'}" stroke-width="4"/><text x="${x + 55}" y="${y + 55 + (t === 'p' ? 13 : 19)}" font-size="${t === 'p' ? 36 : 54}" font-weight="800" text-anchor="middle" fill="${w ? '#0a1218' : '#ffffff'}">${N[t]}</text>`) } }
      for (let i = 0; i < 8; i++) { const c = 'abcdefgh'[gira ? 7 - i : i], n = gira ? i + 1 : 8 - i; s.push(`<g font-size="28" fill="#a9c0cb" text-anchor="middle"><text x="${o + i * q + 55}" y="965">${c}</text><text x="25" y="${o + i * q + 65}">${n}</text></g>`) }
      return fai(980, 980, s.join(''), [])
    },
    async wrapped(id, tipo, dati, ore) {
      const t = tinta(id), n = puro(taglia(bot.nome(id), 20)), mx = Math.max(1, ...ore)
      return fai(1080, 1350, `${sfondo(1080, 1350, t)}<text x="70" y="140" font-size="36" fill="${t}" font-weight="600">Il tuo gruppo, in numeri</text><text x="66" y="250" font-size="${adatta(n, 940, 100)}" fill="#fff" font-weight="800">${esc(n)}</text><rect x="70" y="295" width="${tipo.length * 24 + 60}" height="72" rx="36" fill="${t}"/><text x="100" y="344" font-size="38" font-weight="700" fill="#06121a">${esc(tipo)}</text>${dati.map(([k, v], i) => { const x = 70 + i % 2 * 480, y = 500 + (i >> 1) * 190; return `<text x="${x}" y="${y}" font-size="30" fill="#93abb7">${esc(k)}</text><text x="${x}" y="${y + 78}" font-size="${adatta(puro(v), 440, 72)}" font-weight="800" fill="#fff">${esc(v === '—' ? '-' : puro(v))}</text>` }).join('')}<text x="70" y="900" font-size="30" fill="#93abb7">Quando scrive</text>${ore.map((v, i) => { const h = 12 + v / mx * 230; return `<rect x="${70 + i * 39.4}" y="${1180 - h}" width="28" height="${h}" rx="8" fill="${t}" fill-opacity="${v === mx ? 1 : .45}"/>` }).join('')}<g font-size="24" fill="#93abb7">${[0, 6, 12, 18].map(i => `<text x="${70 + i * 39.4}" y="1220">${String(i).padStart(2, '0')}</text>`).join('')}</g><text x="1010" y="1290" font-size="24" fill="#6f8793" text-anchor="end">${marchio}</text>`, [])
    },
    async giornale(gruppo, data, p) {
      const F = "Georgia, 'Times New Roman', 'Liberation Serif', serif", g = puro(taglia(gruppo, 30)).toUpperCase(), [t0, x0] = p[0], a = righe(puro(t0), 22).slice(0, 3), b = righe(puro(x0), 58).slice(0, 4); let y = 330
      const s = [`<rect width="1080" height="1350" fill="#f4eedf"/><g fill="#1d1a16" font-family="${F}"><text x="540" y="70" font-size="26" text-anchor="middle">LA GAZZETTA DI</text><text x="540" y="150" font-size="${adatta(g, 940, 84) * .82}" font-weight="700" text-anchor="middle">${esc(g)}</text><rect x="60" y="180" width="960" height="4"/><text x="60" y="216" font-size="24">${esc(data)}</text><text x="1020" y="216" font-size="24" text-anchor="end">Edizione della sera</text><rect x="60" y="234" width="960" height="2"/>`]
      a.forEach(r => { s.push(`<text x="60" y="${y}" font-size="84" font-weight="700">${esc(r)}</text>`); y += 90 }); y -= 20; b.forEach(r => { s.push(`<text x="60" y="${y}" font-size="33">${esc(r)}</text>`); y += 44 }); y += 6; s.push(`<rect x="60" y="${y}" width="960" height="2"/>`); y += 62
      p.slice(1).forEach(([t, x], i) => { const cx = 60 + i % 2 * 495, cy = y + (i >> 1) * 300; s.push(`<text x="${cx}" y="${cy}" font-size="42" font-weight="700">${esc(puro(t))}</text>`); righe(puro(x), 27).slice(0, 5).forEach((r, k) => s.push(`<text x="${cx}" y="${cy + 46 + k * 39}" font-size="30">${esc(r)}</text>`)) })
      s.push(`<text x="540" y="1322" font-size="22" text-anchor="middle">Stampato da ${marchio}</text></g>`); return fai(1080, 1350, s.join(''), [])
    },
    async citazione(id, testo, foto) {
      const s = await S(), n = puro(taglia(bot.nome(id), 22)), r = righe(puro(testo), 23).slice(0, 11), h = 78 + r.length * 38 + 22, w = Math.max(200, Math.min(410, Math.max(n.length * 16, ...r.map(x => x.length * 17.2)) + 48))
      const b = await s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="${Math.max(h, 90)}" font-family="${FONT}"><path d="M84 8h${w - 12}a16 16 0 0 1 16 16v${h - 32}a16 16 0 0 1-16 16h-${w - 16}a16 16 0 0 1-16-16V34L66 14q-4-6 4-6z" fill="#12222c"/><text x="102" y="50" font-size="26" font-weight="700" fill="${tinta(id)}">${esc(n)}</text>${r.map((x, i) => `<text x="102" y="${92 + i * 38}" font-size="30" fill="#f2f8fa">${esc(x)}</text>`).join('')}</svg>`)).composite([{ input: await tondo(foto, 60, id, n), left: 0, top: 6 }]).png().toBuffer()
      return s(b).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 92 }).toBuffer()
    },
  }
}
