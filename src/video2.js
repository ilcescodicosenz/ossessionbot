// Altri video fatti in casa: le due facce che si avvicinano, e i numeri della tombola letti a voce.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const gira = (exe, args, uscita) => new Promise((ok, no) => { const p = spawn(exe, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { windowsHide: true, stdio: ['ignore', uscita ? 'pipe' : 'ignore', 'pipe'] }), b = []; let e = ''; const t = setTimeout(() => p.kill('SIGKILL'), 12e4); p.stdout?.on('data', x => b.push(x)); p.stderr.on('data', x => { e = (e + x).slice(-500) }); p.on('error', x => { clearTimeout(t); no(x) }); p.on('close', c => { clearTimeout(t); c ? no(Error('video: ' + e.trim().slice(-220))) : ok(Buffer.concat(b)) }) })
const USCITA = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart'], cartella = async f => { const d = await mkdtemp(join(tmpdir(), 'oss-w-')); try { return await f(d) } finally { await rm(d, { recursive: true, force: true }).catch(() => { }) } }, ferma = f => ['-loop', '1', '-framerate', '25', '-i', f]
/* p da 0 a 100: più è alto, più si avvicinano. Sotto il 35 all'ultimo ci ripensano */
export const amore = (exe, { fondo, a, b, numeri, finale, p }) => cartella(async d => {
  const T = 4.6, tot = 9.6, vicino = Math.round(250 - 178 * p / 100), xa = 360 - vicino - 110, xb = 360 + vicino - 110, via = p < 35 ? 150 : 0, passo = 3.1 / numeri.length
  await Promise.all([writeFile(join(d, 'f.jpg'), fondo), writeFile(join(d, 'a.png'), a), writeFile(join(d, 'b.png'), b), writeFile(join(d, 'z.jpg'), finale), ...numeri.map((n, i) => writeFile(join(d, `n${i}.png`), n))])
  const muove = (da, fino, verso) => `${da}+(${fino - da})*(1-exp(-1.35*t))${via ? `-${verso * via}*(1-exp(-3*max(0\\,t-3.5)))` : ''}`, batte = '7*abs(sin(5.2*t))'
  const n = numeri.map((_, i) => `[s${i}][${i + 4}:v]overlay=0:0:enable='between(t\\,${(.5 + i * passo).toFixed(2)}\\,${i === numeri.length - 1 ? T : (.5 + (i + 1) * passo - .01).toFixed(2)})'[s${i + 1}]`)
  const fine = p > 60 ? '(sin(2*PI*523*t)+sin(2*PI*659*t)+sin(2*PI*784*t)+sin(2*PI*1047*t))*0.12' : p > 35 ? '(sin(2*PI*440*t)+sin(2*PI*554*t))*0.14' : `sin(2*PI*(300-90*min(1\\,t-${T}))*t)*0.22`
  const batto = `mod(t\\,0.62)`, suono = `aevalsrc='(0.8*sin(2*PI*52*${batto})*exp(-13*${batto})+0.6*sin(2*PI*46*max(0\\,${batto}-0.17))*exp(-13*max(0\\,${batto}-0.17))*gte(${batto}\\,0.17))*lt(t\\,${T})+0.07*sin(2*PI*(220+60*t)*t)*lt(t\\,${T})*min(1\\,t/3)+${fine}*exp(-0.9*(t-${T}))*gte(t\\,${T})':s=44100:d=${tot}[a]`
  await gira(exe, [...ferma(join(d, 'f.jpg')), ...ferma(join(d, 'a.png')), ...ferma(join(d, 'b.png')), ...ferma(join(d, 'z.jpg')), ...numeri.flatMap((_, i) => ferma(join(d, `n${i}.png`))), '-filter_complex', `[0:v][1:v]overlay=x='${muove(-230, xa, 1)}':y='230-${batte}':eval=frame[q];[q][2:v]overlay=x='${muove(730, xb, -1)}':y='230-${batte}':eval=frame[s0];${n.join(';')};[s${numeri.length}][3:v]overlay=0:0:enable='gte(t\\,${T})',setsar=1[v];${suono}`, '-map', '[v]', '-map', '[a]', '-t', String(tot), ...USCITA, join(d, 'o.mp4')]); return readFile(join(d, 'o.mp4'))
})
/* le righe entrano una alla volta, al passo della voce se c'è */
export const estrazione = (exe, { fondo, righe, voce }) => cartella(async d => {
  await Promise.all([writeFile(join(d, 'f.jpg'), fondo), ...righe.map((b, i) => writeFile(join(d, `r${i}.png`), b)), ...(voce ? [writeFile(join(d, 'v.ogg'), voce)] : [])]); const n = righe.length; let dura = 0; if (voce) dura = (await gira(exe, ['-i', join(d, 'v.ogg'), '-f', 's16le', '-ac', '1', '-ar', '8000', '-'], true)).length / 16000
  const passo = voce && dura > 1 ? Math.min(3, dura / n) : 1.1, tot = +(Math.max(passo * n, dura + .3) + 1.6).toFixed(2), da = i => (.3 + i * passo).toFixed(2), H = 118
  const v = righe.map((_, i) => `[s${i}][${i + 1}:v]overlay=x='if(lt(t\\,${da(i)})\\,-760\\,-760*exp(-9*(t-${da(i)})))':y=${148 + i * H}:eval=frame[s${i + 1}]`), colpi = righe.map((_, i) => `0.45*sin(2*PI*${[392, 440, 494, 587, 659][i] || 440}*t)*exp(-9*(t-${da(i)}))*gte(t\\,${da(i)})`).join('+'), quanto = voce ? .4 : 1
  await gira(exe, [...ferma(join(d, 'f.jpg')), ...righe.flatMap((_, i) => ferma(join(d, `r${i}.png`))), ...(voce ? ['-i', join(d, 'v.ogg')] : []), '-filter_complex', `[0:v]null[s0];${v.join(';')};[s${n}]setsar=1[v];aevalsrc='${quanto}*(${colpi})':s=44100:d=${tot}[c]${voce ? `;[${n + 1}:a]adelay=350|350,aresample=44100,apad[w];[c][w]amix=inputs=2:duration=first:normalize=0[a]` : ';[c]anull[a]'}`, '-map', '[v]', '-map', '[a]', '-t', String(tot), ...USCITA, join(d, 'o.mp4')]); return { video: await readFile(join(d, 'o.mp4')), tot }
})
