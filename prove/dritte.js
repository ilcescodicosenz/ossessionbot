// In quali giochi il proprietario riceve qualcosa in privato? node --no-warnings prove/dritte.js [filtro]
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
const VERO = globalThis.setTimeout; globalThis.setTimeout = (f, ms = 0, ...a) => VERO(f, Math.max(1, ms / 80), ...a)
const dorme = ms => new Promise(r => VERO(r, ms)), filtro = new RegExp(process.argv[2] || '.')
const { default: sharp } = await import('sharp'), { Archivio } = await import('../src/db.js'), { Bot } = await import('../src/core.js'), { BASE } = await import('../src/config.js'), { carica } = await import('../src/carica.js')
const G = '1203630@g.us', id = n => `9900000000${n}@lid`, pn = n => `3933300000${n}@s.whatsapp.net`, io = { id: '391110000000:3@s.whatsapp.net', lid: '880000000000@lid' }, FOTO = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#c66' } }).jpeg().toBuffer()
let out = [], seq = 0; const bot = carica(new Bot({ db: new Archivio(':memory:'), cfg: { ...structuredClone(BASE), privatoAltri: true, proprietari: ['393330000010'], fondatori: ['393330000010'] }, pausa: [0, 0], log() { }, lib: { normalizeMessageContent: m => m, scarica: async () => FOTO, qr: async () => FOTO } }))
bot.cartella = mkdtempSync(tmpdir() + '/dri-'); bot.provaTrucchi = true; bot.attesaRiprova = 1; bot.attesaGara = 0; bot.animaZitti = 99; globalThis.fetch = async () => { throw Error('fetch failed') }
bot.sock = { user: io, updateBlockStatus: async () => { }, presenceSubscribe: async () => { }, sendPresenceUpdate: async () => { }, readMessages: async () => { }, groupMetadata: async () => bot.gruppi.get(G), groupParticipantsUpdate: async () => [{ status: '200' }], groupInviteCode: async () => 'A', groupSettingUpdate: async () => { }, profilePictureUrl: async () => null, sendMessage: async (c, x) => { out.push({ c, ...x }); return { key: { id: 'S' + ++seq, remoteJid: c, fromMe: true }, message: x } } }
bot.foto = async () => FOTO; bot.filma = async (n, p) => { const x = await p(); return { video: Buffer.from('v'), sec: x.taglio } }
bot.mettiGruppo({ id: G, subject: 'Prova', creation: 1.7e9, participants: [10, 11, 12, 13, 14, 15].map(n => ({ id: id(n), phoneNumber: pn(n), admin: n === 11 ? 'admin' : null })).concat({ id: io.lid, phoneNumber: '391110000000@s.whatsapp.net', admin: 'admin' }) })
Object.assign(bot.chat(G).on, { sorprese: false, animatore: false }); for (const n of [10, 11, 12, 13, 14, 15]) { const u = bot.utente(id(n)); u.nome = 'U' + n; u.soldi = 1e5; u.profilo = { nome: 'U' + n, eta: 20 + n, zona: 'Rende' }; bot.membro(G, id(n)).msg = 50; bot.membro(G, id(n)).ultimo = Date.now() }
bot.db.doc('sistema', 'trucchi', { dritte: true, posto: 0, sempre: false }).ric = 'x'; bot.db.leggi('sistema', 'trucchi').ric2 = bot.oraLocale().giorno
const di = (n, t, dm) => { bot.raffica?.clear(); bot.cd.clear(); bot.flood?.clear(); return bot.ricevi({ key: { remoteJid: dm ? id(n) : G, participant: dm ? undefined : id(n), id: 'AC' + ++seq, fromMe: false }, pushName: 'U' + n, messageTimestamp: Date.now() / 1000, message: { conversation: t } }) }
const entro = (p, ms) => Promise.race([p, dorme(ms)]), si = [], no = []
for (const c of [...bot.comandi.values()].filter(c => !c.admin && !c.owner && !/^(play|spam)/.test(c.nome) && filtro.test(c.nome) && ['giochi', 'serate', 'unici', 'soldi', 'community', 'divertimento'].includes(c.cat))) {
  bot.partite.clear(); out = []; await entro(di(12, '.' + c.nome), 5000); await dorme(4); let g = bot.partite.get(G); if (!g) { for (const a of ['100', 'prova uno due']) { await entro(di(12, `.${c.nome} ${a}`), 5000); if ((g = bot.partite.get(G))) break } } if (!g) continue
  for (const n of [10, 12, 13, 14]) await entro(di(n, 'io'), 3000); const t0 = Date.now(); while (bot.partite.get(G) && Date.now() - t0 < 5000 && !out.some(o => o.c !== G && /🤫|🎬/.test(o.text || ''))) { await dorme(15); if (Math.random() < .3) for (const n of [12, 13, 14]) await entro(di(n, String(1 + Math.floor(Math.random() * 4))), 2000) }
  const p = out.find(o => o.c !== G && /🤫|🎬/.test(o.text || '')); (p ? si : no).push(c.nome + (p ? '' : ` [${c.cat}] ${c.desc}`)); const z = bot.partite.get(G); if (z) { clearTimeout(z.timer); bot.partite.delete(G) }
}
console.log(`ARRIVA (${si.length}): ${si.join(' ')}\n\nNON ARRIVA (${no.length}):\n${no.join('\n')}`); process.exit(0)
