// Le foto inventate dall'IA. Il servizio gratuito ne regala una ogni 45 secondi: il bot le prepara prima, con calma, e le tiene pronte. Ognuna si usa una volta sola.
import { mkdirSync, readFileSync, writeFileSync, existsSync, unlinkSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { attendi, scegli, caso } from './util.js'
const VIA = /\b(nude|naked|sexy|sensual|lingerie|child(?:ren)?|kids?|baby|teen\w*|girls?|boys?|blood\w*|gore|corpses?|suicid\w*|hanging|weapons?|guns?|swastika|nazi|logo|brand|celebrity|disney|marvel|pokemon|nintendo|portrait of)\b/gi
/** il testo per la foto, ripulito da ciò che non deve comparire */
export const pulisciFoto = t => String(t || '').replace(VIA, ' ').replace(/[^\x20-\x7e]/g, ' ').replace(/[#?&%/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 320)
const STILI = ['cinematic film still, volumetric light', 'dramatic digital painting, rich detail', 'surreal photograph, moody light', 'retro 80s poster art, vivid colors', 'dark fantasy concept art', 'vintage postcard illustration', 'claymation scene, soft studio light', 'neon noir photograph, rain', 'golden hour wide shot, epic', 'paper cut diorama, layered depth']
/* le foto che servono spesso: ogni volta un momento, una luce e un dettaglio diversi */
const DOVE = {
  corridoio: 'long abandoned hallway, peeling walls, one open door', scale: 'old staircase going down into darkness', bosco: 'foggy forest at night, twisted trees', tunnel: 'dark empty railway tunnel, faint light far away', bambola: 'old porcelain doll on a dusty chair', candela: 'single candle in a pitch black room', giostra: 'abandoned amusement park at night', ospedale: 'abandoned hospital ward, rusty beds', chiesa: 'ruined chapel, broken windows, moonlight', quaderno: 'old open diary on a wooden desk, strange scribbles', casa: 'abandoned mansion behind an iron gate',
  mercante: 'antique playing cards on a velvet table', squalo: 'huge shark shadow under small colorful inflatable rings, sea from above', autoscontri: 'bumper cars on a stone platform over a volcano', cascata: 'colorful marbles falling through golden pegs', razzo: 'retro rocket launching from a small italian village', rapina: 'bank vault door half open, money flying', 'gran premio': 'funny mismatched race cars at a starting grid', setteemezzo: 'neapolitan style card game on an old tavern table', pallate: 'epic snowball battle in a mountain village square', tombola: 'christmas bingo night, wooden numbers and tangerines on a table'
}
const MOMENTO = ['at dawn', 'at midnight', 'during a storm', 'under a red sky', 'in thick fog', 'after heavy rain', 'lit by a single lamp', 'under a full moon', 'in deep winter snow', 'seen through a dusty window'], DETTAGLIO = ['a forgotten red umbrella', 'a clock stopped at three', 'wet footprints', 'a flickering sign', 'scattered letters', 'an old radio', 'a black cat', 'a broken mirror', 'long shadows', 'floating dust', 'an empty chair', 'a trail of light']
export const variante = k => DOVE[k] ? `${DOVE[k]}, ${scegli(MOMENTO)}, ${scegli(DETTAGLIO)}, ${scegli(STILI)}, no text` : ''
export function FotoIA(bot) {
  let ultima = 0, pausa = 0, coda = Promise.resolve(), attesa = 0; const dove = () => { if (!bot.cartella) return ''; const c = join(bot.cartella, 'dati', 'fotoia'); mkdirSync(c, { recursive: true }); return c }, D = () => bot.db.doc('sistema', 'fotoia', { pronte: {}, chieste: {} })
  const buona = async b => { if (!b || b.length < 4000 || b.length > 2e7) throw Error('immagine strana'); const s = (await import('sharp')).default; return s(b).resize(900, 900, { fit: 'cover' }).jpeg({ quality: 84 }).toBuffer() }
  const primo = async p => { const r = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(p)}?width=768&height=768&safe=true&seed=${caso(1e6)}`, { signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'OssessionBot/3 (https://github.com/ilcescodicosenz/ossessionbot)' } }); if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw Object.assign(Error(`servizio occupato (${r.status})`), { occupato: 1 }); return buona(Buffer.from(await r.arrayBuffer())) }
  /* la riserva: computer prestati da volontari. Più lenta, ma aperta a tutti */
  const secondo = async p => {
    const H = { apikey: '0000000000', 'Client-Agent': 'OssessionBot:3:github.com/ilcescodicosenz/ossessionbot', 'content-type': 'application/json' }, U = 'https://aihorde.net/api/v2/generate/', r = await fetch(U + 'async', { method: 'POST', headers: H, signal: AbortSignal.timeout(20000), body: JSON.stringify({ prompt: p, params: { width: 512, height: 512, steps: 20, n: 1 }, nsfw: false, censor_nsfw: true, r2: true }) }), { id } = await r.json(); if (!id) throw Error('riserva occupata')
    for (let i = 0; i < 25; i++) { await attendi(8000); const s = await (await fetch(U + 'check/' + id, { headers: H, signal: AbortSignal.timeout(15000) })).json(); if (s.faulted) break; if (!s.done) continue; const g = (await (await fetch(U + 'status/' + id, { headers: H, signal: AbortSignal.timeout(15000) })).json()).generations?.[0]; if (!g || g.censored) break; return buona(Buffer.from(await (await fetch(g.img, { signal: AbortSignal.timeout(30000) })).arrayBuffer())) } throw Error('la riserva non ha risposto')
  }
  const F = bot.fotoIA = {
    /** una foto nuova; null se non si riesce. Le richieste vanno in fila, una ogni 46 secondi */
    crea(prompt, { riserva = true } = {}) {
      const p = pulisciFoto(prompt); if (!p || attesa > 6) return Promise.resolve(null); attesa++
      const r = coda.then(async () => { const manca = ultima + (bot.passoFoto ?? 46000) - Date.now(); if (manca > 0) await attendi(manca); try { if (Date.now() < pausa) throw Error('servizio in pausa'); ultima = Date.now(); const b = await (bot.disegnaIA || primo)(p); F.errori = 0; return b } catch (e) { bot.log('foto', 'Foto IA: ' + e.message); if (++F.errori >= 4) { F.errori = 0; pausa = Date.now() + 18e5 } if (!riserva || bot.disegnaIA) return null; return secondo(p).catch(x => { bot.log('foto', 'Foto IA, riserva: ' + x.message); return null }) } }).finally(() => attesa--); coda = r.catch(() => { }); return r
    },
    errori: 0, occupato: () => attesa,
    salva(b, nome = randomBytes(8).toString('hex')) { const c = dove(); if (!b || !c) return null; writeFileSync(join(c, nome + '.jpg'), b); return nome },
    leggi(n) { try { return n && dove() ? readFileSync(join(dove(), n + '.jpg')) : null } catch { return null } },
    butta(n) { try { if (n && dove()) unlinkSync(join(dove(), n + '.jpg')) } catch { /* già via */ } },
    /** una foto pronta per quel gioco, mai vista prima; intanto ne prenota un'altra */
    prendi(k) { if (!DOVE[k]) return null; const x = D(); x.chieste[k] = Date.now(); const n = (x.pronte[k] ||= []).shift(); bot.db.tocca('sistema', 'fotoia'); const b = F.leggi(n); F.butta(n); return b },
    /** il lavoro di sottofondo: una foto al minuto, prima quelle dei giochi più usati */
    async lavora() {
      if (attesa || !bot.lib.reale && !bot.disegnaIA) return false; if (await bot.fotoInediti?.() || await bot.fotoStorie?.()) return true
      const x = D(), serve = Object.keys(DOVE).filter(k => (x.pronte[k]?.length || 0) < 2 && Date.now() - (x.chieste[k] || 0) < 4 * 864e5).sort((a, b) => (x.pronte[a]?.length || 0) - (x.pronte[b]?.length || 0) || x.chieste[b] - x.chieste[a])[0] || Object.keys(DOVE).find(k => !x.pronte[k]?.length); if (!serve) return false
      const b = await F.crea(variante(serve), { riserva: false }); if (b) { (x.pronte[serve] ||= []).push(F.salva(b)); bot.db.tocca('sistema', 'fotoia') } return !!b
    },
    /** toglie le foto che non servono più a nessuno */
    pulisci(vive) { const c = dove(); if (!c) return; const s = new Set([...Object.values(D().pronte).flat(), ...vive]); for (const f of readdirSync(c)) { const n = f.replace(/\.jpg$/, ''); if (!s.has(n) && existsSync(join(c, f)) && Date.now() - statSync(join(c, f)).mtimeMs > 864e5) F.butta(n) } }
  }
  bot.ogniMinuto(() => { F.lavora().catch(e => bot.log('foto', 'Foto IA: ' + e.message)) })
  return F
}
