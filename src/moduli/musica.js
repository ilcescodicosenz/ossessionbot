import { stop } from '../core.js'
import { pulisci, taglia } from '../util.js'
import { aOpus, cerca as cercaFfmpeg } from '../ffmpeg.js'
import { CATEGORIE } from './info.js'

const LIMITE_AUDIO = 25 * 1024 * 1024
const YT_DLP_EXE = 'C:\\Users\\franc\\AppData\\Local\\Microsoft\\WinGet\\Packages\\yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe\\yt-dlp.exe'
const DENO_EXE = 'C:\\Users\\franc\\AppData\\Local\\Microsoft\\WinGet\\Packages\\DenoLand.Deno_Microsoft.Winget.Source_8wekyb3d8bbwe\\deno.exe'
const FFMPEG_EXE = 'C:\\Users\\franc\\AppData\\Local\\Microsoft\\WinGet\\Packages\\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-N-129398-gbfce5ca571-win64-gpl\\bin\\ffmpeg.exe'

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || '71aa70e9989541e2b054f5b3a2883be9'
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || 'dbd4c4e770244ffbb7e9e2c372038cb9'

const SPOTIFY_URL_RE = /https?:\/\/(?:open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/[a-zA-Z0-9]+(?:\?[^\s]*)?|spotify\.link\/[a-zA-Z0-9]+)/i

const licenzaValida = valore => {
  try {
    const u = new URL(valore)
    if (u.hostname !== 'creativecommons.org') return false
    return /^\/(?:licenses\/(?:by|by-sa)\/(?:1\.0|2\.0|2\.5|3\.0|4\.0)(?:\/[a-z-]+)?|publicdomain\/zero\/1\.0)\/?$/i.test(u.pathname)
  } catch { return false }
}

const somiglianza = (ricerca, testo) => {
  const a = [...new Set(pulisci(ricerca).split(/\s+/).filter(x => x.length > 1))]
  const b = pulisci(testo)
  if (!a.length) return false
  const trovate = a.filter(x => b.includes(x)).length
  return trovate / a.length >= 0.8
}

const mp3Valido = audio => audio.length >= 3 &&
  (audio.toString('ascii', 0, 3) === 'ID3' || (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0))

const formattaDurata = sec => {
  const s = Number(sec)
  if (!Number.isFinite(s) || s <= 0) return '—'
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return `${m}:${String(r).padStart(2, '0')}`
}

const secondiDaDurata = valore => {
  if (typeof valore === 'number' && Number.isFinite(valore) && valore > 0) return valore
  const testo = String(valore || '').trim()
  if (!testo || testo === '—') return 0
  if (/^\d+(?:\.\d+)?$/.test(testo)) return Number(testo)
  const parti = testo.split(':').map(Number)
  if (parti.length < 2 || parti.length > 3 || parti.some(x => !Number.isFinite(x) || x < 0)) return 0
  return parti.reduce((tot, x) => tot * 60 + x, 0)
}

const creaCard = ({ titolo, artista, durata, url, spotifyUrl, fonte }) => {
  const header = spotifyUrl
    ? '◈ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗦𝗬𝗡𝗖 ◈'
    : '◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈'
  const nomeFonte = /youtube|youtu\.be/i.test(url || '') ? 'YouTube'
    : /soundcloud/i.test(url || '') ? 'SoundCloud'
      : /archive\.org/i.test(url || '') ? 'Archive.org'
        : fonte || 'Ascolta'

  return [
    header,
    '',
    `▸ *Brano:* ${taglia(titolo || 'Sconosciuto', 75)}`,
    `▸ *Artista:* ${taglia(artista || 'Artista', 55)}`,
    `▸ *Durata:* ${durata || '—'}  •  𝗛𝗤`,
    '',
    '▰▰▰▰▰▰▰▰▰▰  100%',
    spotifyUrl ? `🟢 *Spotify:* ${spotifyUrl}` : '',
    url && url !== spotifyUrl ? `▶️ *${nomeFonte}:* ${url}` : ''
  ].filter(Boolean).join('\n')
}

let spotifyToken = ''
let spotifyTokenScade = 0
let spotifyCredenzialiUsate = ''
let cfgSpotifyBot = null
let ultimoErroreSpotify = null

const erroreSpotify = (fase, status = 0, codice = '') => { ultimoErroreSpotify = { fase, status, codice }; return null }
const credenzialiSpotify = () => ({
  id: String(cfgSpotifyBot?.spotify?.clientId || process.env.SPOTIFY_CLIENT_ID || SPOTIFY_CLIENT_ID || '').trim(),
  secret: String(cfgSpotifyBot?.spotify?.clientSecret || process.env.SPOTIFY_CLIENT_SECRET || SPOTIFY_CLIENT_SECRET || '').trim()
})
const normalizzaQuerySpotify = query => pulisci(query)
  .replace(/\bthe weekend\b/g, 'the weeknd')
  .replace(/[^a-z0-9 ]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 120)

async function getSpotifyToken(forza = false) {
  const { id, secret } = credenzialiSpotify()
  if (!id || !secret) return erroreSpotify('token', 0, 'chiavi-mancanti')
  const firma = `${id}\0${secret}`
  if (firma !== spotifyCredenzialiUsate) { spotifyToken = ''; spotifyTokenScade = 0; spotifyCredenzialiUsate = firma }
  if (!forza && spotifyToken && Date.now() < spotifyTokenScade) return { token: spotifyToken, cache: true }

  try {
    const auth = Buffer.from(`${id}:${secret}`).toString('base64')
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(8000)
    })
    if (!res.ok) return erroreSpotify('token', res.status)
    const data = await res.json().catch(() => null)
    if (!data?.access_token) return erroreSpotify('token', 0, 'token-vuoto')
    spotifyToken = data.access_token
    spotifyTokenScade = Date.now() + Math.max(60, (Number(data.expires_in) || 3600) - 60) * 1000
    return { token: spotifyToken, cache: false }
  } catch {
    return erroreSpotify('token', 0, 'rete')
  }
}

const infoDaTrackSpotify = (track, query) => {
  const artista = (track.artists || []).map(a => a.name).filter(Boolean).join(', ')
  return {
    titolo: track.name || query,
    artista: artista || 'Artista',
    durata: formattaDurata((track.duration_ms || 0) / 1000),
    durataSec: Math.round((track.duration_ms || 0) / 1000),
    spotifyUrl: track.external_urls?.spotify || '',
    searchQuery: `${artista} ${track.name}`.trim(),
    lettura: 'api'
  }
}

async function cercaSpotifyApi(query, riprovaToken = true) {
  const accesso = await getSpotifyToken()
  if (!accesso?.token) return null
  try {
    const q = normalizzaQuerySpotify(query)
    const url = `https://api.spotify.com/v1/search?type=track&limit=5&market=IT&q=${encodeURIComponent(q)}`
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accesso.token}` },
      signal: AbortSignal.timeout(8000)
    })
    if (!res.ok) {
      if (riprovaToken && accesso.cache && [401, 403].includes(res.status)) {
        spotifyToken = ''; spotifyTokenScade = 0
        const nuovo = await getSpotifyToken(true)
        if (nuovo?.token) return cercaSpotifyApi(query, false)
        return null
      }
      return erroreSpotify('search', res.status)
    }
    const data = await res.json().catch(() => null)
    const tracks = data?.tracks?.items || []
    if (!tracks.length) return erroreSpotify('search', 0, 'nessun-risultato')
    const track = tracks.find(t => somiglianza(q, `${(t.artists || []).map(a => a.name).join(' ')} ${t.name || ''}`)) || tracks[0]
    ultimoErroreSpotify = null
    return infoDaTrackSpotify(track, q)
  } catch {
    return erroreSpotify('search', 0, 'rete')
  }
}

const decodificaXml = testo => String(testo || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')

async function cercaSpotifyPubblico(query) {
  const q = normalizzaQuerySpotify(query)
  if (!q) return null
  try {
    const ricerca = `site:open.spotify.com/track/ ${q}`
    const res = await fetch(`https://www.bing.com/search?format=rss&setlang=it&cc=IT&q=${encodeURIComponent(ricerca)}`, {
      headers: { 'user-agent': 'OssessionBot/7' },
      signal: AbortSignal.timeout(8000)
    })
    if (!res.ok) return null
    const xml = await res.text()
    const candidati = []
    for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const campo = nome => decodificaXml(new RegExp(`<${nome}[^>]*>([\\s\\S]*?)</${nome}>`).exec(item)?.[1]).replace(/<[^>]+>/g, ' ')
      const link = campo('link').match(/https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/[a-zA-Z0-9]+/i)?.[0]
      if (link && !candidati.some(x => x.link === link)) candidati.push({ link, contesto: `${campo('title')} ${campo('description')}` })
      if (candidati.length >= 5) break
    }
    for (const candidato of candidati) {
      const info = await risolviSpotify(candidato.link)
      if (!info) continue
      const verificato = somiglianza(q, `${info.artista} ${info.titolo}`) ||
        (somiglianza(info.titolo, q) && somiglianza(q, `${candidato.contesto} ${info.titolo}`))
      if (verificato) {
        ultimoErroreSpotify = null
        return { ...info, lettura: 'pubblica', searchQuery: `${info.artista} ${info.titolo}`.trim() || q }
      }
    }
  } catch { /* resta l'errore API originale */ }
  return null
}

async function cercaSuSpotify(query) {
  ultimoErroreSpotify = null
  const info = await cercaSpotifyApi(query)
  if (info) return info
  const erroreApi = ultimoErroreSpotify
  if (erroreApi?.fase === 'search' && [401, 403].includes(erroreApi.status)) {
    const pubblico = await cercaSpotifyPubblico(query)
    if (pubblico) return pubblico
    ultimoErroreSpotify = erroreApi
  }
  return null
}

async function risolviSpotify(urlIniziale) {
  try {
    let finalUrl = urlIniziale
    if (/spotify\.link/i.test(urlIniziale)) {
      const r = await fetch(urlIniziale, { redirect: 'follow', signal: AbortSignal.timeout(8000) })
      if (r.url) finalUrl = r.url
    }
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(finalUrl)}`
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return erroreSpotify('oembed', res.status)
    const data = await res.json().catch(() => null)
    if (!data?.title) return erroreSpotify('oembed', 0, 'titolo-mancante')
    const titolo = String(data.title).trim()
    const artista = String(data.author_name || '').trim()
    ultimoErroreSpotify = null
    return {
      titolo,
      artista,
      durata: '',
      durataSec: 0,
      spotifyUrl: finalUrl.split('?')[0],
      searchQuery: `${artista} ${titolo}`.trim(),
      lettura: 'oembed'
    }
  } catch {
    return erroreSpotify('oembed', 0, 'rete')
  }
}

async function leggiAudio(risposta, limite = LIMITE_AUDIO) {
  if (!risposta.ok || !risposta.body) return null
  const tipo = risposta.headers.get('content-type') || ''
  const dimensione = Number(risposta.headers.get('content-length') || 0)
  if (dimensione > limite || (tipo && !tipo.toLowerCase().startsWith('audio/'))) return null

  const lettore = risposta.body.getReader(), pezzi = []
  let totale = 0
  try {
    while (true) {
      const { done, value } = await lettore.read()
      if (done) break
      totale += value.byteLength
      if (totale > limite) {
        await lettore.cancel()
        return null
      }
      pezzi.push(Buffer.from(value))
    }
  } finally { lettore.releaseLock() }
  return totale ? Buffer.concat(pezzi, totale) : null
}

export default bot => {
  cfgSpotifyBot = bot.cfg
  CATEGORIE.musica ??= ['🎧', 'Musica', 'Ricerca, brani interi e coda condivisa']
  const cercaCompleta = async ricerca => {
    const frase = pulisci(ricerca).replace(/[^a-z0-9 ]/g, ' ').trim().slice(0, 100)
    if (frase.length < 2) return null

    try {
      const parole = frase.split(/\s+/).slice(0, 8)
      const paroleRicerca = parole.map(p => `(title:${p} OR creator:${p})`).join(' AND ')
      const q = `collection:netlabels AND mediatype:audio AND licenseurl:*creativecommons* AND ${paroleRicerca}`
      const endpoint = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) +
        '&fl[]=identifier&fl[]=title&fl[]=creator&rows=10&sort[]=downloads%20desc&output=json'
      const risultati = (await bot.prendi(endpoint))?.response?.docs || []
      for (const voce of risultati.slice(0, 3)) {
        if (!/^[a-z0-9._-]{1,120}$/i.test(voce.identifier || '') ||
          !somiglianza(frase, [voce.title, voce.creator].flat().join(' '))) continue
        const chiavi = pulisci([voce.creator].flat().join(' ')).split(/\s+/), titolo = parole.filter(p => !chiavi.includes(p))

        const info = await bot.prendi('https://archive.org/metadata/' + encodeURIComponent(voce.identifier))
        const meta = info?.metadata || {}
        const licenza = meta.licenseurl || meta.license_url || ''
        if (!licenzaValida(licenza)) continue
        const mp3 = (info.files || []).filter(f =>
          /\.mp3$/i.test(f.name || '') &&
          Number(f.size) >= 1e6 &&
          Number(f.size) <= LIMITE_AUDIO &&
          !/64kb/i.test(f.format || '')
        )
        const file = mp3.find(f => titolo.length && titolo.every(p => pulisci(`${f.title || ''} ${f.name}`).includes(p))) || (mp3.length === 1 ? mp3[0] : null)
        if (!file) continue

        const parti = file.name.split('/')
        if (parti.some(p => !p || p === '.' || p === '..')) continue
        const url = `https://archive.org/download/${encodeURIComponent(voce.identifier)}/${parti.map(encodeURIComponent).join('/')}`
        const audio = await leggiAudio(await fetch(url, { signal: AbortSignal.timeout(90000) }))
        if (!audio || !mp3Valido(audio)) continue
        return {
          audio,
          durataSec: secondiDaDurata(file.length || meta.length || meta.duration),
          titolo: taglia(file.title || meta.title || voce.title || 'Brano indipendente', 100),
          artista: taglia([meta.creator, file.artist].flat().filter(Boolean)[0] || 'Artista indipendente', 80),
          licenza
        }
      }
    } catch (e) {
      bot.log('musica', 'Archivio musicale non raggiungibile: ' + (e?.message || e))
    }
    return null
  }

  bot.cercaMusicaCompleta = cercaCompleta

  const scaricaConYtDlp = async (query, fonte, nomeFonte, onErrore, timeoutMs = 120000) => {
    const { execFile } = await import('node:child_process')
    const { promisify } = await import('node:util')
    const fs = await import('node:fs/promises')
    const os = await import('node:os')
    const path = await import('node:path')
    const run = promisify(execFile)

    let ytDlpExe = 'yt-dlp'
    try { await fs.access(YT_DLP_EXE); ytDlpExe = YT_DLP_EXE } catch {}

    let denoExe = null
    try { await fs.access(DENO_EXE); denoExe = DENO_EXE } catch {}

    let ffmpegExe = 'ffmpeg'
    try { await fs.access(FFMPEG_EXE); ffmpegExe = FFMPEG_EXE } catch {}

    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ossession-play-'))
    const outTemplate = path.join(dir, 'brano.%(ext)s')

    try {
      const args = [
        '--no-playlist',
        '--write-info-json',
        '--no-write-playlist-metafiles',
        '-f', 'bestaudio[ext=m4a]/bestaudio'
      ]
      if (ffmpegExe !== 'ffmpeg') args.push('--ffmpeg-location', path.dirname(ffmpegExe))
      if (denoExe) {
        args.push('--js-runtimes', `deno:${denoExe}`)
      } else {
        args.push('--js-runtimes', 'node')
      }
      args.push('-o', outTemplate, `${fonte}:${query}`)

      await run(ytDlpExe, args, { timeout: timeoutMs, windowsHide: true, maxBuffer: 10 * 1024 * 1024 })

      const files = await fs.readdir(dir)
      const file = files.find(f => f.startsWith('brano.') && !f.endsWith('.json'))
      if (!file) return null

      let info = {}
      const infoFiles = files.filter(f => f.endsWith('.info.json'))
      for (const f of infoFiles) {
        try {
          const parsed = JSON.parse(await fs.readFile(path.join(dir, f), 'utf8'))
          const voce = parsed?._type === 'playlist' ? parsed.entries?.[0] : parsed
          if (!voce) continue
          const isRealYtId = /^[a-zA-Z0-9_-]{11}$/.test(String(voce.id || ''))
          if (isRealYtId || /^https?:\/\/(?:www\.)?(?:youtube\.com\/watch|youtu\.be\/|soundcloud\.com\/)/i.test(String(voce.webpage_url || ''))) {
            info = voce
            break
          }
        } catch {}
      }

      const realUrl = (info.webpage_url && /^https?:\/\/(?!.*ytsearch)/i.test(info.webpage_url))
        ? info.webpage_url
        : (/^[a-zA-Z0-9_-]{11}$/.test(String(info.id || '')) ? `https://www.youtube.com/watch?v=${info.id}` : '')

      const inputPath = path.join(dir, file)
      const isM4a = /\.m4a$/i.test(file)
      const outputPath = isM4a ? inputPath : path.join(dir, 'audio.m4a')

      if (!isM4a) {
        await run(ffmpegExe, [
          '-y',
          '-i', inputPath,
          '-vn',
          '-c:a', 'aac',
          '-b:a', '128k',
          outputPath
        ], { timeout: 90000, windowsHide: true, maxBuffer: 10 * 1024 * 1024 })
      }

      return {
        audio: await fs.readFile(outputPath),
        pronto: true,
        mimetype: 'audio/mp4',
        ptt: false,
        meta: {
          titolo: info.track || info.title || query,
          artista: info.artist || info.uploader || info.channel || 'Artista',
          durata: info.duration_string || formattaDurata(info.duration),
          durataSec: secondiDaDurata(info.duration) || secondiDaDurata(info.duration_string),
          url: realUrl,
          copertina: info.thumbnail || '',
          fonte: nomeFonte
        }
      }
    } catch (e) {
      const msg = `${e?.code || ''} ${e?.stderr || e?.message || e}`.trim().slice(0, 220)
      bot.log('musica', `yt-dlp/ffmpeg (${fonte}) errore: ${msg}`)
      if (onErrore) onErrore(`${fonte}: ${msg}`)
      return null
    } finally {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
    }
  }

  const scaricaDaApiEsterne = async query => {
    const endpoints = Array.isArray(bot.cfg?.apiAudio) ? bot.cfg.apiAudio : []
    for (const base of endpoints) {
      try {
        const url = `${base.replace(/\/+$/, '')}?q=${encodeURIComponent(query)}`
        const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
        if (!res.ok) continue
        const data = await res.json().catch(() => null)
        const audioUrl = data?.audioUrl || data?.url || data?.download
        if (!audioUrl) continue
        const buf = await leggiAudio(await fetch(audioUrl, { signal: AbortSignal.timeout(90000) }))
        if (buf) return {
          audio: buf,
          durataSec: secondiDaDurata(data?.durationSec ?? data?.duration ?? data?.durata),
          titolo: data?.title || data?.titolo || '',
          artista: data?.artist || data?.artista || '',
          url: data?.youtubeUrl || data?.sourceUrl || ''
        }
      } catch {
        continue
      }
    }
    return null
  }

  const durataDaAudio = async audio => {
    if (!audio?.length) return 0
    try {
      const exe = await cercaFfmpeg()
      if (!exe) return 0
      const { execFile } = await import('node:child_process')
      const fs = await import('node:fs/promises')
      const os = await import('node:os')
      const path = await import('node:path')
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ossession-durata-'))
      const file = path.join(dir, 'audio')
      try {
        await fs.writeFile(file, audio)
        const testo = await new Promise(resolve => {
          execFile(exe, ['-hide_banner', '-i', file], { timeout: 20000, windowsHide: true }, (err, stdout, stderr) => {
            resolve(String(stderr || stdout || err?.message || ''))
          })
        })
        const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(testo)
        return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0
      } finally {
        await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
      }
    } catch {
      return 0
    }
  }

  // L'audio deve essere intero: un'anteprima da 30 secondi non viene mai
  // presentata come canzone completa. Se è troppo corto, si prova la fonte dopo.
  const audioIntero = async (res, spotifyInfo = null) => {
    const attesa = Number(spotifyInfo?.durataSec) || 0
    const dichiarata = Number(res.meta?.durataSec) || secondiDaDurata(res.meta?.durata)
    const trovata = dichiarata || await durataDaAudio(res.audio)
    if (trovata) {
      const troppoCorto = attesa >= 90
        ? trovata < Math.max(60, attesa * 0.75)
        : attesa > 60
          ? trovata < attesa - 25
          : attesa > 0
            ? trovata < attesa * 0.6
            : trovata <= 45
      return { ok: !troppoCorto, attesa, trovata }
    }
    // Senza durata dichiarata né misurabile, un file minuscolo per un brano
    // lungo è quasi certamente un'anteprima: meglio scartarlo e riprovare.
    if (attesa >= 120 && res.audio.length < 600 * 1024) return { ok: false, attesa, trovata: 0 }
    return { ok: true, attesa, trovata: 0 }
  }

  const inviaRisultato = async (m, res, spotifyInfo = null) => {
    const audio = res.pronto ? res.audio : await aOpus(res.audio, bot.log)
    if (!audio) return false
    const grezzo = !res.pronto && audio === res.audio && mp3Valido(audio)

    const meta = {
      ...res.meta,
      titolo: spotifyInfo?.titolo || res.meta.titolo,
      artista: spotifyInfo?.artista || res.meta.artista,
      durata: spotifyInfo?.durata || res.meta.durata,
      url: res.meta.url || '',
      fonte: res.meta.fonte || '',
      spotifyUrl: spotifyInfo?.spotifyUrl || ''
    }
    const card = creaCard(meta)
    await m.rispondi(card)
    await m.scrivi({
      audio,
      mimetype: grezzo ? 'audio/mpeg' : res.mimetype || 'audio/ogg; codecs=opus',
      ptt: grezzo ? false : res.ptt ?? true
    })
    return true
  }

  /* la scheda di prima, con copertina e link: serve quando l'audio non si trova */
  const scheda = bot.comandi.get('play')?.fai

  // COMANDO .play unico: titolo oppure link Spotify. Spotify riconosce il brano,
  // l'audio intero arriva dalla prima fonte che lo restituisce davvero.
  const tentativiAudio = (query, fallbackUrl, segnaErrore, spotifyInfo) => {
    const archivio = {
      nome: 'Archivio libero',
      run: async () => {
        const b = await cercaCompleta(query)
        if (!b) return null
        return {
          audio: b.audio,
          pronto: false,
          mimetype: 'audio/ogg; codecs=opus',
          ptt: true,
          meta: {
            titolo: b.titolo,
            artista: b.artista,
            durata: b.durataSec ? formattaDurata(b.durataSec) : '—',
            durataSec: b.durataSec || 0,
            url: fallbackUrl,
            copertina: '',
            fonte: 'Archive.org'
          }
        }
      }
    }
    const youtube = {
      nome: 'YouTube',
      run: () => scaricaConYtDlp(query, 'ytsearch1', spotifyInfo ? 'Spotify → YouTube' : 'YouTube', segnaErrore)
    }
    const soundcloud = {
      nome: 'SoundCloud',
      run: () => scaricaConYtDlp(query, 'scsearch1', spotifyInfo ? 'Spotify → SoundCloud' : 'SoundCloud', segnaErrore)
    }
    const api = {
      nome: 'API esterne',
      run: async () => {
        const trovato = await scaricaDaApiEsterne(query)
        if (!trovato?.audio) return null
        return {
          audio: trovato.audio,
          pronto: false,
          mimetype: 'audio/ogg; codecs=opus',
          ptt: true,
          meta: {
            titolo: trovato.titolo || query,
            artista: trovato.artista || 'Audio HQ',
            durata: trovato.durataSec ? formattaDurata(trovato.durataSec) : '—',
            durataSec: trovato.durataSec || 0,
            url: trovato.url || fallbackUrl,
            copertina: '',
            fonte: spotifyInfo ? 'Spotify → Cloud API' : 'Cloud API'
          }
        }
      }
    }
    // Con Spotify sappiamo già artista e titolo giusti: prima YouTube/SoundCloud.
    // Senza Spotify resta l'ordine di prima, con l'archivio libero davanti.
    return spotifyInfo ? [youtube, soundcloud, archivio, api] : [archivio, youtube, soundcloud, api]
  }

  const handlerMusica = async (m, { richiediSpotify = false, comandoSpotify = false } = {}) => {
    const motivoSpotify = () => {
      const e = ultimoErroreSpotify || {}
      if (e.codice === 'nessun-risultato') return 'nessun brano trovato su Spotify'
      if (e.codice === 'chiavi-mancanti' || e.codice === 'token-vuoto') return 'accesso Spotify non configurato (token)'
      if (e.fase === 'token' && [401, 403].includes(e.status)) return `token Spotify rifiutato, HTTP ${e.status}: credenziali o app Spotify non autorizzate`
      if (e.fase === 'search' && e.status === 401) return 'ricerca Spotify rifiutata, HTTP 401: token non accettato'
      if (e.fase === 'search' && e.status === 403) return 'ricerca Spotify rifiutata, HTTP 403: app Spotify non autorizzata alla ricerca'
      if (e.status === 429) return `${e.fase === 'token' ? 'token' : 'ricerca'} Spotify in limite, HTTP 429: troppe richieste`
      if (e.fase === 'oembed') return `link Spotify non verificato da oEmbed${e.status ? `, HTTP ${e.status}` : ''}`
      if (e.status) return `${e.fase === 'token' ? 'token' : 'ricerca'} Spotify ha risposto HTTP ${e.status}`
      return 'Spotify non raggiungibile adesso'
    }
    const aiutoSpotify = () => {
      const e = ultimoErroreSpotify || {}
      if (!((e.fase === 'token' || e.fase === 'search') && [401, 403].includes(e.status)) && e.codice !== 'chiavi-mancanti') return ''
      return m.owner
        ? '\n▸ Proprietario: controlla app in Spotify Developer Dashboard, account Premium del proprietario app, quota/modalità sviluppo e chiavi Spotify nel pannello Musica o variabili SPOTIFY_CLIENT_ID/SPOTIFY_CLIENT_SECRET.'
        : '\n▸ Il proprietario deve controllare app Spotify Developer, Premium/quota e chiavi Spotify nel pannello.'
    }
    const lettoSpotify = info => `✅ *Spotify letto${info.lettura === 'pubblica' ? ' (verifica pubblica)' : ''}:* ${info.titolo}${info.artista ? ` — ${info.artista}` : ' — artista non fornito da Spotify'}${info.durata ? ` · ⏱️ ${info.durata}` : ' · durata non fornita da Spotify'}\n🟢 *Spotify:* ${info.spotifyUrl}`
    const testo = taglia(m.resto?.trim() || '', 180)
    if (!testo) stop(comandoSpotify ? `🟢 *SPOTIFY*\n▸ Scrivi artista e titolo, oppure incolla un link Spotify, es:\n*${bot.cfg.prefisso}spotify The Weeknd Moth To A Flame*\n*${bot.cfg.prefisso}spotify https://open.spotify.com/track/...*\n▸ Ti dico subito se Spotify lo legge o no.` : `◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈\n▸ Scrivi artista e titolo, oppure incolla un link Spotify, es:\n*${bot.cfg.prefisso}play The Weeknd Moth To A Flame*\n*${bot.cfg.prefisso}play https://open.spotify.com/track/...*`)

    const matchSpotify = testo.match(SPOTIFY_URL_RE)
    let spotifyInfo = null
    let query = taglia(testo, 120)

    if (matchSpotify) {
      const linkIniziale = matchSpotify[0]
      if (!comandoSpotify) await m.rispondi([
        '◈ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗦𝗬𝗡𝗖 ◈',
        `🔗 ${linkIniziale}`,
        '',
        '▱▱▱▱▱▱▱▱▱▱  Caricamento audio...'
      ].join('\n'))
      spotifyInfo = await risolviSpotify(linkIniziale)
      if (!spotifyInfo) {
        if (richiediSpotify) stop(`❌ *Spotify non letto:* ${motivoSpotify()}. Controlla che sia un brano valido.\n🔗 ${linkIniziale}${aiutoSpotify()}\n▸ Non uso YouTube al posto di Spotify con ${bot.cfg.prefisso}spotify: per quello c’è ${bot.cfg.prefisso}play.`)
        return m.rispondi(`🎵 Non riesco a leggere bene questo link Spotify, ma da qui lo ascolti:\n🟢 *Spotify:* ${linkIniziale}\n▶️ *YouTube:* https://www.youtube.com/results?search_query=${encodeURIComponent('Spotify track')}`)
      }
      // Dal link spesso arriva solo il titolo: Spotify cerca anche artista e durata.
      const arricchito = await cercaSuSpotify(spotifyInfo.titolo)
      if (arricchito && somiglianza(spotifyInfo.titolo, arricchito.searchQuery)) {
        spotifyInfo = { ...arricchito, spotifyUrl: spotifyInfo.spotifyUrl }
      }
      query = taglia(spotifyInfo.searchQuery || spotifyInfo.titolo, 120)
      if (comandoSpotify) await m.rispondi(lettoSpotify(spotifyInfo) + '\n▸ Ora cerco l’audio intero fuori da Spotify (YouTube/SoundCloud/altre fonti): Spotify non fornisce l’audio intero via API.')
    } else {
      const trovato = await cercaSuSpotify(testo)
      // Per .play Spotify arricchisce, ma non deve sostituire il brano con un altro.
      if (trovato && (richiediSpotify || somiglianza(testo, trovato.searchQuery))) spotifyInfo = trovato
      if (!spotifyInfo && richiediSpotify) {
        stop(`❌ *Spotify non letto:* ${motivoSpotify()} per *${testo}*.${aiutoSpotify()}\n▸ Non uso YouTube al posto di Spotify con ${bot.cfg.prefisso}spotify: per cercare ovunque usa ${bot.cfg.prefisso}play ${testo}.`)
      }
      if (spotifyInfo) query = taglia(spotifyInfo.searchQuery || spotifyInfo.titolo, 120)
    }

    const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
    if (!matchSpotify) {
      await m.rispondi(spotifyInfo ? (comandoSpotify ? [
        lettoSpotify(spotifyInfo),
        `▶️ *YouTube:* ${fallbackUrl}`,
        '▸ Ora cerco l’audio intero fuori da Spotify (YouTube/SoundCloud/altre fonti): Spotify non fornisce l’audio intero via API.'
      ].join('\n') : [
        '◈ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗦𝗬𝗡𝗖 ◈',
        `▸ Trovato: ${spotifyInfo.titolo}${spotifyInfo.artista ? ` — ${spotifyInfo.artista}` : ''}`,
        `🟢 *Spotify:* ${spotifyInfo.spotifyUrl}`,
        `▶️ *YouTube:* ${fallbackUrl}`,
        '',
        '▱▱▱▱▱▱▱▱▱▱  Caricamento audio...'
      ].join('\n')) : [
        '◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗦𝗬𝗦𝗧𝗘𝗠 ◈',
        `▸ Scansione: ${query}`,
        '▸ Spotify non ha trovato il brano: provo YouTube e SoundCloud.',
        `▶️ *YouTube:* ${fallbackUrl}`,
        '',
        '▱▱▱▱▱▱▱▱▱▱  Caricamento audio...'
      ].join('\n'))
    }

    const errori = []
    let anteprimeScartate = 0
    const segnaErrore = err => { errori.push(err) }
    for (const t of tentativiAudio(query, fallbackUrl, segnaErrore, spotifyInfo)) {
      const res = await t.run()
      if (!res) continue
      const controllo = await audioIntero(res, spotifyInfo)
      if (!controllo.ok) {
        anteprimeScartate++
        errori.push(`${t.nome}: audio troppo corto (${controllo.trovata ? formattaDurata(controllo.trovata) : 'anteprima'}${controllo.attesa ? ` invece di ${formattaDurata(controllo.attesa)}` : ''}), scartato`)
        continue
      }
      const ok = await inviaRisultato(m, res, spotifyInfo)
      if (ok) return
      errori.push(`${t.nome}: Conversione audio fallita`)
    }

    if (errori.length) bot.log('musica', `play: ${errori.join(' | ')}`)
    if (spotifyInfo) {
      return m.rispondi([
        `🎵 *${spotifyInfo.titolo}*${spotifyInfo.artista ? ` — ${spotifyInfo.artista}` : ''}`,
        anteprimeScartate ? '✅ Spotify letto, ma non ho trovato l’audio intero fuori da Spotify: ho scartato le anteprime troppo corte. Il brano è questo:' : '✅ Spotify letto, ma l’audio intero fuori da Spotify adesso non arriva. Il brano è questo:',
        `🟢 *Spotify:* ${spotifyInfo.spotifyUrl}`,
        `▶️ *YouTube:* ${fallbackUrl}`
      ].join('\n'))
    }
    /* niente audio e niente Spotify: scheda con copertina e link, come prima */
    try { if (scheda) return await scheda(m) } catch (e) { bot.log('musica', 'scheda: ' + (e?.message || e)) }
    await m.rispondi(`🎵 *${query}*: non ho trovato l’audio intero${anteprimeScartate ? ' (ho scartato le anteprime troppo corte)' : ''}. Da qui la ascolti:\n▶️ *YouTube:* ${fallbackUrl}`)
  }

  const handlerPlay = m => handlerMusica(m)
  const handlerSpotify = m => handlerMusica(m, { richiediSpotify: true, comandoSpotify: true })

  if (bot.comandi.has('play')) {
    const vecchio = bot.comandi.get('play')
    vecchio.desc = 'Cerca su Spotify e YouTube: card con i link e audio intero quando una fonte lo restituisce'
    vecchio.uso = 'artista titolo oppure link Spotify'
    vecchio.admin = 0
    vecchio.owner = 0
    vecchio.capo = 0
    vecchio.fai = handlerPlay
  } else {
    bot.cmd(['play'], { cat: 'musica', pausa: 15, desc: 'Cerca su Spotify e YouTube: card con i link e audio intero quando una fonte lo restituisce', uso: 'artista titolo oppure link Spotify' }, handlerPlay)
  }

  bot.cmd(['spotify', 'sp', 'playsp'], { cat: 'musica', pausa: 15, desc: 'Solo Spotify: dice se Spotify legge il brano, con artista, durata e link; audio intero cercato fuori da Spotify', uso: 'artista titolo oppure link Spotify' }, handlerSpotify)

  bot.cmd(['playlibera'], { cat: 'musica', pausa: 15, desc: 'Cerca e invia un brano intero con licenza Creative Commons', uso: 'artista titolo' }, async m => {
    if (!m.resto) stop(`🎵 Scrivi artista e titolo. Esempio: *${bot.cfg.prefisso}playlibera artista titolo*`)
    const brano = await cercaCompleta(m.resto)
    if (!brano) stop('🎵 Non ho trovato un brano completo con licenza libera. Prova con un altro titolo o con artista e titolo.')
    await m.rispondi(`🎧 *${brano.titolo}*\n👤 ${brano.artista}\n📜 Licenza: ${brano.licenza}`)
    const opus = await aOpus(brano.audio, bot.log)
    /* se la conversione non riesce torna il file com'era: va mandato col suo tipo, se no sul telefono non si apre */
    await m.scrivi(opus === brano.audio ? { audio: opus, mimetype: 'audio/mpeg' } : { audio: opus, mimetype: 'audio/ogg; codecs=opus', ptt: true })
  })

  bot.cmd(['anteprima'], { cat: 'musica', pausa: 10, desc: 'Invia l’anteprima breve ufficiale di una canzone', uso: 'artista titolo' }, async m => {
    if (!m.resto) stop(`🎵 Scrivi artista e titolo. Esempio: *${bot.cfg.prefisso}anteprima artista titolo*`)
    const risposta = await bot.prendi('https://itunes.apple.com/search?country=IT&media=music&entity=song&limit=1&term=' + encodeURIComponent(m.resto))
    const brano = risposta?.results?.[0]
    if (!brano?.previewUrl || !brano.previewUrl.startsWith('https://audio-ssl.itunes.apple.com/')) stop('🎵 Non ho trovato un’anteprima disponibile.')
    const audio = await leggiAudio(await fetch(brano.previewUrl, { signal: AbortSignal.timeout(15000) }), 8 * 1024 * 1024)
    if (!audio) stop('🎵 L’anteprima non è disponibile al momento.')
    await m.rispondi({ audio, mimetype: 'audio/mp4', fileName: `${taglia(brano.trackName || 'anteprima', 80)}.m4a` })
  })

  bot.cmd(['richiedibrano'], { cat: 'musica', gruppo: 1, pausa: 5, desc: 'Aggiunge una canzone alla coda condivisa del gruppo', uso: 'artista - titolo' }, async m => {
    const titolo = taglia(m.resto.trim(), 100)
    if (titolo.length < 3) stop(`🎵 Scrivi artista e titolo. Esempio: *${bot.cfg.prefisso}richiedibrano artista - canzone*`)
    const coda = m.c.codaMusica ??= []
    if (coda.some(x => pulisci(x.titolo) === pulisci(titolo))) stop('🎵 Questo brano è già in coda.')
    if (coda.length >= 20) stop('🎵 La coda è piena (20 brani). Aspetta che partano i prossimi.')
    coda.push({ titolo, chi: m.chi, richiesto: Date.now() })
    return m.rispondi(`🎶 Aggiunta alla coda al n. *${coda.length}*: *${titolo}*`)
  })

  bot.cmd(['coda'], { cat: 'musica', gruppo: 1, desc: 'Mostra la coda musicale condivisa del gruppo' }, m => {
    const coda = m.c.codaMusica || []
    const inCorso = m.c.branoInCorso
    if (!coda.length && !inCorso) return m.rispondi('🎶 La coda è vuota. Aggiungi un brano con *' + bot.cfg.prefisso + 'richiedibrano artista - titolo*')
    return m.rispondi([
      inCorso ? `▶️ *ORA IN ASCOLTO:* ${inCorso.titolo}` : '',
      coda.length ? `🎶 *PROSSIMI BRANI (${coda.length}/20)*\n${coda.slice(0, 20).map((x, i) => `${i + 1}. ${x.titolo}`).join('\n')}` : '🎶 Nessun altro brano in coda.'
    ].filter(Boolean).join('\n\n'))
  })

  bot.cmd(['prossimabrano'], { cat: 'musica', gruppo: 1, admin: 1, desc: 'Pubblica il prossimo brano e il link per ascoltarlo' }, m => {
    const prossimo = m.c.codaMusica?.shift()
    if (!prossimo) stop(`🎶 La coda è vuota. Aggiungi un brano con *${bot.cfg.prefisso}richiedibrano artista - titolo*`)
    m.c.branoInCorso = { ...prossimo, voti: {} }
    return m.rispondi(`🎶 *BRANO SCELTO DAL GRUPPO*\n🎵 ${prossimo.titolo}\n🔎 https://www.youtube.com/results?search_query=${encodeURIComponent(prossimo.titolo)}`)
  })

  bot.cmd(['branoattuale'], { cat: 'musica', gruppo: 1, desc: 'Mostra il brano scelto e il link per ascoltarlo' }, m => {
    const brano = m.c.branoInCorso
    if (!brano) stop('🎶 Il gruppo non ha ancora scelto un brano. Usa *' + bot.cfg.prefisso + 'coda* per vedere le richieste.')
    return m.rispondi(`🎧 *BRANO SCELTO DAL GRUPPO*\n${brano.titolo}\n\n🔎 https://www.youtube.com/results?search_query=${encodeURIComponent(brano.titolo)}`)
  })

  bot.cmd(['votabrano'], { cat: 'musica', gruppo: 1, pausa: 3, desc: 'Vota da 1 a 5 il brano attuale', uso: '1–5' }, m => {
    const brano = m.c.branoInCorso
    if (!brano) stop('🎶 Non c’è un brano da votare.')
    const voto = Number(m.arg[0])
    if (!Number.isInteger(voto) || voto < 1 || voto > 5) stop(`⭐ Vota da 1 a 5. Esempio: *${bot.cfg.prefisso}votabrano 5*`)
    brano.voti ??= {}
    brano.voti[bot.id(m.chi)] = voto
    const voti = Object.values(brano.voti), media = voti.reduce((a, x) => a + x, 0) / voti.length
    return m.rispondi(`⭐ Voto registrato per *${brano.titolo}*: *${media.toFixed(1)}/5* (${voti.length} ${voti.length === 1 ? 'voto' : 'voti'})`)
  })

  bot.cmd(['svuotacoda'], { cat: 'musica', gruppo: 1, admin: 1, desc: 'Svuota le richieste in attesa della coda musicale' }, m => {
    const coda = m.c.codaMusica ??= []
    const rimossi = coda.length
    coda.length = 0
    return m.rispondi(rimossi ? `🧹 Rimossi *${rimossi}* brani in attesa. Il brano attuale non cambia.` : '🎶 La coda era già vuota.')
  })
}
