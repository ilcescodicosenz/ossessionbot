// Il campionato del Gran Premio e l'officina: punti a ogni gara, coppa la domenica sera, macchine da migliorare con le gemme.
import { AUTO } from '../carta7.js'
import { tag, num, attendi } from '../util.js'
import { stop } from '../core.js'
export const PUNTI = [10, 8, 6, 5, 4, 3, 2, 1], BOT = '🤖', MAX_LIV = 5
export const PEZZI = { motore: { emo: '⚙️', dice: 'più veloce quando c’è il sole' }, gomme: { emo: '🛞', dice: 'più tenuta con pioggia, neve e fango' }, turbo: { emo: '🔥', dice: 'una spinta in più con ogni tempo' } }
export const COLORI = { rosso: '#ff4d4d', blu: '#2f6bff', azzurro: '#35e0f2', verde: '#3ecf6a', giallo: '#ffe14d', arancione: '#ff8a1f', rosa: '#ff6fa5', viola: '#a58bff', bianco: '#f4f4f8', nero: '#2a2833', oro: '#d9a520' }
export const costo = (p, liv) => (p === 'turbo' ? 600 : 400) * (liv + 1)
/** quanto spinge una macchina: quella adatta al tempo ha sempre un vantaggio vero, l'officina aiuta ma non decide */
export const spinta = (liv = {}, forte, tempo) => (forte ? 1.35 : 1) * (1 + (liv.turbo || 0) * .025 + ((tempo === 'sole' ? liv.motore : liv.gomme) || 0) * .045)
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', sett = g => { const x = new Date(g + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7); return x.toISOString().slice(0, 10) }, domenica = g => new Date(g + 'T12:00:00Z').getUTCDay() === 0, nome = i => i === BOT ? bot.cfg.nome || 'Il bot' : bot.nome(i), chi = i => i === BOT ? `*${nome(i)}* 🤖` : tag(i), foto = i => Promise.race([bot.foto(i).catch(() => null), attendi(bot.attesaFoto ?? 3000).then(() => null)])
  const vuoto = w => ({ w, pt: {}, vinte: {}, gare: 0, oggi: 0, giorno: '', fatto: '' })
  const D = c => { const w = sett(bot.oraLocale().giorno), x = bot.db.doc('campionato', c, { ...vuoto(w), albo: [] }); if (x.w !== w) { if (!x.fatto && x.gare) x.sospeso = { pt: x.pt, gare: x.gare }; Object.assign(x, vuoto(w)); bot.db.tocca('campionato', c) } return x }
  const lista = pt => Object.entries(pt).sort((a, b) => b[1] - a[1] || (a[0] === BOT) - (b[0] === BOT)), vivi = (c, pt) => lista(pt).filter(([i]) => i === BOT || bot.parte(c, i))
  const GARE_AL_GIORNO = 12
  /* chiamata a fine gara: dà i punti e dice perché, se non valgono */
  bot.puntiGara = (chat, ord, pari = 1) => {
    const x = D(chat), g = bot.oraLocale().giorno; if (x.giorno !== g) Object.assign(x, { giorno: g, oggi: 0 }); if (ord.filter(i => i !== BOT).length < 2) return { pt: new Map(), nota: 'Da soli contro il bot non si prendono punti: per il campionato servono almeno due persone.' }
    if (x.fatto) return { pt: new Map(), nota: 'Il campionato di questa settimana è chiuso. Da lunedì si riparte da zero.' }; if (x.oggi >= GARE_AL_GIORNO) return { pt: new Map(), nota: `Oggi avete già corso ${GARE_AL_GIORNO} gare valide. Domani si torna a fare punti.` }
    const doppi = domenica(g) ? 2 : 1, pt = new Map(ord.map((i, k) => [i, (PUNTI[k < pari ? 0 : k] || 1) * doppi])); for (const [i, v] of pt) x.pt[i] = (x.pt[i] || 0) + v; for (const i of ord.slice(0, pari)) x.vinte[i] = (x.vinte[i] || 0) + 1; x.gare++; x.oggi++; bot.db.tocca('campionato', chat)
    const l = vivi(chat, x.pt), [a, b] = l, chi2 = i => ord.includes(i) ? chi(i) : `*${nome(i)}*`; return { pt, nota: `${doppi > 1 ? '🔥 *Domenica, punti doppi!*\n' : ''}🏆 In testa al campionato: ${chi2(a[0])} con *${a[1]}* punti${b ? `, dietro ${chi2(b[0])} a *${a[1] - b[1]}*` : ''}` }
  }
  const quadro = async (chat, l, titolo, sotto) => { try { const r = l.slice(0, 8); return await bot.carta?.tabellone(await Promise.all(r.map(async ([i, v]) => ({ id: i, nome: nome(i), bot: i === BOT, foto: i === BOT ? null : await foto(i), punti: v, auto: i === BOT ? 0 : (bot.utente(i).auto || 1) - 1, colore: i === BOT ? '#35e0f2' : bot.utente(i).verniceGP }))), titolo, sotto) } catch (e) { bot.log('errore', 'tabellone: ' + e.message); return null } }
  const mostra = (chat, img, t, men) => bot.manda(chat, img ? { image: img, caption: t } : t, { menziona: men.filter(i => i !== BOT), auto: true })
  bot.cmd(['campionato', 'classificagp', 'mondiale'], { cat: 'serate', gruppo: 1, pausa: 20, desc: 'La classifica del Gran Premio: coppa ogni domenica sera' }, async m => {
    if (await scade(m.chat)) return; const x = D(m.chat), l = vivi(m.chat, x.pt), albo = x.albo.slice(-3).reverse(); const regole = `Punti a ogni gara: *10, 8, 6, 5, 4, 3, 2, 1*. La domenica valgono *doppio*.\nLa coppa si dà domenica alle *21:30*: *3000*, *1500* e *700* gemme.`
    if (!l.length) return m.rispondi(`🏆 *CAMPIONATO*\n\nQuesta settimana nessuno ha ancora fatto punti. Il primo posto è libero.\n\n${regole}\n\nSi comincia con *${P()}granpremio*`)
    const t = `🏆 *CAMPIONATO*, ${x.gare} ${x.gare === 1 ? 'gara' : 'gare'}\n\n${l.slice(0, 15).map(([i, v], k) => `${['🥇', '🥈', '🥉'][k] || k + 1 + '.'} ${chi(i)}  *${v}*${x.vinte[i] ? `  (${x.vinte[i]} ${x.vinte[i] === 1 ? 'vinta' : 'vinte'})` : ''}`).join('\n')}${albo.length ? `\n\n📜 *Ultimi campioni*\n${albo.map(q => `${nome(q.i)}, ${q.p} punti`).join('\n')}` : ''}\n\n${regole}\n\n*${P()}granpremio* per correre · *${P()}officina* per la macchina`
    return mostra(m.chat, await quadro(m.chat, l, 'Campionato', `${x.gare} ${x.gare === 1 ? 'gara corsa' : 'gare corse'}, la coppa è domenica sera`), t, l.slice(0, 15).map(q => q[0]))
  })
  /* la premiazione: il bot può arrivare primo, ma la coppa e le gemme restano alle persone */
  const premia = async (chat, { pt, gare }) => {
    const l = vivi(chat, pt), veri = l.filter(q => q[0] !== BOT); if (veri.length < 2) return false; const [i, p] = veri[0], x = D(chat), pr = [3000, 1500, 700]; veri.slice(0, 3).forEach(([j], k) => { bot.utente(j).soldi += pr[k]; bot.utente(j).xp += 100 - k * 30 }); bot.utente(i).coppe = (bot.utente(i).coppe || 0) + 1; x.albo.push({ i, p, w: x.w }); x.albo = x.albo.slice(-20); bot.db.tocca('campionato', chat)
    let img = null; try { img = await bot.carta?.coppa({ id: i, nome: nome(i), foto: await foto(i) }, p, bot.utente(i).coppe) } catch (e) { bot.log('errore', 'coppa: ' + e.message) }
    await mostra(chat, img, `🏆 *CAMPIONE DELLA SETTIMANA*\n\n${gare} ${gare === 1 ? 'gara' : 'gare'}, ${l.length} piloti, un solo nome: ${chi(i)}\n\n${veri.slice(0, 3).map(([j, v], k) => `${['🥇', '🥈', '🥉'][k]} ${chi(j)}  *${v}* punti  *+${num(pr[k])}* ${d}`).join('\n')}${l[0][0] === BOT ? '\n\n🤖 _In realtà ho fatto più punti io. La coppa ve la lascio, ma sapevatelo._' : ''}\n\nDa lunedì si riparte da zero: *${P()}granpremio*`, veri.slice(0, 3).map(q => q[0])); return true
  }
  /* nei gruppi dove il bot non parla da solo la coppa si consegna quando qualcuno guarda la classifica */
  const scade = async id => { const x = D(id), o = bot.oraLocale(); if (x.sospeso) { const s = x.sospeso; delete x.sospeso; bot.db.tocca('campionato', id); return premia(id, s) } if (domenica(o.giorno) && !x.fatto && x.gare && (o.h > 21 || o.h === 21 && o.min >= 30)) { x.fatto = o.giorno; bot.db.tocca('campionato', id); return premia(id, x) } return false }
  bot.premiazione = async () => {
    const o = bot.oraLocale(); if (o.h < 10 || o.h > 22) return; for (const id of bot.gruppi.keys()) {
      if (!bot.daSolo(id, 'animatore') || bot.bacheca(id) || bot.gruppi.get(id).announce || bot.partite.has(id) || !bot.db.leggi('campionato', id)) continue; try { await scade(id) } catch (e) { bot.log('errore', 'campionato: ' + e.message) }
    }
  }
  bot.ogniMinuto(() => bot.premiazione())

  /* ========== L'OFFICINA ========== */
  const liv = u => u.officina ||= { motore: 0, gomme: 0, turbo: 0 }
  bot.cmd(['officina', 'meccanico', 'potenzia'], { cat: 'serate', pausa: 4, desc: 'Migliora la tua macchina con le gemme: motore, gomme, turbo, colore', uso: 'motore' }, async m => {
    const a = m.resto.toLowerCase().trim().split(/\s+/).filter(Boolean), u = m.u; if (!u.auto) stop(`🔧 Prima scegli la tua macchina: *${P()}garage*, poi per esempio *${P()}garage 3*`)
    const L = liv(u), A = AUTO[u.auto - 1], p = Object.keys(PEZZI).find(k => a[0] === k || k === 'gomme' && a[0] === 'gomma'), c = a[0] === 'colore' || COLORI[a[0]] ? COLORI[a[0]] ? a[0] : a[1] : null; let fatto = ''
    if (p) { if (L[p] >= MAX_LIV) stop(`${PEZZI[p].emo} Il ${p === 'gomme' ? 'livello delle gomme' : p} è già al massimo.`); const q = costo(p, L[p]); if (u.soldi < q) stop(`${d} Servono *${num(q)}* gemme, ne hai *${num(u.soldi)}*. Vincine un po’ con *${P()}giochi*.`); u.soldi -= q; L[p]++; fatto = `${PEZZI[p].emo} *${p[0].toUpperCase() + p.slice(1)}* al livello *${L[p]}*, *-${num(q)}* ${d}\n\n` }
    else if (c !== null) { if (!COLORI[c]) stop(`🎨 Colori: ${Object.keys(COLORI).join(', ')}.\nEsempio: *${P()}officina colore viola*`); const q = c === 'oro' ? 2000 : 250; if (u.verniceGP === COLORI[c]) stop('🎨 È già di quel colore.'); if (u.soldi < q) stop(`${d} La vernice costa *${num(q)}* gemme, ne hai *${num(u.soldi)}*.`); u.soldi -= q; u.verniceGP = COLORI[c]; fatto = `🎨 Riverniciata: *${c}*, *-${num(q)}* ${d}\n\n` }
    else if (a.length) stop(`🔧 Scrivi *${P()}officina motore*, *gomme*, *turbo* oppure *colore rosso*.`)
    const t = `${fatto}🔧 *OFFICINA*\n${A.emo} ${A.nome} di *${m.nome}*\n\n${Object.entries(PEZZI).map(([k, v]) => `${v.emo} *${k}*  ${'▰'.repeat(L[k])}${'▱'.repeat(MAX_LIV - L[k])}  ${L[k] < MAX_LIV ? num(costo(k, L[k])) + ' ' + d : 'al massimo'}\n_${v.dice}_`).join('\n')}\n🎨 *colore*  250 ${d}, oro 2.000 ${d}\n\nHai *${num(u.soldi)}* ${d}\nPer comprare: *${P()}officina motore*`, img = await bot.carta?.officina(u.auto - 1, u.verniceGP, L, { id: m.chi, nome: m.nome, foto: await foto(m.chi) }).catch(e => { bot.log('errore', 'officina: ' + e.message); return null }); return m.rispondi(img ? { image: img, caption: t } : t)
  })
}
