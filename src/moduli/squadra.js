// La squadra: gli admin del bot. Ognuno ha un nome e un compito, e lavora da solo. Sono dichiarati per quello che sono: sempre il bot, con sette mestieri.
import { stop, rifiuto } from '../core.js'
import { pulisci, taglia, scegli, tag } from '../util.js'
import { BRUTTE, sensata } from '../giudizio.js'
import { DELICATO } from './animatore.js'
export const RUOLI = {
  portiere: ['🚪', 'Ettore', 'sta alla porta', 'Accetta le richieste di ingresso e blocca chi è bandito'],
  guida: ['💡', 'Sofia', 'aiuta con i comandi', 'Risponde a chi non sa come si fa una cosa o cerca un admin'],
  promoter: ['📣', 'Mario', 'fa crescere il gruppo', 'Ogni tanto mette il link e dice di invitare un amico'],
  sicurezza: ['🛡️', 'Bruno', 'tiene fuori chi fa danni', 'Toglie spam e link, e guarda i messaggi che gli segnalate'],
  paciere: ['🕊️', 'Nina', 'calma le liti', 'Se volano insulti veri abbassa i toni, e se serve rallenta la chat'],
  animatore: ['🎉', 'Lello', 'tiene viva la chat', 'Parla, propone giochi e non fa morire il gruppo'],
  segretaria: ['📋', 'Ada', 'tiene i conti', 'La sera racconta al proprietario cosa hanno fatto gli altri'],
}
const ADMIN = /^(?:un )?(?:admin|staff|amministrator[ei])$|\b(?:c e|ce|serve|dove (?:e|sta|sono)|chiam\w+|cerco|voglio|parlare con|scriv\w+ a|chi e l|chi sono gli) (?:un |l |gli |lo |all |agli |qualche )?(?:admin|staff|amministrator[ei])\b|\b(?:admin|staff) (?:aiuto|mi aiuta\w*|ci siete|ci sei|per favore)\b/
const INSULTO = /\b(?:coglion\w*|stronz\w*|merda|pezzo di merda|figli\w? di puttana|bastard\w*|idiot[ai]|deficient\w*|imbecill\w*|cretin\w*|fai schifo|fate schifo|vaffanculo|fottiti|ti ammazzo|ti spacco|ti meno|sparisci|schifos\w*|infame|infami|verme|pagliaccio)\b/, RIDE = /(?:ah){2,}|(?:ha){2,}|[😂🤣😆😹]|\blol\b|\bscherz\w*/i
const NEUTRI = { promoter: ['Qui c’è ancora posto, e il divano è comodo.', 'Più siamo, più si ride. Meno siamo, più parlo io: decidete voi.', 'Se avete un amico che si annoia, questo è il posto suo.', 'Un gruppo cresce quando ognuno porta una persona sola. Una.', 'Chi manca qui dentro? Voi lo sapete già.'], paciere: ['Fermi un attimo. Un bicchiere d’acqua e si riparte da capo.', 'Così non si capisce più niente. Uno alla volta, e senza insulti.', 'Se è una cosa vostra parlatene in privato: qui vi leggono tutti.'] }
export default bot => {
  const P = () => bot.cfg.prefisso, S = c => bot.db.leggi('chat', c)?.squadra, salva = c => bot.db.tocca('chat', c), nomeG = c => bot.gruppi.get(c)?.subject || 'gruppo'
  const nome = (c, r) => S(c)?.nomi?.[r] || RUOLI[r][1], firma = (c, r) => `${RUOLI[r][0]} *${nome(c, r)}*, ${RUOLI[r][2]}`
  /** questo compito è acceso qui? */
  const lavora = (c, r) => { const s = S(c), x = bot.db.leggi('chat', c); return !!s && !s.spenti?.[r] && !x.spento && !bot.bacheca(c) }; bot.inSquadra = lavora
  const conta = (c, r, cosa, n = 1) => { const s = S(c); if (!s) return; const g = bot.oraLocale().giorno; if (s.g !== g) { s.ieri = s.oggi; s.g = g; s.oggi = {} } const k = r + '|' + cosa; s.oggi[k] = (s.oggi[k] || 0) + n; salva(c) }
  const presto = (p, ms, r) => { let h; return Promise.race([p, new Promise(z => { h = setTimeout(() => z(r), ms) })]).catch(() => r).finally(() => clearTimeout(h)) }
  const parole = async (c, r, traccia) => { let t = ''; if (bot.ai?.attiva && bot.pensa) t = await presto(Promise.resolve(bot.pensa(c, traccia)), bot.attesaSquadra ?? 7000, ''); if (!t || !sensata(t)) t = scegli(NEUTRI[r].filter(x => bot.unico === false || !bot.giaUsata?.(x))) || scegli(NEUTRI[r]); bot.segnaUsata?.(t); return t }

  /* ---------- accenderla ---------- */
  const accendi = (c, chi) => { const x = bot.chat(c), s = x.squadra ??= { nomi: {}, spenti: {}, oggi: {}, g: '' }; s.t = Date.now(); s.da = chi; if (!s.prima) s.prima = { animatore: !!x.on.animatore, autoaccetta: !!x.autoaccetta, blindato: !!x.blindato }; applica(c); salva(c) }
  const applica = c => { const x = bot.chat(c); if (!x.squadra) return; if (!x.squadra.spenti.animatore) x.on.animatore = true; else if (!x.squadra.prima.animatore) x.on.animatore = false; x.autoaccetta = !x.squadra.spenti.portiere || x.squadra.prima.autoaccetta; if (!x.squadra.spenti.sicurezza) bot.blinda?.(c, true); else if (!x.squadra.prima.blindato) bot.blinda?.(c, false) }
  const scheda = c => `👥 *LA SQUADRA DI ${bot.cfg.nome.toUpperCase()}*\nSiamo sempre il bot, ma ci dividiamo il lavoro.\n\n${Object.keys(RUOLI).map(r => `${lavora(c, r) ? RUOLI[r][0] : '💤'} *${nome(c, r)}* · ${r}\n${RUOLI[r][3]}`).join('\n\n')}\n\nVi serve qualcuno? Scrivete *admin*.`
  bot.cmd(['squadra', 'staffbot', 'miostaff'], { cat: 'admin', gruppo: 1, desc: 'Gli admin del bot: chi sono, cosa fanno, accendili o spegnili', uso: 'on' }, async m => {
    const w = pulisci(m.resto).split(/\s+/).filter(Boolean), a = w[0] || '', ruolo = w.map(x => RUOLI[x] ? x : Object.keys(RUOLI).find(r => pulisci(nome(m.chat, r)) === x)).find(Boolean); if (!a) return m.rispondi(S(m.chat) ? scheda(m.chat) : `👥 Qui la squadra non lavora ancora.\nUn admin la accende con *${P()}squadra on*`)
    if (!m.vip) stop('🛡️ Lo decide un admin.')
    if (a === 'on' || a === 'off') {
      if (a === 'on' && !m.owner && bot.pattoAttivo?.(m.chat)) stop('🌙 In questo gruppo la accende solo il proprietario.')
      if (ruolo && !S(m.chat)) stop(`Prima accendi la squadra: *${P()}squadra on*`)
      if (ruolo) { const s = m.c.squadra; if (a === 'on') delete s.spenti[ruolo]; else s.spenti[ruolo] = 1; applica(m.chat); salva(m.chat); return m.rispondi(`${RUOLI[ruolo][0]} *${nome(m.chat, ruolo)}* ${a === 'on' ? 'è al lavoro.' : 'va in pausa.'}`) }
      if (a === 'off') { const s = m.c.squadra; if (!s) stop('👥 Era già spenta.'); s.spenti = Object.fromEntries(Object.keys(RUOLI).map(r => [r, 1])); applica(m.chat); delete m.c.squadra; salva(m.chat); return m.rispondi('👥 La squadra va a casa. Il gruppo torna com’era prima.') }
      accendi(m.chat, m.chi); await m.rispondi(scheda(m.chat) + (bot.ioAdmin(m.chat) ? '' : '\n\n⚠️ Manca una cosa: *fatemi admin*, se no portiere e sicurezza non possono lavorare.')); return void spazza(m.chat).catch(() => { })
    }
    if (a === 'tutti') { if (!m.owner) stop('Questo lo può fare solo il proprietario.'); const l = [...bot.gruppi.keys()].filter(c => !bot.bacheca(c) && !bot.chat(c).spento && !bot.chat(c).sospeso && bot.parte(c, m.chi)?.admin); if (!l.length) stop('Non sei admin in nessun gruppo.'); l.forEach(c => accendi(c, m.chi)); return m.rispondi(`👥 La squadra lavora in *${l.length}* gruppi:\n${l.slice(0, 30).map(c => `▸ ${nomeG(c)}${bot.ioAdmin(c) ? '' : ' ⚠️ fammi admin'}`).join('\n')}`) }
    if (!S(m.chat)) stop(`Prima accendi la squadra: *${P()}squadra on*`)
    if (a === 'nome') { const r = Object.keys(RUOLI).find(x => x === w[1]), n = m.arg.slice(2).join(' ').replace(/[*_~@\n]/g, '').trim(); if (!r || n.length < 2 || n.length > 20) stop(`Così: *${P()}squadra nome promoter Gigi*`); m.c.squadra.nomi[r] = n; salva(m.chat); return m.rispondi(`${RUOLI[r][0]} Da oggi il ${r} si chiama *${n}*.`) }
    if (a === 'link') return void await (promuovi(m.chat).then(ok => ok || m.rispondi('📣 Per prendere il link devo essere admin.')))
    if (a === 'rapporto' || a === 'report') return m.rispondi(`📋 *OGGI IN ${nomeG(m.chat)}*\n\n${racconta(m.chat) || 'Per ora tutto tranquillo.'}`)
    stop(`Puoi scrivere:\n*${P()}squadra on* · *off*\n*${P()}squadra off promoter* (uno solo)\n*${P()}squadra nome promoter Gigi*\n*${P()}squadra link* · *rapporto*`)
  })

  /* ---------- 🚪 il portiere ---------- */
  const buono = (c, jid, pn) => { bot.collega(jid, pn); const i = bot.id(jid), n = bot.numero(jid), x = bot.chat(c); return x.ban?.[i] || bot.db.leggi('bandito', i) ? 'no' : n && x.prefissi.some(p => n.startsWith(p)) ? 'si' : 'boh' }, ondata = c => { const b = bot.chat(c).blindato; return b?.porta || Date.now() - (b?.onda || 0) < 6 * 36e5 }
  /* chi aspettava da prima, o è arrivato mentre il bot era spento. Dopo un'ondata sospetta non fa entrare nessuno da solo */
  const spazza = async c => { if (!lavora(c, 'portiere') || !bot.ioAdmin(c) || ondata(c) || !bot.gruppi.get(c)?.joinApprovalMode) return 0; const l = await bot.sock.groupRequestParticipantsList(c), si = [], no = []; let boh = 0; for (const x of l) { const v = buono(c, x.jid, x.phone_number); v === 'si' ? si.push(x.jid) : v === 'no' ? no.push(x.jid) : boh++ }
    if (si.length) await bot.sock.groupRequestParticipantsUpdate(c, si.slice(0, 20), 'approve'); if (no.length) await bot.sock.groupRequestParticipantsUpdate(c, no.slice(0, 20), 'reject'); if (si.length) conta(c, 'portiere', 'accettati', Math.min(20, si.length)); if (no.length) conta(c, 'portiere', 'rifiutati', no.length)
    const s = S(c), g = bot.oraLocale().giorno; if (boh && s.boh !== g) { s.boh = g; salva(c); await bot.avvisaOwner(`${firma(c, 'portiere')}: in *${nomeG(c)}* ${boh === 1 ? 'c’è una richiesta' : `ci sono ${boh} richieste`} da un numero straniero o nascosto. Non faccio entrare nessuno senza di te.\nNel gruppo: *${P()}richieste*`) } return si.length }
  bot.su('richiesta', r => { if (r.action === 'created' && lavora(r.id, 'portiere') && !ondata(r.id) && buono(r.id, r.participant, r.participantPn) === 'si') conta(r.id, 'portiere', 'accettati') })

  /* ---------- 📣 il promoter ---------- */
  const promuovi = async c => { if (!bot.ioAdmin(c)) return false; const cod = await bot.sock.groupInviteCode(c).catch(() => ''); if (!cod) return false; const t = await parole(c, 'promoter', 'Invita chi legge a portare nel gruppo un amico vero. Una frase, massimo 18 parole, simpatica e mai supplichevole, agganciata all’aria che tira in chat se si può. Niente link e niente numeri: li metto io sotto.')
    const k = await bot.manda(c, `${firma(c, 'promoter')}\n\n${t}\n\n🔗 https://chat.whatsapp.com/${cod}\n\nRagazzi, mandate il link a *un amico che conoscete*. Non nei gruppi degli altri: così chiudono il nostro.`, { auto: true }); if (!k?.key?.id) return false; const s = S(c); if (s) { s.link = Date.now(); s.msg = 0; conta(c, 'promoter', 'inviti') } return true }
  const sorte = s => { let h = 11; for (const x of s) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h % 150 }
  const turnoLink = async c => { if (!lavora(c, 'promoter') || !bot.daSolo(c, 'ia') || bot.partite.has(c) || bot.zittoFino?.(c) > Date.now() || bot.chat(c).ragazzi || ondata(c)) return; const s = S(c), l = bot.oraLocale(), min = l.h * 60 + l.min; if (s.gl !== l.giorno) { s.gl = l.giorno; s.fatti = []; salva(c) }
    const k = [750, 1110].findIndex((da, i) => { const q = da + sorte(l.giorno + c + 'm' + i); return !s.fatti.includes(i) && min >= q && min < q + 120 }); if (k < 0 || (s.msg || 0) < 15 || Date.now() - (s.link || 0) < 4 * 36e5 || (bot.storico.get(c) || []).slice(-12).some(x => DELICATO.test(x))) return; s.fatti.push(k); salva(c); await promuovi(c) }

  /* ---------- 🛡️ la sicurezza: le segnalazioni dei membri ---------- */
  const denunce = new Map()
  const denuncia = async m => {
    const q = m.cit, i = q?.chi; if (!q || q.io || !i) return m.rispondi(`${firma(m.chat, 'sicurezza')}\n\nRispondi al messaggio che ti dà fastidio e scrivi *segnala*: lo guardo io.\n\nSe ti scrivono cose brutte in privato: blocca, fai lo screenshot e segnala dentro WhatsApp. Se ti minacciano sul serio chiama il *112*.`)
    if (i === m.chi) return m.rispondi('🛡️ È un messaggio tuo: puoi cancellarlo da solo.'); if (bot.isOwner(i) || bot.isAdmin(m.chat, i)) { const z = 'admin' + m.chat + q.raw?.key?.id; if (denunce.has(z)) return m.reagisci('✅'); denunce.set(z, { t: Date.now(), chi: new Set(), fatto: 1 }); await bot.avvisaOwner(`🛡️ In *${nomeG(m.chat)}* ${m.nome} segnala un messaggio di ${bot.nome(i)}, che è admin. Guardalo tu.`); return m.rispondi('🛡️ È un admin: lo faccio vedere al proprietario.') }
    if ((m.mb.msg || 0) < 5) return m.rispondi('🛡️ Sei qui da troppo poco: lo faccio guardare anche ad altri.'); const id = q.raw?.key?.id, k = m.chat + id, d = denunce.get(k) || { t: Date.now(), chi: new Set() }; denunce.set(k, d); if (denunce.size > 300) denunce.delete(denunce.keys().next().value); if (d.fatto) return m.reagisci('✅'); if (Date.now() - d.t > 36e5) { d.t = Date.now(); d.chi.clear() } d.chi.add(m.chi)
    /* una persona sola non basta a zittire qualcuno, se quello che c'è scritto non è già grave di suo */
    const falso = { ...q, c: m.c, testo: q.testo || '', citati: [], raw: q.raw, cont: q.cont, chi: i, chat: m.chat }, grave = BRUTTE.test(q.testo || '') || !!bot.controlla?.(falso); conta(m.chat, 'sicurezza', 'segnalazioni')
    if (!grave && d.chi.size < 3) { await m.reagisci('👀'); if (d.chi.size === 1) await bot.avvisaOwner(`🛡️ In *${nomeG(m.chat)}* ${m.nome} segnala un messaggio di ${bot.nome(i)}. Se lo segnalano in tre lo tolgo da solo.`); return }
    if (!bot.ioAdmin(m.chat)) return m.rispondi('🛡️ Non sono admin, quindi non posso toglierlo. Ho avvisato il proprietario.'); d.fatto = 1; await bot.cancella({ chat: m.chat, chi: i, raw: q.raw }); (m.c.muti ??= {})[i] = Date.now() + (grave ? 6e5 : 18e5); salva(m.chat); conta(m.chat, 'sicurezza', 'messaggi tolti')
    await bot.manda(m.chat, `${firma(m.chat, 'sicurezza')}\n\nMessaggio tolto. ${tag(i)}, ${grave ? 'dieci minuti' : 'mezz’ora'} di silenzio e poi si riparte.`, { menziona: [i] }); await bot.avvisaOwner(`🛡️ In *${nomeG(m.chat)}* ho tolto un messaggio di ${bot.nome(i)} e l’ho zittito. Se ho sbagliato: *${P()}smuta* e lo tagghi.`)
  }

  /* ---------- 🕊️ il paciere ---------- */
  const calda = new Map()
  const lite = async m => { const k = m.chat, ora = Date.now(), v = calda.get(k) || { l: [], ult: 0 }; calda.set(k, v); v.l = v.l.filter(x => ora - x.t < 18e4); const t = m.testo || '', p = pulisci(t); if (RIDE.test(t)) { v.l = v.l.slice(2); return } if (!INSULTO.test(p) || !(m.cit && !m.cit.io || m.citati.length || /\b(?:tu|te|ti|sei|vai|vaffanculo|fottiti|sparisci)\b/.test(p))) return; v.l.push({ t: ora, i: m.chi })
    if (v.l.length < 5 || new Set(v.l.map(x => x.i)).size < 2) return
    if (ora - v.ult > 18e5) { v.ult = ora; v.l = []; conta(k, 'paciere', 'liti calmate'); const x = await parole(k, 'paciere', 'Due persone si stanno insultando sul serio. Scrivi una frase calma, massimo 18 parole, che abbassa i toni senza dare ragione a nessuno, senza fare nomi e senza prendere in giro.'); await bot.manda(k, `${firma(k, 'paciere')}\n\n${x}`) }
    else if (!m.c.slow && bot.ioAdmin(k)) { v.l = []; m.c.slow = 30; m.c.squadra.lento = ora + 6e5; salva(k); await bot.manda(k, `${firma(k, 'paciere')}\n\nNiente da fare: per *dieci minuti* si scrive un messaggio ogni 30 secondi. Poi torna tutto normale.`) } }

  /* ---------- 💡 chi cerca un admin trova loro ---------- */
  const sportello = m => { const c = m.chat, voci = { link: ['🔗 il link del gruppo', () => promuovi(c).then(ok => ok || m.rispondi('Per prendere il link devo essere admin.'))], fastidio: ['🛡️ qualcuno dà fastidio', () => { delete m.cit; return denuncia(m) }], comando: ['💡 non so come si fa una cosa', () => m.rispondi(`${firma(c, 'guida')}\n\nDimmelo a parole tue, mettendo *bot* davanti. Per esempio: *bot come faccio uno sticker?*`)], capo: ['👑 parlare con chi comanda', async () => { const k = 'capo' + m.chi; if ((bot.cd.get(k) || 0) > Date.now()) return m.rispondi('👑 L’ho già avvisato, dagli un attimo.'); bot.cd.set(k, Date.now() + 36e5); await bot.avvisaOwner(`👑 In *${nomeG(c)}* ${m.nome} ti sta cercando.\nHa scritto: «${taglia(m.primo || '', 150)}»`); conta(c, 'guida', 'girate al capo'); return m.rispondi('👑 Avvisato. Appena può ti risponde qui.') }] }
    const l = ['link', 'fastidio', 'comando', 'capo'].filter(x => x === 'comando' ? lavora(c, 'guida') : x === 'fastidio' ? lavora(c, 'sicurezza') : x === 'link' ? lavora(c, 'promoter') : true); m.primo = m.testo; conta(c, 'guida', 'persone aiutate'); (bot.scelte ??= new Map()).set(c + m.chi, { t: Date.now(), l, fai: x => voci[x][1]() })
    return m.rispondi(`${firma(c, 'guida')}\n\nCi sono io. Che ti serve? Rispondi col numero:\n\n${l.map((x, i) => `*${i + 1}.* ${voci[x][0]}`).join('\n')}`) }

  bot.ogniMessaggio(async m => {
    if (!m.gruppo || m.raw.key.fromMe || !S(m.chat) || m.raw.isGroupStatus || Date.now() - Number(m.raw.messageTimestamp) * 1000 > 12e4) return; const s = S(m.chat); s.msg = (s.msg || 0) + 1; if (!m.testo || m.testo.startsWith(P()) || m.testo.length > 300) return
    const t = pulisci(m.testo).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); if (lavora(m.chat, 'sicurezza') && m.cit && !m.cit.io && /^(?:segnala|segnalo|segnalalo|admin|admin guarda|staff)$/.test(t)) { await denuncia(m); return false }
    if (lavora(m.chat, 'guida') && !m.cit && t.length < 90 && ADMIN.test(t) && !bot.partite.has(m.chat)) { const k = 'sport' + m.chat + m.chi; if ((bot.cd.get(k) || 0) > Date.now()) return; bot.cd.set(k, Date.now() + 6e4); await sportello(m); return false }
    if (lavora(m.chat, 'paciere')) await lite(m)
  }, true)

  /* ---------- 📋 la segretaria ---------- */
  const racconta = c => { const s = S(c), g = bot.oraLocale().giorno; if (!s || s.g !== g) return ''; const per = {}; for (const [k, n] of Object.entries(s.oggi || {})) { const [r, cosa] = k.split('|'); (per[r] ||= []).push(`${cosa} *${n}*`) } return Object.entries(per).map(([r, l]) => `${RUOLI[r][0]} ${nome(c, r)}: ${l.join(', ')}`).join('\n') }
  /* un gruppo che WhatsApp tiene bloccato si riprova dopo sei ore, non ogni dieci minuti: non è un errore del bot */
  const fermi = new Map()
  bot.giroSquadra = async () => {
    const o = bot.oraLocale(); for (const c of bot.gruppi.keys()) { const s = S(c); if (!s) continue; if (s.lento && s.lento < Date.now()) { delete s.lento; if (bot.chat(c).slow === 30) bot.chat(c).slow = 0; salva(c) } try { if (fermi.get(c) > Date.now()) continue; fermi.delete(c); if (o.min % 10 === 3) await spazza(c); await turnoLink(c) } catch (e) { if (rifiuto(e)) { fermi.set(c, Date.now() + 6 * 36e5); bot.log('squadra', `${nomeG(c)}: WhatsApp non lascia lavorare qui (${e.message}), riprovo tra sei ore`) } else bot.log('errore', `squadra in ${nomeG(c)}: ${e.message}`) } }
    const D = bot.db.doc('sistema', 'squadra', { g: '' }); if (o.h === 22 && o.min >= 30 && D.g !== o.giorno) { D.g = o.giorno; bot.db.tocca('sistema', 'squadra'); const l = [...bot.gruppi.keys()].filter(c => lavora(c, 'segretaria')).map(c => [c, racconta(c)]).filter(x => x[1]); if (l.length) await bot.avvisaOwner(`📋 *COSA HA FATTO LA SQUADRA OGGI*\n\n${l.slice(0, 15).map(([c, t]) => `*${nomeG(c)}*\n${t}`).join('\n\n')}`) }
  }
  bot.ogniMinuto(() => bot.giroSquadra())
}
