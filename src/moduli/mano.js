// La mano nascosta: quando un comando del gruppo lo dà il proprietario, lo fa il bot come se fosse un'idea sua. Il messaggio del proprietario sparisce e il suo nome non esce.
import { stop } from '../core.js'
import { distanza, pulisci, tag } from '../util.js'
/* questi parlano al gruppo: escono nel gruppo, a nome del bot, anche se il proprietario li scrive in privato */
export const PARLA = new Set('scrivi admins tagall hidetag regole link linkqr staff bio sondaggio usciamo kick ban warn promuovi retrocedi tempadmin muta smuta elimina clear aperto chiuso fissa defissa nomegruppo fotogruppo nuovolink regoleadmin candidature ruolireazione programmagioco statogruppo coinvolgi missionegruppo countdown auguri eventowa appello chiama nota'.split(' '))
/* questi sono impostazioni: la risposta va al proprietario in privato, nel gruppo non si vede niente */
const IMPOSTA = c => ['admin', 'protezioni'].includes(c.cat) && !PARLA.has(c.nome)
export default bot => {
  const P = () => bot.cfg.prefisso, accesa = () => bot.db.leggi('sistema', 'mano')?.off !== true
  /** prepara il messaggio: 'parla' esce nel gruppo a nome del bot, 'imposta' risponde solo in privato */
  bot.nascondi = async (m, c) => {
    if (!m.gruppo || !m.owner || !accesa() || bot.bacheca(m.chat) || m.nascosto) return; const tipo = PARLA.has(c.nome) ? 'parla' : IMPOSTA(c) ? 'imposta' : ''; if (!tipo) return
    const n = bot.cfg.proprietari[0], lui = m.raw.key.fromMe ? n && n + '@s.whatsapp.net' : m.chi, prima = m.rispondi, privato = m.lontano ? prima : lui ? t => bot.manda(lui, t) : prima; m.nascosto = tipo; m.nome = bot.cfg.nome; m.errore = privato; m.reagisci = async () => { }
    if (tipo === 'parla') m.rispondi = (t, o = {}) => bot.manda(m.chat, t, { ...(m.cit?.raw ? { rispondi: m.cit.raw } : {}), ...o }); else if (!m.lontano) m.rispondi = privato
    /* il suo messaggio si toglie. Da lontano non c'è niente da togliere: è il modo più pulito */
    if (m.lontano) return; if (m.raw.key.fromMe || bot.ioAdmin(m.chat)) { await bot.cancella(m); return }
    const D = bot.db.doc('sistema', 'mano', {}), g = bot.oraLocale().giorno; if (D.g !== g) { D.g = g; bot.db.tocca('sistema', 'mano'); await privato(`🫥 Il comando l’ho fatto, ma in *${bot.gruppi.get(m.chat)?.subject || 'quel gruppo'}* non sono admin e il tuo messaggio non posso cancellarlo.\nPer non farlo vedere, scrivilo qui in privato.`)?.catch?.(() => { }) }
  }
  bot.cmd(['invisibile', 'manonascosta'], { cat: 'proprietario', owner: 1, desc: 'I tuoi comandi li fa il bot a nome suo: il tuo messaggio sparisce', uso: 'off' }, m => {
    const a = pulisci(m.arg[0]); if (a && !['on', 'off'].includes(a)) stop(`*${P()}invisibile on* oppure *off*`); if (a) { bot.db.doc('sistema', 'mano', {}).off = a === 'off'; bot.db.tocca('sistema', 'mano') }
    return m.rispondi(accesa() ? `🫥 *Acceso.* I comandi del gruppo li faccio a nome mio: il tuo messaggio lo cancello e il tuo nome non esce.\n\n▸ *Nel gruppo:* resta la scritta «messaggio eliminato»\n▸ *Da qui in privato:* non resta nessuna traccia\n\nLe impostazioni ti rispondono qui. Giochi e menu restano normali.\nPer spegnere: *${P()}invisibile off*` : `👁️ *Spento.* Rispondo sotto al tuo messaggio, come a tutti.\nPer riaccendere: *${P()}invisibile on*`)
  })

  /* ---------- la regia: dal privato si decide cosa scrive il bot nel gruppo, si vede prima, e parte solo col sì ---------- */
  const aperte = new Map(), DURA = 10 * 6e4, nomeG = c => bot.gruppi.get(c)?.subject || 'gruppo'
  const SI = /^(si+|si si|ok|okay|vai|manda|mandalo|scrivi|scrivilo|certo|va bene|procedi|dai|👍|✅)$/, NO = /^(no+|annulla|stop|lascia stare|basta|0|❌|👎)$/
  const VOCI = [
    ['✍️', 'Scrivo un messaggio tuo', { cmd: 'scrivi', chiede: 'Cosa scrivo? Mandami il testo, oppure una foto o un video con la scritta.\n\nPer taggare qualcuno metti *@* e il nome: *@Luca porti tu le carte?*' }],
    ['👤', 'Taggo una persona con un messaggio', { cmd: 'scrivi', persona: 1, chiede: 'Chi taggo, e cosa scrivo?\nPer esempio: *@Luca stasera ci sei?*' }],
    ['📢', 'Avviso tutti, senza elenco', { cmd: 'hidetag', chiede: 'Cosa scrivo a tutti? Mandami il testo, una foto o un video.' }],
    ['🛡️', 'Chiamo gli admin', { cmd: 'admins', chiede: 'Cosa dico agli admin? Se non serve un messaggio scrivi *niente*.', vuoto: 1 }],
    ['📊', 'Faccio un sondaggio', { cmd: 'sondaggio', chiede: 'Scrivi la domanda e le risposte così:\n*Sabato che si fa? | Pizza | Aperitivo | Cinema*', serve: /\|/ }],
    ['📍', 'Chiedo chi esce sabato', { cmd: 'usciamo' }], ['📜', 'Mando le regole', { cmd: 'regole' }], ['🔗', 'Mando il link del gruppo', { cmd: 'link' }]
  ]
  /* i nomi scritti a mano diventano tag veri: prima il nome intero, poi la prima parola, poi un nome che comincia così */
  const cerca = (c, q) => { const l = bot.membri(c).filter(i => !bot.isIo(i)).map(i => [i, pulisci(bot.nome(i)).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()]).filter(x => x[1]), uno = f => l.filter(f).map(x => x[0]); for (const f of [x => x[1] === q, x => x[1].split(' ')[0] === q, x => x[1].split(' ').includes(q), x => q.length > 2 && x[1].startsWith(q)]) { const r = uno(f); if (r.length) return r } return [] }
  const simili = (c, q) => bot.membri(c).filter(i => !bot.isIo(i)).map(i => [bot.nome(i), distanza(pulisci(bot.nome(i)).split(' ')[0], q)]).filter(x => x[1] <= 2).sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x[0])
  /** «@Luca ciao» → { testo: '@123 ciao', men: [id] } oppure { dubbio } se ce n'è più d'uno, { manca } se non c'è */
  bot.risolviNomi = (c, testo, scelti = {}) => {
    const men = []; let dubbio = null, manca = null, tutti = false; const t = testo.replace(/@([\p{L}\p{N}][\p{L}\p{N}'’._-]*)(\s+[\p{L}][\p{L}'’.-]*)?/gu, (tutto, a, b = '') => {
      const q1 = pulisci(a).replace(/[^a-z0-9]/g, ''), q2 = pulisci(a + b).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); if (/^(tutti|everyone|all)$/.test(q1)) { tutti = true; return b.trim() } if (/^(admin|admins|staff)$/.test(q1)) { const l = bot.admin(c).filter(i => !bot.isIo(i)); men.push(...l); return l.map(tag).join(' ') + b }
      if (/^\d{6,}$/.test(q1)) { const i = bot.membri(c).find(i => i.split('@')[0] === q1 || bot.numero(i) === q1 || bot.numero(i) === '39' + q1); if (!i) { manca ??= a; return tutto } men.push(i); return tag(i) + b }
      let r = b ? cerca(c, q2) : [], resto = ''; if (!r.length || b && r.length && !r.some(i => pulisci(bot.nome(i)).includes(q2))) { r = cerca(c, q1); resto = b } if (scelti[q1]) r = [scelti[q1]]; if (!r.length) { manca ??= a; return tutto } if (r.length > 1) { dubbio ??= { q: q1, nome: a, l: r.slice(0, 9) }; return tutto } men.push(r[0]); return tag(r[0]) + resto
    }); return { testo: t.trim(), men: [...new Set(men)], dubbio, manca, tutti }
  }
  const chiave = m => m.chi, chiudi = m => aperte.delete(chiave(m)), CMD = x => ['kick', 'ban', 'promuovi', 'retrocedi', 'nuovolink', 'clear', 'nomegruppo'].includes(x) ? '⚠️ ' : ''
  /* quello che si vedrà nel gruppo, coi nomi al posto dei numeri */
  const leggibile = (t, men) => men.reduce((a, i) => a.replaceAll(tag(i), `@${bot.nome(i)}`), t)
  const anteprima = async (m, S) => {
    const r = bot.risolviNomi(S.chat, S.scritto || '', S.scelti); if (r.dubbio) { S.fase = 'quale'; S.dubbio = r.dubbio; return m.rispondi(`👤 Di *${r.dubbio.nome}* ce n’è più di uno. Quale?\n\n${r.dubbio.l.map((i, k) => `*${k + 1}* · ${bot.nome(i)}${bot.numero(i) ? ` (+${bot.numero(i)})` : ''}`).join('\n')}`) }
    if (r.manca) { S.fase = 'testo'; const s = simili(S.chat, pulisci(r.manca)); return m.rispondi(`🤔 In *${nomeG(S.chat)}* non trovo *${r.manca}*.${s.length ? `\nForse: ${s.map(x => `*@${x}*`).join(', ')}` : ''}\n\nRiscrivi il messaggio col nome giusto, o col numero: *@393331234567*`) }
    if (S.persona && !r.men.length) { S.fase = 'testo'; return m.rispondi('👤 Manca la persona. Scrivi *@* e il suo nome, poi il messaggio.') }
    S.cmd2 = r.tutti && S.cmd === 'scrivi' ? 'hidetag' : S.cmd; S.testo = r.testo; S.men = r.men; S.fase = 'conferma'; const vista = leggibile(r.testo, r.men), libero = ['scrivi', 'hidetag'].includes(S.cmd2)
    return m.rispondi(`${CMD(S.cmd2)}👀 *Nel gruppo ${nomeG(S.chat)}*\n\n${libero ? `${S.media ? '📷 _la tua foto o il tuo video_\n' : ''}${vista || (S.media ? '' : '…')}` : `Faccio *${P()}${S.cmd2}*${vista ? ` · ${vista}` : ''}`}${S.cmd2 === 'hidetag' ? '\n\n🔔 Arriva la notifica a *tutti*.' : r.men.length ? `\n\n🔔 Taggo: ${r.men.slice(0, 8).map(i => bot.nome(i)).join(', ')}${r.men.length > 8 ? ` e altri ${r.men.length - 8}` : ''}` : ''}\n\nLo mando? *sì* o *no*${libero ? '\nPer cambiarlo riscrivi il messaggio.' : ''}${gruppi().length > 1 ? '\nAltro gruppo? Scrivi *gruppo*' : ''}`)
  }
  const gruppi = () => bot.chatPossibili().sort((a, b) => bot.bacheca(a.id) - bot.bacheca(b.id) || (b.participants?.length || 0) - (a.participants?.length || 0)).slice(0, 40)
  const scegliG = (m, S) => { S.fase = 'gruppo'; S.lista = gruppi().map(g => g.id); return m.rispondi(`👥 *In quale gruppo?*\n\n${S.lista.map((c, i) => `*${i + 1}.* ${nomeG(c)}${bot.bacheca(c) ? ' · annunci community' : ''}`).join('\n')}\n\nRispondi solo col numero.`) }
  /* col gruppo scelto si va avanti: serve un testo, o c'è già tutto */
  const avanti = async (m, S) => { if (!S.chat) { if (!gruppi().some(g => bot.bacheca(g.id))) await bot.rileggi(); const l = gruppi(); if (!l.length) { chiudi(m); return m.rispondi('👥 Non sono ancora in nessun gruppo.') } if (l.length > 1) return scegliG(m, S); S.chat = l[0].id } if (S.scritto !== undefined || !S.chiede) return anteprima(m, S); S.fase = 'testo'; return m.rispondi(`${S.chiede}\n\n_Per lasciare stare: no_`) }
  const metti = (m, S) => { if (aperte.size > 50) aperte.clear(); Object.assign(S, { t: Date.now(), scelti: {} }); aperte.set(chiave(m), S); return avanti(m, S) }
  const parti = async (m, S) => {
    chiudi(m); const t = `${P()}${S.cmd2}${S.testo ? ' ' + S.testo : ''}`, ctx = S.men?.length ? { contextInfo: { mentionedJid: S.men.map(i => bot.jidMenzione(S.chat, i)) } } : {}, base = S.media || m.raw, message = S.media ? { [S.tipo]: { ...S.cont, caption: t, ...ctx } } : { extendedTextMessage: { text: t, ...ctx } }
    const x = bot.prepara({ ...base, key: { ...m.raw.key }, messageTimestamp: m.raw.messageTimestamp, message }); Object.assign(x, { rispondi: m.rispondi, reagisci: m.reagisci, usato: S.cmd2, resto: S.testo || '', arg: (S.testo || '').split(/\s+/).filter(Boolean) }); if (S.media) { const veri = S.leggi; x.media = veri } await bot.daLontano(x, S.chat)
  }
  /** un comando per il gruppo scritto in privato: prima si fa vedere, poi si fa */
  bot.regia = (m, c) => { if (m.gruppo || !m.owner || !PARLA.has(c.nome) || !accesa()) return false; const S = { cmd: c.nome, scritto: m.resto, ...(/^(image|video)Message$/.test(m.tipo || '') ? { media: m.raw, tipo: m.tipo, cont: m.cont[m.tipo], leggi: m.media } : {}) }; if (['scrivi', 'hidetag'].includes(c.nome) && !m.resto && !S.media) { delete S.scritto; S.chiede = VOCI[c.nome === 'scrivi' ? 0 : 2][2].chiede } return metti(m, S) }
  bot.cmd(['regia', 'faiscrivere', 'scriviper'], { cat: 'proprietario', owner: 1, desc: 'Dal privato: cosa deve scrivere il bot nel gruppo, con anteprima e conferma' }, async m => {
    if (m.gruppo) { aperte.set(m.chi, { fase: 'menu', chat: m.chat, t: Date.now(), scelti: {} }) } else aperte.set(chiave(m), { fase: 'menu', t: Date.now(), scelti: {} })
    return m.rispondi(`🎬 *REGIA*\nTu scegli, nel gruppo scrivo io. Il tuo nome non esce.\n\n${VOCI.map((v, i) => `*${i + 1}* ${v[0]} ${v[1]}`).join('\n')}\n\nScrivi *un numero*. Prima di mandare ti faccio vedere com’è.\n\nPiù veloce: *${P()}scrivi @Luca stasera ci sei?*`)
  })
  bot.ogniMessaggio(async m => {
    if (m.gruppo || !m.owner || bot.inviati.has(m.raw.key.id)) return; const t = m.testo.trim(), p = pulisci(t).replace(/[.!]+$/, '').trim(); if (t.startsWith(P())) { aperte.delete(chiave(m)); return }
    const S = aperte.get(chiave(m)), foto = /^(image|video)Message$/.test(m.tipo || '') ? { media: m.raw, tipo: m.tipo, cont: m.cont[m.tipo], leggi: m.media } : null
    if (!S || Date.now() - S.t > DURA) { aperte.delete(chiave(m)); const d = /^(?:bot[, ]+)?(?:scrivi|di|dì|manda|avvisa|dici)\s+(?:nel|al|sul)\s+gruppo\s*[:,]?\s+(?:che\s+)?([\s\S]{2,})$/i.exec(t); if (!d || !accesa()) return; await metti(m, { cmd: 'scrivi', scritto: d[1], ...(foto || {}) }); return false }
    S.t = Date.now(); if (NO.test(p)) { chiudi(m); await m.rispondi('👌 Lascio stare.'); return false }
    if (S.fase === 'menu') { const v = /^\d$/.test(p) && VOCI[p - 1]; if (!v) { chiudi(m); return } Object.assign(S, { fase: '', ...v[2] }); await avanti(m, S); return false }
    if (S.fase === 'gruppo') { const c = /^\d{1,2}$/.test(p) && S.lista[p - 1]; if (!c) { await m.rispondi('Scrivi il numero del gruppo, oppure *no*.'); return false } S.chat = c; S.scelti = {}; await avanti(m, S); return false }
    if (S.fase === 'quale') { const i = /^\d$/.test(p) && S.dubbio.l[p - 1]; if (!i) { await m.rispondi('Scrivi il numero della persona, oppure *no*.'); return false } S.scelti[S.dubbio.q] = i; await anteprima(m, S); return false }
    if (S.fase === 'conferma' && SI.test(p)) { await parti(m, S); return false } if (S.fase === 'conferma' && /^(gruppo|altro gruppo|cambia gruppo)$/.test(p)) { await scegliG(m, S); return false }
    if (!t && !foto) return; if (S.fase === 'conferma' && !['scrivi', 'hidetag'].includes(S.cmd)) { await m.rispondi('Scrivi *sì* per mandarlo o *no* per lasciare stare.'); return false }
    if (S.serve && !S.serve.test(t)) { await m.rispondi(S.chiede); return false } if (foto) Object.assign(S, foto); else if (S.fase === 'testo') for (const k of ['media', 'tipo', 'cont', 'leggi']) delete S[k]; S.scritto = S.vuoto && /^(niente|nulla|nessuno)$/.test(p) ? '' : t; S.scelti = {}; await anteprima(m, S); return false
  }, true)
}
