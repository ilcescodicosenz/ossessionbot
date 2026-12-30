// Il collaudo vero: dal telefono prova OGNI comando in sei modi, gioca OGNI gioco fino in fondo e controlla che quello che dice il bot sia quello che succede.
// Lavora su una copia finta del gruppo, da parte: nel gruppo vero non si vede niente.
import { spawn } from 'node:child_process'
import { setPriority } from 'node:os'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { stop } from '../core.js'
import { taglia, durata, num } from '../util.js'
const RADICE = fileURLToPath(new URL('../..', import.meta.url)), FANNO_COSI = /^(autoadmin|cancellabot|chiaveia|dritte|nomina|segnala|trucchi|vinco) · il messaggio viene CANCELLATO/, fuga = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** fa girare una prova da parte, con calma, e restituisce quello che scrive */
const gira = (file, arg = [], env = {}, tempo = 45e5, avanti) => new Promise(ok => { let o = '', p; try { p = spawn(process.execPath, ['--no-warnings', join(RADICE, 'prove', file), ...arg], { cwd: RADICE, env: { ...process.env, COLLAUDO: '1', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { return ok({ o: '', e: e.message }) } try { setPriority(p.pid, 15) } catch { /* va lo stesso */ } const f = b => { b = String(b).replace(/AVANTI (\d+)\/(\d+)\n/g, (_, a, z) => { avanti?.(+a, +z); return '' }); o = (o + b).slice(-4e5) }; p.stdout.on('data', f); p.stderr.on('data', f); const t = setTimeout(() => p.kill('SIGKILL'), tempo); p.on('error', e => { clearTimeout(t); ok({ o, e: e.message }) }); p.on('close', c => { clearTimeout(t); ok({ o, c }) }) })
export const leggi = {
  comandi: o => ({ male: o.split('\n').filter(r => / {3}\[/.test(r) && !FANNO_COSI.test(r)).map(r => { const [n, ...x] = r.split(' · '); return { n, che: taglia(x.join(' · ').replace(/ {3}\[.*$/, ''), 130) } }), tot: /: (\d+) comandi, (\d+) prove/.exec(o)?.slice(1).map(Number) || null }),
  giochi: o => ({ male: o.split('\n').filter(r => /^(ROTTO|APPESO|MUTO) · /.test(r)).map(r => { const [s, n, ...x] = r.split(' · '); return { n, che: { ROTTO: 'si rompe a metà', APPESO: 'non finisce mai', MUTO: 'non dice niente' }[s] + (s === 'ROTTO' ? ': ' + taglia(x.join(' ').replace(/^.*?s ·? ?/, ''), 90) : '') } }), tot: /: (\d+) giochi a posto su (\d+)/.exec(o)?.slice(1).map(Number) || null }),
  prove: o => { const r = o.split('\n'); return { male: r.map((x, i) => /^❌ (?!musica)(.+?)\s*$/.test(x) ? { n: x.slice(2).trim(), che: taglia((r.slice(i + 1).find(y => y.trim()) || '').trim(), 110) } : null).filter(Boolean), musica: r.filter(x => /^❌ musica/.test(x)).length, tot: /(\d+) prove/.exec(r.filter(x => /prove a posto|prove superate/.test(x)).at(-1) || '')?.slice(1).map(Number) || null } },
}
export default bot => {
  const P = () => bot.cfg.prefisso; let corre = 0
  const TAPPE = [['Tutti i comandi', 'comandi.js', ['bene'], 'comandi', l => ['comandi.js', ['bene', `^(${l.map(x => fuga(x.n)).join('|')})$`], {}]], ['Tutti i giochi', 'collaudo.js', ['bene'], 'giochi', l => ['collaudo.js', ['bene', `^(${l.map(x => fuga(x.n)).join('|')})$`], {}]], ['Regole, carte, conti, conferme', 'prova.js', [], 'prove', l => ['prova.js', [], { SOLO: `identit|^(?:${l.map(x => fuga(x.n)).join('|')})` }]]]
  bot.giraProva = gira
  /** quello che si può controllare subito, dentro il bot vero: disegni, archivio, invii, memoria, errori di oggi */
  bot.controlliInterni = async () => {
    const r = [], prova = async (n, c, f) => { let e = ''; try { e = await f() || '' } catch (x) { e = taglia(x.message, 60) } r.push([n, c, e, 0]) }, sh = async () => (await import('sharp')).default
    await prova('Carattere del menu', 'menu', async () => { const s = await sh(), { anton } = await import('../risorse.js'), larga = async o => (await s({ text: { text: 'MMMMMMMM', dpi: 200, ...o } }).metadata()).width, a = await larga({ font: 'Anton 40', fontfile: anton() }), b = await larga({ font: 'Questo Non Esiste 40' }); return a === b ? 'non lo carica: le scritte escono diverse' : '' })
    await prova('Faccine da mischiare', 'mischia', async () => { const { FACCINE } = await import('../risorse.js'); return Object.keys(FACCINE).length > 100 ? '' : 'mancano' })
    await prova('Archivio', 'profilo', async () => { const k = 'prova' + Date.now(); bot.db.doc('prova', k, { x: 7 }); bot.db.salva(); const x = bot.db.leggi('prova', k)?.x; bot.db.elimina('prova', k); return x === 7 ? '' : 'non salva' })
    await prova('Invio di foto e video', 'menu', async () => { const S = bot.saluteMedia; return S && S.ko > 3 && S.ko > S.ok ? `${S.ko} non partite su ${S.ok + S.ko}` : '' })
    await prova('Memoria', 'diagnosi', async () => { const mb = Math.round(process.memoryUsage().rss / 1048576); return mb > 1100 ? `usa ${mb} MB: conviene riavviare` : '' })
    await prova('Errori delle ultime 24 ore', 'dimmitutto', async () => { const g = [...bot.db.tutti('guasti')].map(x => x[1]).filter(v => (v.ultimo || v.t || 0) > Date.now() - 864e5 && !['minore', 'rete'].includes(v.tipo)); return g.length ? `${g.length}: ${[...new Set(g.map(x => x.dove))].slice(0, 5).join(', ')}` : '' })
    return r
  }
  bot.collaudoTutto = async m => {
    if (corre) stop(`🧪 Lo sto già facendo, da *${durata(Date.now() - corre)}*. Ti scrivo appena finisco.`); if (!existsSync(join(RADICE, 'prove', 'comandi.js'))) stop('🧪 Mi mancano i file delle prove. Aggiornami e riprova.'); corre = Date.now(); const S = bot.db.doc('sistema', 'collaudocorso', {})
    const righe = TAPPE.map(x => `⚪ ${x[0]}`), testo = () => `🧪 *COLLAUDO COMPLETO*\nProvo tutto su un gruppo finto. Ci vogliono parecchi minuti, intanto usami pure.\n\n${righe.join('\n')}`; const k = await m.rispondi(testo()), agg = async () => { Object.assign(S, { t: corre, vivo: Date.now(), chat: m.pv || m.chat, righe: [...righe], male: male.slice(0, 40) }); bot.db.tocca('sistema', 'collaudocorso'); if (k?.key) await bot.manda(k.key.remoteJid || m.pv || m.chat, { text: testo(), edit: k.key }, { bacheca: true }).catch(() => { }) }, male = []; let musica = 0, detto = 0
    try {
      for (const [i, [nome, file, arg, tipo, bis]] of TAPPE.entries()) {
        righe[i] = `🔵 ${nome}: ci sto lavorando…`; await agg(); let r = await bot.giraProva(file, arg, {}, undefined, (a, z) => { if (Date.now() - detto < 6e4) return; detto = Date.now(); righe[i] = `🔵 ${nome}: *${a}* su ${z}`; agg() }), x = leggi[tipo](r.o); musica += x.musica || 0; if (!x.tot) { righe[i] = `🟠 ${nome}: la prova non è arrivata in fondo`; male.push({ dove: nome, n: nome, che: taglia((r.e || r.o.trim().split('\n').at(-1) || 'si è fermata').replace(/\s+/g, ' '), 140) }); await agg(); continue }
        /* quelli rossi si riprovano da soli: se la seconda volta vanno, era solo il telefono lento */
        if (x.male.length && x.male.length < 40) { const [f, a, e] = bis(x.male); r = await bot.giraProva(f, a, e); const y = leggi[tipo](r.o); if (y.tot) x.male = y.male }
        const [a, b] = x.tot; righe[i] = `${x.male.length ? '🔴' : '🟢'} ${tipo === 'comandi' ? `${num(a)} comandi, provati in ${num(b)} modi` : tipo === 'giochi' ? `${num(b)} giochi, giocati fino in fondo` : `${num(a)} controlli su regole, carte, conti e conferme`}${x.male.length ? `: *${x.male.length}* da sistemare (${x.male.slice(0, 8).map(z => z.n).join(', ')}${x.male.length > 8 ? '…' : ''})` : ''}`; male.push(...x.male.map(z => ({ ...z, dove: tipo }))); await agg()
      }
      bot.db.doc('sistema', 'collaudo', {}); Object.assign(bot.db.leggi('sistema', 'collaudo'), { t: Date.now(), ms: Date.now() - corre, v: '', male: male.slice(0, 60) }); bot.db.tocca('sistema', 'collaudo')
      await m.rispondi(`🧪 *HO FINITO* in ${durata(Date.now() - corre)}\n\n${righe.join('\n')}\n\n${male.length ? `*Da sistemare:*\n${male.slice(0, 25).map(z => `▸ *${z.dove === 'prove' ? z.n : P() + z.n}*: ${z.che}`).join('\n')}${male.length > 25 ? `\n…e altri ${male.length - 25}` : ''}\n\nCopia questo messaggio e mandalo a chi ti aiuta col bot.` : musica ? '✅ Tutto il resto funziona.' : '✅ Ho provato tutto e funziona tutto.'}${musica ? `\n\n🎵 *${P()}play* no: *${musica}* ${musica === 1 ? 'controllo sulla musica non è passato' : 'controlli sulla musica non sono passati'}. È la parte cambiata a mano, quindi non la tocco: provala tu.` : ''}`)
    } finally { corre = 0; bot.db.elimina('sistema', 'collaudocorso') }
  }
  /* se il bot si riavvia o si aggiorna a metà, il collaudo muore con lui: si dice, con quello che aveva già trovato, invece di lasciare «ci sto lavorando» per sempre */
  bot.collaudoInterrotto = async () => {
    const s = bot.db.leggi('sistema', 'collaudocorso'); if (!s?.t || corre || !bot.sock?.user) return; bot.db.elimina('sistema', 'collaudocorso')
    await bot.avvisaOwner(`🧪 *Il collaudo si è interrotto*: mi sono riavviato mentre lo facevo.\n\n${s.righe.map(r => r.startsWith('🔵') ? r.replace('🔵', '⚫').replace(': ci sto lavorando…', '') + ' _(fermato qui)_' : r).join('\n')}${s.male?.length ? `\n\n*Trovati fin lì:*\n${s.male.slice(0, 25).map(z => `▸ *${z.n}*: ${z.che}`).join('\n')}` : ''}\n\nPer rifarlo: *${P()}collauda*. Finché lavora non aggiornarmi.`)
  }
  bot.ogniMinuto(() => bot.collaudoInterrotto())
}
