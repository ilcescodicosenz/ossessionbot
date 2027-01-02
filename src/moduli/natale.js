// La notte di Natale: la slitta seguita dallo spazio fino a casa, e un regalo assurdo da scartare ogni giorno fino alla Befana.
import { stop } from '../core.js'
import { tag, tra, scegli, mescola, num } from '../util.js'
/* il giro della slitta sulla foto della NASA: minuti dopo le 20, punto sulla foto, dove si trova */
const ROTTA = [[0, .56, .05, 'sopra le Alpi'], [45, .30, .13, 'sopra Genova'], [85, .40, .22, 'sopra Firenze'], [125, .455, .305, 'sopra Roma'], [165, .548, .402, 'sopra Napoli'], [200, .64, .50, 'sul Pollino'], [225, .675, .565, 'già in provincia'], [240, .69, .609, 'a Cosenza']]
const CHE = { 0: 'Partito in ritardo: non trovava il caricabatterie.', 45: 'Le renne hanno chiesto la focaccia.', 85: 'Un vigile gli ha chiesto i documenti della slitta.', 125: 'Fermo sul Raccordo. Anche in volo.', 165: 'Gli hanno già offerto il terzo caffè.', 200: 'C’è nebbia. Va a memoria.', 225: 'Lo si sente già. O è il vicino.' }
const REGALI = `un phon che ti dà ragione
tre metri quadri di Sila, zona fragole
un vocale di scuse, valido per una persona a scelta
il parcheggio sotto casa, per sempre, ma solo il martedì
una scusa pronta per non uscire, usata una volta sola
un maglione con la tua faccia, vista da dietro
il diritto all’ultima parola fino a domani
un calzino. L’altro arriva il prossimo Natale
una nonna in prestito per il pranzo della domenica
due ore di sonno arretrato
un biglietto per il treno delle 7:12. Dell’altro ieri
il telecomando, senza discussioni
un amico che arriva puntuale, durata limitata
la ricetta segreta, con un ingrediente cancellato
un «visualizzato» che si trasforma in risposta
una pianta che sopravvive a te
il coraggio di scrivere a quella persona
un caffè pagato. Da chi, lo scoprirai
una multa annullata, solo nel pensiero
il messaggio che volevi cancellare, incorniciato
la password del Wi-Fi del vicino. Scherzo: un libro
un ombrello che non perderai, perché lo perde lui
la fetta più grande, senza doverla chiedere
un complimento sincero, da riscuotere nel gruppo
un lunedì in meno
una playlist senza la canzone del tuo ex
quindici minuti di vantaggio sul traffico
un selfie di gruppo in cui nessuno ha gli occhi chiusi`.split('\n')
/* negli altri gruppi la slitta finisce il giro dell'Italia allo stesso punto, ma arriva «da voi» */
const ITALIA = { 'già in provincia': 'quasi da voi', 'a Cosenza': 'da voi' }
export const slitta = (min, casa = true) => { const s = giro(min); return s && !casa ? { ...s, dove: ITALIA[s.dove] || s.dove } : s }
const giro = min => { if (min < 0) return null; if (min >= 240) return { x: .69, y: .609, dove: 'a Cosenza', arrivata: true, k: 7 }; const i = ROTTA.findIndex(r => r[0] > min) - 1, a = ROTTA[i], b = ROTTA[i + 1], q = (min - a[0]) / (b[0] - a[0]); return { x: a[1] + (b[1] - a[1]) * q, y: a[2] + (b[2] - a[2]) * q, dove: a[3], che: CHE[a[0]], k: i } }
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', gente = c => bot.membri(c).filter(i => !bot.isIo(i)), mb = (c, i) => bot.db.leggi('membro', c + '|' + i), feste = l => l.m === 12 && l.g >= 24 || l.m === 1 && l.g <= 6, V = c => bot.db.doc('natale', c, { presi: {}, tappe: [] })
  const manda = (chat, i, t, men = []) => bot.manda(chat, i ? { image: i, caption: t, ...(men.length ? { mentions: men.map(x => bot.jidMenzione(chat, x)) } : {}) } : t, { menziona: men, auto: true }), minuti = l => l.m === 12 && l.g === 24 ? (l.h - 20) * 60 + l.min : l.m === 12 && l.g === 25 && l.h < 12 ? 240 : -1
  const mappa = async (s, casa) => { const f = bot.archivioFoto?.leggi('CASA'); return f && bot.carta?.slitta ? bot.carta.slitta(f, ROTTA, s, casa ? 'Cosenza' : 'Da voi').catch(e => { bot.log('errore', 'slitta: ' + e.message); return null }) : null }
  bot.cmd(['slitta', 'babbonatale', 'santaclaus'], { cat: 'unici', gruppo: 1, pausa: 8, desc: 'La notte della Vigilia segue la slitta dallo spazio fino a casa' }, async m => { const l = bot.oraLocale(), n = minuti(l); if (l.m === 12 && l.g === 24 && n < 0) stop('🛷 È ancora in garage. Decolla stasera alle *20*, e a mezzanotte è qui.'); const casa = bot.luogo(m.chat).casa, s = slitta(n, casa); if (!s) stop('🛷 La slitta vola solo la notte della Vigilia. Adesso le renne dormono.'); return manda(m.chat, await mappa(s, casa), s.arrivata ? `🛷 È arrivato. I regali si scartano con *${P()}pacco*.` : `🛷 In questo momento è *${s.dove}*.\n${s.che || ''}\n\nMancano *${240 - n}* minuti ${casa ? 'a Cosenza' : 'al suo arrivo'}.`) })
  bot.cmd(['pacco', 'natale', 'scartaregalo', 'regalonatale'], { cat: 'serate', gruppo: 1, pausa: 4, desc: 'Un regalo assurdo da scartare ogni giorno, fino alla Befana' }, async m => {
    const l = bot.oraLocale(); if (!feste(l)) stop('🎁 I regali sono finiti. Tornano la Vigilia di Natale.'); const x = V(m.chat); if (x.presi[m.chi] === l.giorno) stop('🎁 Il tuo l’hai già scartato oggi. Domani ce n’è un altro: fino alla Befana.'); x.presi[m.chi] = l.giorno; bot.db.tocca('natale', m.chat)
    const da = scegli([...gente(m.chat).filter(i => i !== m.chi && !bot.db.leggi('utente', i)?.noTag && (mb(m.chat, i)?.msg || 0) > 0), null]), n = tra(6, 40) * 10, r = [bot.freschi(m.chat, 'regali', REGALI)].flat()[0]; m.u.soldi += n; m.u.xp += 15; if (da) bot.utente(da).soldi += 50
    return manda(m.chat, null, `🎁 ${m.tag} scarta il pacco…\n\nDentro c’è *${r}*.\nE *${n}* ${d} nella carta.\n\n${da ? `Te lo manda ${tag(da)}, che prende 50 ${d} per il pensiero. Si ringrazia.` : 'Nessun biglietto. Qualcuno qui fa il misterioso.'}`, da ? [m.chi, da] : [m.chi])
  })
  /* la notte: quattro avvistamenti e l'arrivo. Una volta sola ognuno */
  bot.notteDiNatale = async () => {
    const l = bot.oraLocale(), n = minuti(l); if (n < 0 || n > 240 || l.g === 25 && (l.h > 0 || l.min > 25)) return; const T = [[0, 'v0'], [125, 'v1'], [200, 'v2'], [240, 'v3']].filter(t => n >= t[0] && n < t[0] + 22).at(-1); if (!T) return
    for (const id of bot.gruppi.keys()) {
      if (!bot.daSolo(id, 'animatore') || bot.bacheca(id) || bot.gruppi.get(id).announce) continue; const x = V(id), k = l.a + T[1]; if (x.tappe.includes(k) || T[1] !== 'v3' && bot.partite.has(id)) continue; x.tappe = [...x.tappe, k].slice(-12); bot.db.tocca('natale', id); const casa = bot.luogo(id).casa, s = slitta(n, casa), i = await mappa(s, casa)
      if (T[1] === 'v3') { const vivi = gente(id).filter(y => Date.now() - (mb(id, y)?.ultimo || 0) < 36 * 36e5); for (const y of vivi) bot.utente(y).soldi += 250; await manda(id, i, `🎄 *È MEZZANOTTE. È ATTERRATO${casa ? ' A COSENZA' : ''}.*\n\nBuon Natale a tutti: a chi scrive sempre, a chi legge e basta, e a chi ha detto «arrivo» e sta ancora arrivando.\n\n🎁 ${vivi.length ? `+250 ${d} a chi si è fatto vivo in queste ore. ` : ''}E sotto l’albero c’è un pacco per ognuno: *${P()}pacco*`) }
      else await manda(id, i, { v0: `🛷 *AVVISTATA LA SLITTA.*\nÈ decollata adesso, ${s.dove}. ${s.che}\n\nArriva ${casa ? 'a Cosenza' : 'da voi'} a mezzanotte. Seguitela: *${P()}slitta*`, v1: `🛷 *${s.dove[0].toUpperCase() + s.dove.slice(1)}.* ${s.che}\nVoi intanto a che portata siete?`, v2: `🛷 *Ci siamo quasi: è ${s.dove}.* ${s.che}\nChi è ancora sveglio lo scriva, che gli lascio il pacco più grande.` }[T[1]])
    }
  }
  bot.ogniMinuto(() => bot.notteDiNatale())
}
