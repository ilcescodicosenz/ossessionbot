// Fa girare ffmpeg senza sorprese: se ci mette troppo si ferma e lo dice, invece di consegnare un video a metà. "leggero" è per i telefoni lenti.
import { spawn } from 'node:child_process'
/** la stessa ricetta con metà fotogrammi, più piccola e più svelta da scrivere */
export const alleggerisci = args => args.map((a, i) => args[i - 1] === '-framerate' ? '12' : args[i - 1] === '-preset' ? 'ultrafast' : args[i - 1] === '-crf' ? '30' : a).flatMap((a, i, l) => a === '-map' && l[i + 1] === '[v]' ? ['-r', '12', a] : [a])
export const corri = (exe, args, { uscita = false, leggero = false, limite = 6e4 } = {}) => new Promise((ok, no) => {
  const b = []; let e = '', tardi = false, p; try { p = spawn(exe, ['-y', '-hide_banner', '-loglevel', 'error', ...(leggero ? alleggerisci(args) : args)], { windowsHide: true, stdio: ['ignore', uscita ? 'pipe' : 'ignore', 'pipe'] }) } catch (x) { return no(x) }
  const t = setTimeout(() => { tardi = true; p.kill('SIGKILL'); no(Error('video: troppo lento')) }, limite); p.stdout?.on('data', x => b.push(x)); p.stderr.on('data', x => { e = (e + x).slice(-500) }); p.on('error', x => { clearTimeout(t); no(x) })
  p.on('close', c => { clearTimeout(t); tardi ? no(Error('video: troppo lento')) : c === 0 ? ok(Buffer.concat(b)) : no(Error('video: ' + (e.trim().slice(-220) || 'interrotto'))) })
})
