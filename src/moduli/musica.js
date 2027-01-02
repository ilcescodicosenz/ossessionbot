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

const lineaMusica = '━━━━━━━━━━━━━━'
const creaCard = ({ titolo, artista, durata, url, spotifyUrl, fonte }) => {
  const nomeFonte = /youtube|youtu\.be/i.test(url || '') ? 'YouTube'
    : /soundcloud/i.test(url || '') ? 'SoundCloud'
      : /archive\.org/i.test(url || '') ? 'Archive.org'
        : String(fonte || '').replace(/^Spotify\s*→\s*/i, '') || 'Audio'
  const linkAudio = url && url !== spotifyUrl && !/youtube\.com\/results/i.test(url) ? url : ''
  return [
    spotifyUrl ? '🟢 ◈ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 ◈' : '◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈',
    '',
    `🎵 *${taglia(titolo || 'Sconosciuto', 75)}*`,
    `👤 ${taglia(artista || 'Artista', 55)}`,
    `⏱️ ${durata || '—'}  •  🎧 Audio intero`,
    lineaMusica,
    spotifyUrl ? `🟢 *Spotify*\n${spotifyUrl}` : '',
    linkAudio ? `▶️ *${nomeFonte}*\n${linkAudio}` : ''
  ].filter(Boolean).join('\n')
}
const schedaSpotifyLetto = (info, stato = '🎧 Cerco l’audio intero fuori da Spotify…') => [
  '🟢 ◈ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 ◈',
  `✅ *Spotify letto${info.lettura === 'pubblica' ? ' · verifica pubblica' : ''}*`,
  '',
  `🎵 *${taglia(info.titolo || 'Brano Spotify', 75)}*`,
  `👤 ${taglia(info.artista || 'Artista non fornito da Spotify', 55)}`,
  `⏱️ ${info.durata || '—'}`,
  lineaMusica,
  `🔗 *Apri su Spotify*\n${info.spotifyUrl}`,
  stato
].filter(Boolean).join('\n')
const schedaPlay = (info, query) => info ? [
  '◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈',
  '✅ *Brano trovato*',
  '',
  `🎵 *${taglia(info.titolo || query, 75)}*`,
  `👤 ${taglia(info.artista || 'Artista', 55)}`,
  `⏱️ ${info.durata || '—'}  •  🎧 Audio intero in arrivo`,
  lineaMusica,
  `🟢 *Spotify*\n${info.spotifyUrl}`,
  '▶️ *YouTube / SoundCloud*\nCerco la fonte con l’audio completo…'
].join('\n') : [
  '◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈',
  '🔎 *Cerco il brano*',
  '',
  `🎵 *${taglia(query, 75)}*`,
  '⚪ Spotify non lo ha riconosciuto: provo YouTube e SoundCloud.',
  lineaMusica,
  '🎧 Audio intero in arrivo…'
].join('\n')
const schedaSpotifyNonLetto = ({ motivo, ricerca, strade = '', aiuto = '', prefisso = '.' }) => [
  '🔴 ◈ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 ◈',
  '❌ *Spotify non letto*',
  '',
  `▸ ${motivo}${ricerca ? ` per *${taglia(ricerca, 80)}*` : ''}.`,
  strade,
  aiuto,
  lineaMusica,
  `🎧 Per cercare ovunque usa *${prefisso}play ${taglia(ricerca || 'artista titolo', 80)}*`,
  '▸ Con .spotify non uso YouTube al posto di Spotify.'
].filter(Boolean).join('\n')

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
    copertina: track.album?.images?.[0]?.url || '',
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
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) || 32))

const UA_MUSICA = 'OssessionBot/7.20.2 (https://github.com/ilcescodicosenz/ossessionbot; verifica pubblica Spotify)'
const cacheSpotifyPubblico = new Map()
let dbSpotifyBot = null
const stradeCompatte = strade => {
  const conteggi = new Map()
  for (const s of strade || []) conteggi.set(s, (conteggi.get(s) || 0) + 1)
  return [...conteggi].map(([s, n]) => n > 1 ? `${s} ×${n}` : s)
}
const chiaviCacheSpotify = (q, identita = []) => [...new Set([
  q ? `q:${q}` : '',
  ...identita.flatMap(x => [x.isrc ? `isrc:${String(x.isrc).toUpperCase()}` : '', x.appleId ? `apple:${x.appleId}` : '', x.deezerId ? `deezer:${x.deezerId}` : ''])
].filter(Boolean))]
const leggiCacheSpotify = (q, identita = []) => {
  for (const chiave of chiaviCacheSpotify(q, identita)) {
    const v = dbSpotifyBot?.leggi?.('spotifycache', chiave)
    if (v?.info?.spotifyUrl && Date.now() - Number(v.t || 0) < 30 * 864e5 && punteggioBranoSpotify(q, { titolo: v.info.titolo, artista: v.info.artista, contesto: v.info.searchQuery || '' }).ok) return v.info
  }
  return null
}
const salvaCacheSpotify = (q, info, identita = []) => {
  if (!info?.spotifyUrl || !dbSpotifyBot?.doc) return
  for (const chiave of chiaviCacheSpotify(q, identita)) {
    Object.assign(dbSpotifyBot.doc('spotifycache', chiave, {}), { info, t: Date.now() })
    dbSpotifyBot.tocca?.('spotifycache', chiave)
  }
}
const PAROLE_DEBOLI = new Set(['the', 'a', 'an', 'di', 'de', 'da', 'e', 'and', 'feat', 'ft', 'featuring', 'with', 'con', 'song', 'lyrics', 'spotify'])
const paroleMusica = testo => [...new Set(normalizzaQuerySpotify(testo).split(/\s+/).filter(x => x.length > 1 && !PAROLE_DEBOLI.has(x)))]
const coperturaParole = (richieste, testo) => {
  const a = paroleMusica(richieste), b = new Set(paroleMusica(testo))
  return a.length ? a.filter(x => b.has(x)).length / a.length : 0
}
const titoloPulitoMusica = titolo => String(titolo || '')
  .replace(/\s*-\s*remaster(?:ed)?(?:\s+\d{4})?.*$/i, '')
  .replace(/\s*-\s*(song|single)( and lyrics)? by .+$/i, '')
  .replace(/\s*\|\s*spotify.*$/i, '')
  .trim()
const artistaDaTitoloSpotify = titolo => {
  const m = String(titolo || '').match(/\bby\s+(.+?)(?:\s*\|\s*spotify.*)?$/i)
  return m ? m[1].trim() : ''
}

/* Punteggio prudente: il titolo deve tornare quasi tutto; se nella richiesta
   c'è anche un artista, un omonimo di un altro artista non passa. La durata,
   quando è nota da iTunes/Deezer/MusicBrainz, scarta versioni troppo diverse. */
const punteggioBranoSpotify = (query, candidato = {}) => {
  const titolo = titoloPulitoMusica(candidato.titolo)
  const artista = candidato.artista || artistaDaTitoloSpotify(candidato.titolo)
  const contesto = candidato.contesto || ''
  const titoloCore = titolo.replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').trim() || titolo
  const titoloInQuery = coperturaParole(titoloCore, query)
  const artistaInQuery = artista ? coperturaParole(artista, query) : 0
  const artistaInContesto = artista ? coperturaParole(artista, contesto) : 0
  const queryCoperta = coperturaParole(query, `${artista} ${titolo} ${contesto}`)
  const paroleTitolo = paroleMusica(titoloCore)
  const titoloForte = paroleTitolo.length >= 2 ? titoloInQuery >= 0.8 : titoloInQuery === 1
  const versioni = ['remix', 'live', 'karaoke', 'sped', 'slowed', 'acoustic', 'instrumental']
  const q = normalizzaQuerySpotify(query), t = normalizzaQuerySpotify(`${titolo} ${contesto}`)
  const versioneNonChiesta = versioni.some(v => t.includes(v) && !q.includes(v))
  const durataAttesa = Number(candidato.durataAttesa || 0), durata = Number(candidato.durataSec || 0)
  const durataOk = !durataAttesa || !durata || Math.abs(durataAttesa - durata) <= 12
  const artistaOk = artista ? artistaInQuery >= 0.5 || queryCoperta >= 0.85 : !contesto || coperturaParole(query, contesto) >= 0.66 || queryCoperta >= 0.8
  const punti = titoloInQuery * 55 + artistaInQuery * 30 + queryCoperta * 15 - (versioneNonChiesta ? 25 : 0)
  return { punti, ok: titoloForte && artistaOk && durataOk && !versioneNonChiesta, titolo, artista }
}

const prendiTestoMusica = async (url, opzioni = {}) => {
  try {
    const res = await fetch(url, { ...opzioni, headers: { 'user-agent': UA_MUSICA, accept: 'application/json,text/html,text/xml,*/*', ...(opzioni.headers || {}) }, signal: AbortSignal.timeout(6500) })
    return res.ok ? { ok: true, status: res.status, testo: await res.text(), url: res.url || url } : { ok: false, status: res.status, testo: '' }
  } catch { return { ok: false, status: 0, testo: '' } }
}
const prendiJsonMusica = async (url, opzioni = {}) => {
  const r = await prendiTestoMusica(url, opzioni)
  if (!r.ok) return { ok: false, status: r.status, dati: null }
  try { return { ok: true, status: r.status, dati: JSON.parse(r.testo) } } catch { return { ok: false, status: r.status, dati: null } }
}
let ultimoMusicBrainz = 0, codaMusicBrainz = Promise.resolve()
const prendiMusicBrainz = url => {
  const lavoro = async () => {
    let r = null
    for (let tentativo = 0; tentativo < 2; tentativo++) {
      const attesa = ultimoMusicBrainz + 1100 - Date.now()
      if (attesa > 0) await new Promise(ok => setTimeout(ok, attesa))
      ultimoMusicBrainz = Date.now()
      r = await prendiJsonMusica(url, { headers: { 'user-agent': UA_MUSICA } })
      if (r.ok || r.status !== 503) return r
      if (tentativo < 1) await new Promise(ok => setTimeout(ok, 1200))
    }
    return r
  }
  codaMusicBrainz = codaMusicBrainz.then(lavoro, lavoro)
  return codaMusicBrainz
}
const linkSpotifyDaTesto = testo => {
  const grezzo = decodificaXml(String(testo || '')).replace(/\\\//g, '/')
  const decodificati = [...grezzo.matchAll(/(?:uddg|url|u|q)=([^&"'<> ]+)/gi)].map(m => { try { return decodeURIComponent(m[1]) } catch { return m[1] } })
  const tutto = [grezzo, ...decodificati].join(' ')
  return [...new Set([
    ...[...tutto.matchAll(/https?:\/\/(?:open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/[a-zA-Z0-9]+|spotify\.link\/[a-zA-Z0-9]+)/gi)].map(m => m[0].split('?')[0]),
    ...[...tutto.matchAll(/spotify:track:([a-zA-Z0-9]{10,})/gi)].map(m => `https://open.spotify.com/track/${m[1]}`)
  ])]
}

async function leggiSpotifyPubblico(urlIniziale) {
  let finalUrl = urlIniziale
  try {
    if (/spotify\.link/i.test(urlIniziale)) {
      const r = await prendiTestoMusica(urlIniziale, { redirect: 'follow' })
      if (r.url) finalUrl = r.url
    }
    const pulito = finalUrl.split('?')[0]
    const oe = await prendiJsonMusica(`https://open.spotify.com/oembed?url=${encodeURIComponent(pulito)}`)
    if (oe.ok && oe.dati?.title) {
      const titoloGrezzo = String(oe.dati.title).trim()
      const artista = String(oe.dati.author_name || artistaDaTitoloSpotify(titoloGrezzo)).trim()
      const titolo = titoloPulitoMusica(titoloGrezzo)
      return { titolo, artista, durata: '', durataSec: 0, spotifyUrl: pulito, copertina: oe.dati.thumbnail_url || '', searchQuery: `${artista} ${titolo}`.trim(), lettura: 'oembed' }
    }
    const id = pulito.match(/track\/([a-zA-Z0-9]+)/)?.[1]
    if (!id) return { errore: { fase: 'oembed', status: oe.status || 0, codice: 'link-non-valido' } }
    const embed = await prendiTestoMusica(`https://open.spotify.com/embed/track/${id}`)
    if (embed.ok) {
      const meta = nome => decodificaXml(new RegExp(`<meta[^>]+(?:property|name)=["']${nome}["'][^>]+content=["']([^"']+)["']`, 'i').exec(embed.testo)?.[1] || new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${nome}["']`, 'i').exec(embed.testo)?.[1] || '')
      const titoloGrezzo = meta('og:title') || decodificaXml(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(embed.testo)?.[1] || '')
      const descrizione = meta('og:description') || meta('description')
      const artista = artistaDaTitoloSpotify(titoloGrezzo) || descrizione.split('·')[0]?.replace(/^listen to .+? on spotify\.?$/i, '').trim() || ''
      const titolo = titoloPulitoMusica(titoloGrezzo)
      if (titolo && !/spotify/i.test(titolo)) return { titolo, artista, durata: '', durataSec: 0, spotifyUrl: pulito, copertina: meta('og:image'), searchQuery: `${artista} ${titolo}`.trim(), lettura: 'embed' }
    }
    return { errore: { fase: 'oembed', status: oe.status || embed.status || 0, codice: oe.ok ? 'titolo-mancante' : 'rete' } }
  } catch { return { errore: { fase: 'oembed', status: 0, codice: 'rete' } } }
}

async function risolviSpotify(urlIniziale) {
  const info = await leggiSpotifyPubblico(urlIniziale)
  if (info?.errore) { ultimoErroreSpotify = info.errore; return null }
  ultimoErroreSpotify = null
  return info
}

const aggiungiCandidatoSpotify = (candidati, link, extra = {}) => {
  const pulito = String(link || '').split('?')[0]
  if (!/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/|spotify\.link\//i.test(pulito)) return
  const vecchio = candidati.find(x => x.link === pulito)
  if (vecchio) Object.assign(vecchio, { ...extra, contesto: `${vecchio.contesto || ''} ${extra.contesto || ''}`.trim() })
  else candidati.push({ link: pulito, contesto: '', ...extra })
}

async function candidatiBingSpotify(ricerche, strade) {
  const candidati = []
  for (const ricerca of ricerche) {
    const r = await prendiTestoMusica(`https://www.bing.com/search?format=rss&setlang=it&cc=IT&q=${encodeURIComponent(ricerca)}`)
    let trovati = 0
    if (r.ok) for (const [, item] of r.testo.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const campo = nome => decodificaXml(new RegExp(`<${nome}[^>]*>([\\s\\S]*?)</${nome}>`).exec(item)?.[1]).replace(/<[^>]+>/g, ' ')
      const contesto = `${campo('title')} ${campo('description')}`
      for (const link of linkSpotifyDaTesto(`${campo('link')} ${contesto}`)) { aggiungiCandidatoSpotify(candidati, link, { contesto, fonte: 'Bing' }); trovati++ }
    }
    strade.push(`Bing ${r.ok ? `${trovati} link` : `HTTP ${r.status || 'rete'}`}`)
    if (candidati.length >= 8) break
  }
  return candidati
}

async function candidatiDuckSpotify(ricerche, strade) {
  const candidati = []
  for (const ricerca of ricerche) {
    let trovati = 0, stato = 0
    for (const base of ['https://html.duckduckgo.com/html/?q=', 'https://lite.duckduckgo.com/lite/?q=']) {
      const r = await prendiTestoMusica(base + encodeURIComponent(ricerca))
      stato = r.status
      if (!r.ok) continue
      const decodificato = decodificaXml(r.testo)
      const urlDecodificati = [...decodificato.matchAll(/uddg=([^&"'<> ]+)/gi)].map(m => { try { return decodeURIComponent(m[1]) } catch { return m[1] } })
      const contesto = decodificato.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 4000)
      for (const link of [...linkSpotifyDaTesto(decodificato), ...urlDecodificati.flatMap(linkSpotifyDaTesto)]) { aggiungiCandidatoSpotify(candidati, link, { contesto, fonte: 'DuckDuckGo' }); trovati++ }
      if (trovati) break
    }
    strade.push(`DuckDuckGo ${trovati ? `${trovati} link` : stato && stato !== 200 ? `HTTP ${stato}` : '0 link'}`)
    if (candidati.length >= 8) break
  }
  return candidati
}

async function identitaMusicaPubblica(q, strade) {
  const identita = []
  const aggiungi = (x, riferimento = q) => {
    if (!x?.titolo || !punteggioBranoSpotify(riferimento, x).ok) return
    const vecchia = identita.find(y => normalizzaQuerySpotify(`${y.artista} ${y.titolo}`) === normalizzaQuerySpotify(`${x.artista} ${x.titolo}`))
    if (vecchia) Object.assign(vecchia, { isrc: vecchia.isrc || x.isrc || '', link: vecchia.link || x.link || '', appleId: vecchia.appleId || x.appleId || '', deezerId: vecchia.deezerId || x.deezerId || '', mbid: vecchia.mbid || x.mbid || '', durataSec: vecchia.durataSec || x.durataSec || 0 })
    else identita.push(x)
  }
  const itunes = await prendiJsonMusica(`https://itunes.apple.com/search?country=IT&media=music&entity=song&limit=5&term=${encodeURIComponent(q)}`)
  for (const x of itunes.dati?.results || []) aggiungi({ titolo: x.trackName, artista: x.artistName, durataSec: Math.round((x.trackTimeMillis || 0) / 1000), link: x.trackViewUrl || '', appleId: String(x.trackId || x.trackViewUrl?.match(/[?&]i=(\d+)/)?.[1] || ''), fonte: 'iTunes' })
  strade.push(`iTunes ${itunes.ok ? `${identita.length} identità` : `HTTP ${itunes.status || 'rete'}`}`)
  const deezer = await prendiJsonMusica(`https://api.deezer.com/search/track?limit=5&q=${encodeURIComponent(q)}`)
  const primaDeezer = identita.length
  for (const x of deezer.dati?.data || []) aggiungi({ titolo: x.title, artista: x.artist?.name, durataSec: Number(x.duration || 0), link: x.link || '', deezerId: String(x.id || x.link?.match(/track\/(\d+)/)?.[1] || ''), isrc: x.isrc || '', fonte: 'Deezer' })
  strade.push(`Deezer ${deezer.ok ? `${identita.length - primaDeezer} identità` : `HTTP ${deezer.status || 'rete'}`}`)
  for (const id of identita.filter(x => !x.isrc).slice(0, 2)) {
    const artistaPrincipale = String(id.artista || '').split(/\s*(?:&|,| feat\.? | featuring | with )\s*/i)[0].trim() || id.artista
    const esatto = await prendiJsonMusica(`https://api.deezer.com/search/track?limit=5&q=${encodeURIComponent(`artist:"${artistaPrincipale}" track:"${id.titolo}"`)}`)
    for (const x of esatto.dati?.data || []) aggiungi({ titolo: x.title, artista: x.artist?.name, durataSec: Number(x.duration || 0), link: x.link || '', deezerId: String(x.id || x.link?.match(/track\/(\d+)/)?.[1] || ''), isrc: x.isrc || '', fonte: 'Deezer' }, `${id.artista} ${id.titolo}`)
    strade.push(`Deezer identità ${esatto.ok ? (identita.some(x => x.isrc) ? 'ISRC trovato' : 'nessun ISRC') : `HTTP ${esatto.status || 'rete'}`}`)
  }
  const mbQuery = identita[0] ? `recording:"${identita[0].titolo}" AND artist:"${String(identita[0].artista || '').split(/\s*(?:&|,| feat\.? | featuring | with )\s*/i)[0].trim()}"` : q
  const mb = identita.some(x => x.isrc) ? { ok: true, status: 200, dati: { recordings: [] }, saltato: true } : await prendiMusicBrainz(`https://musicbrainz.org/ws/2/recording/?fmt=json&limit=5&query=${encodeURIComponent(mbQuery)}`)
  const primaMb = identita.length
  for (const x of mb.dati?.recordings || []) aggiungi({ titolo: x.title, artista: (x['artist-credit'] || []).map(a => a.name || a.artist?.name).filter(Boolean).join(', '), durataSec: Math.round((x.length || 0) / 1000), link: '', mbid: x.id || '', fonte: 'MusicBrainz' })
  if (!mb.saltato) strade.push(`MusicBrainz ${mb.ok ? `${identita.length - primaMb} identità` : `HTTP ${mb.status || 'rete'}`}`)
  return identita.slice(0, 4)
}

async function candidatiSonglink(identita, strade) {
  const chiave = String(process.env.ODESLI_API_KEY || '').trim()
  if (!chiave) { strade.push('song.link senza chiave non disponibile'); return [] }
  const candidati = []
  for (const x of identita.filter(y => y.link).slice(0, 2)) {
    const r = await prendiJsonMusica(`https://api.song.link/v1-alpha.1/links?userCountry=IT&url=${encodeURIComponent(x.link)}&key=${encodeURIComponent(chiave)}`)
    const link = r.dati?.linksByPlatform?.spotify?.url
    if (link) aggiungiCandidatoSpotify(candidati, link, { titolo: x.titolo, artista: x.artista, durataAttesa: x.durataSec, contesto: `${x.artista} ${x.titolo}`, fonte: 'song.link' })
    strade.push(`song.link ${link ? 'link Spotify' : r.ok ? 'nessun link' : `HTTP ${r.status || 'rete'}`}`)
  }
  return candidati
}

async function candidatiMusicBrainzSpotify(identita, strade) {
  const candidati = []
  const daRecording = (rec, id) => {
    const artista = (rec['artist-credit'] || []).map(a => a.name || a.artist?.name).filter(Boolean).join(', ') || id.artista
    for (const rel of rec.relations || []) {
      const link = rel.url?.resource || ''
      if (/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\//i.test(link)) aggiungiCandidatoSpotify(candidati, link, { titolo: rec.title || id.titolo, artista, durataAttesa: Math.round((rec.length || 0) / 1000) || id.durataSec, contesto: `${artista} ${rec.title || id.titolo}`, fonte: 'MusicBrainz ISRC' })
    }
  }
  for (const id of identita.slice(0, 3)) {
    if (id.isrc) {
      const r = await prendiMusicBrainz(`https://musicbrainz.org/ws/2/isrc/${encodeURIComponent(id.isrc)}?fmt=json&inc=artist-credits+url-rels`)
      for (const rec of r.dati?.recordings || []) daRecording(rec, id)
      strade.push(`MusicBrainz ISRC ${candidati.length ? 'link Spotify' : r.ok ? 'nessun link Spotify' : `HTTP ${r.status || 'rete'}`}`)
      if (candidati.length) break
    }
    if (id.mbid) {
      const r = await prendiMusicBrainz(`https://musicbrainz.org/ws/2/recording/${encodeURIComponent(id.mbid)}?fmt=json&inc=artist-credits+url-rels`)
      if (r.dati) daRecording(r.dati, id)
      strade.push(`MusicBrainz relazioni ${candidati.length ? 'link Spotify' : r.ok ? 'nessun link Spotify' : `HTTP ${r.status || 'rete'}`}`)
      if (candidati.length) break
    }
  }
  return candidati
}

async function candidatiConversioniPubbliche(identita, strade) {
  const candidati = []
  const aggiungi = (link, id, fonte) => aggiungiCandidatoSpotify(candidati, link, { titolo: id.titolo, artista: id.artista, durataAttesa: id.durataSec, contesto: `${id.artista} ${id.titolo} ${id.isrc || ''}`, fonte })
  for (const id of identita.slice(0, 3)) {
    const pagine = [
      id.deezerId ? [`song.link Deezer`, `https://song.link/d/${encodeURIComponent(id.deezerId)}`] : id.appleId ? [`song.link Apple`, `https://song.link/i/${encodeURIComponent(id.appleId)}`] : null
    ].filter(Boolean)
    for (const [nome, url] of pagine) {
      const r = await prendiTestoMusica(url)
      const links = r.ok ? linkSpotifyDaTesto(r.testo) : []
      for (const link of links) aggiungi(link, id, nome)
      strade.push(`${nome} ${links.length ? `${links.length} link Spotify` : r.ok ? 'nessun link Spotify' : `HTTP ${r.status || 'rete'}`}`)
      if (candidati.length) break
    }
    if (candidati.length) break
    if (id.isrc) {
      const sparql = `SELECT ?spotify WHERE { ?item wdt:P1243 "${String(id.isrc).toUpperCase().replace(/[^A-Z0-9]/g, '')}"; wdt:P2207 ?spotify. } LIMIT 5`
      const wiki = await prendiJsonMusica(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`, { headers: { accept: 'application/sparql-results+json' } })
      let trovati = 0
      for (const row of wiki.dati?.results?.bindings || []) {
        const sid = String(row.spotify?.value || '').match(/[a-zA-Z0-9]{10,}/)?.[0]
        if (sid) { aggiungi(`https://open.spotify.com/track/${sid}`, id, 'Wikidata ISRC'); trovati++ }
      }
      strade.push(`Wikidata ISRC ${trovati ? `${trovati} link Spotify` : wiki.ok ? 'nessun link Spotify' : `HTTP ${wiki.status || 'rete'}`}`)
      if (candidati.length) break
    }
    const artistaPrincipale = String(id.artista || '').split(/\s*(?:&|,| feat\.? | featuring | with )\s*/i)[0].trim()
    if (artistaPrincipale && id.titolo) {
      const audioDb = await prendiJsonMusica(`https://www.theaudiodb.com/api/v1/json/2/searchtrack.php?s=${encodeURIComponent(artistaPrincipale)}&t=${encodeURIComponent(id.titolo)}`)
      let trovati = 0
      for (const x of audioDb.dati?.track || []) {
        const candidato = { titolo: x.strTrack, artista: x.strArtist, durataSec: Math.round(Number(x.intDuration || 0) / 1000) }
        if (!punteggioBranoSpotify(`${id.artista} ${id.titolo}`, candidato).ok) continue
        if (x.strMusicBrainzID && !id.mbid) id.mbid = x.strMusicBrainzID
        for (const link of linkSpotifyDaTesto(JSON.stringify(x))) { aggiungi(link, id, 'TheAudioDB'); trovati++ }
      }
      strade.push(`TheAudioDB ${trovati ? `${trovati} link Spotify` : audioDb.ok ? 'nessun link Spotify' : `HTTP ${audioDb.status || 'rete'}`}`)
      if (candidati.length) break
    }
  }
  return candidati
}

async function candidatiArtistaKworb(identita, strade) {
  const candidati = []
  const artisti = [...new Set(identita.flatMap(x => [String(x.artista || '').split(/\s*(?:&|,| feat\.? | featuring | with )\s*/i)[0].trim(), x.artista].filter(Boolean)))].slice(0, 3)
  for (const artista of artisti) {
    const chiaveCache = normalizzaQuerySpotify(artista)
    let spotifyArtistId = dbSpotifyBot?.leggi?.('spotifyartist', chiaveCache)?.id || ''
    if (!spotifyArtistId) {
      const nome = artista.replace(/["\\]/g, ' ').trim()
      const sparql = `SELECT ?spotify WHERE { ?item rdfs:label "${nome}"@en; wdt:P1902 ?spotify. } LIMIT 3`
      const wiki = await prendiJsonMusica(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`, { headers: { accept: 'application/sparql-results+json' } })
      spotifyArtistId = String(wiki.dati?.results?.bindings?.[0]?.spotify?.value || '').match(/[a-zA-Z0-9]{10,}/)?.[0] || ''
      strade.push(`Wikidata artista ${spotifyArtistId ? 'ID Spotify trovato' : wiki.ok ? 'nessun ID Spotify' : `HTTP ${wiki.status || 'rete'}`}`)
    }
    if (!spotifyArtistId) {
      const cerca = await prendiMusicBrainz(`https://musicbrainz.org/ws/2/artist/?fmt=json&limit=3&query=${encodeURIComponent(`artist:"${artista}"`)}`)
      const mbid = cerca.dati?.artists?.find(x => normalizzaQuerySpotify(x.name) === normalizzaQuerySpotify(artista))?.id || cerca.dati?.artists?.[0]?.id
      if (mbid) {
        const rel = await prendiMusicBrainz(`https://musicbrainz.org/ws/2/artist/${encodeURIComponent(mbid)}?fmt=json&inc=url-rels`)
        for (const x of rel.dati?.relations || []) {
          const m = String(x.url?.resource || '').match(/open\.spotify\.com\/artist\/([a-zA-Z0-9]+)/)
          if (m) { spotifyArtistId = m[1]; break }
        }
        strade.push(`MusicBrainz artista ${spotifyArtistId ? 'ID Spotify trovato' : rel.ok ? 'nessun ID Spotify' : `HTTP ${rel.status || 'rete'}`}`)
      } else strade.push(`MusicBrainz artista ${cerca.ok ? 'non trovato' : `HTTP ${cerca.status || 'rete'}`}`)
    }
    if (!spotifyArtistId) continue
    if (dbSpotifyBot?.doc) { Object.assign(dbSpotifyBot.doc('spotifyartist', chiaveCache, {}), { id: spotifyArtistId, t: Date.now() }); dbSpotifyBot.tocca?.('spotifyartist', chiaveCache) }
    const kworb = await prendiTestoMusica(`https://kworb.net/spotify/artist/${encodeURIComponent(spotifyArtistId)}_songs.html`)
    let trovati = 0
    if (kworb.ok) for (const [, link, titoloHtml] of kworb.testo.matchAll(/<a[^>]+href=["'](https?:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const titolo = decodificaXml(titoloHtml).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      const id = identita.find(x => punteggioBranoSpotify(`${x.artista} ${x.titolo}`, { titolo, artista: x.artista, contesto: `${artista} ${titolo}` }).ok)
      if (!id) continue
      aggiungiCandidatoSpotify(candidati, link, { titolo, artista: id.artista, durataAttesa: id.durataSec, contesto: `${artista} ${titolo}`, fonte: 'Kworb artista' })
      trovati++
    }
    strade.push(`Kworb artista ${trovati ? `${trovati} link Spotify` : kworb.ok ? 'brano non in lista' : `HTTP ${kworb.status || 'rete'}`}`)
    if (candidati.length) break
  }
  return candidati
}

async function candidatiMotoriSpotify(ricerche, strade) {
  const candidati = []
  const motori = [
    ['Mojeek', q => `https://www.mojeek.com/search?q=${encodeURIComponent(q)}`],
    ['Brave', q => `https://search.brave.com/search?q=${encodeURIComponent(q)}&source=web&country=IT`],
    ['Ecosia', q => `https://www.ecosia.org/search?q=${encodeURIComponent(q)}`],
    ['Yahoo', q => `https://search.yahoo.com/search?p=${encodeURIComponent(q)}`],
    ['Startpage', q => `https://www.startpage.com/sp/search?query=${encodeURIComponent(q)}`],
    ['Marginalia', q => `https://api.marginalia.nu/public/search/${encodeURIComponent(q)}?count=10`]
  ]
  const esiti = await Promise.all(motori.map(async ([nome, url]) => {
    const trovati = []
    let stato = 0
    for (const ricerca of ricerche.slice(0, 1)) {
      const r = await prendiTestoMusica(url(ricerca))
      stato = r.status
      if (!r.ok) continue
      const contesto = decodificaXml(r.testo).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 5000)
      for (const link of linkSpotifyDaTesto(r.testo)) trovati.push({ link, contesto, fonte: nome })
      if (trovati.length) break
    }
    return { nome, trovati, stato }
  }))
  for (const { nome, trovati, stato } of esiti) {
    for (const x of trovati) aggiungiCandidatoSpotify(candidati, x.link, x)
    strade.push(`${nome} ${trovati.length ? `${trovati.length} link` : stato && stato !== 200 ? `HTTP ${stato}` : '0 link'}`)
  }
  return candidati
}

async function candidatiSpotifyRicercaPubblica(q, identita, strade) {
  const ricerche = [...new Set([q, ...identita.map(x => `${x.artista} ${x.titolo}`)])].slice(0, 2)
  const candidati = []
  let stato = 0
  for (const ricerca of ricerche) {
    const r = await prendiTestoMusica(`https://open.spotify.com/search/${encodeURIComponent(ricerca)}/tracks`)
    stato = r.status
    if (!r.ok) continue
    const contesto = decodificaXml(r.testo).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 5000)
    for (const link of linkSpotifyDaTesto(r.testo).slice(0, 8)) aggiungiCandidatoSpotify(candidati, link, { contesto, fonte: 'Spotify ricerca pubblica' })
    if (candidati.length) break
  }
  strade.push(`Spotify ricerca pubblica ${candidati.length ? `${candidati.length} candidati` : stato && stato !== 200 ? `HTTP ${stato}` : '0 candidati'}`)
  return candidati
}

async function candidatiBingHtmlSpotify(ricerca, strade) {
  const r = await prendiTestoMusica(`https://www.bing.com/search?setlang=it&cc=IT&q=${encodeURIComponent(ricerca)}`)
  const candidati = []
  if (r.ok) {
    const decodificato = decodificaXml(r.testo)
    const contesto = decodificato.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 4000)
    for (const link of linkSpotifyDaTesto(decodificato)) aggiungiCandidatoSpotify(candidati, link, { contesto, fonte: 'Bing HTML' })
  }
  strade.push(`Bing HTML ${candidati.length ? `${candidati.length} link` : r.ok ? '0 link' : `HTTP ${r.status || 'rete'}`}`)
  return candidati
}

async function verificaCandidatiSpotify(q, candidati, strade) {
  const ordinati = [...candidati]
    .map(x => ({ ...x, punti: punteggioBranoSpotify(q, x).punti }))
    .sort((a, b) => b.punti - a.punti)
    .slice(0, 8)
  let verificati = 0
  for (const candidato of ordinati) {
    const info = await leggiSpotifyPubblico(candidato.link)
    if (!info || info.errore) continue
    verificati++
    const artista = info.artista || candidato.artista || ''
    const durataSec = info.durataSec || candidato.durataAttesa || candidato.durataSec || 0
    const punteggio = punteggioBranoSpotify(q, { titolo: info.titolo, artista, contesto: `${candidato.contesto || ''} ${candidato.artista || ''} ${candidato.titolo || ''}`, durataAttesa: candidato.durataAttesa, durataSec })
    if (punteggio.ok) {
      strade.push(`verifica Spotify ${info.lettura} riuscita`)
      return { ...info, artista, copertina: info.copertina || candidato.copertina || '', durata: durataSec ? formattaDurata(durataSec) : info.durata, durataSec, lettura: 'pubblica', searchQuery: `${artista} ${info.titolo}`.trim() || q }
    }
  }
  if (!strade.some(x => x.startsWith('verifica Spotify oEmbed/embed'))) strade.push(`verifica Spotify oEmbed/embed ${verificati ? `${verificati} candidati scartati` : 'nessun candidato verificato'}`)
  return null
}

async function cercaSpotifyPubblico(query) {
  const q = normalizzaQuerySpotify(query)
  if (!q) return null
  const persistente = leggiCacheSpotify(q)
  if (persistente) return persistente
  const inCache = cacheSpotifyPubblico.get(q)
  if (inCache && Date.now() < inCache.scade) return inCache.info
  const strade = []
  let candidati = [], info = null
  const prova = async nuovi => {
    candidati = [...candidati, ...nuovi]
    if (!info && nuovi.length) info = await verificaCandidatiSpotify(q, candidati, strade)
    return info
  }
  const identita = await identitaMusicaPubblica(q, strade)
  const daCacheIdentita = leggiCacheSpotify(q, identita)
  if (daCacheIdentita) return daCacheIdentita
  if (!info) await prova(await candidatiConversioniPubbliche(identita, strade))
  if (!info) await prova(await candidatiArtistaKworb(identita, strade))
  if (!info) await prova(await candidatiSonglink(identita, strade))
  if (!info) await prova(await candidatiMusicBrainzSpotify(identita, strade))
  const ricercheIdentita = identita.flatMap(x => [
    `${x.artista} ${x.titolo} Spotify`,
    `site:open.spotify.com/track/ "${x.titolo}" "${x.artista}"`,
    x.isrc ? `"${x.isrc}" spotify track` : '',
    x.appleId ? `"${x.appleId}" spotify track` : '',
    x.deezerId ? `"${x.deezerId}" spotify track` : ''
  ]).filter(Boolean).slice(0, 5)
  const ricerche = ricercheIdentita.length ? ricercheIdentita : [
    `site:open.spotify.com/track/ "${q}"`,
    `site:open.spotify.com/track ${q} spotify`,
    `"${q}" "open.spotify.com/track"`
  ]
  const conIdentita = lista => lista.map(x => {
    const id = identita.find(y => punteggioBranoSpotify(`${y.artista} ${y.titolo}`, { titolo: y.titolo, artista: y.artista, contesto: x.contesto }).ok) || identita[0]
    return id ? { ...x, titolo: x.titolo || id.titolo, artista: x.artista || id.artista, durataAttesa: x.durataAttesa || id.durataSec } : x
  })
  if (!info) await prova(conIdentita(await candidatiMotoriSpotify(ricerche, strade)))
  if (!info) await prova(conIdentita(await candidatiSpotifyRicercaPubblica(q, identita, strade)))
  if (!info) await prova(conIdentita(await candidatiBingSpotify(ricerche.slice(0, 1), strade)))
  if (!info) await prova(conIdentita(await candidatiDuckSpotify(ricerche.slice(0, 1), strade)))
  if (!info) await prova(conIdentita(await candidatiBingHtmlSpotify(ricerche[0], strade)))
  if (cacheSpotifyPubblico.size > 100) cacheSpotifyPubblico.clear()
  cacheSpotifyPubblico.set(q, { info, scade: Date.now() + (info ? 6 * 3600000 : 10 * 60000) })
  if (info) { salvaCacheSpotify(q, info, identita); ultimoErroreSpotify = null }
  else if (ultimoErroreSpotify) ultimoErroreSpotify = { ...ultimoErroreSpotify, strade: stradeCompatte(strade) }
  return info
}

async function cercaSuSpotify(query, { pubblicoForte = false } = {}) {
  ultimoErroreSpotify = null
  const info = await cercaSpotifyApi(query)
  if (info) { salvaCacheSpotify(normalizzaQuerySpotify(query), info); return info }
  const erroreApi = ultimoErroreSpotify
  const authBloccata = (erroreApi?.fase === 'search' || erroreApi?.fase === 'token') && [401, 403, 429].includes(erroreApi.status)
  if (authBloccata || (pubblicoForte && erroreApi?.codice === 'chiavi-mancanti')) {
    const pubblico = await cercaSpotifyPubblico(query)
    if (pubblico) return pubblico
    ultimoErroreSpotify = { ...erroreApi, strade: ultimoErroreSpotify?.strade || [] }
  }
  return null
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
  dbSpotifyBot = bot.db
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

  const inviaSchedaMusica = async (m, testo, copertina = '') => {
    try {
      const u = new URL(copertina)
      if (u.protocol !== 'https:' || !/(^|\.)scdn\.co$|(^|\.)spotifycdn\.com$|(^|\.)mzstatic\.com$|(^|\.)ytimg\.com$/.test(u.hostname)) throw new Error('copertina non valida')
      const r = await fetch(u, { signal: AbortSignal.timeout(6000) })
      const tipo = r.headers.get('content-type') || ''
      const buf = r.ok && tipo.startsWith('image/') ? Buffer.from(await r.arrayBuffer()) : null
      if (buf?.length > 1000 && buf.length < 3 * 1024 * 1024) return m.rispondi({ image: buf, caption: testo, riserva: testo, svelta: 15000 })
    } catch {}
    return m.rispondi(testo)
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
    const stradeSpotify = () => {
      const e = ultimoErroreSpotify || {}
      return Array.isArray(e.strade) && e.strade.length ? `🧭 *Strade provate:* API Spotify${e.status ? ` HTTP ${e.status}` : ''}; ${taglia(e.strade.join('; '), 420)}.` : ''
    }
    const aiutoSpotify = () => {
      const e = ultimoErroreSpotify || {}
      if (!((e.fase === 'token' || e.fase === 'search') && [401, 403, 429].includes(e.status)) && e.codice !== 'chiavi-mancanti') return ''
      return m.owner
        ? '🛠️ *Prossima azione proprietario:* controlla app in Spotify Developer Dashboard, account Premium del proprietario app, quota/modalità sviluppo e chiavi Spotify nel pannello Musica.'
        : '🛠️ Il proprietario deve controllare app Spotify Developer, Premium/quota e chiavi Spotify nel pannello.'
    }
    const nonLettoSpotify = ricerca => schedaSpotifyNonLetto({ motivo: motivoSpotify(), ricerca, strade: stradeSpotify(), aiuto: aiutoSpotify(), prefisso: bot.cfg.prefisso })
    const testo = taglia(m.resto?.trim() || '', 180)
    if (!testo) stop(comandoSpotify ? `🟢 ◈ 𝗦𝗣𝗢𝗧𝗜𝗙𝗬 • 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 ◈\n\n🎵 Scrivi artista e titolo, oppure incolla un link Spotify.\n\n*${bot.cfg.prefisso}spotify The Weeknd Moth To A Flame*\n*${bot.cfg.prefisso}spotify https://open.spotify.com/track/...*\n\n✅ Ti dico subito se Spotify lo legge o no.` : `◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈\n\n🎵 Scrivi artista e titolo, oppure incolla un link Spotify.\n\n*${bot.cfg.prefisso}play The Weeknd Moth To A Flame*\n*${bot.cfg.prefisso}play https://open.spotify.com/track/...*\n\n🎧 Cerco l’audio intero, niente anteprime.`)

    const matchSpotify = testo.match(SPOTIFY_URL_RE)
    let spotifyInfo = null
    let query = taglia(testo, 120)

    if (matchSpotify) {
      const linkIniziale = matchSpotify[0]
      spotifyInfo = await risolviSpotify(linkIniziale)
      if (!spotifyInfo) {
        if (richiediSpotify) stop(nonLettoSpotify(linkIniziale))
        return m.rispondi([
          '◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈',
          '⚠️ *Link Spotify non letto bene*',
          '',
          `🟢 *Spotify*\n${linkIniziale}`,
          lineaMusica,
          '🎧 Prova con artista e titolo: cerco l’audio intero ovunque.'
        ].join('\n'))
      }
      // Dal link spesso arriva solo il titolo: Spotify cerca anche artista e durata.
      const arricchito = await cercaSuSpotify(spotifyInfo.titolo)
      if (arricchito && somiglianza(spotifyInfo.titolo, arricchito.searchQuery)) {
        spotifyInfo = { ...arricchito, spotifyUrl: spotifyInfo.spotifyUrl, copertina: arricchito.copertina || spotifyInfo.copertina || '' }
      }
      query = taglia(spotifyInfo.searchQuery || spotifyInfo.titolo, 120)
      await inviaSchedaMusica(m, comandoSpotify ? schedaSpotifyLetto(spotifyInfo) : schedaPlay(spotifyInfo, query), spotifyInfo.copertina)
    } else {
      const trovato = await cercaSuSpotify(testo, { pubblicoForte: richiediSpotify })
      // Per .play Spotify arricchisce, ma non deve sostituire il brano con un altro.
      if (trovato && (richiediSpotify || somiglianza(testo, trovato.searchQuery))) spotifyInfo = trovato
      if (!spotifyInfo && richiediSpotify) {
        stop(nonLettoSpotify(testo))
      }
      if (spotifyInfo) query = taglia(spotifyInfo.searchQuery || spotifyInfo.titolo, 120)
    }

    const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
    if (!matchSpotify) {
      await inviaSchedaMusica(m, comandoSpotify ? schedaSpotifyLetto(spotifyInfo) : schedaPlay(spotifyInfo, query), spotifyInfo?.copertina)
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
        anteprimeScartate ? '⚠️ *Audio intero non trovato* fuori da Spotify: ho scartato le anteprime troppo corte.' : '⚠️ *Audio intero non arrivato* fuori da Spotify adesso.',
        `▶️ *Cerca su YouTube*\n${fallbackUrl}`
      ].join('\n'))
    }
    /* niente audio e niente Spotify: scheda con copertina e link, come prima */
    try { if (scheda) return await scheda(m) } catch (e) { bot.log('musica', 'scheda: ' + (e?.message || e)) }
    await m.rispondi(['◈ 𝗕𝗢𝗧 𝗗𝗜 𝗖𝗘𝗦𝗖𝗢 • 𝗣𝗟𝗔𝗬𝗘𝗥 ◈','⚠️ *Audio intero non trovato*','',`🎵 *${taglia(query, 75)}*`,anteprimeScartate ? '▸ Ho scartato le anteprime troppo corte.' : '▸ Nessuna fonte ha dato la canzone completa adesso.',lineaMusica,`▶️ *Cerca su YouTube*\n${fallbackUrl}`].join('\n'))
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
