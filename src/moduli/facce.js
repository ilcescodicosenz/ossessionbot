// I video con le vostre facce: lo scanner, l'amore e la tombola. Uno alla volta, perché il computer è uno solo.
import { stop } from '../core.js'
import { pronto } from '../ffmpeg.js'
import { scanner } from '../video.js'
import { amore, estrazione } from '../video2.js'
import { attendi } from '../util.js'
import { gira } from '../motore.js'
const VOCI = 'Drammi per nulla|Messaggi scritti e cancellati|Puntualità|Fame in questo momento|Voglia di uscire|Scuse già pronte|Permalosità|Orecchio per i pettegolezzi|Dignità dopo mezzanotte|Resistenza ai vocali|Talento nascosto|Gelosia dichiarata|Gelosia vera|Confusione|Fascino involontario|Capacità di dire di no|Pigrizia|Coraggio in chat|Coraggio dal vivo|Risposte entro un’ora|Batteria sociale|Fiuto per i guai|Memoria per i torti|Romanticismo|Autocontrollo a tavola|Testardaggine'.split('|')
const VERDETTI = 'Sano come un pesce, ma parla di più|Da tenere lontano dal telefono dopo mezzanotte|Caso raro: ha ragione, ma nessuno lo ascolta|Si consiglia un aperitivo ogni sei ore|Contagioso, ma in senso buono|Nessuna cura conosciuta|Serve riposo. O un messaggio di quella persona|Tutto nella norma, ed è questo che preoccupa|Va preso a piccole dosi|Funziona meglio dopo il caffè|Garanzia scaduta, ma ancora affidabile|Da ricoverare in pizzeria|Guarirà quando arriverà puntuale|Dice «tutto bene» e la macchina ha riso|Prescritta una serata fuori|Pericoloso solo se gli chiedi la strada'.split('|')
const caso = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; h = Math.imul(h ^ h >>> 13, 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296 } }
export default bot => {
  const entro = (p, ms, che) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Error(che + ': troppo lento')), ms) })]).finally(() => clearTimeout(t)) }, P = () => bot.cfg.prefisso, d = '💎'; let occupato = false; const foto = i => Promise.race([bot.foto(i).catch(() => null), attendi(bot.attesaFoto ?? 3000).then(() => null)]), exe = bot.exeVideo = async () => { if (!bot.lib.reale && !bot.ffmpegPronto) throw Error('video spenti nelle prove'); return entro((bot.ffmpegPronto || pronto)(t => bot.log('video', t)), 25000, 'ffmpeg') }
  const inFila = async f => { for (let i = 0; occupato && i < 60; i++) await attendi(1000); occupato = true; try { return await f() } finally { occupato = false } }
  bot.inFila = inFila
  /** il video di un gioco, senza far aspettare: se il telefono è lento passa a una versione leggera, e se non ce la fa resta la foto del finale */
  const V = () => bot.db.doc('sistema', 'video', { modo: 0, t: 0, ultimo: '', sec: 0 })
  /* un solo modo per tutti gli altri video (scanner, amore, tombola, trailer, film): stesso limite di tempo, stessa memoria di quanto è lento il telefono. Torna null se non si può fare, mai un video a metà */
  bot.gira = async (nome, fai, limite = bot.tempoVideo ?? 60000) => {
    const v = V(); if (v.modo && Date.now() - v.t > 864e5) { v.modo--; v.t = Date.now() } if (v.modo > 1 || !bot.carta) return null; let t0 = Date.now()
    try { const r = await entro(inFila(async () => { const e = await exe(); t0 = Date.now(); return fai(e, { leggero: v.modo > 0, limite }) }), limite + 9e4, nome); v.sec = Math.round((Date.now() - t0) / 1000); v.ultimo = 'riuscito'; if (v.sec > 40 && !v.modo) { v.modo = 1; v.t = Date.now() } return r }
    catch (e) { if (bot.lib.reale || bot.ffmpegPronto) { bot.log('errore', `${nome}: ${e.message}`); v.modo = Math.min(2, v.modo + 1); v.t = Date.now(); v.ultimo = `${nome}: ${e.message}`.slice(0, 120) } return null }
  }
  bot.filma = async (nome, prepara) => {
    const v = V(); let x = null; if (v.modo && Date.now() - v.t > 864e5) { v.modo--; v.t = Date.now() } const inizio = Date.now(), tot = bot.tempoVideo ?? 75000, resta = () => Math.max(1, tot - (Date.now() - inizio)), fermo = async () => x ? bot.carta?.inFoto(x.cose.at(-1).png).catch(() => null) : null
    try { if (v.modo > 1) { x = await entro(prepara(), 30000, 'disegni'); return { video: null, sec: 0, foto: await fermo() } } const video = await entro(inFila(async () => { const e = await exe(); x = await entro(prepara(), 30000, 'disegni'); return gira(e, x, { leggero: v.modo > 0, limite: resta() }) }), tot + 3000, 'video'); v.sec = Math.round((Date.now() - inizio) / 1000); v.ultimo = 'riuscito'; if (v.sec > 45 && !v.modo) { v.modo = 1; v.t = Date.now() } return { video, sec: x.taglio, foto: null } }
    catch (e) { if (bot.lib.reale || bot.ffmpegPronto) { bot.log('errore', `${nome}: ${e.message}`); v.modo = Math.min(2, v.modo + 1); v.t = Date.now(); v.ultimo = e.message.slice(0, 120) } if (!x) x = await entro(prepara(), 30000, 'disegni').catch(e => { bot.log('errore', `${nome}: ${e.message}`); return null }); return { video: null, sec: 0, foto: await fermo() } }
  }
  /* le due facce che si cercano; torna null se il video non si può fare */
  bot.videoAmore = (a, b, p, frase) => bot.gira('amore', async (e, o) => { const [fa, fb] = await Promise.all([foto(a), foto(b)]); return amore(e, await bot.carta.scenaAmore({ a: { id: a, nome: bot.nome(a), foto: fa }, b: { id: b, nome: bot.nome(b), foto: fb }, p, frase }), o) })
  /* i numeri della tombola, con la voce italiana del computer se c'è. Se il computer è lento lascia perdere: il gioco non aspetta */
  bot.videoTombola = async (numeri, nomi, usciti, premio) => { const t0 = Date.now(), r = await bot.gira('tombola', async (e, o) => { const voce = await Promise.race([Promise.resolve().then(() => (bot.parlaPc || bot.parla)(numeri.map((n, i) => `${n}, ${nomi[i]}.`).join(' '))).catch(() => null), attendi(7000).then(() => null)]); return estrazione(e, { ...await bot.carta.scenaTombola({ numeri, nomi, usciti, premio }), voce }, o) }, 25000); return r && { ...r, lento: Date.now() - t0 > 15000 } }
  /* ========== SCANNER ========== */
  const BOT = [['Umiltà', 2], ['Ore di sonno', 0], ['Pazienza con voi', 14], ['Fascino', 140]]
  bot.cmd(['scanner', 'scansiona', 'tac', 'radiografia'], { cat: 'divertimento', gruppo: 1, pausa: 25, desc: 'Un video che scansiona la faccia o una foto e dà il referto', uso: '@persona' }, async m => {
    const altri = m.citati.filter(i => !bot.isIo(i)), robot = !altri.length && (m.citati.length > 0 || m.cit?.io && !m.cit.tipo), chi = altri[0] || (robot ? bot.sock.user.lid || bot.sock.user.id : m.cit?.chi && !m.cit.io ? m.cit.chi : m.chi); if (chi !== m.chi && !robot && bot.db.leggi('utente', chi)?.noTag) stop('🙈 Questa persona non vuole farsi scansionare.')
    /* con una foto (mandata o citata) si scansiona quella; se non si scarica più, si usa quella del profilo */
    const suFoto = !altri.length && (m.tipo || m.cit?.tipo) === 'imageMessage'; await m.reagisci('🧬'); let scatto = null; if (suFoto) try { scatto = (await m.media())?.dati } catch (e) { if (e?.perUtente) throw e; bot.log('errore', 'scanner, foto: ' + e.message) }
    const r = caso((scatto ? m.cit?.raw.key.id || m.raw.key.id : chi) + bot.oraLocale().giorno), v = [...VOCI], voci = robot ? BOT : Array.from({ length: 4 }, () => [v.splice(Math.floor(r() * v.length), 1)[0], Math.floor(r() * 101)]); if (!robot && r() > .5) voci[2][1] = 100 + Math.floor(r() * 80); const verdetto = robot ? 'Macchina perfetta. L’ha detto la macchina' : VERDETTI[Math.floor(r() * VERDETTI.length)], suo = robot ? 'Bot di Cesco' : bot.nome(chi), nome = scatto ? `Foto di ${suo}` : suo
    const t = `🧬 *REFERTO DI ${nome.toUpperCase()}*\n${voci.map(([k, n]) => `▸ ${k}: *${n}%*`).join('\n')}\n\n_${verdetto}._\n\n${scatto ? '' : 'Vale fino a mezzanotte. '}Tocca a te: *${P()}scanner*, anche rispondendo a una foto`
    let x = null; if (bot.carta) { const dati = { id: chi, nome, voci, verdetto, numero: 1000 + Math.floor(r() * 8999) }; try { x = await bot.carta.scansione({ ...dati, foto: scatto || await foto(chi) }) } catch (e) { bot.log('errore', 'scanner: ' + e.message); try { x = await bot.carta.scansione({ ...dati, foto: null }) } catch { /* resta il testo */ } } }
    const video = x && await bot.gira('scanner', (e, o) => scanner(e, x, o)); return m.rispondi(video ? { video, mimetype: 'video/mp4', caption: t } : x ? { image: x.dopo, caption: t } : t)
  })
}
