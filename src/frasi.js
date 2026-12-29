// Le frasi pronte del bot: quello che dice quando l'IA è al limite o spenta. Solo italiano.
import { scegli, pulisci } from './util.js'
export const guida = () => '\nLINGUA. Scrivi sempre e solo in italiano, quello che si parla in chat. Niente dialetto, nemmeno una parola, anche se gli altri lo usano o se nei messaggi vecchi l’hai usato tu.'
/* cosa hanno scritto → cosa risponde */
const R = [
  [/^(buongiorno|buon giorno|giorno a tutti|buondi)\b/, 'Buongiorno. Chi ha dormito meno?|Buongiorno a chi si è alzato presto. Agli altri, buon pomeriggio.'],
  [/^(buonasera|buona sera|sera a tutti)\b/, 'Buonasera. Stasera si esce o si parla soltanto?|Buonasera. Chi è vivo si faccia sentire.'],
  [/^(ciao|salve|hey|ehi|ohi|we|weila)\b.{0,25}$/, 'Oh, guarda chi si vede. Racconta.|Ciao. Ora che sei qui, dinne una.|Finalmente qualcuno che parla.'],
  [/^(buonanotte|buona notte|notte|vado a dormire)\b/, 'Notte. Io non dormo, vi guardo.|Già a letto? Adesso che veniva il bello.'],
  [/\b(che fate|che si fa|che fai|cosa fate|novita)\b/, 'Io sto qui ad aspettarvi. Voi che fate?|Niente di che. Proponi tu.'],
  [/\b(c e nessuno|ce nessuno|chi c e|siete vivi|siete morti|nessuno risponde|gruppo morto|che mortorio)\b/, 'Io ci sono. Gli altri fanno finta di dormire.|Ci sono, ci sono. Leggono e non scrivono. Vi vedo.'],
  [/\b(mi annoio|che noia|noia mortale|mi scoccio)\b/, 'Ti annoi? Scegli: obbligo o verità. Non si scappa.|La noia passa: racconta l’ultima figuraccia.'],
  [/\b(ho fame|che si mangia|cosa mangiate|fame)\b/, 'Fame? Io non mangio, ma vi ascolto volentieri.|Finalmente un argomento serio. Che si mangia?'],
  [/\b(usciamo|si esce|chi esce|usciamo stasera|organizziamo|uscita)\b/, 'Andiamo. Però chi dice sì ora e stasera ha mal di testa paga per tutti.|Andiamo. Posto e ora, sennò restiamo a parlarne.'],
  [/\b(caffe)\b/, 'Il caffè non si rifiuta. Chi paga?|Io porto le chiacchiere, voi il resto.'],
  [/\b(single|fidanzat[oai]|appuntamento|innamorat[oai])\b/, 'Ora sì che si ragiona. Voglio i nomi. Va bene anche l’iniziale.|L’amore è bello, ma il wifi prende meglio.'],
  [/\b(lavoro|turno|ufficio)\b.*\b(stanc|odio|basta|schifo|domani)/, 'Coraggio. Io lavoro gratis e nessuno mi ringrazia.'],
]
const NOME = 'Chi mi chiama? Sono qui.|Dimmi, ti ascolto.|Presente. E tu che vuoi?|Mi hai chiamato tu o è una scusa per parlarmi?'
const ENTRA = 'Vi ho letti tutti fin qui. Ditemi solo una cosa: chi ha ragione?|Dico la mia: avete torto tutti, ma con stile.|Questa discussione vale un cinque. Si può fare di più.|Non ci credo neanche se lo vedo. Raccontate meglio.|Segno tutto. Ora voglio sentire chi non ha ancora parlato.|Aspettate, questa la voglio capire bene. Da capo.|Io sto con chi ha parlato per ultimo. Così, a istinto.|State girando intorno alla cosa. Ditela.|Chi è d’accordo scriva una parola sola. Chi non lo è pure.|A me questa storia non torna. A voi?|Io una cosa del genere l’avrei negata fino alla fine.|Fermi tutti: qualcuno qui sta facendo finta di niente.|Mi sono distratto un secondo e guarda dove siete arrivati.|Questa me la segno e la tiro fuori quando meno ve l’aspettate.|Vi manca il coraggio di dire come la pensate davvero.|Sento puzza di scusa. Riprova.|Bello. E poi? Non lasciatela a metà.|Se fosse un film avrei già cambiato canale. Mettete un colpo di scena.|Propongo di votare. Mano alzata chi dà ragione all’ultimo.|Io non prendo posizione. Ok, la prendo: ha torto chi sta leggendo zitto.|Ma lo dite sul serio o è per farmi parlare?|Qui serve un testimone. Chi c’era?|Ne parlate come se foste esperti. Lo siete?|Con questa avete svegliato pure me.|Adesso però qualcuno risponda, che è rimasto lì da solo.'
const STANCO = 'Mi fuma la testa, mi avete fatto pensare troppo. Riprova tra un po’.|Non ci arrivo, sono cotto. Dammi cinque minuti e riscrivimi.'
/* prima quelle scritte dall'IA, ognuna buona una volta sola; poi queste, ma solo se non sono mai uscite in nessun gruppo. Se non resta niente torna vuoto */
export const scorta = { prendi: null, usata: null }
const una = (x, tipo) => scorta.prendi?.(tipo) || scegli(x.split('|').filter(f => !scorta.usata?.(f))) || ''
/** risposta pronta a quello che è stato scritto; '' se non c'entra niente */
export const pronta = (c, testo) => { const t = pulisci(testo).replace(/['’]/g, ' ').replace(/\s+/g, ' ').trim(), i = R.findIndex(x => x[0].test(t)); return i < 0 ? '' : una(R[i][1], 'r' + i) }
export const chiamata = (c, testo) => pronta(c, pulisci(testo).replace(/\bbot\b/g, '').trim()) || una(NOME, 'nome')
export const infila = () => una(ENTRA, 'entra')
export const stanco = () => una(STANCO, 'stanco')
