// La testata del menu: l'occhio del logo, con l'iride che gira. Si disegna una volta sola e poi si tiene da parte.
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs'
import { writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { corri } from './corri.js'
import { anton } from './risorse.js'
const LOGO = new URL('../media/logo.jpg', import.meta.url), W = 720, H = 640, K = 1.32, X = -62, Y = -152, CX = Math.round(320 * K + X), CY = Math.round(280 * K + Y), R = 112, SEC = 6
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
/** i pezzi: il fondo senza iride, l'iride tonda da far girare, il bagliore rosso, la scritta */
export async function pezzi(s, nome, sotto) {
  const svg = (w, h, x) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${x}</svg>`), G = Math.round(640 * K)
  /* l'iride del logo è un po' schiacciata: la rifaccio rotonda, così girando non balla */
  const tonda = await s(readFileSync(LOGO)).extract({ left: 226, top: 200, width: 188, height: 160 }).resize(R * 2, R * 2, { fit: 'fill' }).png().toBuffer(), iride = await s(tonda).ensureAlpha().composite([{ input: svg(R * 2, R * 2, `<defs><radialGradient id="g"><stop offset=".93" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="${R}" cy="${R}" r="${R}" fill="url(#g)"/>`), blend: 'dest-in' }]).png().toBuffer()
  const logo = await s(readFileSync(LOGO)).extract({ left: 40, top: 100, width: 560, height: 350 }).resize(Math.round(560 * K), Math.round(350 * K), { kernel: 'lanczos3' }).toBuffer(), ox = Math.round(40 * K + X), oy = Math.round(100 * K + Y)
  const buio = svg(Math.round(560 * K), Math.round(350 * K), `<ellipse cx="${CX - ox}" cy="${CY - oy}" rx="126" ry="108" fill="#020101"/>`), occhio = await s(logo).composite([{ input: buio }]).png().toBuffer(), taglio = { left: Math.max(0, -ox), top: Math.max(0, -oy) }, md = await s(occhio).metadata(), vis = await s(occhio).extract({ ...taglio, width: Math.min(W, md.width - taglio.left), height: Math.min(H, md.height - taglio.top) }).toBuffer()
  const scritta = async (t, w, h) => { const b = await s({ text: { text: `<span foreground="#fff" letter_spacing="2600">${esc(t)}</span>`, font: 'Anton 60', fontfile: anton(), rgba: true, dpi: 220 } }).png().toBuffer(), z = await s(b).trim().png().toBuffer(), m = await s(z).metadata(), k = Math.min(w / m.width, h / m.height); return s(z).resize(Math.round(m.width * k), Math.round(m.height * k)).png().toBuffer() }
  const T = await scritta(nome.toLocaleUpperCase('it'), 640, 96), tm = await s(T).metadata(), S2 = await scritta(sotto.toLocaleUpperCase('it'), 560, 26), sm = await s(S2).metadata(), rossa = await s(S2).composite([{ input: { create: { width: sm.width, height: sm.height, channels: 4, background: '#ff3b3b' } }, blend: 'in' }]).png().toBuffer()
  const fondo = await s({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite([{ input: vis, left: Math.max(0, ox), top: Math.max(0, oy) }, { input: svg(W, H, `<defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1c0305"/></linearGradient></defs><rect y="360" width="${W}" height="${H - 360}" fill="url(#b)"/><rect x="40" y="598" width="640" height="3" fill="#3a0a0d"/>`) }, { input: T, left: Math.round((W - tm.width) / 2), top: 442 }, { input: rossa, left: Math.round((W - sm.width) / 2), top: 442 + tm.height + 20 }]).png().toBuffer()
  const luce = await s(svg(520, 520, '<defs><radialGradient id="l"><stop stop-color="#ff1e28" stop-opacity=".55"/><stop offset=".45" stop-color="#ff1e28" stop-opacity=".18"/><stop offset="1" stop-color="#ff1e28" stop-opacity="0"/></radialGradient></defs><circle cx="260" cy="260" r="260" fill="url(#l)"/>')).png().toBuffer(), raggio = await s(svg(260, 9, '<defs><linearGradient id="r"><stop stop-color="#ff2a33" stop-opacity="0"/><stop offset=".5" stop-color="#ffb3b0"/><stop offset="1" stop-color="#ff2a33" stop-opacity="0"/></linearGradient></defs><rect width="260" height="9" rx="4" fill="url(#r)"/>')).png().toBuffer()
  return { fondo, iride, luce, raggio, ferma: await s(fondo).composite([{ input: iride, left: CX - R, top: CY - R }, { input: luce, left: CX - 260, top: CY - 260, blend: 'screen' }]).jpeg({ quality: 90 }).toBuffer() }
}
/** la testata: { ferma, video }. Il video manca finché non è pronto: intanto si manda la foto */
export const testata = ({ S, cerca, opzioni, log = () => { } }) => {
  const fatte = new Map(), casa = join(tmpdir(), 'ossession-testata')
  return async (nome, sotto) => {
    const k = nome + '|' + sotto; if (fatte.has(k)) return fatte.get(k); const p = (async () => {
      const s = await S(), z = await pezzi(s, nome, sotto), r = { ferma: z.ferma, video: null }, f = join(casa, createHash('sha1').update('2' + k).digest('hex').slice(0, 16) + '.mp4'); if (existsSync(f)) { r.video = readFileSync(f); return r }
      r.lavoro = (async () => {
        const exe = await cerca(); if (!exe) return; mkdirSync(casa, { recursive: true }); const d = await mkdtemp(join(casa, 'v-')); try {
          await Promise.all(['fondo', 'iride', 'luce', 'raggio'].map(n => writeFile(join(d, n + '.png'), z[n]))); const giro = n => ['-loop', '1', '-framerate', '20', '-i', join(d, n + '.png')], bat = SEC / 2
          await corri(exe, [...giro('fondo'), ...giro('iride'), ...giro('luce'), ...giro('raggio'), '-filter_complex', `[1:v]format=rgba,rotate=a='2*PI*t/${SEC}':c=none:ow=iw:oh=ih[i];[2:v]format=rgba,colorchannelmixer=aa=.9,split[l1][l2];[l1]fade=in:st=0:d=${bat / 2}:alpha=1,fade=out:st=${bat / 2}:d=${bat / 2}:alpha=1[a];[l2]fade=in:st=${bat}:d=${bat / 2}:alpha=1,fade=out:st=${bat * 1.5}:d=${bat / 2}:alpha=1[b];[0:v][i]overlay=${CX - R}:${CY - R}[x];[x][a]overlay=${CX - 260}:${CY - 260}[y];[y][b]overlay=${CX - 260}:${CY - 260}[w];[w][3:v]overlay=x='-260+(W+260)*mod(t\\,${bat})/${bat}':y=595,setsar=1[v]`, '-map', '[v]', '-t', String(SEC), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(d, 'o.mp4')], opzioni?.() || {}); renameSync(join(d, 'o.mp4'), f); r.video = readFileSync(f)
        } finally { await rm(d, { recursive: true, force: true }).catch(() => { }) }
      })().catch(e => log('errore', 'testata del menu: ' + e.message)); return r
    })(); fatte.set(k, p); p.catch(() => fatte.delete(k)); if (fatte.size > 6) fatte.delete(fatte.keys().next().value); return p
  }
}
