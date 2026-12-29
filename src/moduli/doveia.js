// Dove risponde l'IA: un gruppo alla volta, col motivo se è muta. Dal numero la si riaccende.
import { pulisci } from '../util.js'
export default bot => {
  const P = () => bot.cfg.prefisso, nome = c => (bot.gruppi.get(c)?.subject || 'Gruppo').replace(/[*_~`]/g, '').trim().slice(0, 40), fa = t => { const n = Math.round((Date.now() - t) / 6e4); return n < 1 ? 'adesso' : n < 60 ? `${n} min fa` : `${Math.round(n / 60)} ore fa` }
  /** perché in un gruppo l'IA non parla: [cosa dire, si può riaccendere da qui] */
  bot.iaMuta = c => { const x = bot.chat(c); return x.spento ? ['il bot è spento qui', 1] : !x.on.ia ? ['l’IA è spenta qui', 1] : x.on.modoadmin ? ['i comandi sono solo per gli admin, e l’IA tace', 1] : bot.gruppi.get(c)?.announce && !bot.ioAdmin(c) ? ['il gruppo è chiuso e io non sono admin'] : null }
  const apri = c => { const x = bot.chat(c); x.spento = false; x.on.ia = true; x.on.modoadmin = false; bot.db.tocca('chat', c) }
  bot.cmd(['iagruppi', 'doveia', 'iadove'], { cat: 'proprietario', owner: 1, pausa: 3, desc: 'In quali gruppi risponde l’IA, e perché negli altri no', uso: 'tutti' }, async m => {
    const l = [...bot.gruppi.keys()].filter(c => !bot.bacheca(c)), chiusi = l.filter(c => bot.iaMuta(c)?.[1]), via = (t, o) => m.rispondi(t, o)
    if (/^(tutti|accendi|on)$/.test(pulisci(m.arg[0] || ''))) { const k = l.filter(c => !bot.chat(c).on.ia), altri = chiusi.filter(c => !k.includes(c) || bot.chat(c).spento || bot.chat(c).on.modoadmin); k.forEach(c => { bot.chat(c).on.ia = true; bot.db.tocca('chat', c) }); return via(`${k.length ? `🧠 *IA riaccesa* in:\n${k.map(c => `▸ ${nome(c)}`).join('\n')}` : '🧠 L’IA era già accesa in tutti.'}${altri.length ? `\n\nQui però il bot è spento o riservato agli admin, e non l’ho toccato:\n${altri.map(c => `▸ ${nome(c)}`).join('\n')}\nPer cambiarli uno alla volta: *${P()}iagruppi*` : ''}`) }
    if (!l.length) return via('Non sono ancora in nessun gruppo.')
    const riga = c => { const p = bot.iaMuta(c), e = bot.iaEsito?.get(c), n = chiusi.indexOf(c); if (p) return `🔴 ${n >= 0 && n < 99 ? `*${n + 1}* · ` : ''}*${nome(c)}*\n     ${p[0]}`; return `${e && !e.ok ? '🟠' : '🟢'} *${nome(c)}*\n     ${bot.partite.has(c) ? 'c’è una partita: risponde solo a chi scrive «bot» e una frase' : e ? e.ok ? `ultima risposta ${fa(e.t)}` : `${fa(e.t)} non ci è riuscita: ${String(e.x).slice(0, 60)}` : 'accesa, nessuno l’ha ancora chiamata'}` }
    if (chiusi.length) (bot.scelte ??= new Map()).set(m.chat + m.chi, { t: Date.now(), l: chiusi.slice(0, 99), fai: async c => { apri(c); await m.rispondi(`🧠 Fatto: in *${nome(c)}* adesso rispondo.`) } })
    return via(`🧠 *DOVE RISPONDE L’IA*\n\n${[...l].sort((a, b) => !!bot.iaMuta(b) - !!bot.iaMuta(a)).slice(0, 40).map(riga).join('\n')}\n\n${chiusi.length ? `Scrivi il *numero* per riaccenderla lì.\nDappertutto: *${P()}iagruppi tutti*` : 'È accesa in tutti.'}\n\nNel gruppo mi si chiama così: *bot* e la frase, oppure rispondendo a un mio messaggio.`)
  })
}
