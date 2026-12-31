// L'anno che comincia: il conto alla rovescia, il falò dell'anno vecchio, le lenticchie, i primati, la calza della Befana, gli Oscar, i titoli dell'anno e le abitudini di trenta giorni.
import { stop } from '../core.js'
import { tag, tra, scegli, mescola, num, pulisci, taglia, durata, barra } from '../util.js'
import { BRUTTE } from '../giudizio.js'
const DOLCI = `un torrone che sfida i denti e vince
tre cioccolatini, di cui uno già scartato
una liquirizia lunga quanto la tua pazienza
un mandarino. È sano, non lamentarti
caramelle del 2019, ma buone
una moneta di cioccolato. Non è accettata al bar
un gianduiotto con dedica
marzapane a forma di qualcuno che conosci
un lecca lecca più grande della calza
noci. Lo schiaccianoci non c’è
una scatola di biscotti. Dentro, il filo per cucire
zucchero filato, in una calza. Che idea`.split('\n')
const CARBONI = `carbone, quello vero. Sporca
carbone dolce: la Befana ha avuto pietà
un pezzo di carbone col tuo nome inciso
carbone e un biglietto: «tu sai perché»
la calza stessa. È già tanto`.split('\n')
/* {a} e {b} sono persone del gruppo */
const TITOLI = `{a} arriva in orario. Il gruppo chiede le prove
Record nazionale: {a} risponde in meno di un’ora
{a} e {b} aprono un chiosco. Chiude per ferie il giorno dopo
Svolta storica: {a} offre un giro a tutti
{a} dice «ultimo e poi vado». Ricompare all’alba
Pace fatta tra {a} e {b}. Nessuno sapeva che avessero litigato
{a} si iscrive in palestra: gli attrezzi preparano l’accoglienza
La scienza conferma: aveva ragione {a}
{a} cucina per il gruppo. Sopravvissuti tutti
{b} racconta una barzelletta, {a} la capisce a marzo
{a} trova parcheggio al primo colpo. Traffico in tilt per i curiosi
Vacanza di gruppo: {a} fa la valigia di {b}
{a} spegne il telefono per un giorno. Allertata la Protezione Civile
Nuovo sport in provincia: rincorrere {a} per la quota
{a} mantiene un proposito fino al 9 gennaio
{a} ammette di avere torto. {b} incornicia lo screenshot
Evento raro: {a} in piedi prima delle nove
{a} e {b} con la stessa maglia: era un caso, dicono
{a} canta al karaoke. Il locale cambia gestione
{a} promette un caffè a {b}. Trattativa ancora aperta`.split('\n')
/* i primati: la prima persona che nel nuovo anno fa una cosa in questo gruppo */
export const PRIMATI = { messaggio: ['💬', 'Il primo messaggio'], foto: ['📷', 'La prima foto'], vocale: ['🎙️', 'Il primo vocale'], sticker: ['🎟️', 'Il primo sticker'], comando: ['🤖', 'Il primo comando'], domanda: ['❓', 'La prima domanda'], risata: ['😂', 'La prima risata'], tag: ['📣', 'Il primo tag'], buongiorno: ['☀️', 'Il primo buongiorno'], vittoria: ['🏆', 'La prima vittoria'], caffe: ['☕', 'Il primo caffè nominato'], arrivo: ['🚗', 'Il primo «arrivo»'] }
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', S = { cat: 'serate', gruppo: 1, pausa: 4 }, salva = i => bot.db.tocca('utente', i), manda = (c, t, men = []) => bot.manda(c, t, { menziona: men, auto: true }), gente = c => bot.membri(c).filter(i => !bot.isIo(i)), mb = (c, i) => bot.db.leggi('membro', c + '|' + i), libero = i => !bot.db.leggi('utente', i)?.noTag
  /* gli attimi mancanti si contano con l'ora italiana, non con quella del telefono */
  const oraIt = () => bot.oraLocale(), mese = l => l.m === 1 ? l.a : l.a + 1
  const aMezzanotte = () => { const l = oraIt(), oggi = Date.UTC(l.a, l.m - 1, l.g, l.h, l.min, new Date().getSeconds()); return Date.UTC(l.a + 1, 0, 1) - oggi }
  bot.aMezzanotte = aMezzanotte

  bot.cmd(['mezzanotte', 'annonuovotra', 'quantomancaalnuovoanno'], { ...S, gruppo: 0, desc: 'Quanto manca all’anno nuovo, e quanto ne è già passato' }, m => { const l = oraIt(), r = aMezzanotte(), tot = Date.UTC(l.a + 1, 0, 1) - Date.UTC(l.a, 0, 1), p = (tot - r) / tot * 100, gg = Math.floor(r / 864e5); return m.rispondi(l.m === 1 && l.g === 1 ? `🎆 Il ${l.a} è cominciato da *${durata(Math.max(6e4, tot - r))}*.\nPer ora si comporta bene.` : `⏳ *AL ${l.a + 1} MANCANO*\n\n${gg ? `*${gg}* ${gg === 1 ? 'giorno' : 'giorni'} e ` : ''}*${durata(Math.max(1000, r % 864e5))}*\n\n${barra(p, 100, 12)} ${p.toFixed(p > 99 ? 2 : 0).replace('.', ',')}%\n${p > 99.6 ? 'Il ' + l.a + ' sta mettendo il cappotto.' : 'C’è ancora tempo per rovinarlo.'}`) })

  /* ---------- il falò: cosa si lascia nell'anno vecchio. Senza nomi, di nessuno ---------- */
  const F = c => bot.db.doc('falo', c, { l: [], chi: {} })
  bot.cmd(['falo', 'brucia26', 'lascioqui'], { ...S, desc: 'Butta nel falò quello che non vuoi portarti nell’anno nuovo: resta anonimo', uso: 'l’ansia del lunedì' }, async m => {
    const l = oraIt(), x = F(m.chat), t = taglia(m.resto.replace(/[*_~`\n]/g, ' ').replace(/\s+/g, ' ').trim(), 80); if (l.m !== 12 && !(l.m === 1 && l.g <= 6)) stop('🔥 Il falò si accende a dicembre.'); if (!t) return m.rispondi(`🔥 *IL FALÒ*\nCi sono già *${x.l.length}* cose da bruciare.\n\nButta la tua: *${P()}falo l’ansia del lunedì*\nNon scrivo chi l’ha buttata.`)
    const p = pulisci(t), nomi = new Set(gente(m.chat).flatMap(i => pulisci(bot.nome(i)).split(/[^a-z]+/)).filter(w => w.length > 3)); if (m.citati.length || /@|https?:|(?:\d[\s.-]?){7,}/.test(t) || BRUTTE.test(p) || p.split(/[^a-z]+/).some(w => nomi.has(w))) stop('🔥 Nel falò vanno le cose, non le persone. E niente link o numeri.'); if ((x.chi[m.chi] || 0) >= 3) stop('🔥 Ne hai già buttate tre. Qualcosa portalo con te.'); if (x.l.length >= 60) stop('🔥 Il falò è pieno.')
    x.chi[m.chi] = (x.chi[m.chi] || 0) + 1; x.l.splice(tra(0, x.l.length), 0, t); bot.db.tocca('falo', m.chat); const via = bot.ioAdmin(m.chat) && await bot.cancella(m); if (!via) return m.rispondi(`🔥 Buttata. Ora sono *${x.l.length}*.\nPerò qui non sono admin e non posso cancellare il tuo messaggio: toglilo tu, se non vuoi che si sappia.`); return manda(m.chat, `🔥 Qualcuno ha buttato una cosa nel falò. Ora sono *${x.l.length}*.\n${l.m === 12 ? 'A mezzanotte del 31 brucia tutto.' : ''}\nLa tua: *${P()}falo* e quello che vuoi lasciare qui.`)
  })
  bot.bruciaFalo = c => { const x = bot.db.leggi('falo', c); if (!x?.l?.length) return ''; const t = `🔥 *NEL FALÒ SONO FINITE:*\n${x.l.slice(0, 20).map(y => `▸ ${y}`).join('\n')}${x.l.length > 20 ? `\n…e altre ${x.l.length - 20}` : ''}\n\nBruciate. Non si torna a prenderle.`; bot.db.elimina('falo', c); return t }

  /* ---------- lenticchie: la pentola è una sola, e nessuno sa quante ce ne sono ---------- */
  bot.cmd(['lenticchie', 'cotechino'], { ...S, pausa: 15, desc: 'Quante cucchiaiate prendi? Se siete troppo ingordi non mangia nessuno' }, async m => {
    const v = new Map(), g = bot.gara(m, bot.attesaLenticchie ?? 60, () => fine()), fine = async () => { g.via(); if (v.size < 2) return manda(m.chat, `🥄 A tavola c’era ${v.size ? 'una persona sola' : 'solo il cotechino'}. Le lenticchie si mangiano in compagnia.`); const tot = [...v.values()].reduce((a, b) => a + b, 0), l = [...v].sort((a, b) => b[1] - a[1]), ing = l[0]; if (tot > pentola()) { const buoni = l.filter(x => x[1] === l.at(-1)[1] && x[1] < ing[1]); for (const [i] of buoni) { bot.utente(i).soldi += 60; salva(i) } return manda(m.chat, `🍲 *PENTOLA VUOTA!*\nC’erano *${pentola()}* cucchiaiate, ne avete volute *${tot}*.\nNon mangia nessuno.\n\n👉 Chi ha esagerato: ${tag(ing[0])} con *${ing[1]}*${buoni.length ? `\n😇 A chi si era tenuto basso, 60 ${d}: ${buoni.map(x => tag(x[0])).join(' ')}` : ''}`, [ing[0], ...buoni.map(x => x[0])]) }
      for (const [i, n] of l) { bot.utente(i).soldi += n * 45; bot.utente(i).xp += 10; salva(i) } await bot.emetti('vittoria', { ...m, chi: ing[0], u: bot.utente(ing[0]) }); return manda(m.chat, `🍲 *SI MANGIA!*\nC’erano *${pentola()}* cucchiaiate, ne avete prese *${tot}*.\n\n${l.map(([i, n]) => `▸ ${tag(i)}: ${n} 🥄 +${n * 45} ${d}`).join('\n')}\n\nOgni lenticchia una moneta. Così dicono.`, l.map(x => x[0])) }, extra = tra(0, 4), pentola = () => v.size * 5 + extra; g.nome = 'lenticchie'; if (!g.vivo()) return
    g.testo = async (x, t) => { const n = /^(\d{1,2})$/.exec(t)?.[1]; if (!n || !g.vivo()) return; if (+n < 1 || +n > 10) return x.reagisci('🙅'); v.set(x.chi, +n); await x.reagisci('🥄') }
    return m.scrivi(`🍲 *LENTICCHIE*\nLa pentola è una sola. Scrivete quante cucchiaiate volete, da *1* a *10*.\n\n▸ Ogni cucchiaiata vale 45 ${d}\n▸ Se in tutto ne chiedete più di quante ce ne sono, *non mangia nessuno*\n▸ Più siete a tavola, più è grande la pentola\n\nPotete cambiare idea fino all’ultimo. Avete un minuto.`)
  })

  /* ---------- i primati dell'anno ---------- */
  const R = c => { const a = oraIt().a, x = bot.db.doc('primati', c, { a, r: {} }); if (x.a !== a) { x.a = a; x.r = {}; bot.db.tocca('primati', c) } return x }, aperti = l => l.m === 1 && l.g <= 7
  const prendi = async (m, k, chi = m.chi) => { const x = R(m.chat); if (x.r[k] || bot.isIo(chi) || !libero(chi)) return false; x.r[k] = { i: chi, t: Date.now() }; bot.db.tocca('primati', m.chat); bot.utente(chi).soldi += k === 'messaggio' ? 1000 : 200; salva(chi); return true }
  bot.primatiMsg = async m => {
    const l = oraIt(); if (bot.primatiSpenti || !aperti(l) || !m.gruppo || m.raw.key.fromMe || bot.bacheca(m.chat) || !m.c.on.giochi || Date.now() - Number(m.raw.messageTimestamp) * 1000 > 12e4 || !m.testo && !m.tipo) return; const x = R(m.chat); if (Object.keys(x.r).length >= Object.keys(PRIMATI).length) return
    const t = pulisci(m.testo), fatti = []; for (const [k, si] of [['messaggio', !m.testo.startsWith(P())], ['foto', m.tipo === 'imageMessage'], ['vocale', m.tipo === 'audioMessage'], ['sticker', m.tipo === 'stickerMessage'], ['comando', m.testo.startsWith(P()) && m.testo.length > 2], ['domanda', /\w{3,}.*\?\s*$/.test(m.testo) && !m.testo.startsWith(P())], ['risata', /a?h[ae]h[ae]|😂|🤣/i.test(m.testo)], ['tag', m.citati.length > 0], ['buongiorno', /\bbuon ?giorno\b/.test(t)], ['caffe', /\bcaffe\b/.test(t)], ['arrivo', /\b(arrivo|sto arrivando)\b/.test(t)]]) if (si && await prendi(m, k)) fatti.push(k)
    if (fatti.includes('messaggio')) return void await manda(m.chat, `🥇 *PRIMO DEL ${l.a}!*\n${m.tag} ha scritto il primo messaggio dell’anno: +1.000 ${d}\n\nCi sono altri undici primati da prendere, ognuno una volta sola: *${P()}primati*`, [m.chi]); if (fatti.length) await m.reagisci('🥇')
  }
  bot.ogniMessaggio(m => { bot.primatiMsg(m).catch(e => bot.log('errore', 'primati: ' + e.message)) }, true); bot.su('vittoria', m => { if (!bot.primatiSpenti && aperti(oraIt()) && m.chat?.endsWith('@g.us')) return prendi(m, 'vittoria') })
  bot.cmd(['primati', 'primidellanno'], { ...S, desc: 'Chi ha fatto per primo ogni cosa nell’anno nuovo' }, m => { const l = oraIt(), x = R(m.chat), n = Object.keys(x.r).length; if (l.m === 12) return m.rispondi(`🥇 Si parte a mezzanotte del 31: il primo messaggio dell’anno vale *1.000* ${d}, e ci sono altri undici primati.`); return m.rispondi(`🥇 *I PRIMATI DEL ${l.a}*\n\n${Object.entries(PRIMATI).map(([k, [e, t]]) => `${e} ${t}: ${x.r[k] ? `*${bot.nome(x.r[k].i)}*` : '_libero_'}`).join('\n')}\n\n${n < Object.keys(PRIMATI).length && aperti(l) ? `Ne restano *${Object.keys(PRIMATI).length - n}*: valgono 200 ${d} l’uno, fino al 7 gennaio.` : 'Chiusi. Se ne riparla l’anno prossimo.'}`) })

  /* ---------- la calza: una al giorno fino al sei. Il carbone se lo merita chi ha avvertimenti, gli altri rischiano poco ---------- */
  bot.cmd(['calza', 'befana', 'epifania'], { ...S, desc: 'La calza della Befana: dolci o carbone, una al giorno dal primo al 6 gennaio' }, m => {
    const l = oraIt(); if (l.m !== 1 || l.g > 6) stop(l.m === 12 ? '🧦 La calza si appende il *primo gennaio*. La Befana sta ancora scegliendo.' : '🧦 La Befana tutte le feste si è portata via. Torna a gennaio.'); if (m.u.calza === l.giorno) stop(`🧦 La tua l’hai già aperta. ${l.g < 6 ? 'Domani ce n’è un’altra.' : 'Era l’ultima.'}`); m.u.calza = l.giorno; const ult = l.g === 6, warn = (m.mb.warn || []).filter(x => Date.now() - x.t < 30 * 864e5).length, male = Math.random() * 100 < (warn ? 60 : 18), n = (male ? tra(1, 5) * 10 : tra(8, 40) * 10) * (ult ? 3 : 1); m.u.soldi += n; m.u.xp += 15; salva(m.chi)
    return m.scrivi(`🧦 ${m.tag} infila la mano nella calza…\n\n${male ? '🖤' : '🍬'} C’è *${bot.freschi(m.chat, male ? 'carboni' : 'dolci', male ? CARBONI : DOLCI)}*.\nIn fondo: *${num(n)}* ${d}${ult ? ' _(è la Befana, vale il triplo)_' : ''}${male && warn ? '\n\nLa Befana ha letto i tuoi avvertimenti.' : ''}`)
  })
  bot.mattinaBefana = async () => { const l = oraIt(); if (l.m !== 1 || l.g !== 6 || l.h < 9 || l.h > 12) return; for (const id of bot.gruppi.keys()) { if (!bot.daSolo(id, 'animatore') || bot.bacheca(id) || bot.gruppi.get(id).announce) continue; const x = bot.db.doc('capodanno', id, { p: {}, f: {} }), f = x.f[l.a] ??= {}; if (f.befana) continue; f.befana = 1; bot.db.tocca('capodanno', id); await manda(id, `🧹 *È passata.*\nHa lasciato una calza per ognuno, e oggi vale il triplo: *${P()}calza*\n\nPoi le feste sono finite. Non guardate me.`) } }
  bot.ogniMinuto(() => bot.mattinaBefana())

  /* ---------- gli Oscar: premi veri, dai numeri del gruppo ---------- */
  const notte = x => (x.ore || []).slice(0, 5).reduce((a, b) => a + b, 0), mattino = x => (x.ore || []).slice(5, 9).reduce((a, b) => a + b, 0), amici = x => Object.keys(x.amici || {}).length, faccine = x => Object.values(x.emoji || {}).reduce((a, b) => a + b, 0)
  const PREMI = [['Miglior protagonista', 'messaggi', x => x.msg || 0, 20], ['Miglior voce', 'vocali', x => x.vocali || 0, 3], ['Migliori effetti speciali', 'sticker', x => x.sticker || 0, 3], ['Miglior film notturno', 'messaggi dopo mezzanotte', notte, 5], ['Premio alla sveglia', 'messaggi prima delle nove', mattino, 5], ['Miglior attore non protagonista', 'persone a cui ha risposto', amici, 3], ['Miglior espressione', 'faccine', faccine, 5]]
  bot.cmd(['oscar', 'premiazione', 'glioscar'], { ...S, pausa: 12, desc: 'La notte degli Oscar del gruppo: premi veri, contati sui messaggi' }, async m => {
    const G = gente(m.chat).filter(libero).map(i => [i, mb(m.chat, i)]).filter(x => x[1]), presi = new Set(), vinti = []; for (const [t, u, f, min] of PREMI) { const l = G.map(([i, x]) => [i, f(x)]).filter(x => x[1] >= min).sort((a, b) => b[1] - a[1]); if (!l.length) continue; /* un premio a testa, finché si può */ const w = l.slice(0, 6).find(x => !presi.has(x[0])) || l[0]; presi.add(w[0]); vinti.push({ t, u, i: w[0], n: w[1], altri: l.filter(x => x[0] !== w[0]).slice(0, 2).map(x => bot.nome(x[0])) }) }
    if (vinti.length < 3) stop('🏆 Il gruppo è ancora troppo giovane per gli Oscar. Scrivete un po’ e riprovate.')
    const testo = (n, busta) => `🏆 *LA NOTTE DEGLI OSCAR*\n\n${vinti.slice(0, n).map(v => `*${v.t}*\n🏅 ${tag(v.i)} · ${num(v.n)} ${v.u}`).join('\n\n')}${busta ? `${n ? '\n\n' : ''}*${busta.t}*\n${busta.altri.length ? `In gara c’erano anche ${busta.altri.join(' e ')}…\n` : ''}✉️ _La busta, prego._` : '\n\nI discorsi di ringraziamento durano massimo un vocale.'}`, tutti = [...new Set(vinti.map(v => v.i))]
    const k = (await bot.manda(m.chat, testo(0, vinti[0]), { auto: true }))?.key, passo = async n => { const t = testo(n, vinti[n]), men = n >= vinti.length ? tutti : []; if (k) { try { await bot.manda(m.chat, { text: t, edit: k, mentions: tutti.map(i => bot.jidMenzione(m.chat, i)) }, { auto: true }) } catch { return manda(m.chat, testo(vinti.length), tutti) } } else return manda(m.chat, testo(vinti.length), tutti); if (n < vinti.length) setTimeout(() => passo(n + 1).catch(e => bot.log('errore', 'oscar: ' + e.message)), bot.attesaScena ?? 3500).unref?.(); return men }
    setTimeout(() => passo(1).catch(e => bot.log('errore', 'oscar: ' + e.message)), bot.attesaScena ?? 3500).unref?.()
  })

  /* ---------- i titoli dell'anno ---------- */
  bot.cmd(['titoli', 'titolidellanno', 'giornalefuturo'], { ...S, pausa: 6, desc: 'I titoli di giornale che il vostro gruppo farà nell’anno nuovo' }, m => { const a = mese(oraIt()), G = mescola(gente(m.chat).filter(i => libero(i) && (mb(m.chat, i)?.msg || 0) > 0)); if (G.length < 2) stop('📰 Servono almeno due persone che scrivono.'); const M = mescola('gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ').map((x, i) => [x, i])).slice(0, 5).sort((x, y) => x[1] - y[1]), T = []; while (T.length < 5) { const t = bot.freschi(m.chat, 'titolianno', TITOLI); if (!T.includes(t)) T.push(t); else T.push(TITOLI.find(x => !T.includes(x))) } let k = 0; const men = [], prendiNome = () => { const i = G[k++ % G.length]; return bot.nome(i) }; return m.rispondi(`🗞️ *IL ${a} IN CINQUE TITOLI*\n\n${T.map((t, i) => { const A = prendiNome(), B = prendiNome(); return `*${M[i][0]}*\n«${t.replaceAll('{a}', A).replaceAll('{b}', B === A ? 'il bot' : B)}»` }).join('\n\n')}`, { menziona: men }) })

  /* ---------- trenta giorni: un'abitudine, una spunta al giorno, tutti insieme ---------- */
  const A = c => bot.db.doc('abitudini', c, { p: {} }), ieri = g => new Date(Date.parse(g + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10)
  bot.cmd(['abitudine', 'trentagiorni', 'sfida30'], { ...S, desc: 'Trenta giorni per un’abitudine nuova: una spunta al giorno, insieme al gruppo', uso: 'camminare mezz’ora (poi: abitudine ok)' }, async m => {
    const x = A(m.chat), g = oraIt().giorno, mia = x.p[m.chi], q = pulisci(m.resto).trim(), tocca = () => bot.db.tocca('abitudini', m.chat)
    if (/^(ok|fatto|fatta|si)$/.test(q)) { if (!mia) stop(`🌱 Prima scegline una: *${P()}abitudine camminare mezz’ora*`); if (mia.g === g) stop(`🌱 Oggi già segnato. Sei a *${mia.n}* su 30.`); mia.fila = mia.g === ieri(g) ? (mia.fila || 0) + 1 : 1; mia.g = g; mia.n++; const fine = mia.n >= 30, v = fine ? 5000 : 80 + Math.min(20, mia.fila) * 10; m.u.soldi += v; m.u.xp += 20; salva(m.chi); if (fine) delete x.p[m.chi]; tocca(); return m.scrivi(fine ? `🌳 *TRENTA GIORNI!*\n${m.tag} ce l’ha fatta: *${mia.t}*.\nNon è più un proposito, è un’abitudine. +${num(v)} ${d}` : `🌱 ${m.tag} · *${mia.t}*\n${barra(mia.n, 30, 15)} ${mia.n}/30${mia.fila > 1 ? ` · ${mia.fila} di fila` : ''}\n+${v} ${d}`) }
    if (/^(basta|lascio|smetto)$/.test(q)) { if (!mia) stop('🌱 Non ne hai una in corso.'); delete x.p[m.chi]; tocca(); return m.rispondi(`🍂 Tolta, dopo *${mia.n}* giorni. Si può sempre ricominciare.`) }
    if (q) { if (mia) stop(`🌱 Stai già facendo *${mia.t}* (${mia.n}/30).\nPer cambiare: *${P()}abitudine basta*`); const t = taglia(m.resto.replace(/[*_~`@\n]/g, ' ').replace(/\s+/g, ' ').trim(), 50); if (BRUTTE.test(q) || /https?:|\d{7,}/.test(t)) stop('🌱 Scegline un’altra.'); if (/\b(digiun\w*|non mangiare|dimagri\w*|perdere? peso|perdere \d+|\d+ ?(chili|kg)|calorie|vomit\w*)\b/.test(q)) stop('🌱 Questa no: col corpo non si fanno gare in un gruppo. Scegli una cosa che ti fa stare bene, tipo camminare con qualcuno o dormire un po’ di più.'); x.p[m.chi] = { t, n: 0, g: '', fila: 0 }; tocca(); return m.scrivi(`🌱 ${m.tag} comincia: *${t}*, per trenta giorni.\n\nOgni giorno che la fai scrivi *${P()}abitudine ok*\nSe salti un giorno non perdi niente, si va avanti.\nAlla fine: 5.000 ${d}`) }
    const l = Object.entries(x.p).filter(([i]) => bot.parte(m.chat, i)).sort((a, b) => b[1].n - a[1].n); return m.rispondi(`🌱 *TRENTA GIORNI*\n\n${l.length ? l.slice(0, 20).map(([i, y]) => `${y.g === g ? '✅' : '▫️'} *${bot.nome(i)}* · ${y.t}\n    ${barra(y.n, 30)} ${y.n}/30`).join('\n') : 'Non ha ancora cominciato nessuno.'}\n\nLa tua: *${P()}abitudine camminare mezz’ora*\nOgni giorno: *${P()}abitudine ok*`)
  })

  /* ---------- gli ultimi dieci secondi, in diretta: un messaggio solo che cambia. Solo nei gruppi del proprietario, al massimo tre ---------- */
  let armato = 0
  bot.contoRovescia = async (dormi = ms => new Promise(r => { const t = setTimeout(r, ms); t.unref?.() })) => {
    const l = [...bot.gruppi.keys()].filter(id => bot.suo?.(id) && !bot.bacheca(id) && !bot.gruppi.get(id).announce && bot.daSolo(id, 'animatore')).slice(0, 3); if (!l.length) return 0; const K = new Map(), N = ['🔟', '9️⃣', '8️⃣', '7️⃣', '6️⃣', '5️⃣', '4️⃣', '3️⃣', '2️⃣', '1️⃣']; await Promise.all(l.map(async id => { const r = await manda(id, `⏳ *Ci siamo.*\n\n${N[0]}`).catch(() => null); if (r?.key) K.set(id, r.key) }))
    for (const s of [7, 5, 3, 2, 1]) { const manc = aMezzanotte(); if (manc > s * 1000 && manc < 2e4) await dormi(manc - s * 1000); await Promise.all([...K].map(([id, k]) => bot.manda(id, { text: `⏳ *Ci siamo.*\n\n${N[10 - s]}`, edit: k }, { auto: true }).catch(() => { }))) } return l.length
  }
  bot.ogniMinuto(() => { const l = oraIt(), r = aMezzanotte(); if (l.m !== 12 || l.g !== 31 || r > 70000 || r < 11000 || armato === l.a) return; armato = l.a; setTimeout(() => bot.contoRovescia().catch(e => bot.log('errore', 'conto alla rovescia: ' + e.message)), r - 11000).unref?.(); setTimeout(() => bot.notteDiCapodanno().catch(e => bot.log('errore', 'capodanno: ' + e.message)), r + 800).unref?.() })
}
