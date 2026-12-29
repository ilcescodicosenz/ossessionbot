// La scommessa di Manuel: in qualsiasi gioco si punta su chi vince e chi perde, anche prima che parta. Idea di Manuel. Solo gemme finte.
import { stop } from '../core.js'
import { tag, num, pulisci } from '../util.js'
const STORIE = new Set(['villa', 'avventura', 'thriller']), UNO = new Set(['arena', 'sequenza', 'nascondino', 'eliminazione', 'mercante']), FIRMA = '_💡 Idea di Manuel_'
export const siScommette = n => STORIE.has(n) || UNO.has(n)
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', D = c => bot.db.doc('scommesse', c, { l: [], id: '' }), tocca = c => bot.db.tocca('scommesse', c), DIR = () => bot.db.doc('sistema', 'diritti', { manuel: '', preso: 0 })
  const PREMIO = ['ambo', 'terno', 'quaterna', 'cinquina'], corse = new Map(), finite = new Map(), nomi = l => [...new Set(l.map(y => bot.nome(y.i)))].join(', '), gr = n => num(n)
  const frase = (che, tavolo) => PREMIO.includes(che) ? `fa ${che}` : tavolo ? che === 'perde' ? 'viene eliminato' : 'si salva' : che
  /* quante volte la puntata: nelle storie si raddoppia; dove vince uno solo dipende da quanti sono, se no «perde» sarebbe regalato */
  const quota = (nome, n, che) => STORIE.has(nome) ? 2 : (n = Math.max(2, n), Math.round((che === 'perde' ? n / (n - 1) : Math.min(5, n)) * 10) / 10)
  /* chi è dentro: ogni gioco se lo segna a modo suo */
  const dentro = g => { const r = new Set(); for (const k of ['gio', 'pu', 'p', 'b']) if (g?.[k] instanceof Map || g?.[k] instanceof Set) for (const i of g[k].keys()) if (/@/.test(i)) r.add(i); if (Array.isArray(g?.g)) for (const i of g.g) if (typeof i === 'string' && /@/.test(i)) r.add(i); return r }
  const rimborsa = l => { for (const y of l) bot.utente(y.i).soldi += y.q }
  const rendi = async (c, perche, quali) => { const x = bot.db.leggi('scommesse', c), l = quali || x?.l; if (!l?.length) return; if (!quali) { x.l = []; x.id = '' } tocca(c); rimborsa(l); await bot.manda(c, `🎲 ${perche} Scommesse annullate, ho ridato le gemme a ${nomi(l)}.`, { auto: true }) }
  const foto = C => { C.base = new Map(); for (const i of bot.membri(C.chat)) { const u = bot.db.leggi('utente', i); if (u) C.base.set(i, u.soldi) } }

  /* ogni gioco che parte apre una corsa; quando si chiude si guarda chi ha vinto */
  const metti0 = bot.partite.set.bind(bot.partite), togli0 = bot.partite.delete.bind(bot.partite)
  bot.partite.set = (chat, g) => {
    const r = metti0(chat, g); if (g && typeof g === 'object' && corse.get(chat)?.g !== g) { const C = { chat, g, id: `${Date.now()}${Math.random()}`, t0: Date.now(), vinc: new Set(), scritto: new Set(), base: null }; g.idBet = C.id; corse.set(chat, C)
      if (bot.db.leggi('scommesse', chat)?.pre?.length) { const y = setTimeout(() => prenotate(C).catch(e => bot.guasto('scommessa', e, true)), bot.attesaBet ? 5 : 1500); y.unref?.() } } return r
  }
  bot.partite.delete = chat => {
    const g = bot.partite.get(chat), C = corse.get(chat); if (g && C?.g === g) { corse.delete(chat); finite.set(chat, C); C.fine = Date.now(); C.vera = !siScommette(g.nome) || !!(g.fase && g.vivi); C.parte = dentro(g); if (!C.parte.size) C.parte = new Set(C.scritto); const x = bot.db.leggi('scommesse', chat); if (x?.l?.length && x.id === C.id) { C.l = x.l; (x.sospese ||= []).push({ id: C.id, t: Date.now(), l: x.l }); x.l = []; x.id = ''; tocca(chat); const y = setTimeout(() => chiudi(C, 0).catch(e => bot.guasto('scommessa', e, true)), bot.attesaBet ?? 4000); y.unref?.() } } return togli0(chat)
  }
  bot.agganciaScommesse = () => { }
  /* le vittorie che il gioco dichiara: contano solo quelle di questa partita */
  bot.su('vittoria', m => { const st = bot.contesto.getStore(), a = corse.get(m.chat), f = finite.get(m.chat); for (const C of [a, f]) if (C && (C === a || Date.now() - C.fine < 15000) && (st?.partita ? st.partita === C.g : C === f || dentro(C.g).has(m.chi))) { C.vinc.add(m.chi); return } })
  const prenotate = async C => { const x = D(C.chat); if (corse.get(C.chat) !== C || !x.pre?.length) return; const l = x.pre; x.pre = []; if (x.l.length && x.id !== C.id) await rendi(C.chat, 'La partita di prima si era interrotta.'); x.id = C.id; x.l.push(...l); x.t = Date.now(); foto(C); tocca(C.chat); await bot.manda(C.chat, `🎲 *Scommesse in gioco*\n${l.map(y => `▸ ${bot.nome(y.i)}: ${tag(y.su)} ${frase(y.che, siScommette(C.g.nome))} · ${gr(y.q)} ${d}`).join('\n')}\n\nPer valere, deve giocare.`, { auto: true, menziona: l.map(y => y.su) }) }
  /* chi ha vinto: lo dice il gioco; se non lo dice, è chi ne è uscito con più gemme */
  const vincitori = C => {
    if (siScommette(C.g.nome)) return new Set(C.g.vivi()); if (C.g.vincitori?.length) return new Set(C.g.vincitori); if (C.vinc.size) return C.vinc; if (!C.base) return new Set()
    const messi = new Map(); for (const y of C.l) if (y.dopo) messi.set(y.i, (messi.get(y.i) || 0) + y.q); const g = [...C.parte].filter(i => C.base.has(i)).map(i => [i, (bot.db.leggi('utente', i)?.soldi ?? 0) - C.base.get(i) + (messi.get(i) || 0)]).sort((a, b) => b[1] - a[1]); return g.length && g[0][1] >= 30 ? new Set(g.filter(z => z[1] === g[0][1]).map(z => z[0])) : new Set()
  }
  const chiudi = async (C, volta) => {
    const { chat, g, l } = C, via = () => { const x = bot.db.leggi('scommesse', chat); if (x?.sospese) { x.sospese = x.sospese.filter(y => y.id !== C.id); tocca(chat) } }; if (!C.vera) { via(); return rendi(chat, 'La partita si è chiusa prima della fine.', l) }
    const V = vincitori(C), T = siScommette(g.nome); if (!V.size && !T && !g.presi) { if (!volta) { const y = setTimeout(() => chiudi(C, 1).catch(e => bot.guasto('scommessa', e, true)), bot.attesaBet ?? 6000); y.unref?.(); return } via(); return rendi(chat, 'Qui non è uscito un vincitore.', l) }
    via(); for (const i of V) C.parte.add(i); const n = C.parte.size, r = []; let persi = 0
    for (const y of l) {
      const speciale = PREMIO.includes(y.che); if (!C.parte.has(y.su) || speciale && !g.presi || !speciale && !V.size) { bot.utente(y.i).soldi += y.q; r.push(`↩️ ${tag(y.i)}: ${!C.parte.has(y.su) ? `${bot.nome(y.su)} non ha giocato` : 'qui non si poteva sapere'}, gemme ridate`); continue }
      const ok = speciale ? !!g.presi[y.che]?.includes(y.su) : V.has(y.su) === (y.che === 'vince'), v = ok ? Math.floor(y.q * quota(g.nome, n, y.che)) : 0; if (ok) bot.utente(y.i).soldi += v; else persi += y.q; bot.db.tocca('utente', y.i); r.push(`${ok ? '✅' : '❌'} ${tag(y.i)}: ${bot.nome(y.su)} ${frase(y.che, T)} · ${ok ? `+${gr(v - y.q)}` : `−${gr(y.q)}`} ${d}`)
    }
    const w = DIR(), q = Math.floor(persi / 10); let nota = ''; if (w.manuel && q) { bot.utente(w.manuel).soldi += q; w.preso += q; bot.db.tocca('sistema', 'diritti'); nota = `\n🎲 Diritti d’autore a ${tag(w.manuel)}: +${gr(q)} ${d}` }
    await bot.manda(chat, `🎲 *LA SCOMMESSA DI MANUEL*\n${T || !V.size ? '' : `Ha vinto ${[...V].slice(0, 5).map(i => bot.nome(i)).join(', ')}\n`}\n${r.join('\n')}${nota}\n\n${FIRMA}`, { auto: true, menziona: [...new Set([...l.map(y => y.i), ...(nota ? [w.manuel] : [])])] })
  }
  /* quello che resta appeso, per esempio dopo un riavvio, torna indietro */
  bot.ogniMinuto(async () => { for (const [c, x] of bot.db.tutti('scommesse')) { if (x.l?.length && bot.partite.get(c)?.idBet !== x.id && Date.now() - x.t > 15000) await rendi(c, 'La partita si è chiusa prima della fine.'); for (const y of [...(x.sospese || [])]) if (Date.now() - y.t > 60000) { x.sospese = x.sospese.filter(z => z !== y); await rendi(c, 'Non sono riuscito a vedere com’è finita.', y.l) } const v = (x.pre || []).filter(y => Date.now() - y.t > 9e5); if (v.length) { x.pre = x.pre.filter(y => !v.includes(y)); await rendi(c, 'È passato un quarto d’ora e nessuno ha aperto un gioco.', v) } } })
  const COME = () => `*${P()}scommetto @persona vince 500*\n*${P()}scommetto @persona perde 500*`
  const metti = async m => {
    const g = bot.partite.get(m.chat), T = siScommette(g?.nome), t = pulisci(m.resto).replace(/@\d+/g, ' '), x = D(m.chat), C = corse.get(m.chat), io = l => (l || []).filter(y => y.i === m.chi)
    if (/^\s*(?:annulla|togli)\b/.test(t)) { const l = io(x.pre); if (!l.length) stop(io(x.l).length ? '🎲 Il gioco è già partito: la scommessa resta.' : '🎲 Non hai scommesse da annullare.'); x.pre = x.pre.filter(y => y.i !== m.chi); rimborsa(l); tocca(m.chat); return m.rispondi(`🎲 Annullate: *${gr(l.reduce((a, y) => a + y.q, 0))}* ${d} di nuovo tue.`) }
    if (!m.resto.trim() && !m.cit) { const l = [...(x.pre || []), ...x.l]; return m.rispondi(`🎲 *LA SCOMMESSA DI MANUEL*\nPunti su chi vince o chi perde, in qualsiasi gioco. Indovini e vinci gemme, sbagli e le perdi.\n\n${COME()}\n\nA tombola anche: *ambo*, *terno*, *quaterna*, *cinquina*.\nPuoi farlo prima del gioco: vale per il prossimo.\nPer ripensarci: *${P()}scommetto annulla*${l.length ? `\n\n*Aperte adesso*\n${l.map(y => `▸ ${bot.nome(y.i)}: ${bot.nome(y.su)} ${frase(y.che, T)} · ${gr(y.q)} ${d}`).join('\n')}` : ''}\n\n${FIRMA}`) }
    const su = m.citati.find(i => !bot.isIo(i)) || (m.cit && !m.cit.io ? m.cit.chi || m.cit.da : null); if (!su) stop(`🎲 Tagga la persona su cui punti:\n${COME()}`)
    const pr = PREMIO.find(k => new RegExp(`\\b${k}\\b`).test(t)), si = /\b(?:non (?:muore|esce|crepa|perde)|si salva|salvo|salva|viv[eo]|sopravviv\w*|resiste|vinc\w*|tombola|primo|prima)\b/.test(t) && !/\bnon vinc\w*/.test(t), no = !si && /\b(?:muore|muori|morto|morta|crepa|esce|perd\w*|eliminat\w*|fuori|non vinc\w*)\b/.test(t), che = pr || (si ? 'vince' : no ? 'perde' : ''); if (!che) stop(`🎲 Vince o perde? Scrivi così:\n${COME()}`)
    const q = +(/\b(\d{1,9})\b/.exec(t.replace(/(\d)[.](?=\d{3}\b)/g, '$1'))?.[1] || 100); if (q < 10 || q > 10000) stop(`🎲 Si punta da 10 a 10.000 ${d}.`); if (su === m.chi && che === 'perde') stop('🎲 Su te stesso puoi puntare solo che vinci: se no perdi apposta.')
    if (g && (T ? g.fase && Date.now() - g.partita > (bot.tempoBet ?? 6e4) : !g.apre?.() && Date.now() - C.t0 > (bot.tempoBet ?? 6e4))) stop('🎲 Troppo tardi: si scommette prima dell’inizio o nel primo minuto. Questa gara è già avanti.'); if (T && g.fase && !g.p.has(su)) stop(`🎲 ${bot.nome(su)} non sta giocando.`); if (T && g.fase && g.vivi && !g.vivi().includes(su)) stop(`🎲 ${bot.nome(su)} è già fuori.`); if (pr && g && g.nome !== 'tombola') stop(`🎲 *${pr}* vale solo a tombola. Qui scrivi *vince* o *perde*.`); if (pr && g?.presi?.[pr]) stop(`🎲 *${pr}* è già uscito.`)
    if (g && x.id !== C.id) { if (x.l.length) await rendi(m.chat, 'La partita di prima si era interrotta.'); x.id = C.id; x.l = [] } const l = g ? x.l : x.pre ||= []; if (l.some(y => y.i === m.chi && y.su === su && (y.che === che || !pr && !PREMIO.includes(y.che)))) stop('🎲 Su questa persona hai già puntato.'); if (io(l).length >= 3) stop('🎲 Massimo tre scommesse a partita.'); if (m.u.soldi < q) stop(`💸 Hai solo *${gr(m.u.soldi)}* ${d}.`)
    if (g && !C.base) foto(C); m.u.soldi -= q; l.push({ i: m.chi, su, che, q, t: Date.now(), ...(g ? { dopo: 1 } : {}) }); x.t = Date.now(); tocca(m.chat); bot.db.tocca('utente', m.chi); const manca = g && dentro(g).size && !dentro(g).has(su)
    return m.rispondi(`🎲 *Scommessa presa*\n${m.nome} mette *${gr(q)}* ${d}: ${tag(su)} ${frase(che, T)}.\n\n${!g ? `Vale per il *prossimo gioco* che aprite qui, entro 15 minuti. Se ${bot.nome(su)} non gioca, le gemme tornano a te.` : manca ? `${bot.nome(su)} non è ancora dentro: deve scrivere *io*. Se non gioca, le gemme tornano a te.` : STORIE.has(g.nome) ? `Se indovini ne riprendi *${gr(q * 2)}*.` : `Quanto vinci dipende da quanti giocano: più sono, più paga chi punta su *${T ? 'si salva' : 'vince'}*.`}\n${FIRMA}`, { menziona: [su] })
  }
  bot.cmd(['scommetto', 'scommessa', 'scommetti', 'manuel'], { cat: 'giochi', gruppo: 1, pausa: 1, desc: 'Punta su chi vince o chi perde, in qualsiasi gioco', uso: '@persona vince 500' }, metti)
  /* come lo scriverebbe chiunque: «scommetto che @lula perde 500 gemme», e anche «.tombola scommetto @lula perde 500» */
  bot.ogniMessaggio(async m => {
    if (!m.gruppo || m.raw.key.fromMe || !m.testo) return; const C = corse.get(m.chat); if (C && !m.testo.startsWith(P()) && !bot.isIo(m.chi) && C.scritto.size < 300) C.scritto.add(m.chi); if (!m.citati.length) return
    const due = m.testo.startsWith(P()) && /^\S+\s+(?:scom+et+o|scom+es+a|scom+et+i)\b\s*(.*)$/is.exec(m.testo), nome = due && pulisci(m.testo.slice(P().length).split(/\s/)[0]), k = due && bot.alias.get(nome)
    if (k && ['giochi', 'serate', 'unici'].includes(k.cat) && k.nome !== 'scommetto') { if (bot.partite.has(m.chat)) { m.testo = `${P()}scommetto ${due[1]}`; return } const r = m.resto, a = m.arg; m.resto = due[1]; m.arg = due[1].split(/\s+/); try { await metti(m) } catch (e) { if (!e.perUtente) throw e; await m.rispondi(e.message); return false } m.resto = r; m.arg = a; m.testo = P() + nome; return }
    if (/^(?:io )?scom+et+o\b/.test(pulisci(m.testo)) && /\b(?:vinc|perd|muor|salv|esce|ambo|terno|quaterna|cinquina|tombola)/.test(pulisci(m.testo))) m.testo = `${P()}scommetto ${m.testo.replace(/^\s*(?:io\s+)?\S+/i, '').trim()}`
  }, true)
  /* i diritti dei tavoli da gioco: chi li ha inventati prende il 10% di quello che gli altri ci perdono, e lo paga il banco */
  const TAV = { poker: 'poker', blackjack: 'blackjack' }, DT = () => bot.db.doc('sistema', 'diritti-tavoli', { chi: '', preso: 0 })
  bot.firmaTavoli = '_💡 Idea di Arianne_'
  bot.dirittiTavolo = perdite => { const w = DT(), q = w.chi ? Math.floor(perdite.reduce((a, [i, n]) => a + (i !== w.chi && n > 0 ? n : 0), 0) / 10) : 0; if (!q) return null; bot.utente(w.chi).soldi += q; w.preso += q; bot.db.tocca('sistema', 'diritti-tavoli'); return { chi: w.chi, testo: `\n💡 Diritti d’autore a ${tag(w.chi)}: +${num(q)} ${d}` } }
  const tavoli = m => { const w = DT(); if (!m.citati.length && !m.cit) return m.rispondi(w.chi ? `🃏 I diritti di poker e blackjack sono di *${bot.nome(w.chi)}*. Finora ha preso *${num(w.preso)}* ${d}.` : `🃏 Non li ha ancora nessuno. Scrivi *${P()}diritti @persona poker*.`); const i = m.persona(); if (w.chi !== i) { w.chi = i; w.preso = 0 } bot.db.tocca('sistema', 'diritti-tavoli'); return m.scrivi(`🃏 *DIRITTI D’AUTORE*\n\n*Poker* e *Blackjack* sono un’idea di ${tag(i)}.\nDa oggi, quando giocate insieme, il *10%* di quello che perdete va a chi li ha inventati. Lo paga il banco, a voi non toglie niente in più.\n\nPer giocare: *${P()}poker* o *${P()}blackjack*`, { menziona: [i] }) }
  bot.cmd(['diritti'], { cat: 'proprietario', owner: 1, gruppo: 1, desc: 'Dai i diritti di un gioco a chi l’ha inventato', uso: '@persona poker' }, m => { if (m.arg.some(a => TAV[pulisci(a)])) return tavoli(m); const w = DIR(); if (!m.citati.length && !m.cit) return m.rispondi(w.manuel ? `🎲 I diritti della scommessa sono di *${bot.nome(w.manuel)}*. Finora ha preso *${num(w.preso)}* ${d}.` : `🎲 Non li ha ancora nessuno. Scrivi *${P()}diritti @persona*.`); const i = m.persona(); w.manuel = i; bot.db.tocca('sistema', 'diritti'); return m.scrivi(`🎲 *DIRITTI D’AUTORE*\n\nLa *Scommessa di Manuel* è un’idea di ${tag(i)}.\nDa oggi, ogni volta che qualcuno perde una scommessa, il *10%* va a chi l’ha inventata.\n\nPer giocare: *${P()}scommetto @persona perde 500*`, { menziona: [i] }) })
}
