// La mano nascosta: quando un comando del gruppo lo dà il proprietario, lo fa il bot come se fosse un'idea sua. Il messaggio del proprietario sparisce e il suo nome non esce.
import { stop } from '../core.js'
import { attendi, distanza, durata, pulisci, tag } from '../util.js'
/* questi parlano al gruppo: escono nel gruppo, a nome del bot, anche se il proprietario li scrive in privato */
export const PARLA = new Set('scrivi admins tagall hidetag regole link linkqr staff bio sondaggio usciamo kick ban warn promuovi retrocedi tempadmin muta smuta elimina clear aperto chiuso fissa defissa nomegruppo fotogruppo nuovolink regoleadmin candidature ruolireazione programmagioco statogruppo coinvolgi missionegruppo countdown auguri eventowa appello chiama nota'.split(' '))
/* scritti nel gruppo, spariscono solo questi: chiamano la gente o agiscono su una persona. Tutti gli altri restano lì, con la risposta sotto, come per chiunque */
const SPARISCE = new Set('scrivi admins tagall hidetag chiama appello coinvolgi usciamo sondaggio auguri missionegruppo kick ban warn promuovi retrocedi tempadmin muta smuta elimina'.split(' '))
/* impostazioni date dal privato: la risposta resta in privato */
const IMPOSTA = c => ['admin', 'protezioni'].includes(c.cat) && !PARLA.has(c.nome)
export default bot => {
  const P = () => bot.cfg.prefisso, accesa = () => bot.db.leggi('sistema', 'mano')?.off !== true
  /** prepara il messaggio: 'parla' esce nel gruppo a nome del bot, 'imposta' risponde solo in privato */
  bot.nascondi = async (m, c) => {
    if (!m.gruppo || !m.owner || !accesa() || bot.bacheca(m.chat) || m.nascosto || !m.lontano && !SPARISCE.has(c.nome)) return; const tipo = PARLA.has(c.nome) ? 'parla' : IMPOSTA(c) ? 'imposta' : ''; if (!tipo) return
    const n = bot.cfg.proprietari[0], lui = m.raw.key.fromMe ? n && n + '@s.whatsapp.net' : m.chi, prima = m.rispondi, privato = m.lontano ? prima : lui ? t => bot.manda(lui, t) : prima; m.nascosto = tipo; m.nome = bot.cfg.nome; m.errore = privato; m.reagisci = async () => { }
    if (tipo === 'parla') m.rispondi = (t, o = {}) => bot.manda(m.chat, t, { ...(m.cit?.raw ? { rispondi: m.cit.raw } : {}), ...o }); else if (!m.lontano) m.rispondi = privato
    /* il suo messaggio si toglie. Da lontano non c'è niente da togliere: è il modo più pulito */
    if (m.lontano) return; if (m.raw.key.fromMe || bot.ioAdmin(m.chat)) { await bot.cancella(m); return }
    const D = bot.db.doc('sistema', 'mano', {}), g = bot.oraLocale().giorno; if (D.g !== g) { D.g = g; bot.db.tocca('sistema', 'mano'); await privato(`🫥 Il comando l’ho fatto, ma in *${bot.gruppi.get(m.chat)?.subject || 'quel gruppo'}* non sono admin e il tuo messaggio non posso cancellarlo.\nPer non farlo vedere, scrivilo qui in privato.`)?.catch?.(() => { }) }
  }
  bot.cmd(['invisibile', 'manonascosta'], { cat: 'proprietario', owner: 1, desc: 'Tag e provvedimenti li fa il bot a nome suo: il tuo messaggio sparisce', uso: 'off' }, m => {
    const a = pulisci(m.arg[0]); if (a && !['on', 'off'].includes(a)) stop(`*${P()}invisibile on* oppure *off*`); if (a) { bot.db.doc('sistema', 'mano', {}).off = a === 'off'; bot.db.tocca('sistema', 'mano') }
    return m.rispondi(accesa() ? `🫥 *Acceso.* I comandi che *taggano* o agiscono su *una persona* li faccio a nome mio: il tuo messaggio lo cancello e il tuo nome non esce.\nPer esempio: *hidetag*, *tagall*, *admins*, *scrivi*, *sondaggio*, *kick*, *ban*, *muta*.\n\n▸ *Nel gruppo:* resta la scritta «messaggio eliminato»\n▸ *Da qui in privato:* non resta nessuna traccia\n\nTutti gli altri, come *antilink*, *regole*, *menu* e i giochi, restano nel gruppo e rispondo lì.\nPer spegnere: *${P()}invisibile off*` : `👁️ *Spento.* Rispondo sotto al tuo messaggio, come a tutti.\nPer riaccendere: *${P()}invisibile on*`)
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
    ['📍', 'Chiedo a tutti chi esce sabato', { cmd: 'usciamo', scritto: 'tutti' }], ['📜', 'Mando le regole', { cmd: 'regole' }], ['🔗', 'Mando il link del gruppo', { cmd: 'link' }]
  ]
  /* i nomi scritti a mano diventano tag veri: prima il nome intero, poi la prima parola, poi un nome che comincia così */
  const piano = t => pulisci(String(t || '').normalize('NFKC')).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), nomiDi = i => { const u = bot.db.leggi('utente', i); return [...new Set([bot.nome(i), u?.nome, u?.profilo?.nome].map(piano).filter(Boolean))] }, SOPRA = () => bot.db.leggi('sistema', 'soprannomi')?.l || {}
  const vivo = (c, i) => bot.db.leggi('membro', c + '|' + i)?.ultimo || 0, fine = i => String(bot.numero(i) || '').slice(-4)
  const cerca = (c, q) => {
    const s = SOPRA()[q.replace(/ /g, '')]; if (s && bot.parte(c, s)) return [s]; const cifre = /^([a-z]{2,})(\d{3,6})$/.exec(q); if (cifre) return cerca(c, cifre[1]).filter(i => String(bot.numero(i)).endsWith(cifre[2]))
    const l = bot.membri(c).filter(i => !bot.isIo(i)).map(i => [i, nomiDi(i)]).filter(x => x[1].length), uno = f => l.filter(x => x[1].some(f)).map(x => x[0]); for (const f of [n => n === q, n => n.split(' ')[0] === q, n => n.split(' ').includes(q), n => q.length > 2 && n.startsWith(q)]) { const r = uno(f); if (r.length) return r.sort((a, b) => vivo(c, b) - vivo(c, a)) } return []
  }
  /* un nome solo può essere di tante persone: qui si prendono tutte, non solo chi si chiama esattamente così */
  const omonimi = (c, q) => { const s = SOPRA()[q.replace(/ /g, '')]; if (s && bot.parte(c, s)) return [s]; if (/\d{3,}$/.test(q)) return cerca(c, q); const l = bot.membri(c).filter(i => !bot.isIo(i) && nomiDi(i).some(n => n === q || n.startsWith(q + ' ') || n.split(' ').includes(q))).sort((a, b) => vivo(c, b) - vivo(c, a)); return l.length ? l : cerca(c, q) }
  const simili = (c, q) => bot.membri(c).filter(i => !bot.isIo(i)).map(i => [bot.nome(i), distanza(pulisci(bot.nome(i)).split(' ')[0], q)]).filter(x => x[1] <= 2).sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x[0])
  /** «@Luca ciao» → { testo: '@123 ciao', men: [id] } oppure { dubbio } se ce n'è più d'uno, { manca } se non c'è */
  bot.risolviNomi = (c, testo, scelti = {}) => {
    const men = []; let dubbio = null, manca = null, tutti = false; const t = testo.replace(/@([\p{L}\p{N}][\p{L}\p{N}'’._-]*)(\s+[\p{L}][\p{L}'’.-]*)?/gu, (tutto, a, b = '') => {
      const q1 = pulisci(a).replace(/[^a-z0-9]/g, ''), q2 = pulisci(a + b).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); if (/^(tutti|everyone|all)$/.test(q1)) { tutti = true; return b.trim() } if (/^(admin|admins|staff)$/.test(q1)) { const l = bot.admin(c).filter(i => !bot.isIo(i)); men.push(...l); return l.map(tag).join(' ') + b }
      if (/^\d{6,}$/.test(q1)) { const i = bot.membri(c).find(i => i.split('@')[0] === q1 || bot.numero(i) === q1 || bot.numero(i) === '39' + q1); if (!i) { manca ??= a; return tutto } men.push(i); return tag(i) + b }
      let r = b ? cerca(c, q2) : [], resto = ''; if (!r.length || !r.some(i => nomiDi(i).some(n => n.includes(q2)))) { r = omonimi(c, q1); resto = b } if (scelti[q1]) r = [scelti[q1]]; if (!r.length) { manca ??= a; return tutto } if (r.length > 1) { dubbio ??= { q: q1, nome: a, l: r }; return tutto } men.push(r[0]); return tag(r[0]) + resto
    }); return { testo: t.trim(), men: [...new Set(men)], dubbio, manca, tutti }
  }
  /* il proprietario può comparire con due codici diversi, uno nel gruppo e uno in privato: si riconosce dal numero, e se c'è una regia sola è la sua */
  const chiave = m => bot.numero(m.chi) || m.chi, trova = m => { const k = chiave(m); if (aperte.has(k)) return aperte.get(k); const l = [...aperte].filter(([, x]) => Date.now() - x.t < DURA); if (l.length !== 1) return null; aperte.delete(l[0][0]); aperte.set(k, l[0][1]); return l[0][1] }, chiudi = m => { trova(m); aperte.delete(chiave(m)) }, CMD = x => ['kick', 'ban', 'promuovi', 'retrocedi', 'nuovolink', 'clear', 'nomegruppo'].includes(x) ? '⚠️ ' : ''
  /* quello che si vedrà nel gruppo, coi nomi al posto dei numeri */
  const leggibile = (t, men) => men.reduce((a, i) => a.replaceAll(tag(i), `@${bot.nome(i)}`), t)
  const PER = 12, scheda = (c, i) => { const u = bot.db.leggi('utente', i)?.profilo, t = vivo(c, i), n = bot.numero(i); return `${bot.nome(i)}${n ? ` · +${n}` : ' · numero nascosto'}${bot.isAdmin(c, i) ? ' · 👑' : ''}${u?.zona ? ` · ${u.zona}` : ''}\n     ${t ? `ha scritto ${durata(Date.now() - t)} fa` : 'non ha mai scritto da quando ci sono'}` }
  /* tanti con lo stesso nome: prima chi ha scritto da poco, col numero e un modo per restringere */
  const mostraChi = (m, S, prima = '') => { const l = S.visti, p = l.slice(S.da, S.da + PER), altri = l.length - S.da - p.length; return m.rispondi(`${prima}👤 *${S.dubbio.nome}*: ${l.length === S.dubbio.l.length ? `ce ne sono *${l.length}*` : `ne restano *${l.length}*`}. Quale?\n\n${p.map((i, k) => `*${S.da + k + 1}* · ${scheda(S.chat, i)}`).join('\n')}\n${altri > 0 ? `\n▸ *altri*: ne mancano ${altri}` : ''}\n▸ *il numero* a sinistra per scegliere\n▸ *foto 1* per vedere la faccia\n▸ il *cognome* o le *ultime cifre* del telefono per restringere\n▸ *no* per lasciare stare`) }
  const quale = async (m, S, p) => {
    const l = S.visti, scelto = i => { S.scelti[S.dubbio.q] = i; S.imparato = fine(i) ? `@${S.dubbio.nome}${fine(i)}` : ''; return anteprima(m, S) }
    if (/^\d{1,2}$/.test(p) && l[p - 1]) return scelto(l[p - 1]); if (/^(altri|altro|avanti|ancora|di piu)$/.test(p)) { S.da = S.da + PER < l.length ? S.da + PER : 0; return mostraChi(m, S) } if (/^(tutti|ricomincia|indietro)$/.test(p)) { S.visti = S.dubbio.l; S.da = 0; return mostraChi(m, S) }
    const f = /^foto (\d{1,2})$/.exec(p); if (f) { const i = l[f[1] - 1]; if (!i) return m.rispondi(`Scrivi un numero da 1 a ${l.length}.`); const b = await Promise.race([bot.foto(i).catch(() => null), attendi(bot.attesaFoto ?? 8000).then(() => null)]); return m.rispondi(b ? { image: b, caption: `*${f[1]}* · ${scheda(S.chat, i)}\n\nÈ lui o lei? Scrivi *${f[1]}*` } : `*${f[1]}* · ${scheda(S.chat, i)}\n\nLa foto del profilo non si vede.`) }
    const cifre = p.replace(/\D/g, ''), q = piano(p), r = cifre.length > 2 && cifre.length >= q.replace(/ /g, '').length - 1 ? l.filter(i => String(bot.numero(i)).includes(cifre)) : /^(admin|admins)$/.test(q) ? l.filter(i => bot.isAdmin(S.chat, i)) : q.length > 1 ? l.filter(i => nomiDi(i).some(n => n.includes(q)) || piano(bot.db.leggi('utente', i)?.profilo?.zona).includes(q)) : []
    if (r.length === 1) return scelto(r[0]); if (!r.length) return mostraChi(m, S, `🤔 Con «${p.slice(0, 30)}» non trovo nessuno.\n\n`); S.visti = r; S.da = 0; return mostraChi(m, S)
  }
  /* cosa uscirà davvero coi comandi che scrivono da soli */
  const ESCE = { usciamo: t => /tutti/.test(t) ? '📍 Chiedo *chi esce sabato* e avviso tutti con la notifica.\nPoi segno io i sì e i no, e a tre sì decidete dove e quando.' : '📍 Chiedo *chi esce sabato* a cinque persone attive, taggandole.', regole: () => '📜 Mando le regole del gruppo.', link: () => '🔗 Mando il link per invitare.', staff: () => '🛡️ Mando l’elenco degli admin, senza disturbarli.' }
  /* i gruppi in ordine di uso: il primo è quello dove ha mandato l'ultima volta */
  const inOrdine = () => { const u = bot.db.leggi('sistema', 'mano')?.usati || {}; return gruppi().map(g => g.id).sort((a, b) => (u[b] || 0) - (u[a] || 0)) }, corto = c => { const n = nomeG(c).normalize('NFKC').replace(/[^\p{L}\p{N}\s'’.-]/gu, ' ').replace(/\s+/g, ' ').trim() || nomeG(c); return n.length > 20 ? n.slice(0, 19).trim() + '…' : n }
  const anteprima = async (m, S) => {
    if (S.nudi && S.scritto) { S.scritto = conChiocciola(S.chat, S.scritto); S.nudi = 0 } let r = bot.risolviNomi(S.chat, S.scritto || '', S.scelti)
    /* la persona non è in questo gruppo ma in un altro sì: si va da solo su quello */
    if (r.manca && !S.subito && !S.nudi) for (const c of inOrdine()) { const x = c !== S.chat && bot.risolviNomi(c, S.scritto || '', {}); if (x && !x.manca) { S.chat = c; r = x; break } } if (r.dubbio) { Object.assign(S, { fase: 'quale', dubbio: r.dubbio, visti: r.dubbio.l, da: 0 }); return mostraChi(m, S) }
    if (r.manca) { S.fase = 'manca'; S.mancante = r.manca; const v = simili(S.chat, pulisci(r.manca)); return m.rispondi(`🤔 In *${nomeG(S.chat)}* non trovo *${r.manca}*.${v.length ? `\nForse: ${v.map(x => `*${x}*`).join(', ')}` : ''}\n\n▸ scrivi solo *il nome giusto*, o il suo numero\n▸ *senza*: lo mando senza taggarlo\n▸ oppure riscrivi tutto il messaggio${gruppi().length > 1 ? '\n▸ *gruppo*: se è in un altro gruppo' : ''}`) }
    if (S.persona && !r.men.length) { S.fase = 'testo'; return m.rispondi('👤 Manca la persona. Scrivi *@* e il suo nome, poi il messaggio.') }
    S.cmd2 = r.tutti && S.cmd === 'scrivi' ? 'hidetag' : S.cmd; S.testo = r.testo; S.men = r.men; S.fase = 'conferma'; const vista = leggibile(r.testo, r.men), libero = ['scrivi', 'hidetag'].includes(S.cmd2)
    /* gruppo scritto da lui e niente di pericoloso: parte subito */
    if (S.subito && !CMD(S.cmd2)) return parti(m, S)
    S.scelta = !CMD(S.cmd2) && gruppi().length > 1 ? gruppi().map(g => g.id) : null; const dire = S.scelta ? t => tocca(m, S, t) : t => m.rispondi(t)
    return dire(`${CMD(S.cmd2)}👀 *Nel gruppo ${nomeG(S.chat)}*\n\n${libero ? `${S.media ? '📷 _la tua foto o il tuo video_\n' : ''}${vista || (S.media ? '' : '…')}` : S.cmd2 === 'admins' ? `🛡️ *Admin, serve una mano!*${vista ? `\n📝 ${vista}` : ''}\n\n🔔 Taggo: ${bot.admin(S.chat).filter(i => !bot.isIo(i)).map(i => bot.nome(i)).slice(0, 15).join(', ') || 'nessuno, non ci sono admin'}` : ESCE[S.cmd2] ? ESCE[S.cmd2](vista) : `Faccio *${P()}${S.cmd2}*${vista ? ` · ${vista}` : ''}`}${S.cmd2 === 'hidetag' ? '\n\n🔔 Arriva la notifica a *tutti*.' : r.men.length ? `\n\n🔔 Taggo: ${r.men.slice(0, 8).map(i => bot.nome(i)).join(', ')}${r.men.length > 8 ? ` e altri ${r.men.length - 8}` : ''}` : ''}${S.scelta ? '' : `\n\nLo mando? *sì* o *no*${libero ? '\nPer cambiarlo riscrivi il messaggio.' : ''}${gruppi().length > 1 ? '\nAltro gruppo? Scrivi *gruppo*' : ''}`}${S.imparato ? `\n\n💡 La prossima volta scrivi subito *${S.imparato}*` : ''}`)
  }
  /* un tocco solo: il numero sceglie il gruppo e manda. I numeri sono sempre gli stessi, così uno se li ricorda */
  const tocca = async (m, S, t) => {
    const usati = inOrdine().slice(0, 8), l = S.scelta.map((c, i) => [c, i + 1]).filter(x => x[0] === S.chat || usati.includes(x[0])).slice(0, 8), altri = S.scelta.length - l.length, ult = bot.db.leggi('sistema', 'mano')?.usati?.[S.chat] ? S.chat : '', corpo = `${t.replace(/^👀 \*Nel gruppo [^\n]*\*\n/, '👀 *Ecco il messaggio*\n')}\n\n👉 *Dove lo mando?*`; const coda = `${altri ? `\n▸ *gruppo*: vedi gli altri ${altri}` : ''}\n▸ *no*: lascio stare`
    if (bot.db.leggi('sistema', 'tasti')?.visti && await bot.tasti?.(m.chat, corpo + coda, [...l.map(([c, i]) => ({ fa: `vai ${i}`, t: corto(c) })), { fa: 'vai 0', t: '❌ No' }].slice(0, 10))) return
    return m.rispondi(`${corpo} Scrivi il numero e parte.\n${l.map(([c, i]) => `*${i}* ${nomeG(c)}${c === ult ? '  👈 *sì*' : ''}`).join('\n')}\n${coda}\n\n💡 Più veloce: *${P()}tag ${corto(S.chat).split(' ')[0].toLowerCase()}: il messaggio*`)
  }
  const gruppi = () => bot.chatPossibili().sort((a, b) => bot.bacheca(a.id) - bot.bacheca(b.id) || (b.participants?.length || 0) - (a.participants?.length || 0)).slice(0, 40)
  const scegliG = (m, S) => { S.fase = 'gruppo'; S.lista = gruppi().map(g => g.id); return m.rispondi(`👥 *In quale gruppo?*\n\n${S.lista.map((c, i) => `*${i + 1}.* ${nomeG(c)}${bot.bacheca(c) ? ' · annunci community' : ''}`).join('\n')}\n\nRispondi solo col numero.`) }
  /* col gruppo scelto si va avanti: serve un testo, o c'è già tutto */
  /* l'ultimo gruppo usato vale per mezz'ora: non lo richiede ogni volta */
  const recente = () => { const x = bot.db.leggi('sistema', 'mano')?.ult; return x && Date.now() - x.t < 30 * 6e4 && bot.gruppi.has(x.c) ? x.c : null }
  const avanti = async (m, S) => { if (!S.chat) S.chat = recente() || undefined; if (!S.chat) { if (!gruppi().some(g => bot.bacheca(g.id))) await bot.rileggi(); const l = gruppi(); if (!l.length) { chiudi(m); return m.rispondi('👥 Non sono ancora in nessun gruppo.') } if (l.length > 1 && CMD(S.cmd)) return scegliG(m, S); S.chat = inOrdine()[0] } if (S.scritto !== undefined || !S.chiede) return anteprima(m, S); S.fase = 'testo'; return m.rispondi(`${S.chiede}\n\n_Per lasciare stare: no_`) }
  const metti = async (m, S) => { if (!S.chat && S.scritto) { const q = await bot.destinazione?.(S.scritto); if (q?.chat && !q.certo && !(q.intero && !['scrivi', 'hidetag'].includes(S.cmd))) S.chat = q.chat; /* una parola sola può far parte della frase: il testo non si tocca e si chiede */ else if (q?.chat) { S.chat = q.chat; S.scritto = q.resto || S.cita || ''; S.subito = !S.guarda; if (!S.scritto && ['scrivi', 'hidetag'].includes(S.cmd) && !S.media) { delete S.scritto; S.chiede = `Cosa scrivo in *${nomeG(q.chat)}*? Il prossimo messaggio parte subito.` } } } if (aperte.size > 50) aperte.clear(); Object.assign(S, { t: Date.now(), scelti: {} }); aperte.set(chiave(m), S); return avanti(m, S) }
  const parti = async (m, S) => {
    chiudi(m); { const D = bot.db.doc('sistema', 'mano', {}); D.ult = { c: S.chat, t: Date.now() }; (D.usati ??= {})[S.chat] = Date.now() } bot.db.tocca('sistema', 'mano'); const t = `${P()}${S.cmd2}${S.testo ? ' ' + S.testo : ''}`, ctx = S.men?.length ? { contextInfo: { mentionedJid: S.men.map(i => bot.jidMenzione(S.chat, i)) } } : {}, base = S.media || m.raw, message = S.media ? { [S.tipo]: { ...S.cont, caption: t, ...ctx } } : { extendedTextMessage: { text: t, ...ctx } }
    const x = bot.prepara({ ...base, key: { ...m.raw.key }, messageTimestamp: m.raw.messageTimestamp, message }); Object.assign(x, { rispondi: m.rispondi, reagisci: m.reagisci, usato: S.cmd2, resto: S.testo || '', arg: (S.testo || '').split(/\s+/).filter(Boolean) }); if (S.media) { const veri = S.leggi; x.media = veri } await bot.daLontano(x, S.chat)
  }
  /** un comando per il gruppo scritto in privato: prima si fa vedere, poi si fa */
  bot.regia = (m, c) => { if (m.gruppo || !m.owner || !PARLA.has(c.nome) || !accesa()) return false; const S = { cmd: c.nome, scritto: m.resto, ...(/^(image|video)Message$/.test(m.tipo || '') ? { media: m.raw, tipo: m.tipo, cont: m.cont[m.tipo], leggi: m.media } : {}) }; if (['scrivi', 'hidetag'].includes(c.nome) && !S.media && m.cit?.testo) S.cita = m.cit.testo; if (S.cita && !m.resto) S.scritto = S.cita; else if (['scrivi', 'hidetag'].includes(c.nome) && !m.resto && !S.media) { delete S.scritto; S.chiede = VOCI[c.nome === 'scrivi' ? 0 : 2][2].chiede } return metti(m, S) }
  bot.cmd(['regia', 'faiscrivere', 'scriviper'], { cat: 'proprietario', owner: 1, desc: 'Dal privato: cosa deve scrivere il bot nel gruppo, con anteprima e conferma' }, async m => {
    if (m.gruppo) { aperte.set(chiave(m), { fase: 'menu', chat: m.chat, t: Date.now(), scelti: {} }) } else aperte.set(chiave(m), { fase: 'menu', t: Date.now(), scelti: {} })
    return m.rispondi(`🎬 *REGIA*\nTu scegli, nel gruppo scrivo io. Il tuo nome non esce.\n\n${VOCI.map((v, i) => `*${i + 1}* ${v[0]} ${v[1]}`).join('\n')}\n\nScrivi *un numero*. Prima di mandare ti faccio vedere com’è.\n\nPiù veloce: *${P()}scrivi @Luca stasera ci sei?*`)
  })
  /** «ora scrivi @chiara @mimi vi volete svegliare» → { scritto, nudi }. Capisce anche «tagga chiara e mimi…» e «scrivi ciao nel gruppo» */
  const capisciOrdine = (testo, dopo) => {
    let t = testo.trim(); for (let k = 0; k < 6; k++) { const n = t.replace(/^(?:ora|adesso|poi|ok|okay|allora|dai|bot|ossession\w*|senti|ehi|perfetto|bene|anche|puoi|potresti|per favore|mi|e)(?=[\s,:!])[\s,:!]+/i, ''); if (n === t) break; t = n }
    const v = /^(scriv(?:i|ere|imi|igli|ile|iamo)|dici|di['’]?|dì|dire|dig?li|dille|mand(?:a|are|agli|ale)|avvisa(?:re)?|tagg(?:a|are)|chied(?:i|ere))(?=[\s:,])[\s:,]*/i.exec(t); if (!v) return null; let x = t.slice(v[0].length).trim(); const verbo = pulisci(v[1]), pulito = y => y.replace(/^(?:che\s+(?!(?:fa(?:i|te|nno|cciamo)?|dic(?:i|e)|dite|ore|ora|cosa|vuoi|volete|ne|succede|combinate|si fa|si dice|c['’ ]?[eè])\b)|(?:di|:|,|-)\s+)/i, '').replace(/^["“«](.+)["”»]$/s, '$1').trim()
    const g = /^(?:(?:un |il |questo |sto )?messaggio\s+)?(?:nel|al|sul|in|dentro al|dentro il)\s+gruppo\b[\s:,]*/i.exec(x), f = /[\s,]+(?:nel|al|sul|dentro al)\s+gruppo\s*[.!]?$/i.exec(x); if (g) x = x.slice(g[0].length); else if (f) x = x.slice(0, f.index); x = x.trim(); if (!x) return g || f ? { vuoto: 1 } : null
    /* «tagga chiara e mimi», «scrivi a chiara che…»: i nomi senza chiocciola si cercano fra chi c'è nel gruppo */
    const a = /^(?:a|ad)\s+(?!tutti\b)/i.exec(x), nudi = !x.includes('@') && (/^tagg/.test(verbo) || !!a); if (/^(?:a\s+)?tutti\b/i.test(x)) return { scritto: '@tutti ' + pulito(x.replace(/^(?:a\s+)?tutti\b[\s:,]*/i, '')) }
    if (!(g || f || x.includes('@') || nudi && (/^tagg/.test(verbo) || dopo) || dopo && /^scriv/.test(verbo) && !/^(?:una?|il|la|lo|dei|delle)\b/i.test(x))) return null; return { scritto: pulito(a ? x.slice(a[0].length) : x), nudi }
  }
  bot.capisciOrdine = capisciOrdine
  /* mette la chiocciola davanti ai nomi in testa alla frase, finché trova persone del gruppo */
  const conChiocciola = (c, t) => { const p = t.split(/(\s+)/), r = []; let k = 0, n = 0; for (; k < p.length; k++) { const w = p[k]; if (/^\s*$/.test(w)) { r.push(w); continue } if (/^e$/i.test(w) && n) { r.push(w); continue } const q = piano(w).replace(/ /g, ''); if (q.length < 3 || !cerca(c, q).length) break; r.push('@' + w.replace(/[,;]$/, '')); n++ } if (!n) return t; let resto = p.slice(k).join(''); const testa = r.join('').replace(/\s+e\s*$/i, ' '); resto = resto.replace(/^(?:che\s+(?!(?:fa(?:i|te|nno|cciamo)?|dic(?:i|e)|dite|ore|ora|cosa|vuoi|volete|ne|succede|combinate|si fa|si dice|c['’ ]?[eè])\b)|(?:di|dicendo|e digli|e dille|e di[' ]?)\s+)/i, ''); return `${testa.trim()} ${resto}`.trim() }
  bot.regiaAperta = m => { const S = trova(m); return !!S && Date.now() - S.t < DURA }
  bot.ogniMessaggio(async m => {
    if (m.gruppo || !m.owner || bot.inviati.has(m.raw.key.id)) return; if (await bot.rispostaScherzo?.(m)) return false; let t = m.testo.trim(); { const v = t.startsWith(P()) && /^vai (\d{1,2})$/.exec(t.slice(P().length)); if (v) { if (!trova(m)?.scelta) { await m.rispondi('⌛ Quel messaggio è vecchio: riscrivilo.'); return false } t = v[1] === '0' ? 'no' : v[1] } } const p = pulisci(t).replace(/[.!]+$/, '').trim(); if (t.startsWith(P())) { chiudi(m); return }
    const S = trova(m), foto = /^(image|video)Message$/.test(m.tipo || '') ? { media: m.raw, tipo: m.tipo, cont: m.cont[m.tipo], leggi: m.media } : null
    if (!S || Date.now() - S.t > DURA) { if (S) chiudi(m); if (!accesa()) return; if (/^(annulla|toglilo|cancellalo)$/.test(p) && !m.cit && await bot.annullaInvio?.(m)) return false
      /* «tag cosenza: stasera si gioca» anche senza punto, e un link mandato da solo: si sceglie il gruppo con un tocco */
      { const v = /^(tagga|tag|avvisa|scrivi|manda)(?:\s+(?:a|ad|in|su|nel|al))?\s+(\S[\s\S]*)$/i.exec(t), q = v && await bot.destinazione?.(v[2]); if (q?.chat && q.forte && (q.resto || foto)) { await metti(m, { cmd: /^(?:scrivi|manda)$/i.test(v[1]) ? 'scrivi' : 'hidetag', scritto: q.resto, chat: q.chat, subito: true, ...(foto || {}) }); return false } if (!v && /^https?:\/\/\S+$/i.test(t) && !m.cit && !foto) { const suo = /chat\.whatsapp\.com/i.test(t) ? await bot.destinazione?.(t) : null; if (suo?.chat || !/chat\.whatsapp\.com/i.test(t)) { await metti(m, { cmd: 'hidetag', scritto: t, guarda: 1 }); return false } /* il link di un gruppo dove non sta: serve per farlo entrare */ } }
      const d = capisciOrdine(t, !!recente()); if (!d) return; await metti(m, { cmd: 'scrivi', ...(d.vuoto && !foto ? { chiede: VOCI[0][2].chiede } : { scritto: d.scritto || '', nudi: d.nudi }), ...(foto || {}) }); return false }
    S.t = Date.now(); if (NO.test(p)) { chiudi(m); await m.rispondi('👌 Lascio stare.'); return false }
    /* un ordine nuovo detto per intero ricomincia da capo, qualunque cosa stesse chiedendo */
    if (['menu', 'gruppo', 'quale', 'manca'].includes(S.fase)) { const d = capisciOrdine(t, false); if (d?.scritto) { await metti(m, { cmd: 'scrivi', scritto: d.scritto, nudi: d.nudi, ...(foto || {}) }); return false } }
    if (S.fase === 'menu') { const v = /^\d$/.test(p) && VOCI[p - 1]; if (!v) { chiudi(m); return } Object.assign(S, { fase: '' }, v[2]); await avanti(m, S); return false }
    if (S.fase === 'gruppo') { const c = /^\d{1,2}$/.test(p) && S.lista[p - 1]; if (!c) { await m.rispondi('Scrivi il numero del gruppo, oppure *no*.'); return false } S.chat = c; S.scelti = {}; if (S.scritto !== undefined) S.subito = true; await avanti(m, S); return false }
    if (S.fase === 'quale') { await quale(m, S, p); return false }
    if (S.fase === 'manca') { if (/^(gruppo|altro gruppo|cambia gruppo)$/.test(p)) { await scegliG(m, S); return false } const via = '@' + S.mancante, w = t.replace(/^@/, '').trim(); if (/^senza( tag| nome)?$/.test(p)) { S.scritto = S.scritto.replace(via, S.mancante); S.persona = 0; await anteprima(m, S); return false } if (w.split(/\s+/).length <= 2 && !w.includes('@')) { S.scritto = S.scritto.replace(via, '@' + w.replace(/^\+/, '')); await anteprima(m, S); return false } S.fase = 'testo' }
    if (S.fase === 'conferma' && S.scelta && /^\d{1,2}$/.test(p) && S.scelta[p - 1]) { if (S.scelta[p - 1] !== S.chat) S.scelti = {}; S.chat = S.scelta[p - 1]; S.subito = true; await anteprima(m, S); return false }
    if (S.fase === 'conferma' && SI.test(p)) { await parti(m, S); return false } if (S.fase === 'conferma' && /^(gruppo|altro gruppo|cambia gruppo)$/.test(p)) { await scegliG(m, S); return false }
    if (!t && !foto) return; if (S.fase === 'conferma' && !['scrivi', 'hidetag'].includes(S.cmd)) { await m.rispondi('Scrivi *sì* per mandarlo o *no* per lasciare stare.'); return false }
    if (S.serve && !S.serve.test(t)) { await m.rispondi(S.chiede); return false } if (foto) Object.assign(S, foto); else if (S.fase === 'testo') for (const k of ['media', 'tipo', 'cont', 'leggi']) delete S[k]; { const d = ['scrivi', 'hidetag'].includes(S.cmd) && capisciOrdine(t, false); S.nudi = d?.nudi; S.scritto = S.vuoto && /^(niente|nulla|nessuno)$/.test(p) ? '' : d?.scritto ?? t } S.scelti = {}; await anteprima(m, S); return false
  }, true)
  bot.cmd(['soprannome', 'rubrica'], { cat: 'proprietario', owner: 1, privato: 1, desc: 'Un nome corto per una persona, da usare quando fai scrivere il bot', uso: 'Alessandro4417 AleRende' }, m => {
    const D = bot.db.doc('sistema', 'soprannomi', { l: {} }), [a, b] = m.arg; if (!a) { const l = Object.entries(D.l); return m.rispondi(`📒 *I TUOI NOMI CORTI*\n\n${l.map(([k, i]) => `▸ *@${k}* · ${bot.nome(i)}${bot.numero(i) ? ` · +${bot.numero(i)}` : ''}`).join('\n') || 'Ancora nessuno.'}\n\nPer aggiungerne uno: il nome con le ultime cifre del telefono, poi il nome corto.\n*${P()}soprannome Alessandro4417 AleRende*\nPer toglierlo: *${P()}soprannome AleRende via*`) }
    const q = piano(a.replace(/^@/, '')).replace(/ /g, ''), nuovo = piano(b).replace(/ /g, ''); if (nuovo === 'via') { if (!D.l[q]) stop('Quel nome corto non c’è.'); delete D.l[q]; bot.db.tocca('sistema', 'soprannomi'); return m.rispondi('📒 Tolto.') } if (nuovo.length < 2) stop(`Esempio: *${P()}soprannome Alessandro4417 AleRende*`)
    const trovati = [...new Set([...bot.gruppi.keys()].flatMap(c => /^\d{8,}$/.test(q) ? bot.membri(c).filter(i => String(bot.numero(i)).endsWith(q)) : omonimi(c, q)))]; if (!trovati.length) stop(`Non trovo *${a}*. Metti il nome e le ultime cifre: *Alessandro4417*`); if (trovati.length > 1) stop(`Di *${a}* ce ne sono ${trovati.length}. Aggiungi le ultime quattro cifre del telefono: *${a.replace(/^@/, '')}${fine(trovati[0]) || '4417'}*`)
    D.l[nuovo] = trovati[0]; bot.db.tocca('sistema', 'soprannomi'); return m.rispondi(`📒 Fatto. *@${b}* è ${bot.nome(trovati[0])}${bot.numero(trovati[0]) ? `, +${bot.numero(trovati[0])}` : ''}.\n\nProva: *${P()}scrivi @${b} stasera ci sei?*`)
  })
}
