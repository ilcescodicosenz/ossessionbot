// Mai due volte la stessa frase, nemmeno in due gruppi diversi. L'IA scrive in anticipo le sue uscite, ognuna si usa una volta sola, e ogni giorno in ogni gruppo il bot è una persona un po' diversa.
import { pulisci, taglia, scegli } from '../util.js'
import { sensata } from '../giudizio.js'
import { CIBO } from '../testa.js'
import { scorta } from '../frasi.js'
/* cosa tenere pronto per quando le IA sono finite */
const TIPI = {
  r0: 'risposte a chi scrive «buongiorno» nel gruppo', r1: 'risposte a chi scrive «buonasera»', r2: 'risposte a chi entra in chat e scrive solo «ciao»', r3: 'risposte a chi scrive «buonanotte»', r4: 'risposte a chi chiede «che fate?»', r5: 'risposte a chi scrive «c’è qualcuno?» in un gruppo silenzioso', r6: 'risposte a chi scrive «che noia»', r7: 'risposte a chi scrive «ho fame»', r8: 'risposte a chi propone di uscire stasera', r9: 'risposte a chi parla di caffè', r10: 'risposte a chi parla di appuntamenti e cotte', r11: 'risposte a chi si lamenta del lavoro',
  nome: 'risposte a chi ti ha appena chiamato per nome senza dire cosa vuole', entra: 'frasi con cui ti infili in una discussione qualsiasi senza sapere di cosa si parla, che facciano venire voglia di risponderti', stanco: 'scuse buffe per dire che adesso non riesci a pensare e di riscriverti tra poco', spunto: 'domande curiose e secche per far ripartire un gruppo che tace, su abitudini, ricordi, amicizie, appuntamenti, viaggi, musica'
}
const norma = t => pulisci(String(t || '').replace(/@\d+/g, ' ')).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(), COMUNI = new Set('sono come cosa quando dove questo questa quello quella perche anche solo ancora sempre allora comunque qualcuno nessuno tutti tutto fatto detto dire fare essere avete hanno siete oggi stasera senza della delle degli nella adesso'.split(' ')), pezzi = n => new Set(n.split(' ').filter(w => w.length > 3 && !COMUNI.has(w)))
export default bot => {
  const D = () => bot.db.doc('sistema', 'dette', { l: [] }), S = () => bot.db.doc('sistema', 'scortafrasi', { f: {}, g: '', n: 0, t: 0 }); let visti = null
  const elenco = () => { if (visti) return visti; visti = D().l.map(([n, t]) => ({ n, t, w: pezzi(n) })); return visti }
  /** l'ha già detta, uguale o quasi, in un gruppo qualsiasi? Le frasi cortissime tornano buone dopo tre giorni */
  bot.giaUsata = (t, pari) => { const n = norma(t); if (!n) return false; const w = pezzi(n), ora = Date.now(), corta = n.split(' ').length < 4; return elenco().some(x => { if (x.n === n) return !corta || ora - x.t < 3 * 864e5; if (pari || w.size < 4 || x.w.size < 4) return false; let k = 0; for (const p of w) if (x.w.has(p)) k++; return k / Math.min(w.size, x.w.size) >= .7 }) }
  bot.segnaUsata = t => { const n = norma(t).slice(0, 180); if (!n) return; const l = elenco(), x = { n, t: Date.now(), w: pezzi(n) }; l.push(x); const d = D(); d.l.push([n, x.t]); if (l.length > 2500) { visti = l.slice(-2000); d.l = d.l.slice(-2000) } bot.db.tocca('sistema', 'dette'); const s = S(); for (const k in s.f) { const i = s.f[k].findIndex(y => norma(y) === n); if (i >= 0) { s.f[k].splice(i, 1); bot.db.tocca('sistema', 'scortafrasi') } } }
  scorta.prendi = k => scegli((S().f[k] || []).filter(x => !bot.giaUsata(x)).slice(0, 5)) || ''; scorta.usata = t => bot.unico !== false && bot.giaUsata(t)
  bot.vivaFrase = k => scorta.prendi(k)
  /** se una frase è già uscita da qualche parte la ridice con parole nuove; se non può, meglio zitto. Numeri e tag non escono dal bot */
  bot.rinnova = async (chat, t, serve) => {
    if (bot.unico === false) return t; if (!bot.giaUsata(t)) { bot.segnaUsata(t); return t }
    if (bot.ai?.attiva) { const fissi = [...new Set(t.match(/@\d+|\*?\.[a-z][a-z0-9]+\*?|https?:\/\/\S+/g) || [])], via = fissi.reduce((a, x, i) => a.replaceAll(x, `{${i}}`), t); for (let k = 0; k < 2; k++) try {
      let r = String(await bot.ai.chiedi([{ role: 'system', content: `Riscrivi il messaggio di un bot spiritoso in un gruppo WhatsApp italiano: stesso scopo, ma un’altra idea, un altro attacco e altre parole. Come uno che digita col pollice, semplice e naturale.${fissi.length ? ' Tieni identici i segnaposto tra graffe.' : ''} Rispondi solo col messaggio.` }, { role: 'user', content: via }], { max: 200, caldo: 1, extra: true, voce: 1 })).trim().replace(/^["«]|["»]$/g, ''); if (!fissi.every((_, i) => r.includes(`{${i}}`))) continue
      const nudo = r.replace(/\{\d+\}/g, 'Marco'); if (!sensata(nudo) || !CIBO.test(t) && CIBO.test(nudo)) continue; r = fissi.reduce((a, x, i) => a.replaceAll(`{${i}}`, x), r); if (bot.giaUsata(r)) continue; bot.segnaUsata(r); return taglia(r, 600)
    } catch (e) { bot.log('ia', 'frase nuova: ' + e.message); break } }
    /* somiglia soltanto a una già detta: con l'IA che non trova di meglio va bene lo stesso. Identica mai */
    if (serve || bot.ai?.attiva && !bot.giaUsata(t, true)) { bot.segnaUsata(t); return t } return ''
  }
  /** prepara in anticipo dodici uscite di un tipo */
  let lavora = false
  bot.preparaFrasi = async k => {
    const s = S(), g = bot.oraLocale().giorno; if (s.g !== g) { s.g = g; s.n = 0 } if (lavora || !bot.ai?.attiva || s.n >= 70) return 0; k ||= Object.keys(TIPI).filter(x => (s.f[x] || []).length < 6).sort((a, b) => (s.f[a] || []).length - (s.f[b] || []).length)[0]; if (!k) return 0; lavora = true; s.n++; s.t = Date.now()
    try {
      const t = await bot.ai.chiedi([{ role: 'system', content: `Sei il bot ironico, sfacciato e affettuoso di un gruppo WhatsApp italiano di adulti. Scrivi 12 ${TIPI[k]}. Una per riga, senza numeri né virgolette. 3-14 parole, come uno che digita col pollice, ognuna con un’idea e un attacco completamente diversi, niente frasi fatte, niente «ragazzi», nessun nome. Italiano semplice, mai volgare, niente temi pesanti.` }, { role: 'user', content: `Sorprendimi. Oggi hai in testa: ${scegli(['il mare d’inverno', 'un vicino rumoroso', 'un viaggio in treno', 'una canzone vecchia', 'una partita persa', 'le stelle', 'un cane che ti fissa', 'la scuola', 'un ascensore bloccato', 'il futuro', 'un segreto', 'un trasloco'])}.` }], { max: 700, caldo: 1.05, extra: true })
      const l = t.split('\n').map(r => r.replace(/^\s*(?:[-•*▸]|\d{1,2}[.)])\s*/, '').replace(/[*"«»“”]/g, '').trim()).filter(r => r.length > 5 && r.length < 130 && sensata(r) && !/@|https?:/.test(r) && (/^r[79]$/.test(k) || !CIBO.test(r)) && !bot.giaUsata(r)); s.f[k] = [...new Set([...(s.f[k] || []), ...l])].slice(-30); bot.db.tocca('sistema', 'scortafrasi'); return l.length
    } catch (e) { bot.log('ia', 'scorta di frasi: ' + e.message); return 0 } finally { lavora = false }
  }
  bot.ogniMinuto(() => { if (!bot.lib.reale || Date.now() - bot.avvio < 12e4 || Date.now() - S().t < 15e4) return; bot.preparaFrasi().catch(() => { }) })
  /** chi è oggi in questo gruppo: umore, fissazioni e una cosa che gli è successa, inventati dall'IA e diversi in ogni gruppo */
  const corre = new Set()
  bot.vitaDiOggi = async c => {
    const g = bot.oraLocale().giorno, x = bot.db.doc('vita', c, { g: '', t: '', prove: 0 }); if (x.g !== g) Object.assign(x, { g, t: '', prove: 0 }); if (x.t || x.prove >= 3 || corre.has(c) || !bot.ai?.attiva) return x.t; corre.add(c); x.prove++; bot.db.tocca('vita', c)
    try {
      const altri = bot.db.tutti('vita').filter(([k, y]) => k !== c && y.g === g && y.t).map(([, y]) => y.t.split('\n')[0]).slice(-6), t = String(await bot.ai.chiedi([{ role: 'system', content: 'Inventa chi è oggi il bot di un gruppo WhatsApp: un tipo ironico e umano, che però sa di essere un bot. Quattro righe, italiano semplice, concrete e originali, al massimo 22 parole l’una:\nUMORE: come si sente oggi e come si sente dal modo in cui scrive\nSUCCESSO: una piccola cosa buffa che gli è capitata oggi, da bot\nFISSA: un’opinione frivola che oggi difende a tutti i costi\nVOGLIA: di cosa muore dalla voglia di parlare\nNiente cibo, politica, religione, salute, sesso, persone vere.' }, { role: 'user', content: altri.length ? `Oggi altrove è già così, qui dev’essere un’altra persona:\n${altri.join('\n')}` : 'Vai.' }], { max: 260, caldo: 1.05, extra: true })).replace(/\*/g, '')
      const r = ['UMORE', 'SUCCESSO', 'FISSA', 'VOGLIA'].map(k => new RegExp(`^\\W*${k}\\s*:\\s*(.{8,220})$`, 'im').exec(t)?.[1]?.trim()); if (r.every(Boolean) && !r.some(y => CIBO.test(y))) { x.t = r.join('\n'); bot.db.tocca('vita', c) } } catch (e) { bot.log('ia', 'vita di oggi: ' + e.message) } finally { corre.delete(c) } return x.t
  }
  /** due righe per l'IA; se oggi non c'è ancora la prepara in sottofondo */
  bot.vita = c => { const x = bot.db.leggi('vita', c); if (x?.g === bot.oraLocale().giorno && x.t) { const [u, s, f, v] = x.t.split('\n'); return `\nOGGI SEI COSÌ. Umore: ${u} Ti è successo: ${s} (raccontalo solo se viene naturale, una volta) Fissazione: ${f} Ti va di parlare di: ${v}` } if (bot.lib.reale) bot.vitaDiOggi(c).catch(() => { }); return '' }
}
