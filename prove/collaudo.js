// Collaudo di tutti i giochi di gruppo: tre persone entrano, giocano a caso e si va fino in fondo.
// node --no-warnings prove/collaudo.js [bene|rotto|lento] [filtro]
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
const VERO = globalThis.setTimeout, VEL = +(process.env.VEL || 60)
globalThis.setTimeout = (f, ms = 0, ...a) => { const t = VERO(f, Math.max(1, ms / VEL), ...a); return t }
const dorme = ms => new Promise(r => VERO(r, ms)), modo = process.argv[2] || 'bene', filtro = new RegExp(process.argv[3] || '.')
const { default: sharp } = await import('sharp'), { Archivio } = await import('../src/db.js'), { Bot } = await import('../src/core.js'), { BASE } = await import('../src/config.js'), { carica } = await import('../src/carica.js')
const G = '1203630@g.us', id = n => `9900000000${n}@lid`, pn = n => `3933300000${n}@s.whatsapp.net`, io = { id: '391110000000:3@s.whatsapp.net', lid: '880000000000@lid' }
const FOTO = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#c66' } }).jpeg().toBuffer(), guasti = [], esiti = []
let out = [], seq = 0
const cfg = { ...structuredClone(BASE), privatoAltri: true, proprietari: ['393330000010'], fondatori: ['393330000010'] }
const bot = carica(new Bot({ db: new Archivio(':memory:'), cfg, pausa: [0, 0], log() { }, lib: { normalizeMessageContent: m => m, scarica: async () => FOTO, qr: async () => FOTO } }))
bot.cartella = mkdtempSync(tmpdir() + '/col-'); bot.attesaSvelti = 0; bot.attesaRiprova = 1; bot.attesaGara = 0; bot.animaZitti = 99; bot.attesaLavoro = 3e6
globalThis.fetch = async () => { throw Error('fetch failed') }
const media = x => x.image || x.video || x.sticker || x.audio
bot.sock = { user: io, updateBlockStatus: async () => { }, presenceSubscribe: async () => { }, sendPresenceUpdate: async () => { }, readMessages: async () => { }, groupMetadata: async () => bot.gruppi.get(G), groupParticipantsUpdate: async (g, p) => p.map(jid => ({ status: '200', jid })), groupInviteCode: async () => 'x', groupSettingUpdate: async () => { }, profilePictureUrl: async () => { throw Error('niente foto') }, onWhatsApp: async () => [],
  sendMessage: async (c, x) => { if (modo === 'rotto' && media(x)) throw Error('Media upload failed on all hosts'); out.push({ c, ...x }); return { key: { id: 'S' + ++seq, remoteJid: c, fromMe: true }, message: x } } }
if (modo === 'bene') bot.foto = async () => FOTO; if (modo === 'lento') { bot.sock.profilePictureUrl = () => new Promise(() => { }); bot.attesaBlocco = 150000 / VEL }
if (modo === 'bene') bot.filma = async (n, prepara) => { const x = await prepara(); if (!(x.cose?.length && x.fondo && x.tot > 0)) throw Error('video vuoto'); return { video: Buffer.from('v'), sec: x.taglio } }
else bot.ffmpegPronto = async () => modo === 'lento' ? new Promise(() => { }) : (() => { throw Error('ffmpeg manca') })()
bot.mettiGruppo({ id: G, subject: 'Prova', creation: 1.7e9, participants: [10, 11, 12, 13, 14, 15].map(n => ({ id: id(n), phoneNumber: pn(n), admin: n === 11 ? 'admin' : null })).concat({ id: io.lid, phoneNumber: '391110000000@s.whatsapp.net', admin: 'admin' }) })
Object.assign(bot.chat(G).on, { sorprese: false, animatore: false }); for (const n of [10, 11, 12, 13, 14, 15]) { const u = bot.utente(id(n)); u.nome = 'U' + n; u.soldi = 1e5; u.profilo = { nome: 'U' + n, eta: 20 + n, zona: 'Rende', codice: 'C' + n } }
const guasto = bot.guasto.bind(bot); bot.guasto = (d, e, i) => { if (!e?.muto) guasti.push(`${d}: ${e?.stack?.split('\n').slice(0, 3).join(' ← ') || e}`); return guasto(d, e, i) }
const di = (n, t, dm) => { bot.raffica?.clear(); bot.stickerVisti?.clear(); bot.stickerGruppi?.clear(); bot.cd.clear(); bot.flood?.clear(); return bot.ricevi({ key: { remoteJid: dm ? id(n) : G, participant: dm ? undefined : id(n), id: 'AC' + ++seq, fromMe: false }, pushName: 'U' + n, messageTimestamp: Date.now() / 1000, message: { extendedTextMessage: { text: t, contextInfo: /@/.test(t) ? { mentionedJid: [id(13)] } : undefined } } }) }
const nomi = [...bot.comandi.values()].filter(c => !/^(proprietario|admin)/.test(c.cat || 'x') && !c.admin && !c.proprietario && !c.owner && filtro.test(c.nome) && !/^(play|spam|riavvia|aggiorna|ferma|spegni)/.test(c.nome))
const entro = (p, ms) => Promise.race([p, dorme(ms).then(() => 'TARDI')])
let fatti = 0; for (const c of nomi) {
  if (process.env.COLLAUDO && !(++fatti % 10)) process.stdout.write(`AVANTI ${fatti}/${nomi.length}\n`)
  bot.partite.clear(); out = []; guasti.length = 0; for (const n of [10, 11, 12, 13, 14]) { bot.utente(id(n)).soldi = 1e5 } const t0 = Date.now(); let aperta = false, max = 0, muti = 0
  const r = await entro(di(12, '.' + c.nome), 15000); await dorme(5); let g = bot.partite.get(G); if (!g) for (const a of ['100', '@' + id(13).split('@')[0] + ' 100', 'prova uno due tre']) { await entro(di(12, `.${c.nome} ${a}`), 15000); await dorme(3); if (g = bot.partite.get(G)) break }
  if (!g) { if (guasti.length || r === 'TARDI') esiti.push(['ROTTO', c.nome, [...new Set(guasti)].join(' | ') || 'non risponde']); continue }
  aperta = true; const pre = out.length; for (const n of [12, 13, 14]) { await entro(di(n, 'io'), 5000) }
  let ultimo = Date.now(), quanti = out.length, max2 = 0
  while (bot.partite.get(G) && Date.now() - t0 < 45000) { for (const n of [12, 13, 14]) { const k = 1 + Math.floor(Math.random() * 4), y = Math.random(); await entro(di(n, y < .6 ? String(k) : y < .75 ? scegli(['a', 'b', 'c', 'si', 'no', 'resto', 'carta', 'vedo', 'lascio']) : y < .9 ? 'ciao ragazzi' : 'A' + k), 4000); if (Math.random() < .3) entro(di(n, String(k), true), 4000) } bot.partite.controlla(); await dorme(15); if (out.length !== quanti) { quanti = out.length; ultimo = Date.now() } max2 = Math.max(max2, Date.now() - ultimo) }
  await dorme(modo === 'bene' ? 250 : 120); const g2 = bot.partite.get(G), testi = out.filter(o => o.c === G).map(o => o.text || o.caption || ''), rotto = testi.some(t => /Il gioco si è|non sono riuscito a mostrarvi/.test(t)), foto = out.filter(media).length
  esiti.push([g2 ? 'APPESO' : rotto || guasti.length ? 'ROTTO' : out.length <= pre + 0 ? 'MUTO' : 'ok', c.nome, `${out.length} messaggi, ${foto} foto, ${((Date.now() - t0) / 1000).toFixed(1)}s, silenzio ${(max2 * VEL / 1000).toFixed(0)}s · ${[...new Set(guasti)].join(' | ').slice(0, 500)} · fine: ${(testi.at(-1) || '').slice(0, 70).replace(/\n/g, ' ')}`])
  if (process.env.VOCE) console.log(esiti.at(-1).join(' · '))
}
function scegli(l) { return l[Math.floor(Math.random() * l.length)] }
for (const s of ['ROTTO', 'APPESO', 'MUTO']) for (const e of esiti) if (e[0] === s) console.log(e.join(' · '))
const ok = esiti.filter(e => e[0] === 'ok'); console.log(`${modo}: ${ok.length} giochi a posto su ${esiti.length}`); if (process.env.TUTTI) for (const e of ok) console.log(e.join(' · ')); process.exit(ok.length === esiti.length ? 0 : 1)
