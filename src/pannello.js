// Pannello di controllo: si apre solo da questo computer (127.0.0.1), non da internet.
import { cambiaProprietari } from './config.js'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import * as win from './windows.js'
import { INTERRUTTORI } from './core.js'
const TIPI = { html: 'text/html; charset=utf-8', jpg: 'image/jpeg' }
export function pannello(bot, wa, radice) {
  const pagina = () => readFileSync(new URL('./pannello.html', import.meta.url))
  const ok = (r, x, c = 200) => { r.writeHead(c, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(x)) }
  const leggi = q => new Promise((s, n) => { let b = ''; q.on('data', d => { b += d; if (b.length > 20000) { q.destroy(); n(Error('troppo grande')) } }); q.on('end', () => { try { s(JSON.parse(b || '{}')) } catch { n(Error('dati non validi')) } }); q.on('error', n) })
  const c = () => bot.cfg
  const EST = ['.mp3', '.m4a', '.ogg', '.opus'], cartella = () => { const d = join(radice, 'musica'); mkdirSync(d, { recursive: true }); return d }
  const nomeFile = n => { const e = extname(String(n)).toLowerCase(), b = String(n).slice(0, -e.length || undefined).replace(/[^\p{L}\p{N} ._()'-]/gu, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 120); if (!EST.includes(e) || !b) throw Error('Servono file mp3, m4a o ogg'); return b + e }
  const audio = b => b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || b.toString('latin1', 4, 8) === 'ftyp' || b.toString('latin1', 0, 4) === 'OggS'
  const ricevi = q => new Promise((s, n) => { const p = []; let t = 0, ko = false; q.on('data', d => { t += d.length; if (t > 30e6) { ko = true; p.length = 0 } else if (!ko) p.push(d) }); q.on('end', () => ko ? n(Error('Massimo 30 MB per canzone')) : s(Buffer.concat(p))); q.on('error', n) })
  const api = {
    'GET stato': () => ({ ...bot.stato, windows: win.possibile, insieme: win.acceso(), iaViva: !!bot.ai?.attiva, nome: c().nome, comandi: bot.comandi.size, acceso: Date.now() - bot.avvio, conta: bot.conta, registro: bot.registro.slice(0, 40), cfg: { nome: c().nome, prefisso: c().prefisso, creatore: c().creatore, proprietari: c().proprietari, citta: c().citta, rifiutaChiamate: c().rifiutaChiamate, autoAggiorna: c().autoAggiorna, iaPrivato: c().iaPrivato, youtube: !!c().youtube, spotify: { clientId: !!c().spotify?.clientId, clientSecret: !!c().spotify?.clientSecret }, telegram: c().telegram.chat ? 2 : c().telegram.token ? 1 : 0, telelink: c().telegram.token && !c().telegram.chat && bot.telegram ? bot.telegram.link() : '', ia: Object.fromEntries(Object.entries(c().ia).map(([k, v]) => [k, !!v])) } }),
    'GET uso': () => bot.uso.riassunto(14),
    'GET gruppi': () => ({ interruttori: Object.fromEntries(Object.entries(INTERRUTTORI).map(([k, v]) => [k, v[0]])), gruppi: [...bot.gruppi.values()].map(g => { const s = bot.chat(g.id); return { id: g.id, nome: g.subject, membri: g.participants?.length || 0, admin: bot.ioAdmin(g.id), voce: bot.voce?.(g.id) || '', on: s.on, spento: s.spento, punizione: s.punizione, maxwarn: s.maxwarn } }).sort((a, b) => b.membri - a.membri) }),
    'POST gruppo': ({ id, chiave, valore }) => {
      if (!bot.gruppi.has(id)) throw Error('gruppo sconosciuto'); const s = bot.chat(id)
      if (Object.hasOwn(INTERRUTTORI, chiave)) { s.on[chiave] = !!valore; bot.db.tocca('chat', id); if (chiave === 'animatore') { if (valore) bot.db.doc('anima', id).muto = 0 } } else if (chiave === 'spento') s.spento = !!valore; else if (chiave === 'punizione' && ['elimina', 'warn', 'kick'].includes(valore)) s.punizione = valore; else throw Error('impostazione sconosciuta'); return { ok: 1 }
    },
    'POST config': x => {
      const t = (k, n) => { if (typeof x[k] === 'string' && x[k].trim()) c()[k] = x[k].trim().slice(0, n) }
      t('nome', 25); t('creatore', 30); t('citta', 40)
      if (typeof x.prefisso === 'string' && /^[.!/#$+\-*?&]$/.test(x.prefisso)) c().prefisso = x.prefisso
      for (const k of ['rifiutaChiamate', 'iaPrivato', 'autoAggiorna']) if (typeof x[k] === 'boolean') c()[k] = x[k]
      if (Array.isArray(x.proprietari)) { const p = x.proprietari.map(n => String(n).replace(/\D/g, '').replace(/^00/, '')).map(n => /^3\d{8,9}$/.test(n) ? '39' + n : n).filter(n => n.length >= 9 && n.length <= 15); if (!p.length) throw Error('Serve almeno un numero proprietario valido'); cambiaProprietari(c(), p) }
      if (x.ia) for (const k of ['groq', 'gemini', 'openrouter', 'siliconflow', 'novita', 'clod', 'vaaya', 'gonka', 'dlnew']) if (typeof x.ia[k] === 'string') { c().ia[k] = x.ia[k].trim().slice(0, 300); if (bot.ai) { bot.ai.riparti(k) } }
      if (typeof x.youtube === 'string' && x.youtube.trim()) c().youtube = x.youtube.trim().slice(0, 200)
      if (x.spotify) { c().spotify ??= { clientId: '', clientSecret: '' }; if (typeof x.spotify.clientId === 'string' && x.spotify.clientId.trim()) c().spotify.clientId = x.spotify.clientId.trim().slice(0, 200); if (typeof x.spotify.clientSecret === 'string' && x.spotify.clientSecret.trim()) c().spotify.clientSecret = x.spotify.clientSecret.trim().slice(0, 200) }
      bot.salvaCfg(); return { ok: 1 }
    },
    'POST provaia': async ({ servizio }) => { if (!['groq', 'gemini', 'openrouter', 'siliconflow', 'novita', 'clod', 'vaaya', 'gonka', 'dlnew'].includes(servizio) || !c().ia[servizio]) throw Error('Prima salva la chiave'); bot.ai.riparti(servizio); try { return { ok: 1, modello: await bot.ai.modello(servizio) } } catch (e) { throw Error(e.stato === 401 || e.stato === 403 || e.stato === 400 ? 'Chiave non valida' : 'Il servizio non risponde') } },
    'POST telegram': async ({ token }) => { if (!bot.telegram) throw Error('Non disponibile'); return { ok: 1, link: await bot.telegram.imposta(token) } },
    'POST codice': async ({ numero }) => { let n = String(numero || '').replace(/\D/g, '').replace(/^00/, ''); if (/^3\d{8,9}$/.test(n)) n = '39' + n; if (n.length < 9 || n.length > 15) throw Error('Numero non valido'); await wa.conCodice(n); return { ok: 1 } },
    'POST insieme': async ({ si }) => { if (!win.possibile) throw Error('Solo su Windows'); await win.insieme(radice, !!si); return { ok: 1 } },
    'POST icona': async () => { if (!win.possibile) throw Error('Solo su Windows'); await win.icona(radice); return { ok: 1 } },
    'POST spegni': () => { setTimeout(() => { bot.db.salva(); bot.esci(0) }, 300); return { ok: 1 } },
    'GET musica': () => ({ brani: readdirSync(cartella()).filter(f => EST.includes(extname(f).toLowerCase())).sort().map(f => ({ nome: f, mb: +(statSync(join(cartella(), f)).size / 1048576).toFixed(1) })) }),
    'POST togliebrano': ({ nome }) => { const f = nomeFile(nome); if (!readdirSync(cartella()).includes(nome)) throw Error('Non c’è'); rmSync(join(cartella(), f === nome ? f : nome)); return { ok: 1 } },
    'POST scollega': async () => { await wa.scollega(); return { ok: 1 } },
    'POST aggiorna': async () => { const v = await bot.aggiornatore.cerca(); if (!v.cambiati.length) return { ok: 1, testo: 'Hai già l’ultima versione' }; await bot.aggiornatore.installa(v); setTimeout(() => { bot.db.salva(); bot.esci(77) }, 600); return { ok: 1, testo: 'Installata la ' + v.versione + ', riparto' } },
    'POST riavvia': () => { setTimeout(() => { bot.db.salva(); bot.esci(77) }, 300); return { ok: 1 } },
  }
  const srv = createServer(async (q, r) => {
    try {
      const porta = srv.address()?.port, host = q.headers.host
      if (host !== `127.0.0.1:${porta}` && host !== `localhost:${porta}`) return ok(r, { errore: 'no' }, 403) // blocca i siti che provano a spacciarsi per il pannello
      r.setHeader('X-Frame-Options', 'DENY'); r.setHeader('X-Content-Type-Options', 'nosniff')
      const p = new URL(q.url, 'http://x').pathname
      if (q.method === 'GET' && p === '/') { r.writeHead(200, { 'Content-Type': TIPI.html, 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'" }); return r.end(pagina()) }
      if (q.method === 'GET' && p === '/robot.jpg') { r.writeHead(200, { 'Content-Type': TIPI.jpg, 'Cache-Control': 'max-age=3600' }); return r.end(readFileSync(new URL('../media/robot.jpg', import.meta.url))) }
      if (p.startsWith('/api/')) { if (q.headers['x-ossession'] !== '1') return ok(r, { errore: 'no' }, 403); if (q.method === 'POST' && p === '/api/canzone') { const n = nomeFile(decodeURIComponent(q.headers['x-nome'] || '')), b = await ricevi(q); if (b.length < 1000 || !audio(b)) throw Error('Questo file non è una canzone'); writeFileSync(join(cartella(), n), b); return ok(r, { ok: 1, nome: n }) } const f = api[q.method + ' ' + p.slice(5)]; if (!f) return ok(r, { errore: 'non esiste' }, 404); return ok(r, await f(q.method === 'POST' ? await leggi(q) : {})) }
      ok(r, { errore: 'non esiste' }, 404)
    } catch (e) { if (!r.headersSent) ok(r, { errore: e.message }, 400) }
  })
  return srv
}
