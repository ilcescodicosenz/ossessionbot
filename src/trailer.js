// Monta le scene in un video verticale con la musica: ogni taglio ha il suo colpo di tamburo. Tutto fatto sul computer, niente musiche di altri.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export async function monta(exe, scene, sec = 1.9) {
  const d = await mkdtemp(join(tmpdir(), 'oss-t-')), fps = 25, f = Math.round(sec * fps), tot = scene.length * f / fps
  try {
    await Promise.all(scene.map((b, i) => writeFile(join(d, i + '.jpg'), b)))
    const v = scene.map((_, i) => `[${i}:v]scale=1080:1920,zoompan=z='${i % 2 ? '1.16-0.0028*on' : '1+0.0028*on'}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${f}:s=720x1280:fps=${fps},fade=t=in:d=0.16,fade=t=out:st=${(f / fps - .2).toFixed(2)}:d=0.2,setsar=1[v${i}]`)
    const b = `mod(t\\,${f / fps})`, a = `aevalsrc='0.75*sin(2*PI*(38+46*exp(-9*${b}))*${b})*exp(-3.2*${b})+0.09*sin(2*PI*55*t)*(0.6+0.4*sin(0.9*t))+0.05*sin(2*PI*82.4*t)+0.045*sin(2*PI*(110+2.2*t*t)*t)*min(1\\,t/${tot.toFixed(2)})+0.12*(random(0)-0.5)*exp(-14*${b})':s=44100:d=${tot.toFixed(2)},afade=t=out:st=${(tot - 1.2).toFixed(2)}:d=1.2[a]`
    const args = ['-y', '-hide_banner', '-loglevel', 'error', ...scene.flatMap((_, i) => ['-i', join(d, i + '.jpg')]), '-filter_complex', [...v, `${scene.map((_, i) => `[v${i}]`).join('')}concat=n=${scene.length}:v=1:a=0[v]`, a].join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', '-shortest', join(d, 'o.mp4')]
    await new Promise((ok, no) => { const p = spawn(exe, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }); let e = ''; const t = setTimeout(() => p.kill('SIGKILL'), 18e4); p.stderr.on('data', x => { e = (e + x).slice(-500) }); p.on('error', x => { clearTimeout(t); no(x) }); p.on('close', c => { clearTimeout(t); c ? no(Error('video: ' + e.trim().slice(-200))) : ok() }) }); return await readFile(join(d, 'o.mp4'))
  } finally { await rm(d, { recursive: true, force: true }).catch(() => { }) }
}
