// I messaggi che si caricano sotto gli occhi: una barra vera che va avanti mentre il bot lavora. Li usano la pulizia, la slot, le coppie e due scherzi.
import { readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stop } from '../core.js'
import { attendi, caso, durata, mescola, num, pulisci, scegli, tag, taglia, tra } from '../util.js'
export const barretta = (p, n = 10) => { const k = Math.max(0, Math.min(n, Math.round(p / 100 * n))); return '▰'.repeat(k) + '▱'.repeat(n - k) + ` ${Math.round(p)}%` }
export default bot => {
  const P = () => bot.cfg.prefisso, C = { cat: 'divertimento', gruppo: 1, pausa: 12 }, passo = () => bot.passoCarica ?? (bot.lib.reale ? 700 : 0)
  /* cambia un messaggio già mandato, nella chat dov'è finito (i comandi del proprietario rispondono in privato); falso se WhatsApp non lo permette */
  const cambia = async (m, key, t, men) => { try { await bot.manda(m.pv || m.chat, { text: t, edit: key }, { menziona: men }); return true } catch (e) { if (!e?.rete) bot.log('errore', 'caricamento: ' + e.message); return false } }
  /** una scenetta: un messaggio solo che passa da un testo all'altro. Se il bot ha tanto da fare salta subito alla fine */
  bot.muove = async (m, passi, men = []) => {
    if (bot.inCoda > 3) passi = passi.slice(-1); const r = await m.rispondi(passi[0], { menziona: men }); for (const [i, t] of passi.slice(1).entries()) { await attendi(passo()); const ultimo = i === passi.length - 2; if (r?.key && await cambia(m, r.key, t, men)) continue; return m.rispondi(passi.at(-1), { menziona: men }); void ultimo } return r
  }
  /** un lavoro vero a tappe: [{ t, prima: () => righe, fai: () => 'esito' | { r, sotto, basta } }]. Torna gli esiti */
  bot.carica = async (m, titolo, tappe, fine) => {
    const stato = tappe.map(x => ({ t: x.t, s: '⬜', r: '', sotto: [] })), scrivi = k => `${titolo}\n${barretta(k / tappe.length * 100)}\n\n${stato.map(x => `${x.s} ${x.t}${x.r ? `: *${x.r}*` : ''}${x.sotto.length ? '\n' + x.sotto.map(y => `      ${y}`).join('\n') : ''}`).join('\n')}`; let key = null, vivo = true
    const vedi = async k => { if (!vivo) return; const t = scrivi(k); if (!key) { key = (await m.rispondi(t))?.key || null; vivo = !!key; return } vivo = await cambia(m, key, t) }, esiti = []; const ultima = async t => { if (!t) return; if (!(key && vivo && await cambia(m, key, t))) return m.rispondi(t) }
    for (const [k, x] of tappe.entries()) { const s = stato[k]; s.s = '⏳'; s.sotto = await x.prima?.() || []; await vedi(k); await attendi(passo()); let y; try { y = await x.fai() } catch (e) { if (x.grave) { s.s = '❌'; await vedi(k); throw e } bot.log('errore', `${pulisci(x.t)}: ${e.message}`); s.s = '⚠️'; s.r = 'non riuscito'; esiti.push(null); continue } const o = y && typeof y === 'object' ? y : { r: y }; s.s = '✅'; s.r = String(o.r ?? ''); s.sotto = o.sotto || []; esiti.push(o); if (o.basta) { await ultima(o.basta); return esiti } }
    await vedi(tappe.length); await attendi(passo()); await ultima(await fine?.(esiti, scrivi(tappe.length))); return esiti
  }

  /* ---------- i resti dei video: cartelle nostre rimaste lì da più di un'ora ---------- */
  bot.resti = async togli => { const v = []; for (const f of await readdir(tmpdir()).catch(() => [])) if (/^oss-[\w-]+$/.test(f)) { const p = join(tmpdir(), f), s = await stat(p).catch(() => null); if (s && Date.now() - s.mtimeMs > 36e5) v.push(p) } if (togli) for (const p of v) await rm(p, { recursive: true, force: true }).catch(() => { }); return v.length }

  /* ---------- le coppie: una volta formate restano insieme finché uno dei due non scrive .divorzio ---------- */
  const D = c => { const x = bot.db.doc('coppie', c, { l: [] }); return x }
  const min = i => bot.db.leggi('utente', i)?.profilo?.eta < 18, noTag = i => !!bot.db.leggi('utente', i)?.noTag
  bot.coppie = {
    tutte: c => D(c).l.filter(x => x.p.every(i => bot.parte(c, i))), di: (c, i) => { const x = bot.coppie.tutte(c).find(x => x.p.includes(i)); return x && { con: x.p.find(j => j !== i), t: x.t } },
    libero: (c, i) => !bot.utente(i).sposo && !bot.coppie.di(c, i) && !noTag(i), forma: (c, a, b) => { const x = D(c); x.l = x.l.filter(y => !y.p.includes(a) && !y.p.includes(b)); x.l.push({ p: [a, b], t: Date.now() }); bot.db.tocca('coppie', c) },
    rompi: (c, i) => { const x = D(c), y = x.l.find(z => z.p.includes(i)); if (!y) return null; x.l = x.l.filter(z => z !== y); x.ex = [...(x.ex || []).filter(z => Date.now() - z.t < 864e5), { p: y.p, da: i, t: Date.now() }].slice(-60); bot.db.tocca('coppie', c); return y }
  }
  const insieme = (a, b) => `💞 *STANNO INSIEME*\n${tag(a)} e ${tag(b)}\n\nDurate finché uno dei due non scrive *${P()}divorzio*.\nChi c’è già: *${P()}coppie*`
  const cuori = (a, b) => [`💗 *${bot.nome(a)}*\n\n·\n·\n·\n\n*${bot.nome(b)}* 💗`, `💗 *${bot.nome(a)}*\n·\n*${bot.nome(b)}* 💗`, `*${bot.nome(a)}* 💗💗 *${bot.nome(b)}*`, insieme(a, b)]
  /* con due tag si sceglie chi sta insieme, con uno ci si mette in coppia, senza decide il caso. Chi ha lasciato qualcuno non ci viene rimesso per forza: per un giorno può tornarci solo lui */
  const scelta = (m, a, b) => {
    if (a === b) stop('💞 Servono due persone diverse.'); if ([a, b].some(i => bot.isIo(i))) stop('🤖 Io sono già impegnato con voi.'); if (![a, b].every(i => bot.parte(m.chat, i))) stop('💞 Devono essere tutti e due nel gruppo.')
    const ora = bot.coppie.di(m.chat, a); if (ora?.con === b) stop(`💞 *${bot.nome(a)}* e *${bot.nome(b)}* stanno già insieme da ${durata(Date.now() - ora.t)}.`)
    for (const i of [a, b]) { const con = bot.utente(i).sposo || bot.coppie.di(m.chat, i)?.con; if (con) stop(`💔 *${bot.nome(i)}* sta già con *${bot.nome(con)}*.\nPrima uno dei due deve scrivere *${P()}divorzio*.`); if (i !== m.chi && (bot.db.leggi('membro', m.chat + '|' + i)?.scudo || 0) > Date.now()) stop(`🛡️ *${bot.nome(i)}* ha lo scudo alzato: chiedetelo prima a lui/lei.`); if (i !== m.chi && noTag(i)) stop(`🔕 *${bot.nome(i)}* ha chiesto di non essere messo in mezzo.`) }
    if (min(a) !== min(b)) stop('💞 Questa coppia non si può fare.'); const ex = (D(m.chat).ex || []).find(x => x.p.includes(a) && x.p.includes(b) && Date.now() - x.t < 864e5); if (ex && ex.da !== m.chi) stop(`💔 Si sono appena lasciati. Per oggi può ripensarci solo *${bot.nome(ex.da)}*.`)
  }
  bot.cmd(['creacoppia', 'formacoppia', 'coppia'], { ...C, cat: 'relazioni', pausa: 10, desc: 'Scegli tu chi sta in coppia, con due tag. Senza tag decide il caso', uso: '@persona @persona' }, async m => {
    const due = [...new Set(m.citati)], uno = !due.length && m.cit && !m.cit.io ? m.persona(false) : null; if (due.length > 2) stop(`💞 Tagga due persone: *${P()}coppia @uno @due*`)
    if (due.length || uno) { const [a, b] = due.length === 2 ? due : [m.chi, due[0] || uno]; scelta(m, a, b); bot.coppie.forma(m.chat, a, b); const c = cuori(a, b); if (a !== m.chi && b !== m.chi) c[c.length - 1] = c.at(-1).replace('\n\nDurate', `\n_Li ha messi insieme ${m.nome}_\n\nDurate`); return bot.muove(m, c, [a, b]) }
    /* prima chi scrive di più; se sono già tutti presi si guarda tutto il gruppo */
    const due1 = l => { for (const a of l) { const b = l.find(i => i !== a && min(i) === min(a)); if (b) return [a, b] } return null }, tutti = bot.membri(m.chat).filter(i => !bot.isIo(i)), liberi = tutti.filter(i => bot.coppie.libero(m.chat, i)), parla = i => (bot.db.leggi('membro', m.chat + '|' + i)?.msg || 0) > 0
    const [a, b] = due1(mescola(bot.attivi(m)).filter(i => liberi.includes(i))) || due1([...mescola(bot.attivi(m).filter(i => liberi.includes(i))), ...mescola(liberi.filter(parla))]) || due1(mescola(liberi)) || []
    if (!b) { const presi = tutti.filter(i => bot.utente(i).sposo || bot.coppie.di(m.chat, i)).length; stop(`💞 Non posso: ${liberi.length ? `di libero c’è solo *${bot.nome(liberi[0])}*` : 'non è rimasto nessuno di libero'}.\n${presi ? `*${presi}* persone stanno già in coppia, e una coppia dura finché uno dei due non scrive *${P()}divorzio*.\n` : ''}\nChi sta insieme: *${P()}coppie*${m.vip ? `\nPer ricominciare da capo: *${P()}azzeracoppie*` : `\nUn admin può azzerarle: *${P()}azzeracoppie*`}`) } bot.coppie.forma(m.chat, a, b); return bot.muove(m, cuori(a, b), [a, b])
  })
  bot.cmd(['azzeracoppie', 'resetcoppie', 'tuttisingle'], { cat: 'admin', gruppo: 1, admin: 1, desc: 'Tutti di nuovo single: cancella le coppie del gruppo. Gli sposi restano' }, async m => { const x = D(m.chat), n = bot.coppie.tutte(m.chat).length; if (!n) stop(`💞 Non c’è nessuna coppia da azzerare. Gli sposi devono scrivere *${P()}divorzio*.`); x.l = []; x.ex = []; bot.db.tocca('coppie', m.chat); return m.scrivi(`💔 *TUTTI DI NUOVO SINGLE*\n${n === 1 ? 'Una coppia cancellata' : `*${n}* coppie cancellate`}. Gli sposi restano sposati.\n\nSi ricomincia: *${P()}coppia*, oppure scegli tu con *${P()}coppia @uno @due*`) })
  bot.cmd(['trovafidanzato', 'trovafid', 'trovafidanzata'], { ...C, pausa: 20, desc: 'Il bot ti trova l’anima gemella nel gruppo. Dura fino al divorzio' }, async m => {
    if (m.u.sposo) stop(`💍 Sei già sposato/a con *${bot.nome(m.u.sposo)}*.\nPer finirla: *${P()}divorzio*`); const x = bot.coppie.di(m.chat, m.chi); if (x) stop(`💞 Stai già con *${bot.nome(x.con)}* da ${durata(Date.now() - x.t)}.\nPer finirla: *${P()}divorzio*`)
    const va = i => i !== m.chi && !bot.isIo(i) && bot.coppie.libero(m.chat, i) && min(i) === min(m.chi), vicini = mescola(bot.attivi(m)).filter(va), l = vicini.length ? vicini : mescola(bot.membri(m.chat)).filter(va); if (!l.length) stop(`💘 In questo momento sono tutti impegnati.\nChi sta insieme: *${P()}coppie*`); const i = l[0], n = q => `📡 *CERCO L’ANIMA GEMELLA*\n${barretta(q)}\n\nPasso in rassegna ${num(l.length)} ${l.length === 1 ? 'persona' : 'persone'}…`; bot.coppie.forma(m.chat, m.chi, i)
    return bot.muove(m, [n(15), `${n(50)}\n👀 *${bot.nome(l[1] || i)}*? Quasi.`, `${n(90)}\n💓 Il segnale è forte…`, `💘 *TROVATA*\n${m.tag} e ${tag(i)}\n\n${insieme(m.chi, i).split('\n\n')[1]}`], [m.chi, i])
  })

  /* ---------- due scherzi col caricamento ---------- */
  const ROTTO = ['Errore 404: {x} non è mai esistito qui dentro.', 'Caricamento fermo al 99%. Riprova lunedì.', 'Spazio insufficiente: serve un cervello più grande.', '{x} richiede un aggiornamento che non arriverà.', 'Connessione persa. Anche la speranza.', 'Caricato per sbaglio nel profilo di un altro.', 'Completato! Dura circa quattro minuti.']
  bot.cmd(['caricamento', 'carica'], { ...C, desc: 'Prova a caricare quello che vuoi: voglia di studiare, pazienza, soldi…', uso: 'voglia di lavorare' }, m => {
    const x = bot.testoScherzo(m, 40); if (!x) stop(`Scrivi cosa caricare: *${P()}caricamento voglia di lavorare*`); const t = `⚙️ *Carico: ${x}*`, a = tra(8, 25), b = tra(38, 60), c = tra(75, 92); return bot.muove(m, [`${t}\n${barretta(a)}`, `${t}\n${barretta(b)}\n\nControllo se ce n’è…`, `${t}\n${barretta(c)}\n\nQuasi…`, `${t}\n${barretta(99)}\n\n…`, `${t}\n\n❌ ${scegli(ROTTO).replace('{x}', x)}`])
  })
  const ROBA = [['Scuse per non uscire', 900, 4000], ['Vocali da tre minuti', 40, 300], ['Chat lette e mai risposte', 200, 2000], ['Foto allo specchio', 150, 900], ['«Arrivo tra cinque minuti»', 60, 700], ['Diete iniziate di lunedì', 12, 80], ['Screenshot inutili', 500, 5000], ['Sveglie rimandate', 300, 3000], ['Serie mai finite', 9, 60], ['Buoni propositi', 20, 200], ['Password dimenticate', 15, 90], ['Messaggi scritti e cancellati', 100, 1500]]
  bot.cmd(['formatta', 'formattalo'], { ...C, desc: 'Formatta una persona e guarda cosa butta via', uso: '@persona' }, m => {
    const { i, rimbalzo } = bot.bersaglioScherzo(m), v = mescola(ROBA).slice(0, 4).map(([t, a, b]) => [t, tra(a, b)]), t = `${rimbalzo}🧹 *FORMATTO ${taglia(bot.nome(i), 18).toUpperCase()}*`, f = k => `${t}\n${barretta(k * 24)}\n\n${v.map(([x, n], q) => q < k ? `✅ ~${x}~: *${num(n)}* via` : q === k ? `⏳ ${x}: ${num(n)}` : `⬜ ${x}`).join('\n')}`
    return bot.muove(m, [f(0), f(1), f(2), f(3), `${f(4).replace(barretta(96), barretta(100))}\n\n✨ ${tag(i)} è come nuovo/a.\nSpazio liberato: *${num(v.reduce((a, x) => a + x[1], 0) % 900 + 60)} GB*\n${scegli(['Resta un file che non si cancella: la fame.', 'Tornerà tutto come prima entro domani.', 'Attenzione: sotto c’era il sistema del 2009.', 'Nessun virus trovato. Che delusione.'])}`], [i])
  }); void caso
}
