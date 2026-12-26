// «Come si gioca?», «quando inizia?», «come si fa la cartella?»: risponde subito, con parole semplici e guardando a che punto è davvero la partita.
import { pulisci } from '../util.js'
const COME = /\bcome (?:si |ci si )?(?:gioca|entra|partecipa|funziona|fa (?:la |una |a avere |ad avere )?(?:cartella|giocare|entrare|partecipare))|\bcome (?:faccio|fate|facciamo|posso|devo fare) (?:a |ad |per )?(?:giocare|entrare|partecipare|avere|prendere)|\b(?:che|cosa|che cosa) (?:devo|bisogna|si deve|dobbiamo) (?:fare|scrivere)\b|\bcome (?:prendo|ho|ottengo|faccio) (?:la|una) cartella|\bnon (?:ho capito|capisco) (?:come|il gioco|niente del gioco)|\bdove (?:trovo|sta|vedo) la (?:mia )?cartella/
const QUANDO = /\bquando (?:inizia|comincia|parte|si (?:inizia|comincia|parte|gioca))\b|\b(?:e|gia) (?:iniziata|cominciata|partita la tombola)\b/, GIOCO = /\b(?:cartell\w*|tombol\w*|gioc\w*|partit\w*)\b/
export const REGOLE = { villa: 0, avventura: 0, thriller: 0, tombola: 'Hai una cartella con dei numeri. Io li estraggo e li segno da solo: se vinci te lo dico.', pallate: 'Tagga chi vuoi colpire. Hai tre vite: se le perdi sei fuori.', nascondino: 'A ogni giro scrivi un numero da 1 a 4: è dove ti nascondi. Se controllo lì, sei eliminato.', mercante: 'Hai una carta. Io ne elimino una alla volta: vince quella che resta per ultima.', setteemezzo: 'Avvicinati a 7 e mezzo senza superarlo. Scrivi *carta* per averne un’altra, *sto* per fermarti.', eliminazione: 'Io dico una frase: scrivi *v* se è vera, *f* se è falsa. Chi sbaglia esce.', inedito: 'Leggi la prova e scrivi la risposta come dice il testo. Chi fa più punti vince.' }
for (const k of ['villa', 'avventura', 'thriller']) REGOLE[k] = 'Leggi cosa succede e scrivi la lettera di quello che fai. Le risposte giuste sono due, e nel testo c’è un indizio. Se sbagli perdi una vita, e ne hai tre.'
export default bot => {
  const P = () => bot.cfg.prefisso, ultimo = new Map(), offerta = new Map()
  bot.ogniMessaggio(async m => {
    if (!m.gruppo || !m.testo || m.raw.key.fromMe || m.testo.startsWith(P()) || m.testo.length > 140 || bot.bacheca(m.chat)) return; const t = pulisci(m.testo).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), g = bot.partite.get(m.chat)
    const o = offerta.get(m.chat); if (o && !g && Date.now() - o < 5 * 6e4 && /^(tombola|si tombola|ok tombola)$/.test(t)) { offerta.delete(m.chat); m.testo = P() + 'tombola'; return }
    const come = COME.test(t), quando = QUANDO.test(t); if (!come && !quando || !g && !GIOCO.test(t)) return; const k = m.chat + m.chi + (come ? 'c' : 'q') + (g ? 1 : 0); if (Date.now() - (ultimo.get(k) || 0) < 20000) return; ultimo.set(k, Date.now()); if (ultimo.size > 300) ultimo.clear()
    if (!g) { offerta.set(m.chat, Date.now()); await m.rispondi('🎮 Adesso non c’è nessuna partita aperta.\n\nPer la tombola si fa così:\n*1.* Scrivi *tombola*\n*2.* Ti do io la cartella\n*3.* Aspetti: i numeri li segno io\n\nGli altri per entrare scrivono solo *io*.'); return false }
    const dentro = g.gio?.has?.(m.chi) || g.g?.includes?.(m.chi), aperto = !!g.apre?.(), sec = g.parte ? Math.round((g.parte - Date.now()) / 1000) : 0, tomb = g.nome === 'tombola', via = sec > 3 ? `Si comincia tra circa *${sec} secondi*: quando parte lo scrivo qui.` : ''
    const reg = come && REGOLE[g.nome] ? `📖 *Come si gioca*\n${REGOLE[g.nome]}\n\n` : ''
    if (dentro) await m.rispondi(reg + `✅ Sei già dentro${tomb || !g.gioca && !g.testo ? ', non devi fare niente' : ''}. ${via || (tomb ? 'Si sta già giocando: i numeri li segno io e se vinci te lo dico.' : 'Si sta già giocando.')}${tomb ? '\nPer vedere la tua cartella scrivi *cartella*.' : ''}`)
    else if (aperto) await m.rispondi(reg + `👉 Scrivi solo *io* e sei dentro.\n${tomb ? 'La cartella te la do io, i numeri li segno io.\n' : ''}${via}`.trim())
    else await m.rispondi(`⏳ Una partita è in corso${g.nome ? ` (*${g.nome}*)` : ''} e per questa è tardi. ${tomb ? 'Quando finisce scrivi *tombola* e ne apriamo un’altra.' : 'Segui quello che ho scritto sopra, oppure aspetta la prossima.'}`)
    if (!dentro && !aperto && tomb) offerta.set(m.chat, Date.now() + 20 * 6e4); return false
  }, true)
}
