// Prima capire, poi rispondere: riconosce cosa vuole la persona anche detto male, non ripete mai la stessa risposta e, se non è sicuro, chiede.
import { pulisci, taglia } from '../util.js'
const VERBI = 'aggiung(?!im)\\w*|inser\\w*|propon\\w*|propor\\w*|sugger\\w*', IDEA = new RegExp(`\\b(?:${VERBI})\\b.*\\b(?:comand\\w*|funzion\\w*|gioch?\\w*|ide[ae]|novita|cos[ae]|qualcosa|scherz\\w*)\\b|\\b(?:inviar\\w*|mandar\\w*|dare|scriver\\w*|ho|avrei) (?:\\w+ ){0,3}(?:ide[ae]|suggeriment\\w*|propost\\w*)\\b|\\bcomand\\w* (?:nuov\\w* )?da aggiungere\\b|\\bpuoi (?:fare|creare|mettere) (?:un )?(?:nuovo )?comando\\b`)
const CREATO = /\bchi (?:ti|t|vi) (?:ha|a) (?:creat|fatt|invent|programmat|costruit|svilupp)\w*|\bchi (?:ha|a) (?:creat|fatt|invent|programmat|costruit|svilupp)\w* (?:il |sto |questo |quel )?bot\b|\bchi (?:e|sarebbe) (?:il |lo )?(?:tuo |suo )?(?:creatore|proprietario|capo|fondatore|padrone|sviluppatore)\b|\b(?:come|da chi) (?:sei|e) (?:stat[oa] )?(?:fatt|creat|nat|programmat|costruit)[oa]?\b|\bdi chi (?:sei|e (?:il |sto |questo )?bot)\b|\bcome (?:e|hanno|hai|avete) (?:stato )?fatto (?:il|sto|questo) bot\b/, MIO = /\b(?:avere|metter\w*|aggiunger\w*|portar\w*|vorrei|voglio|posso|usar\w*)\b.*\bbot\b.*\b(?:mio|nostro|altro|mia)\b.*\b(?:gruppo|community|chat)\b/, NUOVO = /\b(?:che|quali|ci sono|le|dimmi)\b.*\bnovita\b|\bcosa c e di nuovo\b|\bcose nuove\b/
const PERSO = /\bnon (?:hai |mi hai |stai |ho |ci sto )?(?:cap\w+|intend\w*|c entra)\b|\bcioe\b|\bspiega\w*\b|\bin che senso\b|\bche (?:vuoi dire|significa|c entra)\b|\brileggi\b|\bho (?:chiesto|detto) (?:altro|un altra)\b|\bnon (?:e|era) (?:quello|questo)\b|\brispondi\b/, VUOTE = new Set('come cosa che chi per una uno gli del della dei con sul nel sono fare bot ossession non mi ti ci si lo la le il in di da al ma se ho hai ha un ed ehi oh dai puoi puo vuoi voglio questo questa quello'.split(' '))
export default bot => {
  const P = () => bot.cfg.prefisso, filo = new Map(), scelte = new Map(), chiave = m => m.chat + m.chi, parole = t => new Set(t.split(' ').filter(w => w.length > 2 && !VUOTE.has(w))), uguali = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if ([...b].some(y => y === x || x.length > 4 && y.length > 4 && x.slice(0, 5) === y.slice(0, 5))) n++; return n / Math.max(a.size, b.size) }
  const nb = () => pulisci(bot.cfg.nome).split(' ')[0].replace(/\W/g, '')
  /** quello che l'IA deve sapere quando la risposta di prima non è servita */
  bot.nonCapito = m => { const f = filo.get(chiave(m)); return f?.volte > 1 && Date.now() - f.t < 6e4 ? `\n\nATTENZIONE: questa persona ha già scritto quasi la stessa cosa e la tua risposta non l’ha aiutata${f.rispo ? `: «${taglia(f.rispo, 160)}»` : ''}. Non ripeterla e non scherzarci su. Di’ in una frase cosa hai capito che vuole, poi fai UNA domanda precisa con due possibilità concrete tra cui scegliere.` : '' }
  bot.su('comando', m => { filo.delete(chiave(m)); scelte.delete(chiave(m)) })
  /* si tiene da parte l'ultima cosa detta a ognuno, per non ripeterla */
  const aiuta = async (m, t, f) => {
    const l = bot.trovaComandi?.([f?.testo || '', t].join(' '), m, 6).filter(x => x[1] > 5 && !x[0].owner).slice(0, 3).map(x => x[0]) || []; scelte.set(chiave(m), { t: Date.now(), l: l.map(c => c.nome) }); if (scelte.size > 300) scelte.clear()
    return m.rispondi(l.length ? `Aspetta, non ti ho capito bene io. Stai cercando una di queste?\n\n${l.map((c, i) => `*${i + 1}* ${c.desc[0].toUpperCase() + c.desc.slice(1)}`).join('\n')}\n*${l.length + 1}* Voglio far aggiungere una cosa al bot\n*${l.length + 2}* Nessuna: te lo rispiego\n\nScrivi il numero.` : `Aspetta, voglio capirti. Cosa ti serve?\n\n*1* Trovare un comando\n*2* Far aggiungere una cosa al bot\n*3* Dirmi che qualcosa non va\n*4* Altro: te lo rispiego\n\nScrivi il numero.`)
  }
  bot.ogniMessaggio(async m => {
    if (m.raw.key.fromMe || !m.testo || m.testo.startsWith(P()) || m.testo.length > 260 || m.gruppo && (bot.bacheca(m.chat) || m.c.on.modoadmin && !m.vip) || !m.gruppo && !m.owner && !bot.apertoOra?.(m.chat) || Date.now() - Number(m.raw.messageTimestamp) * 1000 > 12e4) return
    const k = chiave(m), crudo = pulisci(m.testo).replace(/['’]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(), s = scelte.get(k)
    if (s && /^[1-5]$/.test(crudo) && Date.now() - s.t < 12e4 && !(m.gruppo && bot.partite.has(m.chat))) {
      scelte.delete(k); const n = +crudo, q = s.l.length; if (q && n <= q) { m.testo = `${P()}aiuto ${s.l[n - 1]}`; return } if (n === (q ? q + 1 : 2)) { filo.set(k, { t: Date.now(), tema: 'idea', w: new Set(), volte: 0 }); await bot.chiediIdea(m); return false }
      if (!q && n === 3) { await m.rispondi(`🛠️ Scrivi il comando e cosa succede, così lo sistemiamo:\n*${P()}errore ${P()}quiz non parte*`); return false } filo.set(k, { t: Date.now(), tema: 'rispiega', w: new Set(), volte: 0 }); await m.rispondi(!q && n === 1 ? 'Dimmi cosa deve fare, in poche parole. Per esempio: *trasformare una foto in sticker*.' : 'Va bene, ti ascolto. Dimmelo con altre parole: *cosa vorresti che succedesse?*'); return false
    }
    const f = filo.get(k), vivo = f && Date.now() - f.t < 15e4, si = !m.gruppo || !!m.cit?.io || m.citati.some(i => bot.isIo(i)) || new RegExp(`\\b(?:bot|${nb()}|ossession\\w*)\\b`).test(crudo), altri = m.cit && !m.cit.io || m.citati.some(i => !bot.isIo(i)), t = crudo.replace(new RegExp(`\\b(?:ehi |oh |senti )?(?:${nb()}|ossession\\w*)\\b`, 'g'), 'bot').trim()
    /* dopo che il bot ha risposto, «spiega come fare» vale anche senza chiamarlo */
    const segue = vivo && !altri && crudo.split(' ').length < 14 && (PERSO.test(crudo) || /^(?:come|e come|ma come|dove|e poi|cosa|e se|quindi)\b/.test(crudo)); if (!si && !segue || altri && !si) return; if (m.gruppo && bot.partite.has(m.chat) && !m.owner) return
    if (!m.gruppo && m.owner && /\b(?:vinc|perd|paregg)/.test(t)) return
    const segna = tema => { if (filo.size > 400) filo.clear(); filo.set(k, { t: Date.now(), tema, testo: t, w: parole(t), volte: 1 }) }
    if (MIO.test(t) && !m.owner) { segna('capo'); await bot.presentaCapo(m.chat, { m, cosa: 'bot' }); return false } if (CREATO.test(t)) { segna('capo'); await bot.presentaCapo(m.chat, { m }); return false }
    if (IDEA.test(t) && !/\bal gruppo\b|\bai? (?:promemoria|lista|spesa)\b/.test(t)) { const gia = vivo && f.tema === 'idea'; segna('idea'); await bot.chiediIdea(m, gia); return false } if (segue && f.tema === 'idea' && (PERSO.test(crudo) || /\b(?:invi|mand|scriv|fa(?:re|ccio)?)\w*\b/.test(crudo))) { segna('idea'); await bot.chiediIdea(m, true); return false }
    if (si && NUOVO.test(t)) { segna('novita'); m.testo = P() + 'novita'; return }
    /* il resto lo guardano gli altri: se nessuno capisce, si passa da «ultimaSpiaggia» */
    if (segue && !si && m.gruppo) m.testo = 'bot ' + m.testo
  }, true)
  /** nessuno ha capito e sta per parlare l'IA: se è la stessa domanda di prima, o ha detto che non va bene, prima si chiede cosa gli serve */
  bot.ultimaSpiaggia = async m => {
    const k = chiave(m), t = pulisci(m.testo).replace(/['’]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(), f = filo.get(k), vivo = f && Date.now() - f.t < 15e4; if (t.length > 200) return false
    const w = parole(t), stesso = vivo && w.size > 1 && uguali(w, f.w) >= .6, deluso = vivo && PERSO.test(t) && t.split(' ').length < 9
    if (stesso || deluso) { filo.set(k, { ...f, t: Date.now(), volte: (f.volte || 1) + 1, testo: f.testo || t }); if (f.aiutato) return false; filo.get(k).aiutato = 1; await aiuta(m, t, f); return true }
    if (filo.size > 400) filo.clear(); filo.set(k, { t: Date.now(), testo: t, w, volte: 1 }); return false
  }
  const manda = bot.manda.bind(bot); bot.manda = async (c, x, o) => { const t = typeof x === 'string' ? x : x?.text; if (t && o?.rispondi) { const a = o.rispondi.key?.participant && filo.get(c + bot.id(o.rispondi.key.participant)); if (a) a.rispo = String(t).slice(0, 300) } return manda(c, x, o) }
}
