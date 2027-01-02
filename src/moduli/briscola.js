// La briscola: in due, in tre o a coppie, oppure contro il bot. Mazzo corto da 24 carte, così si finisce in pochi minuti.
import { stop } from '../core.js'
import { tag, mescola, num, pulisci } from '../util.js'
const SEMI = { d: ['denari', '🪙'], c: ['coppe', '🏆'], s: ['spade', '🗡️'], b: ['bastoni', '🪵'] }, NOMI = { 1: 'Asso', 2: 'Due', 3: 'Tre', 4: 'Quattro', 5: 'Cinque', 6: 'Sei', 7: 'Sette', 8: 'Fante', 9: 'Cavallo', 10: 'Re' }, PUNTI = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 }, FORZA = [2, 4, 5, 6, 7, 8, 9, 10, 3, 1]
export const dillo = c => `${NOMI[c.n]} di ${SEMI[c.s][0]} ${SEMI[c.s][1]}`, valore = c => PUNTI[c.n] || 0
/** chi prende: la briscola più alta, se no la più alta del primo seme giocato */
export const prende = (terra, br) => { const s = terra.some(x => x.c.s === br) ? br : terra[0].c.s; return terra.filter(x => x.c.s === s).sort((a, b) => FORZA.indexOf(b.c.n) - FORZA.indexOf(a.c.n))[0] }
export const mazzetto = intero => [...'dcsb'].flatMap(s => (intero ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [1, 3, 7, 8, 9, 10]).map(n => ({ s, n })))
/** il bot gioca pulito: guarda solo la sua mano e il tavolo */
export const mossaBot = (mano, terra, br) => {
  const costo = c => valore(c) * 3 + (c.s === br ? 14 : 0) + FORZA.indexOf(c.n) / 2, l = [...mano].sort((a, b) => costo(a) - costo(b)); if (!terra.length) return l[0]
  const piatto = terra.reduce((a, x) => a + valore(x.c), 0), vince = l.filter(c => prende([...terra, { c, io: 1 }], br).io), liscia = vince.filter(c => c.s !== br).sort((a, b) => valore(b) - valore(a))[0]; if (liscia && piatto + valore(liscia) > 1) return liscia; return piatto >= 10 && vince[0] || l[0]
}
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', BOT = 'bot', dice = (m, t, men = []) => bot.manda(m.chat, t, { menziona: men, auto: true }), con = async (m, p, t, men = []) => { const i = await p?.catch(e => { bot.log('errore', 'briscola: ' + e.message); return null }); return bot.manda(m.chat, i ? { image: i, caption: t, ...(men.length ? { mentions: men.map(x => bot.jidMenzione(m.chat, x)) } : {}) } : t, { menziona: men, auto: true }) }
  const fra = (g, sec, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { bot.guasto('carte', e); g.via() }) }, sec * 1000); g.timer.unref?.() }, conPrivato = () => !!(bot.cfg.privatoRisposte || bot.cfg.privatoAltri)
  const elenco = l => l.map((c, i) => `*${i + 1}* · ${dillo(c)}`).join('\n'), mani = new Map(); bot.maniSegrete ??= []
  bot.maniSegrete.push(async chi => { for (const [, t] of mani) if (t.g.vivo()) { const x = t.mano(chi); if (x) return x } return null })

  const gioca = async (m, g, chi, { solo = 0, intero = false } = {}) => {
    const n = chi.length, coppie = n === 4; let mazzo = mescola(mazzetto(intero)); if (n === 3 && intero) mazzo.splice(mazzo.findIndex(c => c.n === 2), 1)
    const M = new Map(chi.map(i => [i, []])), lato = i => coppie ? chi.indexOf(i) % 2 : chi.indexOf(i), punti = Array(coppie ? 2 : n).fill(0), nome = i => i === BOT ? bot.cfg.nome : bot.nome(i), sq = k => coppie ? `${nome(chi[k])} e ${nome(chi[k + 2])}` : nome(chi[k]), vista = new Map(), assenti = new Map(), briscola = mazzo[0], br = briscola.s; let terra = [], primo = 0, presa = 1, turno = null
    const pesca = i => { const c = mazzo.pop(); if (c) M.get(i).push(c) }, segna = () => punti.map((p, k) => ({ nome: nome(chi[k]) + (coppie ? ' +1' : ''), n: p })); for (let k = 0; k < 3; k++) for (const i of chi) pesca(i)
    const tavolo = mano => bot.carta?.briscolaTavolo({ terra: terra.map(x => ({ c: x.c, nome: nome(x.i) })), briscola: mazzo.length ? briscola : null, mazzo: mazzo.length, punti: segna(), titolo: `Presa ${presa}`, mano: mano && [...mano] }), testoMano = i => `🤫 *LA TUA MANO*\n${elenco(M.get(i)) || 'Finite.'}\n\nBriscola: *${SEMI[br][0]}* ${SEMI[br][1]}\nNel gruppo scrivi il numero della carta.`
    /* chi ha già chiesto le carte in privato se le ritrova aggiornate nello stesso messaggio: niente messaggi nuovi */
    const rinfresca = async i => { const v = vista.get(i); if (v) await bot.manda(v.chat, { text: testoMano(i), edit: v.key }).catch(() => vista.delete(i)) }
    if (!solo) mani.set(m.chat, { g, mano: i => M.has(i) ? { testo: testoMano(i), img: M.get(i).length ? bot.carta?.briscolaMano([...M.get(i)], briscola, `Briscola: ${SEMI[br][0]}`) : null, salva: (chat, key) => vista.set(i, { chat, key }) } : null }); const via = g.via; g.via = () => { if (mani.get(m.chat)?.g === g) mani.delete(m.chat); via() }; g.vivi = () => chi
    const fine = async () => {
      const max = Math.max(...punti), w = punti.map((p, k) => k).filter(k => punti[k] === max), pari = w.length > 1, vinc = pari ? [] : chi.filter(i => lato(i) === w[0]), cap = !pari && punti.every((p, k) => k === w[0] || !p); g.via(); let premio = ''
      if (solo) { const u = bot.utente(m.chi); if (pari) { u.soldi += solo; premio = '🤝 Pari: ti ridò la puntata.' } else if (vinc[0] === m.chi) { u.soldi += solo * (cap ? 4 : 2); u.xp += 20; premio = `🏆 Hai vinto *${num(solo * (cap ? 3 : 1))}* ${d}${cap ? ' · *cappotto!*' : ''}` } else premio = `😎 Vinco io. Persi *${num(solo)}* ${d}.` }
      else { const v = (300 + n * 100) * (cap ? 2 : 1); for (const i of vinc) { bot.utente(i).soldi += v; bot.utente(i).xp += 25 } premio = pari ? '🤝 *Pari.* Nessuno offre il caffè.' : `🏆 ${vinc.map(tag).join(' e ')} +*${num(v)}* ${d}${vinc.length > 1 ? ' a testa' : ''}${cap ? '\n🧥 *CAPPOTTO!* Agli altri zero punti.' : ''}` }
      await dice(m, `🃏 *FINE PARTITA*\n\n${punti.map((p, k) => [p, k]).sort((a, b) => b[0] - a[0]).map(([p, k]) => `▸ ${sq(k)}: *${p}*`).join('\n')}\n\n${premio}\n\nRivincita: *${P()}briscola${solo ? ' ' + solo : ''}*`, vinc.filter(i => i !== BOT)); if (vinc.length && vinc[0] !== BOT) await bot.emetti('vittoria', { ...m, chi: vinc[0], u: bot.utente(vinc[0]) })
    }
    const tocca = async (prima = '') => {
      const i = chi[(primo + terra.length) % n]; if (i === BOT) return cala(i, M.get(i).indexOf(mossaBot(M.get(i), terra, br)), prima); turno = i; { const q = presa; bot.drittaTurno?.(m.chat, 'Briscola', i, chi, () => { if (turno !== i || presa !== q || !g.vivo()) return ''; const c = mossaBot(M.get(i), terra, br); return `scrivi *${M.get(i).indexOf(c) + 1}* (${dillo(c)})` }, true) }
      const testa = `${prima}${terra.length ? `A terra: ${terra.map(x => dillo(x.c)).join(' · ')}\n` : ''}👉 ${tag(i)}, tocca a te. Scrivi *${M.get(i).map((_, k) => k + 1).join('*, *')}*.`
      if (solo) await con(m, tavolo(M.get(i)), `${testa}\n\n${elenco(M.get(i))}`, [i]); else if (presa === 1 && !terra.length) await con(m, tavolo(), testa, [i]); else await dice(m, testa, [i])
      fra(g, bot.attesaPoker ?? (assenti.get(i) > 1 ? 8 : 45), async () => { if (turno !== i) return; assenti.set(i, (assenti.get(i) || 0) + 1); const l = M.get(i), c = [...l].sort((a, b) => valore(a) - valore(b) || (a.s === br) - (b.s === br))[0]; await cala(i, l.indexOf(c), `⏱️ ${nome(i)} dorme: gioco io la sua carta.\n`) })
    }
    const cala = async (i, k, prima = '') => {
      turno = null; clearTimeout(g.timer); const [c] = M.get(i).splice(k, 1); terra.push({ c, i }); if (!solo) void rinfresca(i); if (terra.length < n) return tocca(prima)
      const w = prende(terra, br), v = terra.reduce((a, x) => a + valore(x.c), 0); punti[lato(w.i)] += v; const img = solo ? null : tavolo(); primo = chi.indexOf(w.i); const t = `${prima}${terra.map(x => `▸ ${nome(x.i)}: ${dillo(x.c)}`).join('\n')}\n✋ Prende *${nome(w.i)}*${v ? ` · *+${v}*` : ', ma non vale niente'}\n\n`
      if (mazzo.length) for (let q = 0; q < n; q++) pesca(chi[(primo + q) % n]); terra = []; const finito = ![...M.values()].some(l => l.length); if (!solo) for (const x of chi) void rinfresca(x)
      if (finito) { await con(m, img, t.trim()); return fra(g, bot.attesaCarte ?? 3, fine) } presa++; if (solo) return tocca(t); await con(m, img, t.trim()); return fra(g, bot.attesaCarte ?? 2, () => tocca())
    }
    g.testo = async (x, t) => { if (x.chi !== turno || !/^[1-3]$/.test(t) || !M.get(turno)[t - 1]) return; assenti.delete(x.chi); await cala(x.chi, t - 1) }
    if (solo) return tocca(`🃏 *BRISCOLA* contro di me\nBriscola: *${SEMI[br][0]}* ${SEMI[br][1]}\n\n`)
    const link = bot.cfg.numeroBot ? `https://wa.me/${bot.cfg.numeroBot}?text=${encodeURIComponent(P() + 'mano')}` : ''
    await dice(m, `🃏 *SI GIOCA*\n${coppie ? `${sq(0)}\ncontro\n${sq(1)}` : chi.map(nome).join(' contro ')}\n\nBriscola: *${SEMI[br][0]}* ${SEMI[br][1]}\n\nLe tue carte le vedi solo tu. Tocca qui e premi invio:\n${link || `scrivimi in privato *${P()}mano*`}\nPoi si aggiornano da sole in quel messaggio.\n\nAvete 25 secondi per guardarle.`, chi); fra(g, bot.attesaCarte ?? 25, () => tocca())
  }

  bot.cmd(['briscola', 'briscolone'], { cat: 'serate', gruppo: 1, pausa: 10, desc: 'Briscola con le carte disegnate: tra voi o contro di me', uso: '100' }, async m => {
    const intero = /inter[ao]|lunga/.test(pulisci(m.resto)), q = Math.floor(+String(m.arg.find(x => /^\d/.test(x)) || '').replace(/\./g, ''))
    if (q) { if (q < 10) stop(`Si punta da 10 ${d} in su: *${P()}briscola 100*`); if (m.u.soldi < q) stop(`💸 Hai *${num(m.u.soldi)}* ${d}, non bastano.`); const g = bot.gara(m, 900, () => g.via()); g.nome = 'briscola'; m.u.soldi -= q; g.puntate = () => [[m.chi, q]]; return gioca(m, g, bot.fortunato?.(m) || Math.random() < .5 ? [m.chi, BOT] : [BOT, m.chi], { solo: q }) }
    if (!conPrivato()) stop(`🃏 La briscola tra voi ha bisogno delle carte segrete in privato, che adesso sono spente.${m.owner ? `\nPer accenderle scrivimi in privato: *${P()}privato risposte*` : ''}\n\nIntanto puoi sfidare me: *${P()}briscola 100*`)
    return bot.tavolo(m, { nome: 'briscola', min: 2, max: 4, emo: '🃏', testo: `🃏 *BRISCOLA*\nIn *due*, in *tre* o in *quattro* a coppie.\n\nLe carte le vedi solo tu, in privato. Quando tocca a te scrivi qui *1*, *2* o *3*.\n${intero ? 'Mazzo intero, 40 carte.' : `Mazzo corto da 24 carte: si finisce in pochi minuti. Quello intero: *${P()}briscola intera*`}\n\nDa solo contro di me: *${P()}briscola 100*` }, g => gioca(m, g, mescola([...g.p.keys()]), { intero }))
  })
}
