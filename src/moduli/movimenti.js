// Chi entra, chi esce, chi viene tolto e da chi: lo sa solo il proprietario, in privato, coi numeri. Nel gruppo non esce niente.
import { stop } from '../core.js'
import { pulisci } from '../util.js'
const TIPI = { entrato: '🟢 *ENTRATI*', tolto: '🔴 *TOLTI*', uscito: '⚪ *USCITI DA SOLI*', sparito: '⚫ *NON CI SONO PIÙ* (non so se tolti o usciti; l’ora è l’ultima volta che li ho visti)' }
export default bot => {
  const P = () => bot.cfg.prefisso, sub = chat => bot.gruppi.get(chat)?.subject || 'gruppo', doc = (chat, g) => bot.db.doc('movimenti', chat + '|' + g, { l: [] })
  const chi = i => { const n = bot.numero(i), u = bot.db.leggi('utente', i), nome = u?.profilo?.nome || u?.nome || ''; return n ? `${nome ? nome + ' ' : ''}+${n}` : `${nome || 'senza nome'} (numero nascosto da WhatsApp)` }, da = a => !a ? '' : bot.isIo(a) ? 'il bot' : bot.isOwner(a) ? 'tu' : chi(a)
  const coda = new Map(); bot.attesaMovimenti = 5000; bot.movimentiVuota = () => coda.clear()
  bot.su('membri', ({ id, author, participants, action }) => {
    if (!['add', 'remove'].includes(action) || bot.bacheca(id) || bot.chat(id).spento) return; const a = author ? bot.id(author) : '', v = participants.map(p => bot.id(p.id)).filter(i => !bot.isIo(i)); if (!v.length) return
    const D = doc(id, bot.oraLocale().giorno), ora = Date.now(), nuovi = []
    for (const i of v) { const tipo = action === 'add' ? 'entrato' : !a ? 'sparito' : a === i ? 'uscito' : 'tolto'; if (D.l.some(x => x.i === i && x.k === (action === 'add') && ora - x.t < 12e4)) continue; const x = { t: ora, i, a: a && a !== i ? a : '', tipo, k: action === 'add' }; D.l.push(x); nuovi.push(x) } if (D.l.length > 400) D.l = D.l.slice(-400); bot.db.tocca('movimenti', id + '|' + bot.oraLocale().giorno)
    /* chi viene tolto glielo dice subito; il resto finisce nel riepilogo */
    const tolti = nuovi.filter(x => x.tipo === 'tolto' && !bot.isOwner(x.a)); if (!tolti.length) return; const k = id + a, q = coda.get(k); if (q) { q.push(...tolti); return } coda.set(k, tolti); setTimeout(() => { const l = coda.get(k); coda.delete(k); if (l) bot.avvisaOwner(`🔴 *${sub(id)}*\n\nTolto: ${l.slice(0, 20).map(x => chi(x.i)).join('\n')}${l.length > 20 ? `\ne altri ${l.length - 20}` : ''}\nDa: *${da(a)}*`).catch(() => { }) }, bot.attesaMovimenti).unref?.()
  })
  /* i giorni prima di questa funzione si ricostruiscono da quello che il bot aveva già segnato */
  const giorno = t => bot.oraLocale(t).giorno, ricostruisci = (chat, g) => {
    const l = [...(bot.db.leggi('movimenti', chat + '|' + g)?.l || [])], ha = (i, k, t) => l.some(x => x.i === i && x.k === k && Math.abs(x.t - t) < 6e5), qui = new Set(bot.membri(chat))
    for (const r of bot.db.leggi('chat', chat)?.registro || []) if (r.action === 'remove' && giorno(r.t) === g) for (const y of r.v) { const i = bot.id(y); if (!bot.isIo(i) && !ha(i, false, r.t)) l.push({ t: r.t, i, a: bot.id(r.a), tipo: 'tolto', k: false }) }
    for (const [k, x] of bot.db.tutti('membro')) { if (!k.startsWith(chat + '|')) continue; const i = k.slice(chat.length + 1); if (bot.isIo(i)) continue; if (x.entrato && giorno(x.entrato) === g && !l.some(y => y.i === i && y.k)) l.push({ t: x.entrato, i, a: '', tipo: 'entrato', k: true }); if (!qui.has(i) && x.ultimo && giorno(x.ultimo) === g && !l.some(y => y.i === i && !y.k) && !(bot.db.leggi('chat', chat)?.registro || []).some(r => r.action === 'remove' && r.t >= x.ultimo && r.v.map(y => bot.id(y)).includes(i))) l.push({ t: x.ultimo, i, a: '', tipo: 'sparito', k: false }) }
    return l.sort((a, b) => a.t - b.t)
  }
  const testo = (chat, g) => { const l = ricostruisci(chat, g); if (!l.length) return ''; return `📋 *${sub(chat)}*\n${g.split('-').reverse().slice(0, 2).join('/')} · siete in *${bot.membri(chat).length}*\n${Object.entries(TIPI).map(([t, tit]) => { const x = l.filter(y => y.tipo === t); return x.length ? `\n${tit} ${x.length}\n${x.slice(0, 60).map(y => `▸ ${bot.oraLocale(y.t).ora} ${chi(y.i)}${y.a ? `\n   ${t === 'entrato' ? 'fatto entrare da' : 'da'} ${da(y.a)}` : ''}`).join('\n')}${x.length > 60 ? `\ne altri ${x.length - 60}` : ''}\n` : '' }).join('')}`.trim() }
  bot.riepilogo = async (soloSe = true, g = bot.oraLocale().giorno) => { const l = [...bot.gruppi.keys()].filter(x => !bot.bacheca(x)).map(x => testo(x, g)).filter(Boolean); if (l.length) for (const t of l) await bot.avvisaOwner(t); else if (!soloSe) await bot.avvisaOwner(`📋 ${g === bot.oraLocale().giorno ? 'Oggi' : 'Quel giorno'} non ho visto entrare né uscire nessuno.`); return l.length }
  bot.cmd(['movimenti', 'chientra', 'chiesce'], { cat: 'proprietario', owner: 1, desc: 'Chi è entrato, uscito o stato tolto, coi numeri', uso: 'ieri' }, async m => { const q = pulisci(m.arg[0]); if (q && !['oggi', 'ieri'].includes(q)) stop(`*${P()}movimenti* oppure *${P()}movimenti ieri*`); await bot.riepilogo(false, bot.oraLocale(Date.now() - (q === 'ieri' ? 864e5 : 0)).giorno); if (m.gruppo) await m.reagisci('📩') })
  /* ogni sera alle 23; se il PC era spento, il giorno dopo appena si riaccende */
  bot.seraMovimenti = async () => { const l = bot.oraLocale(), S = bot.db.doc('sistema', 'movimenti', { g: '' }), ieri = bot.oraLocale(Date.now() - 864e5).giorno; if (l.h >= 23 && S.g !== l.giorno) { S.g = l.giorno; return bot.riepilogo(true, l.giorno) } if (l.h >= 7 && l.h < 23 && S.g < ieri) { S.g = ieri; return bot.riepilogo(true, ieri) } }
  bot.ogniMinuto(async () => { await bot.seraMovimenti(); const lim = bot.oraLocale(Date.now() - 31 * 864e5).giorno; for (const [k] of bot.db.tutti('movimenti')) if (k.split('|')[1] < lim) bot.db.elimina('movimenti', k) })
}
