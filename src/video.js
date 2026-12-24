// I video con le vostre facce: lo scanner. Il disegno è fermo, è ffmpeg che muove le cose: così ci mette pochi secondi.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const gira = (exe, args) => new Promise((ok, no) => { const p = spawn(exe, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }); let e = ''; const t = setTimeout(() => p.kill('SIGKILL'), 15e4); p.stderr.on('data', x => { e = (e + x).slice(-500) }); p.on('error', x => { clearTimeout(t); no(x) }); p.on('close', c => { clearTimeout(t); c ? no(Error('video: ' + e.trim().slice(-220))) : ok() }) })
const USCITA = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '25', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart']
const cartella = async f => { const d = await mkdtemp(join(tmpdir(), 'oss-v-')); try { return await f(d) } finally { await rm(d, { recursive: true, force: true }).catch(() => { }) } }
/* la linea verde passa sulla faccia due volte, poi il verdetto */
export const scanner = (exe, { prima, linea, dopo, tappe }) => cartella(async d => {
  await Promise.all([writeFile(join(d, 'a.jpg'), prima), writeFile(join(d, 'l.png'), linea), writeFile(join(d, 'd.jpg'), dopo), ...tappe.map((b, i) => writeFile(join(d, `t${i}.png`), b))]); const T = 6.4, tot = 10.5, k = tappe.length
  const strati = tappe.map((_, i) => `[s${i}][${i + 3}:v]overlay=0:0:enable='gte(t\\,${(1.1 + i * 1.25).toFixed(2)})'[s${i + 1}]`)
  const suono = `aevalsrc='0.12*sin(2*PI*(420+260*sin(2*PI*0.31*t))*t)*lt(t\\,${T})*(0.5+0.5*sin(2*PI*8*t))+0.25*sin(2*PI*1180*t)*exp(-14*mod(t+0.15\\,1.25))*between(t\\,1\\,${T})+0.8*sin(2*PI*(46+60*exp(-8*(t-${T})))*(t-${T}))*exp(-2.2*(t-${T}))*gte(t\\,${T})+0.05*sin(2*PI*58*t)':s=44100:d=${tot}[a]`
  await gira(exe, ['-loop', '1', '-framerate', '25', '-i', join(d, 'a.jpg'), '-loop', '1', '-framerate', '25', '-i', join(d, 'l.png'), '-loop', '1', '-framerate', '25', '-i', join(d, 'd.jpg'), ...tappe.flatMap((_, i) => ['-loop', '1', '-framerate', '25', '-i', join(d, `t${i}.png`)]), '-filter_complex', `[0:v][1:v]overlay=x=0:y='-60+(H-40)*(0.5-0.5*cos(2*PI*t/3.2))':eval=frame[s0];${strati.join(';')};[s${k}][2:v]overlay=0:0:enable='gte(t\\,${T})',setsar=1[v];${suono}`, '-map', '[v]', '-map', '[a]', '-t', String(tot), ...USCITA, join(d, 'o.mp4')]); return readFile(join(d, 'o.mp4'))
})
