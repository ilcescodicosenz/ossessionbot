import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
// Prove automatiche con un WhatsApp finto: node --no-warnings prove/prova.js
import assert from 'node:assert/strict'
import { Archivio } from '../src/db.js'
import { Bot, INTERRUTTORI } from '../src/core.js'
import { BASE } from '../src/config.js'
import { carica } from '../src/carica.js'
import * as U from '../src/util.js'
const G = '1203630@g.us', LID = n => `9900000000${n}@lid`, PN = n => `3933300000${n}@s.whatsapp.net`
const io = { id: '391110000000:3@s.whatsapp.net', lid: '880000000000@lid' }
const out = [], az = []; let seq = 0
const db = new Archivio(':memory:'), cfg = { ...structuredClone(BASE), proprietari: ['393330000010', '393330000015'], fondatori: ['393330000010'] }
const bot = carica(new Bot({ db, cfg, pausa: [0, 0], log: () => { }, lib: { normalizeMessageContent: m => m, qr: async () => Buffer.from('qr'), scarica: async () => globalThis.FOTO } }))
bot.cartella = mkdtempSync(tmpdir() + '/oss-')
bot.chat('1203630@g.us').on.sorprese = false; bot.chat('1203630@g.us').on.animatore = false; bot.animaAttesa = () => 0
bot.sock = { updateBlockStatus: async () => { }, user: io, sendMessage: async (c, x, o) => { out.push({ c, ...x, o }); return { key: { id: 'S' + ++seq }, message: x } }, groupParticipantsUpdate: async (g, p, a) => { az.push([a, ...p]); return p.map(jid => ({ status: '200', jid })) }, groupMetadata: async () => bot.gruppi.get(G), groupSettingUpdate: async (g, s) => az.push([s]), groupInviteCode: async () => 'AbCdEfGhIjKlMnOp', groupRevokeInvite: async () => 'NuovoCodice', groupRequestParticipantsList: async () => [{ jid: LID(77), phone_number: PN(77) }], groupRequestParticipantsUpdate: async (g, p, a) => az.push([a, ...p]), profilePictureUrl: async () => undefined, rejectCall: async i => az.push(['rifiuta', i]), groupUpdateSubject: async () => { }, groupUpdateDescription: async () => { }, updateProfilePicture: async () => { }, groupLeave: async () => az.push(['lascia']), groupAcceptInvite: async c => az.push(['entra', c]), updateProfileName: async () => { } }
bot.mettiGruppo({ id: G, subject: 'Prova Cosenza', creation: 1.7e9, participants: [10, 11, 12, 13, 14, 15].map(n => ({ id: LID(n), phoneNumber: PN(n), admin: n === 11 ? 'admin' : null })).concat({ id: io.lid, phoneNumber: '391110000000@s.whatsapp.net', admin: 'admin' }) })
const msg = (n, t, x = {}) => ({ key: { remoteJid: x.dm ? LID(n) : G, participant: x.dm ? undefined : LID(n), id: x.id || 'AC' + 'F'.repeat(18) + ++seq, fromMe: false }, pushName: 'U' + n, messageTimestamp: Date.now() / 1000 + (x.eta || 0), message: x.m || { extendedTextMessage: { text: t, contextInfo: { mentionedJid: x.tag, ...(x.cit ? { quotedMessage: x.cit.m || { conversation: x.cit.t }, participant: x.cit.da, stanzaId: 'Q1' } : {}) } } } })
const di = async (n, t, x) => { if (!t.startsWith('spam')) { bot.raffica.clear(); bot.cd.clear(); bot.flood.clear() } out.length = 0; az.length = 0; await bot.ricevi(msg(n, t, x)); await U.attendi(1); return out.map(o => o.text ?? o.caption ?? (o.poll ? 'SONDAGGIO' : o.delete ? 'CANCELLA' : o.react ? 'R' + o.react.text : Object.keys(o)[1])).join('\n') }
let n = 0; const T = async (nome, f) => { const t0 = Date.now(); await T1(nome, f); if (Date.now() - t0 > 3000) console.log('   lenta:', nome, Date.now() - t0) }; const T1 = async (nome, f) => { bot.flood.clear(); bot.cd.clear(); try { await f(); n++ } catch (e) { console.log('❌', nome, '\n  ', e.message.slice(0, 900)); process.exitCode = 1 } }
const ha = (s, r) => assert.match(s, r), tag = i => ['@' + LID(i).split('@')[0], { tag: [LID(i)] }]

await T('utilità', () => { assert.equal(U.calcola('(12+8)*3^2'), 180); assert.equal(U.calcola('-2^2'), -4); assert.equal(U.calcola('0,1+0,2'), .3); for (const x of ['process.exit()', '2+', '1/0', '((1)']) assert.throws(() => U.calcola(x)); assert.equal(U.leggiDurata('1h30m'), 54e5); assert.equal(U.leggiDurata('ciao'), 0); assert.equal(U.adesso('Europe/Rome', U.istante(2027, 7, 1, 19, 0)).ora, '19:00'); assert.equal(U.adesso('Europe/Rome', U.istante(2027, 1, 1, 0, 5)).ora, '00:05'); assert(Number.isNaN(U.istante(2027, 2, 30, 1, 1))) })
await T('identità unica', () => { assert.equal(bot.id(PN(12)), LID(12)); assert(bot.isOwner(LID(10))); assert(bot.isIo('391110000000@s.whatsapp.net')); assert(bot.ioAdmin(G)); db.doc('utente', PN(50)).soldi = 70; bot.collega(LID(50), PN(50)); assert.equal(db.leggi('utente', LID(50)).soldi, 70) })
await T('antilink', async () => { ha(await di(12, 'entra https://chat.whatsapp.com/AbCdEf123456789'), /CANCELLA[\s\S]*1\/3/); ha(await di(12, 'chat . whatsapp . com/AbCdEf123456789'), /CANCELLA[\s\S]*2\/3/); ha(await di(12, 'ch\u200bat.whatsapp.com/AbCdEf123456789'), /3 avvertimenti su 3/); assert.deepEqual(az, [['remove', LID(12)]]); assert.equal(await di(12, 'ci vediamo. A dopo!'), ''); assert.equal(await di(11, 'https://chat.whatsapp.com/AbCdEf123456789'), '') })
await T('link modificato', async () => { out.length = 0; await bot.emetti('modificato', { key: msg(13, '').key, message: { conversation: 'https://chat.whatsapp.com/AbCdEf123456789' } }); assert(out[0].delete) })
await T('antitrava e spam', async () => { ha(await di(13, 'a' + '\u0300'.repeat(400)), /CANCELLA/); let r = ''; for (let i = 0; i < 9; i++) r += await di(14, 'spam ' + i); ha(r, /silenziato 5 minuti/); ha(await di(14, 'ancora'), /CANCELLA/); delete bot.chat(G).muti[LID(14)] })
await T('permessi', async () => { ha(await di(12, '.kick ' + tag(13)[0], tag(13)[1]), /solo per gli admin/); ha(await di(11, '.kick ' + tag(10)[0], tag(10)[1]), /proprietario/); ha(await di(11, '.annuncio ciao'), /solo per il proprietario/); await di(11, '.kick ' + tag(13)[0], tag(13)[1]); assert.deepEqual(az, [['remove', LID(13)]]); ha(await di(12, '.fidato ' + tag(12)[0], tag(12)[1]), /proprietario/) })
await T('interruttori', async () => { ha(await di(11, '.attiva antitiktok'), /🟢/); ha(await di(12, 'https://vm.tiktok.com/xyz'), /CANCELLA/); await di(11, '.disattiva antitiktok'); assert.equal(await di(12, 'https://vm.tiktok.com/xyz'), ''); ha(await di(11, '.attiva constructor'), /Dimmi cosa/); await di(11, '.vieta cavolo'); ha(await di(13, 'che Càvolo!'), /CANCELLA/); assert.equal(await di(13, 'cavolfiore'), ''); await di(11, '.permetti cavolo') })
await T('captcha', async () => { bot.chat(G).on.captcha = true; out.length = 0; const p = { id: LID(16), phoneNumber: PN(16) }; bot.collega(p.id, p.phoneNumber); bot.gruppi.get(G).participants.push({ ...p, admin: null }); await bot.emetti('membri', { id: G, author: LID(16), participants: [p], action: 'add' }); const [, a, b] = /(\d+) \+ (\d+)/.exec(out[0].text); ha(await di(16, 'ciao'), /CANCELLA/); const r = await di(16, String(+a + +b)); ha(r, /R✅[\s\S]*Benvenuto/); bot.chat(G).attesa[LID(16)] = { r: '9', fine: 1 }; az.length = 0; await bot.battito(); assert.deepEqual(az, [['remove', LID(16)]]); bot.chat(G).on.captcha = false })
await T('prefissi', async () => { bot.chat(G).on.soloprefissi = true; az.length = 0; const p = { id: LID(88), phoneNumber: '15550001111@s.whatsapp.net' }; bot.collega(p.id, p.phoneNumber); await bot.emetti('membri', { id: G, author: p.id, participants: [p], action: 'add' }); assert.deepEqual(az, [['remove', LID(88)]]); bot.chat(G).on.soloprefissi = false })
await T('antinuke', async () => { az.length = 0; for (let i = 60; i < 65; i++) await bot.emetti('membri', { id: G, author: LID(11), participants: [{ id: LID(i) }], action: 'remove' }); assert.deepEqual(az, [['demote', LID(11)], ['announcement']]) })
await T('antielimina', async () => { bot.chat(G).on.antielimina = true; await di(12, 'segreto', { id: 'X1' }); out.length = 0; await bot.emetti('eliminato', { id: 'X1' }, LID(12)); ha(out[0].text, /segreto/); await di(12, 'altro', { id: 'X2' }); out.length = 0; await bot.emetti('eliminato', { id: 'X2' }, LID(11)); assert.equal(out.length, 0); bot.chat(G).on.antielimina = false })
await T('schede e minorenni', async () => { ha(await di(12, '.presentati Marco, 24, Rende, Musica, palestra'), /Marco[\s\S]*Codice/); ha(await di(13, '.presentati Sara, 25, Rende, musica'), /Sara/); const min = await di(14, '.presentati Leo, 16, Rende, musica'); assert(!/📍/.test(min)); const t = await di(12, '.trova rende'); ha(t, /Sara/); assert(!/Leo/.test(t)); ha(await di(12, '.presentati Bimbo, 9, Rende'), /14 anni/); ha(await di(12, '.affini'), /Sara/) })
await T('cotta segreta', async () => { const c = i => db.leggi('utente', LID(i)).profilo.codice; ha(await di(12, '.cotta ' + c(13), { dm: 1 }), /Segnato/); assert.equal(out.length, 1); ha(await di(12, '.cotta ' + c(14), { dm: 1 }), /Non è possibile/); ha(await di(14, '.cotta ' + c(13), { dm: 1 }), /maggiorenni/); await di(13, '.cotta ' + c(12), { dm: 1 }); assert.equal(out.length, 2); ha(await di(12, '.cotta ' + c(13)), /privato/) })
await T('confessioni', async () => { ha(await di(12, '.confessa sono stato io', { dm: 1 }), /Nessun gruppo/); bot.chat(G).on.confessioni = true; bot.cd.clear(); await di(12, '.confessa sono stato io', { dm: 1 }); assert(!/Marco|U12/.test(out[0].text)); ha(await di(10, '.approva 1', { dm: 1 }), /ANONIMA[\s\S]*sono stato io/) })
await T('uscite', async () => { const l = U.adesso('Europe/Rome', Date.now() + 90 * 6e4); ha(await di(12, `.uscita Aperitivo | ${l.g}/${l.m} ${l.ora} | Piazza Kennedy`), /Aperitivo/); ha(await di(13, '.vengo'), /siete in \*2\*/); out.length = 0; await bot.battito(); ha(out.map(o => o.text).join(), /è tra poco/); out.length = 0; await bot.battito(); assert.equal(out.length, 0); ha(await di(13, '.annullauscita'), /chi l’ha creata/) })
await T('soldi', async () => { const u = bot.utente(LID(12)); u.soldi = 1000; ha(await di(12, '.bonifico ' + tag(13)[0] + ' 400', tag(13)[1]), /400/); assert.equal(u.soldi, 600); for (const x of ['-50', '1e9', 'NaN', '99999999', '5.5e3x']) { const p = u.soldi; await di(12, '.slot ' + x); assert.equal(u.soldi, p, x) } ; for (const x of ['-5', '0', '999999']) { await di(12, '.preleva ' + x); assert.equal(u.banca, 0) } await di(12, '.deposita tutto'); assert.equal(u.soldi, 0); assert.equal(u.banca, 600); ha(await di(12, '.compra __proto__'), /negozio/); ha(await di(12, '.paghetta'), /Ecco/); ha(await di(12, '.paghetta'), /domani/) })
await T('il banco non regala', async () => { const u = bot.utente(LID(15)); for (const [c, lim] of [['.slot 100', 1.05], ['.dadi 100', 1.07], ['.testacroce 100 testa', 1.05], ['.roulette 100 rosso', 1.05], ['.gratta', 1.2]]) { let s = 0; const N = 2500; for (let i = 0; i < N; i++) { u.soldi = 1000; bot.cd.clear(); bot.flood.clear(); const p = bot.livello(u.xp); await bot.esegui(Object.assign(bot.prepara(msg(15, c)), {})); s += u.soldi - 1000; out.length = 0; u.ob = Object.keys({ ricco: 1, jackpot: 1 }); u.mis = { g: bot.oraLocale().giorno, f: {}, ok: ['cmd', 'gioco'] } } const costo = c === '.gratta' ? 200 : 100; assert(1 + s / N / costo < lim, `${c}: ${(1 + s / N / costo).toFixed(3)}`) } })
await T('blackjack', async () => { const u = bot.utente(LID(15)); for (let i = 0; i < 40; i++) { u.soldi = 500; bot.cd.clear(); bot.flood.clear(); await di(15, '.bj 100'); if (!out.some(o => /Vinci!|Perdi|BLACKJACK!|Pari/.test(o.text))) { bot.flood.clear(); await di(15, '.stai') } assert([400, 500, 600, 650].includes(u.soldi % 1000) || u.soldi > 600, String(u.soldi)) } })
await T('quiz', async () => { await di(12, '.quiz'); const { d, g } = await import('../src/dati.js').then(x => x.QUIZ.find(q => out[0].text.includes(q.d))); const r = out[0].text.split('\n').findIndex(l => l.endsWith(' ' + g)) - out[0].text.split('\n').findIndex(l => l.startsWith('1️⃣')) + 1; ha(await di(13, String(r)), /Giusto/); assert(!bot.partite.has(G)) })
await T('tris', async () => { await di(12, '.tris'); await di(13, '.tris'); for (const [a, b] of [[12, 1], [13, 4], [12, 2], [13, 5]]) await di(a, String(b)); ha(await di(13, '3'), /^$/); ha(await di(12, '3'), /Vince/) })
await T('forza 4', async () => { await di(12, '.forza4 ' + tag(13)[0], tag(13)[1]); for (let i = 0; i < 3; i++) { await di(12, '1'); await di(13, '2') } ha(await di(12, '1'), /Vince/) })
await T('altri giochi si aprono e si chiudono', async () => { for (const c of ['bandiera', 'matematica', 'anagramma', 'numero', 'impiccato', 'parola', 'bomba', 'mine 10']) { bot.cd.clear(); bot.flood.clear(); bot.utente(LID(12)).soldi = 500; const r = await di(12, '.' + c); assert(bot.partite.has(G), c + ': ' + r); await di(12, 'e'); await di(12, 'gatto'); await di(12, '5'); if (bot.partite.has(G)) ha(await di(12, '.fine'), /chiusa/) } })
await T('duello', async () => { bot.utente(LID(12)).soldi = bot.utente(LID(13)).soldi = 500; await di(12, '.duello ' + tag(13)[0] + ' 200', tag(13)[1]); ha(await di(13, '.combatti'), /Vince/); assert.equal(bot.utente(LID(12)).soldi + bot.utente(LID(13)).soldi >= 1000, true) })
await T('nozze', async () => { bot.utente(LID(12)).inv.anello = 1; await di(12, '.sposa ' + tag(13)[0], tag(13)[1]); ha(await di(14, '.accetto'), /Nessuna proposta/); ha(await di(13, '.accetto'), /SPOSI/); ha(await di(12, '.divorzia'), /firmato/) })
await T('note e risposte', async () => { ha(await di(12, '.nota orari 9-18'), /admin/); await di(11, '.nota orari dalle 9 alle 18'); ha(await di(11, '.nota orari'), /./); await di(10, '.nota orari dalle 9'); ha(await di(12, '.nota orari'), /dalle 9/); await di(10, '.impara buongiorno | Buongiorno a te!'); ha(await di(12, 'Buongiorno!'), /a te/); ha(await di(12, '.nota toString'), /non esiste/) })
await T('programma e notte', async () => { const l = bot.oraLocale(); await di(10, '.programma ogni 23:59 ciao'); const [id, p] = db.tutti('programma')[0]; p.ora = l.ora; p.fatto = ''; out.length = 0; await bot.battito(); ha(out.map(o => o.text).join(), /ciao/); out.length = 0; await bot.battito(); assert(!out.some(o => o.text === 'ciao')); db.elimina('programma', id); const c = bot.chat(G); c.notte = { chiudi: '00:00', apri: '23:59', dorme: false }; az.length = 0; await bot.battito(); assert.deepEqual(az, l.ora === '23:59' ? [] : [['announcement']]); delete c.notte })
await T('richieste, chiamate', async () => { ha(await di(10, '.richieste italia'), /Accettate 1/); az.length = 0; await bot.emetti('chiamata', { status: 'offer', id: 'c1', from: LID(12) }); assert.deepEqual(az, [['rifiuta', 'c1']]) })
await T('comando sbagliato, vecchio, spento', async () => { ha(await di(12, '.bandierra'), /Forse volevi/); assert.equal(await di(12, '.ping', { eta: -600 }), ''); assert.equal(await di(12, '...'), ''); await di(10, '.spegni'); assert.equal(await di(12, '.ping'), ''); await di(10, '.accendi') })
await T('IA: passa al servizio successivo', async () => { ha(await di(12, '.ia ciao'), /non è ancora collegata/); const vero = fetch; cfg.ia = { groq: 'a', gemini: 'b', openrouter: '' }; const chiamate = []; globalThis.fetch = async (u, o) => { chiamate.push(u); if (u.endsWith('/models')) return Response.json({ data: u.includes('groq') ? [{ id: 'whisper-large-v3' }, { id: 'openai/gpt-oss-120b' }] : [{ id: 'models/gemini-9-flash' }, { id: 'models/gemini-9-flash-image' }] }); if (u.includes('groq')) return new Response('', { status: 429 }); assert.equal(JSON.parse(o.body).model, 'gemini-9-flash'); return Response.json({ choices: [{ message: { content: '**Ciao** a te' } }] }) }; bot.cd.clear(); ha(await di(12, '.ia ciao'), /^\*Ciao\* a te$/); const k = chiamate.length; bot.cd.clear(); await di(12, '.ia ancora'); assert.equal(chiamate.length, k + 1); globalThis.fetch = vero; cfg.ia = { groq: '', gemini: '', openrouter: '' } })
await T('musica: play senza anteprima automatica', async () => {
  const vero = fetch, og = 'https://is1-ssl.mzstatic.com/a/100x100bb.jpg'
  globalThis.fetch = async u => String(u).includes('itunes')
    ? Response.json({ results: [{ trackName: 'Azzurro', artistName: 'Celentano', artworkUrl100: og, previewUrl: 'https://audio-ssl.itunes.apple.com/x.m4a' }] })
    : String(u).includes('deezer')
      ? Response.json({ data: [{ type: 'track', link: 'https://www.deezer.com/track/1', title: 'Azzurro', artist: { name: 'Celentano' }, duration: 220 }] })
      : String(u).includes('googleapis')
        ? Response.json({ items: [{ id: { videoId: 'abc123' }, snippet: { title: 'Azzurro &amp; altro', channelTitle: 'Celentano', thumbnails: { high: { url: 'https://i.ytimg.com/vi/abc123/hqdefault.jpg' } } } }] })
        : Response.json({ response: { docs: [] } })
  ha(await di(12, '.play azzurro'), /3:40[\s\S]*youtube\.com\/results[\s\S]*deezer[\s\S]*playlibera[\s\S]*anteprima/)
  assert(out.some(o => o.image) && !out.some(o => o.audio))
  cfg.youtube = 'k'
  ha(await di(12, '.play azzurro'), /youtu\.be\/abc123/)
  assert(!out.some(o => o.audio))
  cfg.youtube = ''
  await T1('playlibera manda audio completo con licenza', async () => {
    const audio = Buffer.from('ID3brano intero')
    globalThis.fetch = async u => String(u).includes('advancedsearch.php')
      ? Response.json({ response: { docs: [{ identifier: 'brano-libero', title: 'Azzurro', creator: 'Celentano' }] } })
      : String(u).includes('/metadata/')
        ? Response.json({ metadata: { title: 'Azzurro', creator: 'Celentano', duration: '01:00:00', licenseurl: 'https://creativecommons.org/licenses/by/4.0/' }, files: [{ name: 'azzurro.mp3', size: '1000000', format: 'MP3' }] })
        : new Response(audio, { headers: { 'content-type': 'audio/mpeg' } })
    ha(await di(12, '.playlibera Celentano Azzurro'), /Licenza: https:\/\/creativecommons\.org\/licenses\/by\/4\.0\//)
    assert(out.some(o => o.audio?.equals(audio) && o.mimetype === 'audio/mpeg'))
  })
  await T1('anteprima invia solo l’estratto richiesto', async () => {
    const audio = Buffer.from('estratto')
    globalThis.fetch = async u => String(u).includes('itunes.apple.com/search')
      ? Response.json({ results: [{ trackName: 'Azzurro', previewUrl: 'https://audio-ssl.itunes.apple.com/x.m4a' }] })
      : new Response(audio, { headers: { 'content-type': 'audio/mp4' } })
    await di(12, '.anteprima Azzurro')
    assert(out.some(o => o.audio?.equals(audio) && o.mimetype === 'audio/mp4'))
  })
  await T1('coda musicale condivisa, riproduzione e voti', async () => {
    ha(await di(12, '.richiedibrano Elisa Luce'), /Aggiunta alla coda al n\. \*1\*/)
    ha(await di(13, '.richiedibrano Elisa Luce'), /già in coda/)
    ha(await di(12, '.coda'), /PROSSIMI BRANI \(1\/20\)[\s\S]*Elisa Luce/)
    ha(await di(12, '.prossimabrano'), /solo per gli admin/)
    ha(await di(11, '.prossimabrano'), /BRANO SCELTO DAL GRUPPO[\s\S]*Elisa Luce/)
    ha(await di(13, '.branoattuale'), /BRANO SCELTO DAL GRUPPO[\s\S]*Elisa Luce/)
    ha(await di(12, '.votabrano 8'), /Vota da 1 a 5/)
    ha(await di(12, '.votabrano 5'), /\*5\.0\/5\* \(1 voto\)/)
    ha(await di(13, '.votabrano 3'), /\*4\.0\/5\* \(2 voti\)/)
    ha(await di(12, '.coda'), /Nessun altro brano in coda/)
    ha(await di(11, '.richiedibrano Måneskin Zitti e buoni'), /Aggiunta alla coda/)
    ha(await di(11, '.svuotacoda'), /Rimossi \*1\* brani/)
    ha(await di(13, '.coda'), /Nessun altro brano in coda/)
    ha(await di(13, '.menu musica') + await di(13, '+'), /MUSICA[\s\S]*playlibera[\s\S]*richiedibrano[\s\S]*votabrano/i)
  })
  await di(12, '.ica')
  ha(await di(13, 'azzurro!'), /\+200/)
  globalThis.fetch = vero
})
await T('proteggi, esenti, guida', async () => { ha(await di(10, '.proteggi'), /PROTETTO/); ha(await di(10, '.attiva'), /FUNZIONI DEL GRUPPO/); await di(10, '.whitelist ' + tag(12)[0], tag(12)[1]); assert.equal(await di(12, 'https://chat.whatsapp.com/AbCdEf123456789'), ''); await di(10, '.whitelist ' + tag(12)[0], tag(12)[1]); ha(await di(12, 'https://chat.whatsapp.com/AbCdEf123456789'), /CANCELLA/); ha(await di(12, '.guida'), /passo|GUIDA/); ha(await di(10, '.logadmin'), /→/) })
await T('fondatore senza punto', async () => {
  const [t, x] = tag(12); ha(await di(10, 'ban ' + t, x), /Sei sicuro/); assert.equal(az.length, 0); await di(12, 'sì'); assert.equal(az.length, 0); await di(10, 'Sì'); assert.deepEqual(az, [['remove', LID(12)]]); assert(bot.chat(G).ban[LID(12)]); await di(10, '.unban ' + t, x)
  await di(10, 'banna ' + t, x); ha(await di(10, 'no'), /Annullato/); await di(10, 'sì'); assert.equal(az.length, 0)
  await di(10, 'ban ' + t, x); await di(10, 'aspetta un attimo'); await di(10, 'sì'); assert.equal(az.length, 0)
  assert.equal(await di(12, 'ban ' + tag(13)[0], tag(13)[1]), ''); assert.equal(await di(15, 'ban ' + tag(13)[0], tag(13)[1]), ''); assert.equal(await di(10, 'ban a tutti ahah'), ''); assert.equal(await di(10, 'amore mio'), '')
  await di(10, 'kick', { cit: { t: 'ciao', da: LID(13) } }); await di(10, 'ok'); assert.deepEqual(az, [['remove', LID(13)]]); await di(10, 'chiudi'); await di(10, 'si'); assert.deepEqual(az, [['announcement']]); ha(await di(10, 'menu'), /un numero/)
})
await T('comandi vecchi e interruttori diretti', async () => { bot.chat(G).on.antitelegram = false; ha(await di(10, '.antilinktg'), /🟢 \*antitelegram/); await U.attendi(5); ha(await di(10, '.antitelegram'), /🔴/); ha(await di(12, '.antilink'), /solo per gli admin/); ha(await di(12, '.boooh'), /non esiste/); ha(await di(12, '.quanto romantico ' + tag(13)[0], tag(13)[1]), /romantico/); ha(await di(12, '.adotta ' + tag(13)[0], tag(13)[1]), /adottarti/); ha(await di(13, '.vabene'), /famiglia/); ha(await di(12, '.famiglia'), /Figli/); ha(await di(10, '.provaia'), /manca la chiave/) })
await T('musica tua, vocali, ritorni', async () => {
  mkdirSync(bot.cartella + '/musica', { recursive: true }); writeFileSync(bot.cartella + '/musica/Artista - Canzone Mia.mp3', 'x'); await di(12, '.play canzone mia'); assert(out.some(o => o.audio && o.mimetype === 'audio/mpeg')); ha(await di(12, '.brani'), /Canzone Mia/)
  globalThis.FOTO = Buffer.from('voce'); await di(10, '.salvaaudio Ciao!', { cit: { da: LID(12), m: { audioMessage: { seconds: 3, ptt: true, mimetype: 'audio/ogg' } } } }); await di(12, '.audio ciao'); assert(out[0].audio.toString() === 'voce' && out[0].ptt); ha(await di(12, '.audio ../../x'), /Non c’è/)
  for (const c of ['gay', 'lesbica', 'topgay']) ha(await di(12, '.' + c), /%/)
  const u = bot.utente(LID(12)); u.soldi = 400; u.banca = 0; u.cella = Date.now() + 6e5; ha(await di(12, '.lavoro'), /cella/); ha(await di(12, '.cauzione'), /Libero/); assert.equal(u.soldi, 100)
  const H = s => s.split(' ').map(x => ({ v: +x.slice(0, -1), s: x.at(-1) })); assert.equal(bot.forzaPoker(H('14a 5b 4a 3a 2a'))[0], 4); assert.equal(bot.forzaPoker(H('9a 9b 9c 4a 4b'))[0], 6); assert.equal(bot.forzaPoker(H('10a 11a 12a 13a 14a'))[0], 8); ha(await di(12, '.mascotte gatto Micio'), /Micio/)
  await di(12, 'uno'); await di(12, 'due'); await di(10, '.clear 2'); assert.equal(out.filter(o => o.delete).length, 3)
})
await T('cose uniche', async () => {
  for (const [i, t] of [[12, 'ciao 😂'], [13, 'ehi'], [12, 'come va'], [12, 'bene 😂'], [12, 'ok'], [12, 'dai']]) await di(i, t, i === 12 ? { cit: { t: 'x', da: LID(13) } } : {}); ha(await di(12, '.wrapped'), /Ora preferita|Messaggi/); ha(await di(12, '.giornale'), /Edizione|GAZZETTA/)
  const u = bot.utente(LID(12)), v = bot.utente(LID(13)); u.soldi = v.soldi = 9000; u.cd = {}; v.cd = {}; ha(await di(12, '.conquista rende 300'), /conquista/); assert.equal(u.soldi, 8700); ha(await di(13, '.conquista rende 5000'), /strappa/); assert.equal(bot.chat(G).zone.rende.di, LID(13)); ha(await di(12, '.mappa'), /MAPPA/); ha(await di(12, '.conquista __proto__ 300'), /non trovata/)
  ha(await di(12, '.boss'), /attacca il gruppo/); bot.chat(G).boss.v = 20; ha(await di(12, '.attacca'), /sconfitto/); assert.equal(bot.chat(G).boss, null)
  await di(12, '.asta'); await di(12, '200'); assert.equal(bot.partite.get(G).off, 200); clearTimeout(bot.partite.get(G).timer); bot.partite.delete(G)
  await di(12, '.spia'); await di(13, 'io'); assert.equal(bot.partite.get(G).g.length, 2); clearTimeout(bot.partite.get(G).timer); bot.partite.delete(G)
  await di(12, '.capsula 2h ci vediamo'); db.tutti('capsula')[0][1].t = 1; out.length = 0; await bot.battito(); ha(out.map(o => o.text).join(), /CAPSULA/); ha(await di(12, '.countdown 31/12 Capodanno'), /mancano/); ha(await di(12, '.aura'), /Aura/)
})
await T('blocca, cento persone', async () => { ha(await di(10, '.bloccacomando slot'), /bloccato/); ha(await di(12, '.slot 10'), /bloccato in questo/); await di(10, '.sbloccacomando slot'); ha(await di(12, '.centopersone'), /CENTO/); assert(bot.partite.has(G)); clearTimeout(bot.partite.get(G).timer); bot.partite.delete(G) })
await T('scacchi: regole esatte', async () => {
  const S = await import('../src/scacchi.js'), conta = (s, n) => n ? S.mosse(s).reduce((a, [x, y]) => a + conta(S.muovi(s, x, y), n - 1), 0) : 1; assert.equal(conta(S.nuova(), 3), 8902)
  const fen = f => { const [b, w, a, e] = f.split(' '), K = { k: 'r', q: 'd', r: 't', b: 'a', n: 'c', p: 'p' }, t = c => K[c.toLowerCase()] ? (c === c.toUpperCase() ? K[c.toLowerCase()].toUpperCase() : K[c]) : '.'.repeat(+c); return { b: [...b.replaceAll('/', '')].map(t).join(''), w: w === 'w', arr: a.replace('K', 'R').replace('Q', 'D').replace('k', 'r').replace('q', 'd'), ep: e === '-' ? -1 : S.casella(e) } }
  assert.equal(conta(fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 2), 2039); assert.equal(conta(fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 4), 43238)
  await di(12, '.scacchi ' + tag(13)[0], tag(13)[1]); ha(await di(13, '.mossa e7e5'), /turno/); ha(await di(12, '.mossa e2e5'), /non valida/); for (const [i, x] of [[12, 'f2f3'], [13, 'e7e5'], [12, 'g2g4']]) await di(i, '.mossa ' + x); ha(await di(13, '.mossa d8h4'), /MATTO/); assert(!bot.chat(G).scacchi)
})
await T('album, torneo, luoghi, storia', async () => {
  const u = bot.utente(LID(12)); u.soldi = 1000; delete u.pacco; ha(await di(12, '.pacchetto'), /PACCHETTO/); assert.equal(u.soldi, 1000); await di(12, '.pacchetto'); assert.equal(u.soldi, 500); u.album = { 0: 3 }; ha(await di(12, '.regalacarta peperino ' + tag(13)[0], tag(13)[1]), /Peperino/); assert.equal(u.album[0], 2); ha(await di(12, '.vendicarte'), /1 doppioni/); ha(await di(12, '.torneo'), /TORNEO/)
  for (const c of ['luogo', 'patente', 'labirinto', 'uno', 'storia']) { await di(12, '.' + c); assert(bot.partite.has(G), c); if (c === 'storia') { await di(12, '+ prima'); await di(12, '+ seconda'); ha(await di(13, '+ terza'), /✍️/) } if (c === 'labirinto') ha(await di(12, 'giu destra'), /🚪/); clearTimeout(bot.partite.get(G).timer); bot.partite.delete(G) }
})
await T('serate', async () => {
  for (let i = 0; i < 150; i++) { const c = bot.creaDelitto(); assert.equal(c.soluzioni, 1); assert(c.indizi.length < 14); assert(!c.facile) }
  await di(12, '.delitto'); assert(bot.partite.has(G)); for (const [x, y] of [[12, 1], [13, 2], [14, 3], [15, 4]]) await di(x, String(y)); assert(!bot.partite.has(G))
  ha(await di(12, '.stasera io dopo le 21, Rende'), /dopo le 21, Rende/); ha(await di(13, '.stasera io'), /ci sono[\s\S]*/); ha(await di(12, '.stasera no'), /tolto/)
  await di(12, '.bluff a vera | b vera | c bugia', { dm: 1 }); const t = out.find(o => /BLUFF/.test(o.text)).text, n = /\*(\d)\.\* c bugia/.exec(t)[1]; await di(13, n); const g = bot.partite.get(G); const p = bot.utente(LID(13)).soldi; out.length = 0; await g.timer._onTimeout(); assert.equal(bot.utente(LID(13)).soldi, p + 200)
  await di(12, '.tabu'); const w = /indovinare: \*(.+?)\*/.exec(out.map(o => o.text).join('\n'))[1]; assert(!out.filter(o => o.c === G).some(o => o.text.includes(w))); ha(await di(13, 'forse ' + w.toLowerCase()), /\+200/)
  await di(12, '.tabu'); const w2 = /indovinare: \*(.+?)\*/.exec(out.map(o => o.text).join('\n'))[1]; ha(await di(12, 'è ' + w2), /TABÙ/); await di(12, '.chidivoi'); await di(13, tag(12)[0], tag(12)[1]); await bot.partite.get(G).timer._onTimeout(); ha(out.map(o => o.text).join(), /Il popolo/)
})
await T('appuntamento al buio', async () => {
  const pr = (i, e, n) => { bot.utente(LID(i)).profilo = { nome: n, eta: e, zona: 'Rende', interessi: ['mare'], codice: 'ZZ' + i }; db.doc('codice', 'ZZ' + i).id = LID(i) }; pr(12, 24, 'Marco'); pr(13, 25, 'Sara'); pr(14, 16, 'Leo')
  ha(await di(14, '.albuio', { dm: 1 }), /maggiorenne/); ha(await di(12, '.albuio', { dm: 1 }), /attesa/); await di(13, '.albuio', { dm: 1 }); assert.equal(out.filter(o => /AL BUIO/.test(o.text)).length, 2); assert(!out.some(o => /Marco|Sara/.test(o.text)))
  await di(12, 'ciao, come va?', { dm: 1 }); assert.equal(out[0].c, LID(13)); assert(!/Marco/.test(out[0].text)); ha(await di(13, 'scrivimi al 333 123 4567', { dm: 1 }), /Niente link/); await di(12, '.lasciabuio', { dm: 1 }); await di(12, 'sì', { dm: 1 }); assert(!out.some(o => /Sara/.test(o.text))); await di(13, 'si', { dm: 1 }); ha(out.map(o => o.text).join(), /Era \*Sara\*[\s\S]*Era \*Marco\*|Era \*Marco\*[\s\S]*Era \*Sara\*/); assert.equal(bot.buio.coppie.size, 0)
})
await T('borsa: non si stampano soldi', async () => {
  const u = bot.utente(LID(12)); u.soldi = 1e6; delete bot.chat(G).borsa; ha(await di(12, '.borsa'), /BORSA/); u.mis = { g: bot.oraLocale().giorno, f: {}, ok: ['cmd', 'msg', 'gioco'] }; u.ob.push('ricco'); u.prov = [...bot.comandi.keys()]; u.delG = bot.oraLocale().giorno; u.soldi = 1e6; ha(await di(12, '.azioni compra 5 ' + tag(12)[0], tag(12)[1]), /insider/); for (let i = 0; i < 6; i++) { await di(12, '.azioni compra 80 ' + tag(13)[0], tag(13)[1]); await di(12, '.azioni vendi 80 ' + tag(13)[0], tag(13)[1]) } assert(u.soldi < 1e6, String(u.soldi)); assert.equal(bot.membro(G, LID(12)).az[LID(13)], undefined); ha(await di(12, '.azioni vendi 1 ' + tag(13)[0], tag(13)[1]), /Ne hai 0/); for (let i = 0; i < 400; i++) bot.muoviBorsa(G); for (const t of Object.values(bot.chat(G).borsa)) assert(t.p >= 5 && t.p <= 5000 && t.s.length <= 48)
})
await T('menu e percorso', async () => {
  const t = await di(13, '.menu'); ha(t, /un numero/); assert(!/fondatore/.test(t)); ha(await di(10, '.menu'), /fondatore/); ha(await di(13, '3'), /GEMME[\s\S]*paghetta/); const due = await di(13, '+'); ha(due, /2\//); ha(await di(13, '0'), /un numero/); assert(!/FONDATORE/.test(await di(13, '9') || '')); assert(!/FONDATORE/.test(await di(13, '.menu proprietario') || ''))
  const n = (await import('../src/moduli/info.js')), coperte = new Set(n.SEZIONI.flatMap(z => z[4])); for (const c of bot.comandi.values()) assert(coperte.has(c.cat), 'fuori dal menu: ' + c.nome)
  const u = bot.utente(LID(14)); u.prov = []; u.gradoP = 0; for (const c of ['aura', 'sorte', 'paghetta', 'top', 'rank', 'regole', 'barzelletta', 'ping', 'orario', 'coppie', 'portafoglio']) { bot.cd.clear(); bot.flood.clear(); await di(14, '.' + c) } assert.equal(u.gradoP, 10); ha(await di(14, '.percorso'), /Curioso/); ha(await di(14, '.sorprendimi'), /PROVA QUESTI/)
})
await T('serate da sole', async () => {
  const vero = bot.oraLocale, ag = bot.aggiornatore; bot.membro(G, LID(12)).ultimo = Date.now(); bot.aggiornatore = { qui: () => ({ versione: '9', novita: 'cosa nuova' }) }; bot.chat(G).on.serate = true; let ora; bot.oraLocale = () => ora
  for (let g = 3; g < 10; g++) { ora = { a: 2027, m: 1, g, h: 21, min: 35, ora: '21:35', giorno: `2027-01-0${g}` }; out.length = 0; const e = bot.conta.errori; await bot.serata(); assert(out.length > 0, 'sera ' + g + ' ' + bot.registro[0].testo); const k = out.length; await bot.serata(); assert.equal(out.length, k); const p = bot.partite.get(G); if (p) { clearTimeout(p.timer); bot.partite.delete(G) } }
  ora = { ...ora, h: 13, min: 30, ora: '13:30' }; out.length = 0; await bot.serata(); ha(out[0].text, /OGGI SI PROVA[\s\S]*cosa nuova/); out.length = 0; ora = { ...ora, giorno: '2027-01-10' }; await bot.serata(); assert(!/cosa nuova/.test(out[0].text)); bot.chat(G).on.serate = false; ora = { ...ora, giorno: '2027-01-11' }; out.length = 0; await bot.serata(); assert.equal(out.length, 0); bot.oraLocale = vero; bot.aggiornatore = ag
})
await T('chiave IA da WhatsApp', async () => {
  const v = bot.ai.modello, vk = bot.cfg.ia.groq, k = 'gsk' + '_' + 'a'.repeat(40); bot.cfg.ia.groq = ''
  ha(await di(10, '.chiaveia', { dm: 1 }), /console\.groq/); ha(await di(10, '.chiaveia ciao', { dm: 1 }), /Non sembra/); await di(10, '.chiaveia ' + k); assert.equal(bot.cfg.ia.groq, '')
  bot.ai.modello = async () => { throw Object.assign(Error('x'), { stato: 401 }) }; ha(await di(10, '.chiaveia ' + k, { dm: 1 }), /non è valida/); assert.equal(bot.cfg.ia.groq, ''); bot.ai.modello = async () => 'x'; const t = await di(10, '.chiaveia ' + k, { dm: 1 }); ha(t, /IA ACCESA/); assert(!t.includes(k)); assert.equal(bot.cfg.ia.groq, k); assert(!bot.registro.some(r => r.testo.includes(k))); bot.ai.modello = v; bot.cfg.ia.groq = vk
})
await T('da solo solo dove lo vuoi', async () => {
  const A = '77@g.us', v = { on: { animatore: true, serate: true } }; Object.assign(db.doc('chat', A, { on: {} }), v); bot.mettiGruppo({ id: A, subject: 'Altro', participants: [{ id: LID(12) }, { id: io.lid }] }); assert.equal(bot.chat(A).on.animatore, false); assert.equal(bot.chat(A).on.serate, false)
  bot.chat(A).on.animatore = true; assert(bot.daSolo(A, 'animatore')); for (const k of ['isCommunity', 'isCommunityAnnounce', 'announce']) { bot.gruppi.get(A)[k] = true; assert(!bot.daSolo(A, 'animatore')); delete bot.gruppi.get(A)[k] } ha(await di(10, '.zitto'), /era acceso in/); assert(!bot.daSolo(A, 'animatore')); ha(await di(11, '.animatore medio'), /medio/); assert(bot.daSolo(G, 'serate')); await di(11, '.animatore off'); assert(!bot.daSolo(G, 'serate')); bot.gruppi.delete(A)
})
await T('community: zitto e pulito', async () => {
  const C = '88@g.us', g = { id: C, subject: 'Community', isCommunityAnnounce: true, participants: [{ id: LID(10) }, { id: io.lid }] }; bot.mettiGruppo(g); out.length = 0; const p = { id: LID(17), phoneNumber: PN(17) }; g.participants.push(p)
  await bot.emetti('membri', { id: C, author: p.id, participants: [p], action: 'add' }); await bot.ricevi({ ...msg(12, '.menu'), key: { remoteJid: C, participant: LID(12), id: 'ZZ1' } }); assert.equal(out.length, 0); await bot.ricevi({ ...msg(10, 'ciao a tutti'), key: { remoteJid: C, participant: LID(10), id: 'ZZ2' } }); assert.equal(out.length, 0); bot.cd.clear(); await bot.ricevi({ ...msg(10, '.tagall riunione'), key: { remoteJid: C, participant: LID(10), id: 'ZZ3' } }); ha(out.map(o => o.text).join(), /riunione/); out.length = 0; await bot.emetti('membri', { id: C, author: p.id, participants: [p], action: 'add' }); assert.equal(out.length, 0, 'benvenuto in community dopo un comando'); await bot.emetti('membri', { id: G, author: p.id, participants: [p], action: 'add' }); assert(out.length > 0, 'benvenuto nel gruppo normale')
  bot.gruppi.get(G).participants = bot.gruppi.get(G).participants.filter(x => x.id !== p.id); bot.attesaStoria = 30; const gm = bot.sock.groupMetadata; bot.sock.groupMetadata = async () => g; ha(await di(10, '.puliscicommunity scuse', { dm: 1 }), /non sono admin/); g.participants[1].admin = 'admin'
  const M = (n, x = {}) => ({ key: { remoteJid: C, fromMe: true, id: '3EB0' + String(n).padStart(18, 'A'), ...x }, message: { conversation: 'ciao' }, messageTimestamp: Date.now() / 1000 - n * 60 }); let giri = 0
  const chiesto = []; bot.sock.fetchMessageHistory = async (n, k, t) => { chiesto.push(k.id); assert(t > 1e12); giri++; setTimeout(() => bot.storiaArrivata?.(giri === 1 ? [M(1), M(2), M(3, { fromMe: false }), M(4, { id: 'AC123' }), M(5, { remoteJid: G })] : giri === 2 ? [M(8), M(9)] : []), 5) }
  await di(10, '.puliscicommunity scuse', { dm: 1 }); const c = out.filter(o => o.c === C); assert.equal(c.filter(o => o.delete).length, 4); assert.equal(c.filter(o => o.text).length, 1); ha(c[0].text, /Scusate/); assert(!c.some(o => o.delete?.id === chiesto[0])); ha(out.at(-1).text, /Scuse mandate[\s\S]*Cancellati \*4\*/); assert(giri <= 8)
  await di(10, '.puliscicommunity scuse', { dm: 1 }); assert.equal(out.filter(o => o.c === C && o.text).length, 0); ha(out.at(-1).text, /non le ripeto/); delete bot.sock.fetchMessageHistory; await di(10, '.puliscicommunity', { dm: 1 }); ha(out.at(-1).text, /not a function/); db.elimina('sistema', 'scuse'); bot.sock.groupMetadata = gm; bot.gruppi.delete(C)
})
await T('animatore', async () => {
  const c = bot.chat(G), vero = bot.oraLocale, ai = bot.ai, a = db.doc('anima', G, { n: 0, t: 0, g: '', oggi: 0, ignorati: 0, seg: 0, spunti: [] }); let ora = { h: 17, min: 0, ora: '17:00', giorno: '2027-02-02', a: 2027, m: 2, g: 2 }, dice = 'E voi che fareste?', chieste = 0
  bot.oraLocale = () => ora; bot.storico.set(G, []); c.on.animatore = true; c.anima = 'medio'; c.on.modoadmin = false; const zitti = min => { for (const n of [10, 11, 12, 13, 14, 15, 16]) if (db.leggi('membro', G + '|' + LID(n))) bot.membro(G, LID(n)).ultimo = Date.now() - min * 6e4; a.t = a.ult = Date.now() - min * 6e4 }; const giro = async () => { out.length = 0; await bot.anima(); return out.map(o => o.text).join('\n') }
  bot.ai = { attiva: false }; zitti(60); assert.equal(await giro(), ''); zitti(200); const s1 = await giro(); assert(s1.length > 20); assert.equal(await giro(), ''); zitti(200); const s2 = await giro(); assert(s2 && s2 !== s1); zitti(200); assert.equal(await giro(), '', 'insiste senza risposte')
  await di(12, 'eccomi'); zitti(200); assert(await giro()); a.ignorati = 0; zitti(200); ora = { ...ora, h: 3, ora: '03:00' }; assert.equal(await giro(), ''); ora = { ...ora, h: 17, ora: '17:00' }; zitti(200); bot.storico.set(G, ['U12: è morto mio nonno']); assert.equal(await giro(), ''); bot.storico.set(G, [])
  bot.ai = { attiva: true, chiedi: async () => { chieste++; return dice } }; const scrive = async t => { const r = await di(13, t); await bot.animaUltima; await U.attendi(2); return out.map(o => o.text).join('\n') }
  a.n = 0; a.seg = 9; a.oggi = 0; a.t = Date.now() - 100 * 6e4; for (let i = 0; i < 34; i++) assert(!/voi che fareste/.test(await scrive('parlo ' + i))); ha(await scrive('trentacinque'), /voi che fareste/); assert.equal(chieste, 1); ha(await scrive('io partirei'), /voi/); ha(await scrive('anche io'), /voi/); assert.equal(await scrive('mah'), '')
  a.t = 0; a.chi = 0; dice = 'SALTA'; assert.equal(await scrive('sto bot è scemo'), ''); a.chi = 0; dice = 'vai su https://x.it'; assert.equal(await scrive('ehi bot'), ''); a.chi = 0; dice = 'Scemo a chi?'; ha(await scrive('dico a te bot'), /Scemo a chi/); a.t = 0; a.chi = 0; assert.equal(await scrive('bot è morto mio zio'), ''); bot.storico.set(G, [])
  ha(await di(11, '.animatore off'), /Parlo solo/); assert.equal(c.on.animatore, false); ha(await di(12, '.animatore tanto'), /solo per gli admin/); bot.oraLocale = vero; bot.ai = ai
})
await T('pronostici, torchio, accoppiata', async () => {
  const s = i => bot.utente(LID(i)); for (const i of [12, 13, 14]) s(i).soldi = 1000; delete bot.chat(G).pron; const mis0 = i => { s(i).mis = { g: bot.oraLocale().giorno, f: {}, ok: ['cmd', 'msg', 'gioco'] }; s(i).prov = [...bot.comandi.keys()]; s(i).delG = bot.oraLocale().giorno }; [11, 12, 13, 14].forEach(mis0)
  ha(await di(11, '.pronostico Marco arriva in ritardo?'), /PRONOSTICO 1/); ha(await di(11, '.punto 1 si 100'), /Lo hai aperto tu/); await di(12, '.punto 1 si 300'); await di(13, '.punto 1 no 100'); await di(14, '.punto 1 no 200'); for (const x of ['-5', '1.5', '1e9', 'NaN']) assert(!/Puntati/.test(await di(15, '.punto 1 si ' + x))); ha(await di(12, '.esito 1 si'), /Lo chiude chi/); ha(await di(11, '.esito 1 no'), /incassa/); assert.deepEqual([12, 13, 14].map(i => s(i).soldi), [700, 1100, 1200])
  await di(11, '.pronostico Domani piove davvero?'); await di(12, '.punto 1 si 300'); ha(await di(11, '.esito 1 si'), /restituite/); assert.equal(s(12).soldi, 700)
  await di(12, '.interrogatorio ' + tag(13)[0], tag(13)[1]); ha(await di(13, 'ci sto'), /SOTTO TORCHIO/); await di(12, 'hai segreti?'); await di(13, 'nessuno'); ha(await di(13, 'basta'), /1 domande, 1 risposte/); assert(!bot.partite.has(G)); await di(12, '.interrogatorio ' + tag(13)[0], tag(13)[1]); ha(await di(13, 'no'), /Rispettato/); assert(!bot.partite.has(G))
  for (const i of [12, 13, 14]) await di(i, 'ciao'); delete bot.chat(G).accop; ha(await di(12, '.accoppiata'), /ACCOPPIATA/); const p = bot.chat(G).accop.p, n = +/9900000000(\d+)/.exec(p[0])[1]; ha(await di(n, '.trovate mare, pizza'), /Tre cose/); ha(await di(n, '.trovate mare, pizza, ritardo'), /in comune/); ha(await di(n, '.trovate mare, pizza, ritardo'), /Già fatto/)
})
await T('aggiornamento automatico', async () => {
  const vero = bot.oraLocale, es = bot.esci, tr = bot.aggiornatore, st = db.doc('sistema', 'auto'); let ora = { h: 4, min: 25, giorno: '2027-01-02', ora: '04:25', a: 2027, m: 1, g: 2 }, inst = 0, usc = 0, salta = '', id = 'x1'; bot.oraLocale = () => ora; bot.esci = () => usc++; bot.aggiornatore = { cerca: async () => ({ versione: '9.0', nome: '9.0', id, cambiati: ['a'], novita: 'novità' }), installa: async () => { inst++; if (id === 'rotta') throw Error('no') }, salta: () => salta }
  out.length = 0; st.t = 0; bot.partite.set(G, {}); await bot.autoAggiorna(); assert.equal(inst, 0); bot.partite.delete(G); await bot.autoAggiorna(); await bot.autoAggiorna(); assert.equal(inst, 1); assert.equal(out.length, 0); ora = { ...ora, h: 9 }; await bot.autoAggiorna(); ha(out[0].text, /9\.0[\s\S]*novità/); out.length = 0; await bot.autoAggiorna(); assert.equal(out.length, 0)
  st.t = 0; salta = 'x1'; await bot.autoAggiorna(); assert.equal(inst, 1); id = 'rotta'; st.t = 0; await bot.autoAggiorna(); st.t = 0; await bot.autoAggiorna(); assert.equal(inst, 2); await U.attendi(1600); assert.equal(usc, 1); bot.oraLocale = vero; bot.esci = es; bot.aggiornatore = tr
})
await T('riavvio', async () => { db.doc('sistema', 'riavvio', { chat: G, t: Date.now() - 5000 }); out.length = 0; await bot.emetti('collegato'); ha(out[0].text, /Sono tornato/); out.length = 0; await bot.emetti('collegato'); assert.equal(out.length, 0); ha(await di(10, '.diagnosi'), /DIAGNOSI/) })
await T('mai un errore interno su nessun comando', async () => {
  const sharp = await import('sharp').then(x => x.default).catch(() => null); if (sharp) globalThis.FOTO = await sharp({ create: { width: 900, height: 700, channels: 3, background: '#48a' } }).jpeg().toBuffer(); else console.log('(sharp non presente: salto le immagini)')
  const vero = fetch; globalThis.fetch = async () => { throw Error('rete finta') }
  const img = { m: { imageMessage: { mimetype: 'image/jpeg' } }, da: LID(13) }, rete = new Set(['meteo', 'wiki', 'play', 'playlibera', 'anteprima', 'indovinacanzone', 'cambio', 'radio', 'giochigratis']); let provati = 0
  for (const c of bot.comandi.values()) {
    if (['riavvia', 'aggiorna', 'tornaindietro', 'voce', 'notiziario'].includes(c.nome) || (!sharp && ['sticker', 'effetti'].includes(c.cat)) || c.uso === undefined && ['mp3', 'bassi', 'veloce', 'lento', 'robot', 'eco', 'contrario'].includes(c.nome)) continue
    for (const con of [0, 1]) { bot.partite.clear(); cfg.prefisso = '.'; const e = bot.conta.errori; bot.utente(LID(10)).soldi = 90000; bot.utente(LID(10)).cd = {}; bot.gruppi.get(G).participants.find(p => p.id === LID(10)).admin = 'admin'; bot.chat(G).spento = false
      const r = await di(10, `.${c.nome}${con && c.uso ? ' ' + c.uso.replace('@persona', tag(13)[0]) : ''}`, { dm: !!c.privato, ...(con ? { tag: /@persona/.test(c.uso || '') ? [LID(13)] : [], cit: ['effetti', 'sticker'].includes(c.cat) || /foto/i.test(c.desc) ? img : { t: 'ciao mondo', da: LID(13) } } : {}) })
      if (!rete.has(c.nome)) assert.equal(bot.conta.errori, e, `.${c.nome}: ${bot.registro[0]?.testo}`); assert(r || out.length || az.length || con, `.${c.nome} non risponde`); assert(!/undefined|NaN|\[object/.test(r), `.${c.nome}: ${r.slice(0, 200)}`); provati++ }
  }
  globalThis.fetch = vero; console.log(`   ${bot.comandi.size} comandi, ${bot.alias.size} nomi, ${Object.keys(INTERRUTTORI).length} interruttori, ${provati} prove sui comandi`)
})
for (const p of bot.partite.values()) clearTimeout(p.timer)
console.log(process.exitCode ? `⚠️ ${n} prove a posto, altre no` : `✅ Tutte le ${n} prove superate`); process.exit()
