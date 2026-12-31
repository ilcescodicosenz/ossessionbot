// Freno agli sticker: chi ne manda o ne fa fare troppi viene fermato, e se insiste esce dal gruppo. Una raffica è il modo più veloce per farsi bloccare il numero del bot.
import { stop } from '../core.js'
import { tag, pulisci, durata } from '../util.js'
/* quanti: cinque in cinque secondi, dodici in un minuto. Dopo l'avviso ne bastano altri quattro */
export const LIMITI = { corto: 5, inCorto: 5000, minuto: 12, insiste: 4, memoria: 3 * 6e4, gruppo: 24 }
const FANNO = new Set('togif toimg wm cerchio scontorna ritaglia mischia'.split(' '))
const NO = new Set('salvasticker toglisticker listasticker'.split(' '))
export default bot => {
  const P = () => bot.cfg.prefisso, visti = bot.stickerVisti = new Map(), gruppi = bot.stickerGruppi = new Map(), A = { cat: 'protezioni', gruppo: 1, admin: 1 }
  const comando = m => m.testo.startsWith(P()) && bot.alias.get(pulisci(m.testo.slice(P().length).trimStart().split(/\s/, 1)[0])), regola = c => c.limsticker || {}
  /** è uno sticker mandato, o un lavoro che ne farebbe uscire uno dal bot */
  const conta = m => { const c = comando(m); if (c) return c.cat === 'sticker' && !NO.has(c.nome) || FANNO.has(c.nome) ? 'fatto' : ''; if (m.tipo === 'stickerMessage') return 'mandato'; return m.gruppo && m.c?.on.autosticker && m.tipo === 'imageMessage' ? 'fatto' : '' }
  bot.troppiSticker = async m => {
    if (m.raw.key.fromMe || m.owner || bot.bacheca(m.chat)) return false; const come = conta(m); if (!come) return false; const R = m.gruppo ? regola(m.c) : {}; if (R.off && come === 'mandato') return false
    const ora = Date.now(), k = m.chat + '|' + m.chi, x = visti.get(k) || { t: [], avviso: 0, dopo: 0, muto: 0 }; visti.set(k, x); if (visti.size > 3000) { for (const [q, v] of visti) if (ora - (v.t.at(-1) || 0) > LIMITI.memoria) visti.delete(q) }
    const max = R.max || LIMITI.minuto; x.t = x.t.filter(t => ora - t < 6e4); x.t.push(ora); const troppi = x.t.filter(t => ora - t < LIMITI.inCorto).length > LIMITI.corto || x.t.length > max, caldo = ora - x.avviso < LIMITI.memoria
    const via = async () => { if (come === 'mandato' && m.gruppo && bot.ioAdmin(m.chat) && !m.vip) await bot.cancella(m) }
    if (troppi || caldo && x.dopo) {
      if (!caldo) { x.avviso = ora; x.dopo = 0; await via(); await bot.manda(m.chat, `✋ ${m.tag} *basta sticker.* Sono troppi tutti insieme e così WhatsApp mi blocca.\nFermati un minuto${m.gruppo && !m.vip && bot.ioAdmin(m.chat) ? `: se continui ${R.fa === 'muto' ? 'non puoi più scrivere per mezz’ora' : 'sei fuori'}` : ''}.`, { menziona: [m.chi] }); x.dopo = 1; return true }
      if (!troppi && x.t.filter(t => t > x.avviso).length <= 1 && ora - x.avviso > 6e4) { x.dopo = 0; x.avviso = 0; return false }
      x.dopo++; await via(); if (x.dopo <= LIMITI.insiste || x.fatto > ora || m.vip || !m.gruppo || !bot.ioAdmin(m.chat)) return true
      x.fatto = ora + 6e4; x.dopo = 1; const n = x.t.length, fuori = R.fa ? R.fa === 'togli' : bot.pattoAttivo?.(m.chat) || bot.suo?.(m.chat); let ok = false
      if (fuori) ok = await bot.azione(m.chat, m.chi, 'remove').then(r => r !== 0, e => { bot.log('errore', 'raffica sticker: ' + e.message); return false }); if (!ok) { m.c.muti[m.chi] = ora + 18e5; bot.db.tocca('chat', m.chat) }
      bot.conta.bloccati++; await bot.manda(m.chat, ok ? `🚪 ${m.tag} fuori: *${n}* sticker in un minuto, anche dopo l’avviso.` : `🔇 ${m.tag} non scrive per mezz’ora: *${n}* sticker in un minuto, anche dopo l’avviso.`, { menziona: [m.chi] }); bot.diario?.(m.chat, { e: ok ? '🚪' : '🔇', da: '', t: `${ok ? 'tolto' : 'zittito'} dal bot: troppi sticker`, su: [m.chi] })
      void bot.avvisaOwner?.(`${ok ? '🚪 Ho tolto' : '🔇 Ho zittito per mezz’ora'} *${bot.nome(m.chi)}* in *${bot.gruppi.get(m.chat)?.subject || 'un gruppo'}*: ${n} sticker in un minuto, anche dopo l’avviso.`)?.catch?.(() => { }); return true
    }
    /* il bot in un gruppo non fa più di tanti sticker al minuto, chiunque li chieda: a rischiare è il suo numero */
    if (come === 'fatto') { const g = (gruppi.get(m.chat) || []).filter(t => ora - t < 6e4); gruppi.set(m.chat, g); if (g.length >= LIMITI.gruppo) { await m.reagisci('🥵'); return true } g.push(ora) }
    return false
  }
  bot.ogniMessaggio(async m => { if (Date.now() - Number(m.raw.messageTimestamp) * 1000 < 12e4 && await bot.troppiSticker(m)) return false }, true)

  bot.cmd(['limitesticker', 'maxsticker', 'antiraffica'], { ...A, desc: 'Quanti sticker al minuto può mandare una persona, e cosa succede a chi esagera', uso: '12 togli (oppure muto, off)' }, m => {
    const a = pulisci(m.resto), n = +(/\d+/.exec(a)?.[0] || 0), R = m.c.limsticker ??= {}, fa = /\b(togli|kick|fuori)\b/.test(a) ? 'togli' : /\bmuto\b/.test(a) ? 'muto' : ''; if (/\d/.test(a) && (n < 4 || n > 40)) stop('🎟️ Da 4 a 40 al minuto.')
    if (/^(off|spegni)\b/.test(a)) R.off = true; else if (a) { if (!n && !fa && !/^(on|accendi)\b/.test(a)) stop(`🎟️ Così: *${P()}limitesticker 12 togli*, oppure *muto* o *off*`); delete R.off; if (n) R.max = n; if (fa) R.fa = fa } bot.db.tocca('chat', m.chat); const fuori = R.fa ? R.fa === 'togli' : bot.pattoAttivo?.(m.chat) || bot.suo?.(m.chat)
    return m.rispondi(`🎟️ *LIMITE STICKER*\n\n${R.off ? '⚪ Spento per quelli mandati a mano.\nPer quelli che fa il bot resta: rischia il suo numero.' : `🟢 Massimo *${LIMITI.corto}* in 5 secondi e *${R.max || LIMITI.minuto}* in un minuto.\n\n1. Avviso, e quelli di troppo si cancellano\n2. Se insiste: ${fuori ? '*fuori dal gruppo*' : '*muto* per mezz’ora'}`}\n\n▸ *${P()}limitesticker 15*\n▸ *${P()}limitesticker togli* o *muto*\n▸ *${P()}limitesticker off*${bot.ioAdmin(m.chat) ? '' : '\n\n⚠️ Fammi admin, se no non posso intervenire.'}`)
  })
}
