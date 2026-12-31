// Il collaudo vero: dal telefono prova OGNI comando in sei modi, gioca OGNI gioco fino in fondo e controlla che quello che dice il bot sia quello che succede.
// Lavora su una copia finta del gruppo, da parte: nel gruppo vero non si vede niente.
import { spawn } from 'node:child_process'
import { setPriority } from 'node:os'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { stop } from '../core.js'
import { taglia, durata, num, barra } from '../util.js'
const RADICE = fileURLToPath(new URL('../..', import.meta.url)), FANNO_COSI = /^(autoadmin|cancellabot|chiaveia|dritte|falo|nomina|segnala|trucchi|vinco) · il messaggio viene CANCELLATO/, fuga = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
let inCorso = null
/** fa girare una prova da parte, con calma, e restituisce quello che scrive */
const gira = (file, arg = [], env = {}, tempo = 45e5, avanti) => new Promise(ok => { let o = '', p; try { p = spawn(process.execPath, ['--no-warnings', join(RADICE, 'prove', file), ...arg], { cwd: RADICE, env: { ...process.env, COLLAUDO: '1', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { return ok({ o: '', e: e.message }) } inCorso = p; try { setPriority(p.pid, 15) } catch { /* va lo stesso */ } const f = b => { b = String(b).replace(/AVANTI (\d+)\/(\d+)\n/g, (_, a, z) => { avanti?.(+a, +z); return '' }); o = (o + b).slice(-4e5) }; p.stdout.on('data', f); p.stderr.on('data', f); const t = setTimeout(() => p.kill('SIGKILL'), tempo); p.on('error', e => { clearTimeout(t); ok({ o, e: e.message }) }); p.on('close', c => { clearTimeout(t); if (inCorso === p) inCorso = null; ok({ o, c }) }) })
export const leggi = {
  comandi: o => ({ male: o.split('\n').filter(r => / {3}\[/.test(r) && !FANNO_COSI.test(r)).map(r => { const [n, ...x] = r.split(' · '); return { n, che: taglia(x.join(' · ').replace(/ {3}\[.*$/, ''), 130) } }), tot: /: (\d+) comandi, (\d+) prove/.exec(o)?.slice(1).map(Number) || null }),
  giochi: o => ({ male: o.split('\n').filter(r => /^(ROTTO|APPESO|MUTO) · /.test(r)).map(r => { const [s, n, ...x] = r.split(' · '); return { n, che: { ROTTO: 'si rompe a metà', APPESO: 'non finisce mai', MUTO: 'non dice niente' }[s] + (s === 'ROTTO' ? ': ' + taglia(x.join(' ').replace(/^.*?s ·? ?/, ''), 90) : '') } }), tot: /: (\d+) giochi a posto su (\d+)/.exec(o)?.slice(1).map(Number) || null }),
  prove: o => { const r = o.split('\n'); return { male: r.map((x, i) => /^❌ (?!musica)(.+?)\s*$/.test(x) ? { n: x.slice(2).trim(), che: taglia((r.slice(i + 1).find(y => y.trim()) || '').trim(), 110) } : null).filter(Boolean), musica: r.filter(x => /^❌ musica/.test(x)).length, tot: /(\d+) prove/.exec(r.filter(x => /prove a posto|prove superate/.test(x)).at(-1) || '')?.slice(1).map(Number) || null } },
}
/* quanto è serio: 🔴 non va, 🟠 va ma male, 🟡 dettaglio */
export const peso = x => /PERMESSI|CONTI|ERRORE|MUTO|non finisce|si rompe|non dice niente|non si apre|riavvio|cancella ritorna/.test(x.che) || x.dove === 'prove' ? 0 : /TESTO ROTTO|lento|secondi|nel registro|scrive nel gruppo|visto da tutti|lo vedono tutti/.test(x.che) ? 1 : 2
/* le stesse cose dette in parole semplici */
export const spiega = che => { const [t, ...x] = che.split(': '), r = x.join(': '); if (/^PERMESSI/.test(che)) return `chi non dovrebbe ci riesce (${r})`; if (/^CONTI/.test(che)) return `i conti delle gemme non tornano (${r})`; if (/^ERRORE/.test(che)) return `si rompe: ${taglia(r.split(' ←')[0].replace(/^\w+Error: /, ''), 90)}`; if (/^MUTO/.test(che)) return 'non risponde niente'; if (/^TESTO ROTTO/.test(che)) return `scritta sbagliata: «${taglia(r.trim(), 50)}»`; if (/^non finisce/.test(che)) return 'resta bloccato'; if (/^nel registro/.test(che)) return `errore nascosto: ${taglia(r, 80)}`; if (/^nome come numero/.test(che)) return 'mostra un numero al posto del nome'; if (/^solo reazione/.test(che)) return 'mette solo la faccina, senza scrivere'; return che }
export default bot => {
  const P = () => bot.cfg.prefisso; let corre = 0, ferma = false
  const solo = l => `^(${l.map(x => fuga(x.n)).join('|')})$`, fondo = t => l => ['fondo.js', [t, ...(t === 'ordine' ? [] : [solo(l)])], {}]
  /* chiave, titolo, file, cosa, come si leggono i risultati, come si riprovano quelli rossi, come si dice quanti sono */
  const TAPPE = [
    ['comandi', 'Tutti i comandi', 'comandi.js', ['bene'], 'comandi', l => ['comandi.js', ['bene', solo(l)], {}], (a, b) => `${num(a)} comandi, provati in ${num(b)} modi`],
    ['permessi', 'Chi può fare cosa', 'fondo.js', ['permessi'], 'comandi', fondo('permessi'), (a, b) => `Permessi: ${num(a)} comandi riservati, ${num(b)} tentativi di chi non può`],
    ['strani', 'Scritture assurde e furbate', 'fondo.js', ['strani'], 'comandi', fondo('strani'), (a, b) => `Scritture assurde: ${num(b)} prove con numeri negativi, enormi, faccine`],
    ['privato', 'Comandi in privato', 'fondo.js', ['privato'], 'comandi', fondo('privato'), (a, b) => `In privato: ${num(b)} prove`],
    ['ordine', 'Menu, salvataggi, tanta gente insieme', 'fondo.js', ['ordine'], 'comandi', fondo('ordine'), (a, b) => `Menu, nomi, salvataggi e 300 messaggi insieme: ${num(b)} controlli`],
    ['senzafoto', 'Quando le foto non partono', 'comandi.js', ['rotto'], 'comandi', l => ['comandi.js', ['rotto', solo(l)], {}], (a, b) => `Senza foto: ${num(b)} prove`],
    ['giochi', 'Tutti i giochi', 'collaudo.js', ['bene'], 'giochi', l => ['collaudo.js', ['bene', solo(l)], {}], (a, b) => `${num(b)} giochi, giocati fino in fondo`],
    ['regole', 'Regole, carte, conti, conferme', 'prova.js', [], 'prove', l => ['prova.js', [], { SOLO: `identit|^(?:${l.map(x => fuga(x.n)).join('|')})` }], a => `${num(a)} controlli su regole, carte, conti e conferme`],
  ].map(([k, t, file, arg, tipo, bis, dici]) => ({ k, t, file, arg, tipo, bis, dici }))
  bot.giraProva = gira; bot.tappeCollaudo = () => TAPPE.map(x => x.k)
  /** quello che si può controllare subito, dentro il bot vero: disegni, archivio, invii, memoria, errori di oggi */
  bot.controlliInterni = async () => {
    const r = [], prova = async (n, c, f) => { let e = ''; try { e = await f() || '' } catch (x) { e = taglia(x.message, 60) } r.push([n, c, e, 0]) }, sh = async () => (await import('sharp')).default
    await prova('Carattere del menu', 'menu', async () => { const s = await sh(), { anton } = await import('../risorse.js'), larga = async o => (await s({ text: { text: 'MMMMMMMM', dpi: 200, ...o } }).metadata()).width, a = await larga({ font: 'Anton 40', fontfile: anton() }), b = await larga({ font: 'Questo Non Esiste 40' }); return a === b ? 'non lo carica: le scritte escono diverse' : '' })
    await prova('Faccine da mischiare', 'mischia', async () => { const { FACCINE } = await import('../risorse.js'); return Object.keys(FACCINE).length > 100 ? '' : 'mancano' })
    await prova('Archivio', 'profilo', async () => { const k = 'prova' + Date.now(); bot.db.doc('prova', k, { x: 7 }); bot.db.salva(); const x = bot.db.leggi('prova', k)?.x; bot.db.elimina('prova', k); return x === 7 ? '' : 'non salva' })
    await prova('Invio di foto e video', 'menu', async () => { const S = bot.saluteMedia; return S && S.ko > 3 && S.ko > S.ok ? `${S.ko} non partite su ${S.ok + S.ko}` : '' })
    await prova('Memoria', 'diagnosi', async () => { const mb = Math.round(process.memoryUsage().rss / 1048576); return mb > 1100 ? `usa ${mb} MB: conviene riavviare` : '' })
    await prova('Spazio sul telefono', 'backup', async () => { const { statfs } = await import('node:fs/promises'), x = await statfs(RADICE), mb = x.bavail * x.bsize / 1048576; return mb < 300 ? `restano solo ${Math.round(mb)} MB: libera un po’ di memoria` : '' })
    await prova('Velocità', 'ping', async () => { let peggio = 0; for (let k = 0; k < 8; k++) { const t = performance.now(); await new Promise(r => setTimeout(r, 25)); peggio = Math.max(peggio, performance.now() - t - 25) } return peggio > 1500 ? `il telefono è rallentato: si ferma per ${(peggio / 1000).toFixed(1)} secondi` : '' })
    await prova('Orologio', 'calendario', async () => { if (!bot.lib.reale) return ''; const r = await fetch('https://api.github.com/zen', { method: 'HEAD', signal: AbortSignal.timeout(8000) }).catch(() => null), d = Date.parse(r?.headers.get('date') || ''); return d && Math.abs(d - Date.now()) > 12e4 ? `il telefono è avanti o indietro di ${Math.round(Math.abs(d - Date.now()) / 6e4)} minuti: metti l’ora automatica` : '' })
    await prova('Il tuo numero', 'controllanumero', async () => bot.cfg.proprietari.length ? bot.cfg.fondatori.length && !bot.cfg.proprietari.some(x => bot.cfg.fondatori.includes(x)) ? 'proprietario e fondatore non coincidono' : '' : 'non so chi è il proprietario')
    await prova('Protezioni', 'controllanumero', async () => { if (!bot.lib.reale) return ''; const l = [...bot.gruppi.values()].filter(g => bot.suo?.(g.id) && !bot.ioAdmin(g.id)); return l.length ? `nei tuoi gruppi non sono admin qui: ${l.slice(0, 4).map(g => taglia(g.subject || 'gruppo', 24)).join(', ')}` : '' })
    await prova('Messaggi in coda', 'diagnosi', async () => { let n = 0; for (const q of bot.code?.values?.() || []) n += q.l?.length || 0; return n > 40 ? `ce ne sono ${n} in attesa: il telefono è lento o la rete va piano` : '' })
    await prova('Errori delle ultime 24 ore', 'dimmitutto', async () => { const g = [...bot.db.tutti('guasti')].map(x => x[1]).filter(v => (v.ultimo || v.t || 0) > Date.now() - 864e5 && !['minore', 'rete'].includes(v.tipo)); return g.length ? `${g.length}: ${[...new Set(g.map(x => x.dove))].slice(0, 5).join(', ')}` : '' })
    return r
  }
  const chiave = x => `${x.dove}|${x.n}|${x.che.split(':')[0]}`, SEGNO = ['🔴', '🟠', '🟡'], nomeDi = z => z.dove === 'prove' || / |^(archivio|folla)$/.test(z.n) ? z.n : P() + z.n
  /* un comando solo può comparire in più prove: si raccoglie, così si legge */
  const elenco = l => { const M = new Map(); for (const z of l) { const k = nomeDi(z), x = M.get(k) || { p: 3, c: [] }; M.set(k, x); x.p = Math.min(x.p, peso(z)); const t = spiega(z.che); if (!x.c.includes(t)) x.c.push(t) } return [...M].sort((a, b) => a[1].p - b[1].p) }
  const righeDi = (l, max = 25) => { const e = elenco(l); return e.slice(0, max).map(([n, x]) => `${SEGNO[x.p]} *${n}*: ${x.c.slice(0, 2).join('; ')}`).join('\n') + (e.length > max ? `\n…e altri ${e.length - max}` : '') }
  /** m, e se serve quali tappe e su quali comandi */
  bot.collaudoTutto = async (m, { tappe, su } = {}) => {
    if (corre) stop(`🧪 Lo sto già facendo, da *${durata(Date.now() - corre)}*. Ti scrivo appena finisco.\nPer fermarlo: *${P()}collauda stop*`); if (!existsSync(join(RADICE, 'prove', 'comandi.js'))) stop('🧪 Mi mancano i file delle prove. Aggiornami e riprova.'); corre = Date.now(); ferma = false; const S = bot.db.doc('sistema', 'collaudocorso', {}), T = TAPPE.filter(x => !tappe || tappe.includes(x.k)), parziale = !!(tappe || su)
    const righe = T.map(x => `⚪ ${x.t}`), male = []; let musica = 0, detto = 0, fatte = 0, controlli = 0
    const testo = () => `🧪 *COLLAUDO ${su ? 'DI QUELLI ROSSI' : parziale ? 'PARZIALE' : 'COMPLETO'}*\n${barra(fatte, T.length)} parte ${Math.min(fatte + 1, T.length)} di ${T.length}\nProvo tutto su un gruppo finto. Intanto usami pure.\n\n${righe.join('\n')}\n\nPer fermarlo: *${P()}collauda stop*`; const k = await m.rispondi(testo()), agg = async () => { Object.assign(S, { t: corre, vivo: Date.now(), chat: m.pv || m.chat, righe: [...righe], male: male.slice(0, 40) }); bot.db.tocca('sistema', 'collaudocorso'); if (k?.key) await bot.manda(k.key.remoteJid || m.pv || m.chat, { text: testo(), edit: k.key }, { bacheca: true }).catch(() => { }) }
    try {
      for (const [i, z] of T.entries()) {
        if (ferma) { righe[i] = `⚫ ${z.t}: non fatta`; continue }
        const suoi = su?.filter(x => x.dove === z.k || z.k === 'regole' && x.dove === 'prove'); if (su && !suoi.length) { righe[i] = `⚪ ${z.t}: niente da rifare`; fatte++; continue }
        const [file, arg, env] = suoi ? z.bis(suoi) : [z.file, z.arg, {}], t0 = Date.now(); righe[i] = `🔵 ${z.t}: ci sto lavorando…`; await agg()
        let r = await bot.giraProva(file, arg, env, undefined, (a, q) => { if (Date.now() - detto < 6e4) return; detto = Date.now(); const resta = a ? (Date.now() - t0) / a * (q - a) : 0; righe[i] = `🔵 ${z.t}: *${a}* su ${q}${resta > 6e4 ? `, ancora ${durata(resta)}` : ''}`; agg() }), x = leggi[z.tipo](r.o); musica += x.musica || 0
        if (ferma) { righe[i] = `⚫ ${z.t}: fermata a metà`; await agg(); continue } if (!x.tot) { righe[i] = `🟠 ${z.t}: la prova non è arrivata in fondo`; male.push({ dove: z.k, n: z.t, che: taglia((r.e || r.o.trim().split('\n').at(-1) || 'si è fermata').replace(/\s+/g, ' '), 140) }); fatte++; await agg(); continue }
        /* quelli rossi si riprovano da soli: se la seconda volta vanno, era solo il telefono lento */
        if (x.male.length && x.male.length < 40) { righe[i] = `🔵 ${z.t}: riprovo i *${x.male.length}* che non andavano…`; await agg(); const [f, a, e] = z.bis(x.male); r = await bot.giraProva(f, a, e); const y = leggi[z.tipo](r.o); if (y.tot) x.male = y.male }
        const [a, b] = x.tot, nomi = [...new Set(x.male.map(q => q.n))]; controlli += b || a; const v = x.male.map(q => ({ ...q, dove: z.tipo === 'prove' ? 'prove' : z.k })); male.push(...v); fatte++; righe[i] = `${v.length ? SEGNO[Math.min(...v.map(peso))] : '🟢'} ${z.dici(a, b)}${nomi.length ? `: *${nomi.length}* da sistemare (${nomi.slice(0, 6).join(', ')}${nomi.length > 6 ? '…' : ''})` : ''}`; await agg()
      }
      const vecchio = bot.db.leggi('sistema', 'collaudo'), prima = new Set((vecchio?.male || []).map(chiave)), ora = new Set(male.map(chiave)), nuovi = vecchio && !parziale ? male.filter(x => !prima.has(chiave(x))) : [], risolti = vecchio && !ferma ? (vecchio.male || []).filter(x => !ora.has(chiave(x)) && T.some(z => z.k === x.dove || z.k === 'regole' && x.dove === 'prove') && (!su || su.includes(x))) : []
      /* di un giro parziale si aggiorna solo quello che è stato riprovato */
      const tutti = parziale || ferma ? [...(vecchio?.male || []).filter(x => !risolti.includes(x) && !ora.has(chiave(x))), ...male] : male, D = bot.db.doc('sistema', 'collaudo', {}); Object.assign(D, { t: Date.now(), ms: Date.now() - corre, v: bot.aggiornatore?.qui?.().versione || '', male: tutti.slice(0, 80), righe: [...righe] }); bot.db.tocca('sistema', 'collaudo')
      let mandato = false; const gravi = male.filter(x => peso(x) < 2); if (gravi.length && bot.segnala?.attiva && bot.lib.reale) { const e = Error(`collaudo, ${gravi.length} cose: ` + gravi.slice(0, 30).map(x => `${x.n} (${x.che.slice(0, 110)})`).join(' | ')); e.stack = gravi.slice(0, 30).map(x => `${x.dove} · ${x.n} · ${x.che}`).join('\n'); mandato = await Promise.resolve(bot.segnala.manda('collaudo', e)).catch(() => false) }
      const n = elenco(male).length, c = [0, 1, 2].map(p => elenco(male).filter(x => x[1].p === p).length)
      await m.rispondi(`🧪 *${ferma ? 'FERMATO' : 'HO FINITO'}* in ${durata(Date.now() - corre)}\n${num(controlli)} prove fatte\n\n${righe.join('\n')}\n\n${n ? `*Da sistemare: ${n}*${c[0] ? ` · 🔴 ${c[0]} non vanno` : ''}${c[1] ? ` · 🟠 ${c[1]} vanno male` : ''}${c[2] ? ` · 🟡 ${c[2]} dettagli` : ''}\n\n${righeDi(male)}\n\n${mandato ? '📮 L’elenco l’ho già mandato a chi mi cura.' : 'Copia questo messaggio e mandalo a chi ti aiuta col bot.'}\nDopo l’aggiornamento riprova solo questi: *${P()}collauda rossi*` : ferma ? 'Fin qui niente di rotto.' : musica ? '✅ Tutto il resto funziona.' : '✅ Ho provato tutto e funziona tutto.'}${nuovi.length && prima.size ? `\n\n🆕 Rispetto all’ultima volta: *${elenco(nuovi).length}* nuovi` : ''}${risolti.length ? `\n\n🎉 *Sistemati:* ${elenco(risolti).slice(0, 12).map(x => x[0]).join(', ')}` : ''}${musica ? `\n\n🎵 *${P()}play* no: *${musica}* ${musica === 1 ? 'controllo sulla musica non è passato' : 'controlli sulla musica non sono passati'}. È la parte cambiata a mano, quindi non la tocco: provala tu.` : ''}`)
    } finally { corre = 0; ferma = false; bot.db.elimina('sistema', 'collaudocorso') }
  }
  /** le parole dopo .collauda. Vero se ha risposto lui */
  bot.collaudoScelta = async (m, a) => {
    if (/^(stop|ferma|basta|annulla)$/.test(a)) { if (!corre) stop('🧪 Non lo sto facendo.'); ferma = true; inCorso?.kill('SIGKILL'); await m.rispondi('🧪 Mi fermo e ti dico cosa ho trovato fin qui.'); return true }
    if (/^(esito|ultimo|risultato|risultati)$/.test(a)) { const x = bot.db.leggi('sistema', 'collaudo'); if (!x?.t) stop(`🧪 Non l’ho ancora fatto: *${P()}collauda*`); await m.rispondi(`🧪 *ULTIMO COLLAUDO*\n${durata(Date.now() - x.t)} fa${x.v ? `, versione ${x.v}` : ''}\n\n${(x.righe || []).join('\n')}\n\n${x.male?.length ? righeDi(x.male, 40) : '✅ Tutto a posto.'}`); return true }
    if (/^(aiuto|come|opzioni|menu)$/.test(a)) { await m.rispondi(`🧪 *COLLAUDO*\n\n▸ *${P()}collauda* tutto\n▸ *${P()}collauda veloce* solo servizi e telefono, un minuto\n▸ *${P()}collauda rossi* rifà solo quello che non andava\n▸ *${P()}collauda banca* un comando solo\n▸ *${P()}collauda esito* l’ultimo risultato\n▸ *${P()}collauda stop* lo ferma\n\nUna parte sola:\n${TAPPE.map(x => `▸ *${P()}collauda ${x.k}* ${x.t.toLowerCase()}`).join('\n')}`); return true }
    if (/^ross[io]$/.test(a)) { const l = bot.db.leggi('sistema', 'collaudo')?.male?.filter(x => TAPPE.some(z => z.k === x.dove) && !TAPPE.some(z => z.t === x.n) || x.dove === 'prove') || []; if (!l.length) stop('🧪 Non c’è niente di rosso da riprovare.'); await bot.collaudoTutto(m, { su: l }); return true }
    if (TAPPE.some(x => x.k === a)) { await bot.collaudoTutto(m, { tappe: [a] }); return true }
    const c = a && !/^veloc/.test(a) && bot.alias.get(a.replace(/^\W+/, '')); if (c) { await bot.collaudoTutto(m, { su: ['comandi', 'strani', 'privato', ...(c.admin || c.owner ? ['permessi'] : []), ...(['giochi', 'serate'].includes(c.cat) ? ['giochi'] : [])].map(dove => ({ n: c.nome, dove, che: '' })) }); return true }
    if (a && !/^veloc/.test(a)) stop(`🧪 «${taglia(a, 20)}» non so cos’è. Guarda: *${P()}collauda aiuto*`); return false
  }
  /* se il bot si riavvia o si aggiorna a metà, il collaudo muore con lui: si dice, con quello che aveva già trovato, invece di lasciare «ci sto lavorando» per sempre */
  bot.collaudoInterrotto = async () => {
    const s = bot.db.leggi('sistema', 'collaudocorso'); if (!s?.t || corre || !bot.sock?.user) return; bot.db.elimina('sistema', 'collaudocorso')
    await bot.avvisaOwner(`🧪 *Il collaudo si è interrotto*: mi sono riavviato mentre lo facevo.\n\n${s.righe.map(r => r.startsWith('🔵') ? r.replace('🔵', '⚫').replace(': ci sto lavorando…', '') + ' _(fermato qui)_' : r).join('\n')}${s.male?.length ? `\n\n*Trovati fin lì:*\n${s.male.slice(0, 25).map(z => `▸ *${z.n}*: ${z.che}`).join('\n')}` : ''}\n\nPer rifarlo: *${P()}collauda*. Finché lavora non aggiornarmi.`)
  }
  bot.ogniMinuto(() => bot.collaudoInterrotto())
}
