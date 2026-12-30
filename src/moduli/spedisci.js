// Dal privato al gruppo giusto senza giri: riconosce il gruppo dal nome, dal soprannome o dal suo link, e l'ultimo invio si può annullare.
import { stop } from '../core.js'
import { distanza, pulisci } from '../util.js'
const VUOTE = new Set(['e', 'di', 'a', 'in', 'il', 'la', 'del', 'della', 'ed', 'al', 'gruppo']), nudo = t => pulisci(String(t || '').normalize('NFKC')).replace(/[^a-z0-9]+/g, ' ').trim()
const simile = (w, s) => w === s || w.length > 2 && s.startsWith(w) || s.length > 3 && w.startsWith(s) || w.length > 4 && s.length > 4 && distanza(w, s) < 2
/** cerca un gruppo all'inizio di una frase. forte: due parole, i due punti, un soprannome. certo: basta per mandare subito */
export function trovaGruppo(testo, gruppi, soprannomi = {}) {
  const t = String(testo || ''), via = /^\s*(?:(?:nel|al|sul|in|per il|a)\s+)?gruppo\s+/i.exec(t)?.[0] || '', T = t.slice(via.length), pezzi = [...T.matchAll(/\S+/g)].slice(0, 7); if (!pezzi.length) return null
  const fine = k => { const p = pezzi[k - 1]; return p.index + p[0].length }, resto = k => T.slice(fine(k)).replace(/^[\s:;,–—-]+/, '').trim(), segno = k => /[:;,]$/.test(pezzi[k - 1][0]) || /^\s*(?:[:;–—-]|\n)/.test(T.slice(fine(k))), S = gruppi.map(g => ({ id: g.id, w: nudo(g.subject).split(' ').filter(x => x && !VUOTE.has(x)) }))
  const nick = nudo(pezzi[0][0]).replace(/ /g, ''); if (nick && Object.hasOwn(soprannomi, nick) && gruppi.some(g => g.id === soprannomi[nick])) return { chat: soprannomi[nick], resto: resto(1), certo: true, forte: true }
  for (let k = pezzi.length; k > 0; k--) {
    const w = pezzi.slice(0, k).flatMap(p => nudo(p[0]).split(' ')).filter(x => x && !VUOTE.has(x)), ultimo = nudo(pezzi[k - 1][0]); if (!w.length || !ultimo || VUOTE.has(ultimo) || /https?:/i.test(pezzi[k - 1][0]) || pezzi.slice(0, k - 1).some(p => /[:;]$/.test(p[0])) || w.every(x => x.length < 3)) continue
    const l = S.filter(g => { const q = [...g.w]; return w.every(x => { const i = q.findIndex(s => simile(x, s)); if (i < 0) return false; q.splice(i, 1); return true }) }); if (!l.length) continue
    const pari = l.filter(g => g.w.length === w.length), uno = l.length === 1 ? l[0] : pari.length === 1 ? pari[0] : null, r = resto(k), sep = segno(k); if (!uno) return sep || !r || w.length > 1 ? { dubbi: l.map(g => g.id), resto: r } : null
    const forte = w.length > 1 || sep || !!via, certo = forte || /^https?:/i.test(r) || uno.w.length === 1 && w[0] === uno.w[0]; return { chat: uno.id, resto: r, certo, forte, intero: !r }
  }
  return null
}
export default bot => {
  const P = () => bot.cfg.prefisso, N = () => bot.db.doc('sistema', 'nomigruppi', { l: {} }), nome = c => bot.gruppi.get(c)?.subject || 'gruppo', codici = new Map(), CODICE = /https?:\/\/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{15,30})\S*/i
  const daLink = async t => { const x = CODICE.exec(t || ''); if (!x) return null; if (!codici.has(x[1])) { let id = ''; try { let h; const i = await Promise.race([bot.sock.groupGetInviteInfo(x[1]), new Promise((_, no) => { h = setTimeout(() => no(Error('troppo lento')), bot.attesaLink ?? 6000) })]).finally(() => clearTimeout(h)); id = i?.id || '' } catch (e) { bot.log('rete', 'link: ' + e.message); return null } codici.set(x[1], id); if (codici.size > 200) codici.delete(codici.keys().next().value) } const id = codici.get(x[1]); return id && bot.gruppi.has(id) ? { chat: id, link: x[0] } : null }
  /** dove va: prima il nome scritto davanti, poi il link di un suo gruppo */
  bot.destinazione = async testo => { const g = trovaGruppo(testo, bot.chatPossibili(), N().l); if (g) return g; const l = await daLink(testo); return l ? { chat: l.chat, resto: testo.trim() /* il link resta nel messaggio: è proprio quello che si vuole mandare */, certo: true, forte: true, link: true } : null }
  bot.cmd(['chiamagruppo', 'nomecorto'], { cat: 'proprietario', owner: 1, gruppo: 1, desc: 'Un nome corto per un gruppo, da usare quando mandi messaggi dal privato', uso: 'cs' }, m => {
    const D = N(), a = nudo(m.resto).replace(/ /g, ''), miei = Object.entries(D.l).filter(x => x[1] === m.chat).map(x => x[0]); if (!a) return m.rispondi(`🏷️ *${nome(m.chat)}*${miei.length ? ` lo chiami: *${miei.join('*, *')}*` : ' non ha ancora un nome corto'}.\nPer darglielo: *${P()}chiamagruppo cs*`); if (a === 'via') { for (const k of miei) delete D.l[k]; bot.db.tocca('sistema', 'nomigruppi'); return m.rispondi('🏷️ Tolto.') }
    if (a.length < 2 || a.length > 20) stop('Da 2 a 20 lettere.'); D.l[a] = m.chat; bot.db.tocca('sistema', 'nomigruppi'); return m.rispondi(`🏷️ Fatto: *${a}* è *${nome(m.chat)}*.\nDa qui in privato: *${P()}tag ${a} ciao a tutti*`)
  })
  /** toglie dal gruppo quello che ha appena mandato */
  bot.annullaInvio = async m => { const x = bot.ultimoInvio; if (!x || Date.now() - x.t > 6e5 || !x.k.length) return false; bot.ultimoInvio = null; let n = 0; for (const key of x.k) try { await bot.manda(x.chat, { delete: key }, { urgente: true }); n++ } catch (e) { bot.log('errore', 'annulla: ' + e.message) } await m.rispondi(n ? `🗑️ Tolto da *${nome(x.chat)}*.` : `⚠️ Non sono riuscito a toglierlo da *${nome(x.chat)}*.`); return true }
}
