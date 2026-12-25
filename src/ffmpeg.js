// Il programma che lavora video e audio: se sul computer manca o si è scaricato a metà, il bot se lo procura da solo.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, rmSync } from 'node:fs'
import { mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
const radice = fileURLToPath(new URL('..', import.meta.url)), win = process.platform === 'win32'
const corri = (cmd, args, ms, opz = {}) => new Promise(ok => { let p, e = ''; try { p = spawn(cmd, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], ...opz }) } catch (x) { return ok({ ok: false, e: x.message }) } const t = setTimeout(() => p.kill('SIGKILL'), ms); p.stderr?.on('data', x => { e = (e + x).slice(-400) }); p.on('error', x => { clearTimeout(t); ok({ ok: false, e: x.message }) }); p.on('close', c => { clearTimeout(t); ok({ ok: c === 0, e }) }) })
const funziona = async f => (await corri(f, ['-hide_banner', '-version'], 15000)).ok
const pacchetto = () => { try { const p = createRequire(join(radice, 'x.js')).resolve('ffmpeg-static/package.json'); return { dir: dirname(p), file: join(dirname(p), win ? 'ffmpeg.exe' : 'ffmpeg') } } catch { return null } }
let trovato, lavoro, provato = 0
/** cerca quello che c'è già, senza scaricare */
export async function cerca() { if (trovato) return trovato; const k = pacchetto(); if (k && existsSync(k.file) && await funziona(k.file)) return trovato = k.file; if (await funziona('ffmpeg')) return trovato = 'ffmpeg'; return null }
async function scarica(log) {
  let k = pacchetto(); const npm = args => corri('npm', args, 6e5, { cwd: radice, shell: win })
  if (!k) { log('scarico il componente per i video'); await npm(['install', 'ffmpeg-static@5', '--no-save', '--omit=dev', '--no-audit', '--no-fund']); k = pacchetto(); if (!k) throw Error('il componente non si è scaricato') }
  if (!(existsSync(k.file) && await funziona(k.file))) { rmSync(k.file, { force: true }) /* un file a metà fa credere che sia già a posto */; log('scarico il programma per i video'); const r = await corri(process.execPath, [join(k.dir, 'install.js')], 6e5, { cwd: k.dir }); if (!existsSync(k.file) || !await funziona(k.file)) { rmSync(k.file, { force: true }); throw Error('download non riuscito ' + r.e.trim().split('\n').at(-1).slice(0, 160)) } }
  return trovato = k.file
}
/** lo trova o lo scarica; più richieste insieme aspettano lo stesso download */
export async function pronto(log = () => { }) { const c = await cerca(); if (c) return c; if (lavoro) return lavoro; if (Date.now() - provato < 12e4) throw Error('download non riuscito'); lavoro = scarica(log).finally(() => { provato = Date.now(); lavoro = null }); return lavoro }

/** Converte un buffer audio in Opus OGG (vocale WhatsApp). Se ffmpeg manca, restituisce l'originale. */
export async function aOpus(buffer, log = () => {}) {
  if (!buffer?.length) return buffer
  let exe
  try { exe = await pronto(log) } catch { return buffer }
  if (!exe) return buffer
  const dir = await mkdtemp(join(tmpdir(), 'oss-a-'))
  const inF = join(dir, 'in')
  const outF = join(dir, 'out.ogg')
  try {
    await writeFile(inF, buffer)
    const r = await corri(exe, [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-i', inF,
      '-vn', '-c:a', 'libopus', '-b:a', '64k',
      '-ac', '1', '-ar', '48000',
      outF
    ], 120000)
    if (!r.ok || !existsSync(outF)) return buffer
    return await readFile(outF)
  } catch {
    return buffer
  } finally {
    try { rmSync(dir, { recursive: true, force: true }) } catch {}
  }
}
