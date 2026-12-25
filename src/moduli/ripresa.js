// Le partite non si perdono: prima di riavviarsi il bot le lascia finire; se si spegne di colpo, al ritorno le riapre con le stesse persone e rende le puntate.
import { tag, pulisci, attendi } from '../util.js'
const TROPPO = 6e5, ATTESA = 20 * 6e4
/** chi sta giocando, comunque il gioco lo tenga scritto */
export function presenti(g) { const l = new Set(); for (const x of [g.p, g.pu, g.b, g.gio, g.scelte]) if (x?.keys) for (const i of x.keys()) l.add(i); if (Array.isArray(g.g)) g.g.forEach(i => l.add(i)); return [...l].filter(i => typeof i === 'string' && i.includes('@')) }
export default bot => {
  const P = () => bot.cfg.prefisso, M = bot.partite, metti = M.set.bind(M), togli = M.delete.bind(M), ultimo = new Map(), io = bot.avvio
  /* quale comando ha aperto la partita */
  const esegui = bot.esegui.bind(bot); bot.esegui = async m => { if (m.gruppo) { const c = bot.alias.get(pulisci(m.testo.slice(P().length).trimStart().split(/\s/, 1)[0])); if (c) ultimo.set(m.chat, { nome: c.nome, resto: m.testo.slice(P().length).trimStart().replace(/^\S+\s*/, ''), chi: m.chi, t: Date.now(), altri: !!(m.cit || m.citati?.length) }) } return esegui(m) }
  const lancia = bot.lancia; bot.lancia = (chat, nome, resto = '') => { ultimo.set(chat, { nome, resto, chi: null, t: Date.now() }); return lancia(chat, nome, resto) }
  const scrivi = (chat, g) => { const u = g.origine, l = presenti(g), q = g.puntate ? [...g.puntate()].filter(x => x[1] > 0) : []; bot.db.doc('partita', chat); Object.assign(bot.db.leggi('partita', chat), { cmd: u?.nome || null, resto: u?.resto || '', da: u?.chi || null, altri: !!u?.altri, nome: g.nome || u?.nome || 'gioco', l, q, t: Date.now(), avvio: io, ripresa: g.ripresa || 0 }); bot.db.tocca('partita', chat) }
  M.set = (chat, g) => { const u = ultimo.get(chat); if (u && Date.now() - u.t < 15e3) g.origine = u; if (bot.riapro?.has(chat)) g.ripresa = 1; metti(chat, g); try { scrivi(chat, g) } catch (e) { bot.log('errore', 'ripresa: ' + e.message) } return M }
  M.delete = chat => { bot.db.elimina('partita', chat); return togli(chat) }
  bot.fotoPartite = () => { for (const [c, g] of M) scrivi(c, g) }
  const giro = setInterval(() => { try { bot.fotoPartite() } catch { /* al prossimo giro */ } }, 5000); giro.unref?.()
  bot.su('comando', m => { if (M.has(m.chat)) scrivi(m.chat, M.get(m.chat)) })

  /* ---------- prima di riavviarsi ---------- */
  bot.scene = 0 // video che stanno girando o di cui deve ancora uscire il risultato
  bot.calmo = () => !M.size && !bot.scene && !bot.buio?.coppie.size
  /** aspetta che finiscano le partite; «subito» salta l'attesa. Dice in che gruppi si sta giocando */
  bot.lasciaFinire = async m => {
    if (pulisci(m.arg?.[0] || '') === 'subito' || bot.calmo()) return; bot.fretta = false; const l = [...M.keys()].map(c => `${M.get(c).nome || 'un gioco'} in ${bot.gruppi.get(c)?.subject || 'un gruppo'}`)
    await m.rispondi(`🎮 Stanno giocando${l.length ? `: ${l.join(', ')}` : ''}.\nAspetto che finiscano e poi mi riavvio da solo, così non perdono la partita.\n\nPer farlo adesso: *${P()}${m.usato || 'riavvia'} subito*`)
    const fine = Date.now() + (bot.attesaPartite ?? ATTESA); let calma = 0; while (Date.now() < fine && !bot.fretta && calma < 2) { await attendi(bot.passoPartite ?? 1500); calma = bot.calmo() ? calma + 1 : 0 }
  }

  /* ---------- dopo uno spegnimento improvviso ---------- */
  bot.riapro = new Set()
  bot.riprendiPartite = async () => {
    for (const [chat, x] of [...bot.db.tutti('partita')]) {
      if (x.avvio === io || M.has(chat)) continue; bot.db.elimina('partita', chat)
      for (const [i, q] of x.q || []) bot.utente(i).soldi += q
      bot.db.salva(); if (Date.now() - x.t > TROPPO || !bot.gruppi.has(chat) || bot.bacheca(chat) || bot.chat(chat).spento) continue
      const c = x.cmd && bot.comandi.get(x.cmd), l = (x.l || []).filter(i => bot.parte(chat, i) && !bot.isIo(i)), men = { menziona: l, auto: true }, resa = x.q?.length ? '\nLe gemme puntate ve le ho ridate.' : ''
      /* se il gioco era già stato riaperto una volta non si insiste: potrebbe essere lui a far cadere il bot */
      if (!c || x.altri || x.ripresa || x.da && !bot.parte(chat, x.da)) { await bot.manda(chat, `🔌 Mi sono spento un attimo e *${x.nome}* si è interrotto. ${l.map(tag).join(' ')}${resa}${c ? `\nPer rifarlo: *${P()}${c.nome}*` : ''}`, men).catch(() => { }); continue }
      await bot.manda(chat, `🔌 Mi sono spento un attimo e *${x.nome}* si è interrotto. Lo riapro da capo${l.length ? `, siete già dentro: ${l.map(tag).join(' ')}` : ''}${resa}`, men).catch(() => { })
      bot.riapro.add(chat); try {
        if (x.da) { const raw = { key: { remoteJid: chat, participant: x.da, id: 'RIPRESA' + Date.now(), fromMe: false }, messageTimestamp: Date.now() / 1000, message: { conversation: `${P()}${c.nome} ${x.resto}`.trim() } }, m = bot.prepara(raw); m.reagisci = async () => { }; m.rispondi = (t, o) => bot.manda(chat, t, o); await bot.esegui(m) } else await bot.lancia(chat, c.nome, x.resto)
        const g = M.get(chat); if (g?.siede) for (const i of l) g.siede({ chi: i, u: bot.utente(i), nome: bot.nome(i) })
      } catch (e) { bot.log('errore', 'riapro ' + x.nome + ': ' + e.message) } finally { bot.riapro.delete(chat) }
    }
  }
  bot.su('collegato', () => { const t = setTimeout(() => bot.riprendiPartite().catch(e => bot.guasto('ripresa', e)), bot.attesaRipresa ?? 5000); t.unref?.() })
}
