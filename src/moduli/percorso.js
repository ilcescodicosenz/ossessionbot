// Fa scoprire il bot un pezzo alla volta: percorso personale, comando del giorno, una serata diversa ogni sera, novità.
import { stop } from '../core.js'
import { tag, scegli, mescola, num, barra } from '../util.js'
import { SEZIONI, NASCOSTI } from './info.js'
const GRADI = [[10, 'Curioso', 300], [25, 'Esploratore', 800], [50, 'Intenditore', 2000], [100, 'Maestro', 5000], [150, 'Ossessionato', 10000]]
const GIORNO = 'autoscontri squalo razzo cascata scanner granpremio giro fotogiorno vocemisteriosa ombra sfocato parallelo creatura citta trailer proposito ruotamatta nonhomai fazioni nomicosecitta bottiglia re navale rap mosaico bestemmiometro tela palio staffetta minoranza telecronaca indagine fuga disinnesco avventura thriller infezione villa pacchi mercante nascondino setteemezzo pallate spirito eliminazione cassaforte riflessi missionegruppo bingochat giraruota ultimo figurina trappola quantomiconosci tesoro atlante catena chilhadetto emojifilm  podio nuvola temperatura galassia puntata scrigno portaamico tombola cincin fanta legami fiamme processo cacciafoto stima proverbio annunci intervistadoppia censimento oroscopo pianob arrostiscimi iosono modifica conosci umore delitto bluff pronostico accoppiata interrogatorio tabu chidivoi borsa stasera conquista spia boss pacchetto wrapped giornale giuria storia affini forza4 duello scacchi uno impiccato quiz bandiera centopersone indovinacanzone sorte aura amore crimine rigore miniera brat cita voce luogo meteo'.split(' ')
const SERE = [['Domenica', 'nonhomai', 'Io non ho mai'], ['Lunedì', 'trappola', 'La parola trappola'], ['Martedì', 'indagine', 'Un caso da risolvere'], ['Mercoledì', 'tesoro', 'Il tesoro nascosto'], ['Giovedì', 'scrigno', 'Lo scrigno dei lucchetti'], ['Venerdì', 'stasera', 'Chi esce stasera?'], ['Sabato', 'villa', 'Una notte nella villa']]
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', I = { cat: 'gruppo' }
  const buoni = () => [...bot.comandi.values()].filter(c => !c.owner && !c.admin && !['admin', 'protezioni', 'proprietario'].includes(c.cat) && !NASCOSTI.has(c.nome) && !bot.spentoOra(c) && c.nome !== 'cancellascheda')
  bot.percorso = u => { const l = buoni(), f = new Set(u.prov || []); return { n: l.filter(c => f.has(c.nome)).length, tot: l.length } }
  bot.delGiorno = () => { const l = GIORNO.map(n => bot.comandi.get(n)).filter(c => c && !bot.spentoOra(c)), g = Math.floor(Date.parse(bot.oraLocale().giorno) / 864e5); return l[g % l.length] }

  bot.su('comando', async (m, c) => {
    if (!m.gruppo || !m.c.on.giochi || !buoni().includes(c)) return; const u = m.u, l = u.prov ??= [], g = bot.oraLocale().giorno
    if (!l.includes(c.nome)) { l.push(c.nome); u.xp += 15; const n = bot.percorso(u).n, G = GRADI.find(x => x[0] === n); if (G && (u.gradoP || 0) < n) { u.gradoP = n; u.soldi += G[2]; await m.scrivi(`🧭 ${m.tag} ha provato *${n}* comandi diversi: ora è *${G[1]}* · +${num(G[2])} ${d}`, { menziona: [m.chi] }) } }
    if (c === bot.delGiorno() && u.delG !== g) { u.delG = g; u.soldi += 300; u.xp += 30; await m.reagisci('🎯') }
  })
  bot.cmd(['percorso', 'scoperti'], { ...I, pausa: 5, desc: 'Quanti comandi hai provato e cosa ti manca' }, m => {
    const l = buoni(), f = new Set(m.u.prov || []), n = l.filter(c => f.has(c.nome)).length, ora = GRADI.filter(x => x[0] <= n).at(-1), poi = GRADI.find(x => x[0] > n)
    return m.rispondi(`🧭 *IL TUO PERCORSO*\n${ora ? `Grado: *${ora[1]}*` : 'Hai appena cominciato'}\n\n${SEZIONI.slice(0, 7).map(z => { const q = l.filter(c => z[4].includes(c.cat)), k = q.filter(c => f.has(c.nome)).length; return `${barra(k, q.length || 1, 8)} *${z[1].toLowerCase()}* ${k}/${q.length}` }).join('\n')}\n\nProvati *${n}* su ${l.length}.${poi ? ` Ancora ${poi[0] - n} per diventare *${poi[1]}* (+${num(poi[2])} ${d})` : ''}\nIdee: *${P()}sorprendimi*`)
  })
  bot.cmd(['piuusati', 'usati'], { ...I, pausa: 10, desc: 'I comandi che il gruppo usa di più' }, m => { const r = bot.uso.riassunto(14); return m.rispondi(r.usi ? `📈 *I PIÙ USATI*\nUltimi 14 giorni\n\n${r.top.slice(0, 12).map((x, i) => `${i + 1}. *${P()}${x.nome}* · ${num(x.n)} ${x.n === 1 ? 'volta' : 'volte'}`).join('\n')}\n\nNe avete provati ${r.usati}, ne restano *${r.mai}*: *${P()}sorprendimi*` : '📈 Ho appena cominciato a contare. Riprova domani.') })
  bot.cmd(['sorprendimi', 'cosaprovo', 'boh'], { ...I, pausa: 4, desc: 'Tre cose che non hai mai provato' }, m => { const f = new Set(m.u.prov || []), tutti = buoni().filter(c => m.gruppo || !c.gruppo), nuovi = tutti.filter(c => !f.has(c.nome)), l = nuovi.length >= 3 ? nuovi : tutti, belli = mescola(l.filter(c => GIORNO.includes(c.nome))), r = [...new Set([...belli.slice(0, 1), ...mescola(l)])].slice(0, 3); return m.rispondi(`🎲 *PROVA QUESTI*\n\n${r.map(c => `*${P()}${c.nome}${c.uso ? ' ' + c.uso : ''}*\n${c.desc}`).join('\n\n')}`) })
  /* le novità si scoprono da sole: ogni comando mai visto prima viene segnato con la data e resta nell'elenco per due settimane */
  const RECENTI = 'campionato officina garage autoscontri squalo razzo cascata pacco slitta filmsettimana scanner granpremio saga fotogiorno vocemisteriosa giro lingue indole ombra sfocato parallelo villa giochi creatura citta trailer proposito archivia bestemmiometro re navale rap mosaico entra sempreaperto palio staffetta minoranza tela dipingi telecronaca nonhomai fazioni nomicosecitta indagine disinnesco fuga infezione villa thriller avventura nascondino spirito mercante setteemezzo pacchi pallate cassaforte riflessi eliminazione figurina giraruota sonodi atlante bingochat chilhadetto podio nuvola temperatura trappola ultimo quantomiconosci catena emojifilm  tesoro auguri galassia puntata scrigno portaamico miporta ambasciatori piuusati missionegruppo coinvolgi regoleadmin spengo riapro movimenti tienisveglio soloio'.split(' ')
  let visti = 0; const nuovi = () => { const x = bot.db.doc('sistema', 'noti'); if (visti !== bot.comandi.size) { visti = bot.comandi.size; const primo = !x.t; x.t ??= {}; for (const c of bot.comandi.values()) x.t[c.nome] ??= primo && !RECENTI.includes(c.nome) ? 0 : Date.now(); bot.db.tocca('sistema', 'noti') } return [...bot.comandi.values()].filter(c => Date.now() - x.t[c.nome] < 14 * 864e5).sort((a, b) => x.t[b.nome] - x.t[a.nome] || (RECENTI.indexOf(a.nome) + 99 * !RECENTI.includes(a.nome)) - (RECENTI.indexOf(b.nome) + 99 * !RECENTI.includes(b.nome))) }
  const riga = c => `*${P()}${c.nome}${c.uso ? ' ' + c.uso : ''}*\n${c.desc}`
  bot.cmd(['novita', 'cosacedinuovo', 'comandinuovi'], { ...I, pausa: 5, desc: 'L’elenco delle cose nuove del bot, spiegate' }, async m => {
    const l = nuovi().filter(c => !bot.spentoOra?.(c)), g = l.filter(c => !c.owner && !c.admin && ['giochi', 'serate', 'unici', 'divertimento'].includes(c.cat)), a = l.filter(c => !c.owner && !c.admin && !g.includes(c)), ad = m.vip ? l.filter(c => c.admin && !c.owner) : [], ow = m.owner && !m.gruppo ? l.filter(c => c.owner) : []
    const p = [['🎮 GIOCHI E SERATE', g], ['✨ ALTRE COSE', a], ['🛡️ PER GLI ADMIN', ad], ['👑 SOLO PER TE', ow]].filter(x => x[1].length); if (!p.length) stop(`Niente di nuovo nelle ultime due settimane. Tutti i giochi: *${P()}giochi*`)
    return m.rispondi(`✨ *NOVITÀ: ${p.reduce((n, x) => n + x[1].length, 0)} COMANDI*\n\n${p.map(([t, x]) => `*${t}*\n\n${x.map(riga).join('\n')}`).join('\n\n')}\n\nTutti i giochi per tipo: *${P()}giochi*`)
  })
  bot.nuovi = nuovi; setTimeout(() => nuovi(), 3000).unref()
  bot.cmd(['palinsesto', 'settimana'], { cat: 'serate', gruppo: 1, desc: 'Cosa succede ogni sera nel gruppo' }, m => { const o = new Date(bot.oraLocale().giorno).getUTCDay(); return m.rispondi(`🌙 *OGNI SERA ALLE 21:30*\n\n${[1, 2, 3, 4, 5, 6, 0].map(i => `${i === o ? '▸ *' : '   '}${SERE[i][0]}: ${SERE[i][2]}${i === o ? '*' : ''}`).join('\n')}\n\nParte solo se il gruppo è sveglio.${m.c.on.serate ? '' : `\n🔴 Ora è spento: *${P()}attiva serate*`}`) })

  /* lancia un comando come se l'avesse scritto il gruppo */
  bot.lancia = async (chat, nome, resto = '') => { const c = bot.comandi.get(nome), io = bot.id(bot.sock.user.lid || bot.sock.user.id), manda = (x, o) => bot.manda(chat, x, o); await c.fai({ chat, chi: io, gruppo: true, c: bot.chat(chat), u: {}, mb: {}, arg: resto.split(/\s+/).filter(Boolean), resto, testo: '', citati: [], nome: bot.cfg.nome, tag: tag(io), persona: () => null, scrivi: manda, rispondi: manda, reagisci: async () => { } }) }
  const sveglio = (chat, ore) => bot.membri(chat).some(i => !bot.isIo(i) && Date.now() - (bot.db.leggi('membro', chat + '|' + i)?.ultimo || 0) < ore * 36e5)
  bot.serata = async () => {
    const l = bot.oraLocale(), min = l.h * 60 + l.min
    for (const id of bot.gruppi.keys()) {
      if (!bot.daSolo(id, 'serate') || !bot.chat(id).on.giochi) continue; const f = bot.db.doc('fatti', id)
      if (min >= 800 && min < 860 && f.delg !== l.giorno) { f.delg = l.giorno; if (!sveglio(id, 24)) continue; const x = bot.delGiorno(), nn = nuovi().filter(c => !c.owner && !c.admin && !bot.spentoOra?.(c) && !(f.detti || []).includes(c.nome)).slice(0, 6); f.detti = [...(f.detti || []), ...nn.map(c => c.nome)].slice(-300); await bot.manda(id, `🎯 *OGGI SI PROVA*\n*${P()}${x.nome}${x.uso ? ' ' + x.uso : ''}*\n${x.desc}\n\n+300 ${d} a chi lo usa entro mezzanotte.${nn.length ? `\n\n✨ *Novità da provare*\n${nn.map(riga).join('\n')}\n\nTutte: *${P()}novita*  ·  Giochi: *${P()}giochi*` : ''}`) }
      if (min >= 1290 && min < 1330 && f.sera !== l.giorno && sveglio(id, 2)) { if (bot.partite.has(id)) continue; f.sera = l.giorno; try { await bot.lancia(id, SERE[new Date(l.giorno).getUTCDay()][1]) } catch (e) { bot.log('errore', 'serata: ' + e.message) } }
    }
  }
  bot.ogniMinuto(() => bot.serata())
}
