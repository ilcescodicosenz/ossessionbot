import { stop } from '../core.js'
import { pulisci, taglia } from '../util.js'
import { aOpus } from '../ffmpeg.js'
import { CATEGORIE } from './info.js'

const LIMITE_AUDIO = 25 * 1024 * 1024
const YT_DLP_EXE = 'C:\\Users\\franc\\AppData\\Local\\Microsoft\\WinGet\\Packages\\yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe\\yt-dlp.exe'
const DENO_EXE = 'C:\\Users\\franc\\AppData\\Local\\Microsoft\\WinGet\\Packages\\DenoLand.Deno_Microsoft.Winget.Source_8wekyb3d8bbwe\\deno.exe'
const FFMPEG_EXE = 'C:\\Users\\franc\\AppData\\Local\\Microsoft\\WinGet\\Packages\\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-N-129398-gbfce5ca571-win64-gpl\\bin\\ffmpeg.exe'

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

const creaCard = ({ titolo, artista, durata, url, spotifyUrl, fonte }) => [
  '╔══════════════════════╗',
  '  ✦ 𝗢𝗦𝗦𝗘𝗦𝗦𝗜𝗢𝗡 • 𝗣𝗟𝗔𝗬𝗘𝗥 ✦',
  '╚══════════════════════╝',
  '',
  `▸ *Brano:* ${taglia(titolo || 'Sconosciuto', 70)}`,
  `▸ *Artista:* ${taglia(artista || 'Artista', 50)}`,
  `▸ *Durata:* ${durata || '—'}`,
  `▸ *Fonte:* ${fonte} • Audio HQ`,
  '',
  '▰▰▰▰▰▰▰▰▰▰  [ 𝗛𝗤 • 𝗟𝗜𝗩𝗘 ]',
  spotifyUrl ? `🟢 Spotify: ${spotifyUrl}` : '',
  url ? `🔗 ${url}` : ''
].filter(Boolean).join('\n')

async function risolviSpotify(urlIniziale) {
  try {
    let finalUrl = urlIniziale
    if (/spotify\.link/i.test(urlIniziale)) {
      const r = await fetch(urlIniziale, { redirect: 'follow', signal: AbortSignal.timeout(8000) })
      if (r.url) finalUrl = r.url
    }
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(finalUrl)}`
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    if (!data?.title) return null
    return {
      titolo: String(data.title).trim(),
      copertina: data.thumbnail_url || '',
      spotifyUrl: finalUrl.split('?')[0]
    }
  } catch {
    return null
  }
}

async function scaricaImmagine(url) {
  if (!url || !/^https?:\/\//i.test(url)) return null
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    const tipo = (res.headers.get('content-type') || '').toLowerCase()
    if (!tipo.startsWith('image/')) return null
    const buf = Buffer.from(await res.arrayBuffer())
    return buf.length && buf.length <= 5 * 1024 * 1024 ? buf : null
  } catch { return null }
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
      const infoFile = files.find(f => f.endsWith('.info.json'))
      if (infoFile) {
        try { info = JSON.parse(await fs.readFile(path.join(dir, infoFile), 'utf8')) } catch {}
      }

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
          url: info.webpage_url || '',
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
        if (buf) return buf
      } catch {
        continue
      }
    }
    return null
  }

  const inviaRisultato = async (m, res, spotifyInfo = null) => {
    const audio = res.pronto ? res.audio : await aOpus(res.audio, bot.log)
    if (!audio) return false

    const meta = {
      ...res.meta,
      titolo: spotifyInfo?.titolo || res.meta.titolo,
      copertina: spotifyInfo?.copertina || res.meta.copertina,
      spotifyUrl: spotifyInfo?.spotifyUrl || ''
    }
    const card = creaCard(meta)
    const img = await scaricaImmagine(meta.copertina)
    if (img) {
      await m.scrivi({ image: img, caption: card })
    } else {
      await m.rispondi(card)
    }
    await m.scrivi({
      audio,
      mimetype: res.mimetype || 'audio/ogg; codecs=opus',
      ptt: res.ptt ?? true
    })
    return true
  }

  // COMANDO .play (ricerca per titolo)
  const handlerPlay = async m => {
    if (!m.resto) stop(`🎵 Scrivi un titolo, es:\n*${bot.cfg.prefisso}play Ozuna Dile Que Tu Me Quieres*`)

    const query = taglia(m.resto.trim(), 120)
    await m.rispondi(`⚡ *OSSESSION PLAYER*\n▸ Ricerca in corso: *${query}*\n▱▱▱▱▱▱▱▱▱▱  [ 𝗦𝗖𝗔𝗡... ]`)

    const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
    const errori = []
    const segnaErrore = err => { errori.push(err) }

    const tentativi = [
      {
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
              durata: '—',
              url: fallbackUrl,
              copertina: '',
              fonte: 'Archive.org'
            }
          }
        }
      },
      {
        nome: 'YouTube',
        run: () => scaricaConYtDlp(query, 'ytsearch1', 'YouTube', segnaErrore)
      },
      {
        nome: 'SoundCloud',
        run: () => scaricaConYtDlp(query, 'scsearch1', 'SoundCloud', segnaErrore)
      },
      {
        nome: 'API esterne',
        run: async () => {
          const buf = await scaricaDaApiEsterne(query)
          if (!buf) return null
          return {
            audio: buf,
            pronto: false,
            mimetype: 'audio/ogg; codecs=opus',
            ptt: true,
            meta: {
              titolo: query,
              artista: 'Audio HQ',
              durata: '—',
              url: fallbackUrl,
              copertina: '',
              fonte: 'Cloud API'
            }
          }
        }
      }
    ]

    for (const t of tentativi) {
      const res = await t.run()
      if (!res) continue
      const ok = await inviaRisultato(m, res)
      if (ok) return
      errori.push(`${t.nome}: Conversione audio fallita`)
    }

    const dettaglio = errori.length ? `\n\n_Log:_ ${errori.join(' | ')}` : ''
    await m.rispondi(`╔══════════════════════╗\n  ✦ 𝗢𝗦𝗦𝗘𝗦𝗦𝗜𝗢𝗡 • 𝗢𝗙𝗙𝗟𝗜𝗡𝗘 ✦\n╚══════════════════════╝\n\n▸ Nessuna fonte ha restituito il brano intero.\n🔗 ${fallbackUrl}${dettaglio}`)
  }

  // COMANDO .spotify (dedicato ai link Spotify)
  const handlerSpotify = async m => {
    const matchSpotify = m.resto?.trim().match(SPOTIFY_URL_RE)
    if (!matchSpotify) stop(`🟢 Incolla un link di una traccia Spotify, es:\n*${bot.cfg.prefisso}spotify https://open.spotify.com/track/...*\nPer cercare per titolo usa *${bot.cfg.prefisso}play*`)

    await m.rispondi(`🟢 *OSSESSION PLAYER • SPOTIFY*\n▸ Lettura link Spotify in corso...\n▱▱▱▱▱▱▱▱▱▱  [ 𝗦𝗖𝗔𝗡... ]`)
    const spotifyInfo = await risolviSpotify(matchSpotify[0])
    if (!spotifyInfo) {
      stop('⚠️ Non sono riuscito a leggere questo link Spotify. Controlla che sia un link di un brano valido.')
    }

    const query = taglia(spotifyInfo.titolo, 120)
    const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
    const errori = []
    const segnaErrore = err => { errori.push(err) }

    const tentativi = [
      {
        nome: 'YouTube',
        run: () => scaricaConYtDlp(query, 'ytsearch1', 'Spotify → YouTube', segnaErrore)
      },
      {
        nome: 'SoundCloud',
        run: () => scaricaConYtDlp(query, 'scsearch1', 'Spotify → SoundCloud', segnaErrore)
      },
      {
        nome: 'API esterne',
        run: async () => {
          const buf = await scaricaDaApiEsterne(query)
          if (!buf) return null
          return {
            audio: buf,
            pronto: false,
            mimetype: 'audio/ogg; codecs=opus',
            ptt: true,
            meta: {
              titolo: query,
              artista: 'Audio HQ',
              durata: '—',
              url: fallbackUrl,
              copertina: '',
              fonte: 'Spotify → Cloud API'
            }
          }
        }
      }
    ]

    for (const t of tentativi) {
      const res = await t.run()
      if (!res) continue
      const ok = await inviaRisultato(m, res, spotifyInfo)
      if (ok) return
      errori.push(`${t.nome}: Conversione audio fallita`)
    }

    const dettaglio = errori.length ? `\n\n_Log:_ ${errori.join(' | ')}` : ''
    await m.rispondi(`╔══════════════════════╗\n  ✦ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗢𝗙𝗙𝗟𝗜𝗡𝗘 ✦\n╚══════════════════════╝\n\n▸ Ho letto *${query}*, ma nessuna fonte ha restituito il brano intero.\n🟢 ${spotifyInfo.spotifyUrl}\n🔗 ${fallbackUrl}${dettaglio}`)
  }

  if (bot.comandi.has('play')) {
    const vecchio = bot.comandi.get('play')
    vecchio.desc = 'Invia player card con copertina e audio intero'
    vecchio.uso = 'artista titolo'
    vecchio.admin = 0
    vecchio.owner = 0
    vecchio.capo = 0
    vecchio.fai = handlerPlay
  } else {
    bot.cmd(['play'], { cat: 'musica', pausa: 15, desc: 'Invia player card con copertina e audio intero', uso: 'artista titolo' }, handlerPlay)
  }

  if (bot.comandi.has('spotify')) {
    const vecchio = bot.comandi.get('spotify')
    vecchio.desc = 'Invia player card con copertina e audio intero da link Spotify'
    vecchio.uso = 'link Spotify'
    vecchio.admin = 0
    vecchio.owner = 0
    vecchio.capo = 0
    vecchio.fai = handlerSpotify
  } else {
    bot.cmd(['spotify'], { cat: 'musica', pausa: 15, desc: 'Invia player card con copertina e audio intero da link Spotify', uso: 'link Spotify' }, handlerSpotify)
  }

  bot.cmd(['playlibera'], { cat: 'musica', pausa: 15, desc: 'Cerca e invia un brano intero con licenza Creative Commons', uso: 'artista titolo' }, async m => {
    if (!m.resto) stop(`🎵 Scrivi artista e titolo. Esempio: *${bot.cfg.prefisso}playlibera artista titolo*`)
    const brano = await cercaCompleta(m.resto)
    if (!brano) stop('🎵 Non ho trovato un brano completo con licenza libera. Prova con un altro titolo o con artista e titolo.')
    await m.rispondi(`🎧 *${brano.titolo}*\n👤 ${brano.artista}\n📜 Licenza: ${brano.licenza}`)
    const opus = await aOpus(brano.audio, bot.log)
    await m.scrivi({ audio: opus, mimetype: 'audio/ogg; codecs=opus', ptt: true })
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
