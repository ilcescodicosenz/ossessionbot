import { stop } from '../core.js'
import { durata, num, pulisci, distanza } from '../util.js'
import { readFileSync } from 'node:fs'
export const CATEGORIE = { serate: ['🍸', 'Serate', 'Delitto, pronostici, borsa delle persone'], gruppo: ['👥', 'Gruppo', 'Regole, link, note, scheda del gruppo'], community: ['🤝', 'Community', 'Schede, uscite, cotte segrete, compleanni'], unici: ['🌋', 'Solo su Ossession', 'Giornale, conquista di Cosenza, boss, spia'], giochi: ['🎮', 'Giochi', 'Quiz, impiccato, tris, bomba…'], soldi: ['💎', 'Soldi', 'Lavoro, miniera, negozio, casinò'], classifiche: ['🏆', 'Classifiche', 'Chi scrive, chi è ricco, livelli'], relazioni: ['💍', 'Coppie e clan', 'Matrimoni e squadre'], divertimento: ['🎭', 'Divertimento', 'Scherzi e percentuali'], ia: ['🧠', 'Intelligenza artificiale', 'Chat, riassunti, vocali in testo'], sticker: ['✨', 'Sticker', 'Foto, scritte, citazioni, meme'], effetti: ['🎨', 'Effetti', 'Per foto e audio'], utilita: ['🧰', 'Utilità', 'Meteo, musica, Wikipedia, QR'], admin: ['🛡️', 'Admin', 'Gestire persone e gruppo'], protezioni: ['🔐', 'Protezioni', 'Antilink, antispam, antinuke…'], proprietario: ['👑', 'Proprietario', 'Solo per te'] }
/* il menu: poche sezioni grandi, si aprono scrivendo il numero */
export const SEZIONI = [
  ['serate', 'SERATE', 'delitto, borsa, profili', '#ff6fa5', ['serate', 'community']],
  ['giochi', 'SFIDE', 'giochi, boss, conquista', '#5fe3a1', ['unici', 'giochi']],
  ['soldi', 'GEMME', 'colpi, casinò, classifiche', '#ffd05c', ['soldi', 'classifiche', 'relazioni']],
  ['giochi', 'PROVOCA', 'percentuali e scherzi', '#ff7a59', ['divertimento']],
  ['musica', 'MEDIA', 'musica, sticker, effetti', '#4da3ff', ['musica', 'sticker', 'effetti']],
  ['ia', 'CERVELLO', 'IA, voce, ricerche', '#a58bff', ['ia', 'utilita']],
  ['community', 'GRUPPO', 'regole, link, percorso', '#35e0f2', ['gruppo']],
  ['admin', 'CONTROLLO', 'admin e protezioni', '#ff9d3c', ['admin', 'protezioni']],
  ['admin', 'FONDATORE', 'solo tu', '#dfe9ee', ['proprietario']],
]
/* funzionano ancora, ma non riempiono più il menu */
export const NASCOSTI = new Set('winx animale teletrasporto bus saluta solletico coccola cuscinata capovolgi morse labirinto mascotte sayan puzza clown menuadmin menugruppo menugiochi menuowner funzionitotali id contaparole dado accetto rifiuto carta stai combatti accettocarte vabene attacca fine mossa arrendi lasciabuio segnalabuio'.split(' '))
const cop = {}; const copertina = k => { try { return cop[k] ??= readFileSync(new URL(`../../media/${k}.jpg`, import.meta.url)) } catch { return null } }
export default bot => {
  const P = () => bot.cfg.prefisso, I = { cat: 'gruppo' }, aperti = new Map(), PER = 14
  const viste = m => SEZIONI.filter((x, i) => i < 7 || i === 7 && m.vip || i === 8 && m.owner)
  const corto = t => { if (t.length <= 58) return t; const i = t.search(/[:(,]/); return i > 14 && i <= 58 ? t.slice(0, i).trim() : t.slice(0, 56).replace(/\s+\S*$/, '') + '…' }, nome = x => '`' + P() + x.nome + '`'
  const righe = k => {
    const c = [...bot.comandi.values()].filter(c => c.cat === k && !NASCOSTI.has(c.nome) && !bot.spentoOra(c)), fila = [['Quanto sei…', x => x.desc.startsWith('Quanto sei ')], ['Fallo a qualcuno', x => k === 'divertimento' && / qualcuno$/.test(x.desc)], ['La top 5 di oggi', x => x.desc.startsWith('I 5 più ')], ['Con una foto', x => x.desc.endsWith('(con una foto)')]], r = [], presi = new Set()
    for (const [t, f] of fila) { const l = c.filter(x => f(x) && !presi.has(x)); if (l.length > 3) { l.forEach(x => presi.add(x)); r.push(`_${t}_\n${l.map(nome).join(' ')}`) } }
    return [...r, ...c.filter(x => !presi.has(x)).map(x => `${nome(x)}  ${corto(x.desc)}`)]
  }
  const pagine = z => { const t = z[4].flatMap(k => righe(k).map(r => [k, r])), p = []; for (let i = 0; i < t.length; i += PER) p.push(t.slice(i, i + PER)); return p }
  const segna = (m, n, pag) => { if (aperti.size > 2000) aperti.clear(); aperti.set(m.chat + m.chi, { t: Date.now(), n, pag }) }
  const apri = (m, n, pag = 0) => {
    const z = viste(m)[n]; if (!z) return; const p = pagine(z); if (pag >= p.length) pag = 0; segna(m, n, pag)
    let ult = ''; const t = `▌ *${z[1]}*   ${pag + 1}/${p.length}\n${p[pag].map(([k, r]) => { const h = k !== ult && z[4].length > 1 ? `\n*${CATEGORIE[k][1].toUpperCase()}*\n` : ''; ult = k; return h + r }).join('\n')}\n\n${p.length > 1 ? `*+* ${pag + 1 < p.length ? 'avanti' : 'da capo'}   ` : ''}*0* menu   \`${P()}aiuto nome\` spiega`
    const i = pag ? null : copertina(z[0]); return m.rispondi(i ? { image: i, caption: t } : t)
  }
  const home = async m => {
    const v = viste(m), L = bot.livello(m.u.xp), pr = bot.percorso?.(m.u), g = bot.oraLocale(); segna(m, -1, 0)
    const dati = { nome: m.nome, livello: L.n, titolo: L.titolo, prog: L.fatti / L.serve, gemme: m.u.soldi + m.u.banca, provati: pr ? `${pr.n}/${pr.tot}` : '', ora: g.ora }
    const img = await bot.carta?.menu(dati, v, copertina('robot')).catch(e => { bot.log('errore', 'menu: ' + e.message); return null }), giorno = bot.delGiorno?.()
    const t = `▌ *${bot.cfg.nome.toUpperCase()}*\n${v.map((z, i) => `*${i + 1}* ${z[1].toLowerCase()}`).join(' · ')}\n\nScrivi *un numero* e si apre.${giorno ? `\n🎯 Oggi +300 💎 se provi ${nome(giorno)}` : ''}\n🔎 Cerchi qualcosa? \`${P()}cerca foto\`\n🎲 Non sai che fare? \`${P()}sorprendimi\`\n🛠️ Un errore o un’idea? \`${P()}errore .comando cosa non va\` · \`${P()}idea ...\``
    return m.rispondi(img ? { image: img, caption: t } : `${t}\n\n${v.map((z, i) => `*${i + 1}* ${z[1]}: ${z[2]}`).join('\n')}`)
  }
  bot.ogniMessaggio(async m => {
    const a = aperti.get(m.chat + m.chi), t = m.testo.trim(); if (!a || !/^([0-9]|\+)$/.test(t) || m.gruppo && bot.partite.has(m.chat)) return
    if (Date.now() - a.t > 18e4) { aperti.delete(m.chat + m.chi); return }
    if (t === '0') await home(m); else if (t === '+') { if (a.n >= 0) await apri(m, a.n, a.pag + 1) } else if (viste(m)[t - 1]) await apri(m, t - 1); else return
    return false
  }, true)
  const cerca = (m, t) => { const q = pulisci(t), v = viste(m); if (/^[1-9]$/.test(q)) return v[q - 1] ? q - 1 : -1; const i = v.findIndex(z => pulisci(z[1]) === q || z[4].some(k => k === q || pulisci(CATEGORIE[k]?.[1]) === q)); return i >= 0 ? i : v.findIndex(z => q.length > 2 && z[4].some(k => k.startsWith(q) || distanza(k, q) < 2)) }
  bot.cmd(['menu', 'comandi', 'help', 'start'], { ...I, pausa: 3, desc: 'Il menu: scrivi un numero e si apre', uso: '2' }, m => {
    if (!m.arg[0]) return home(m); const i = cerca(m, m.resto); if (i >= 0) return apri(m, i)
    const c = bot.alias.get(pulisci(m.arg[0])); if (c && (!c.owner || m.owner)) return spiega(m, c); stop(`Non esiste. Scrivi solo *${P()}menu*`)
  })
  const spiega = (m, c) => m.rispondi(`📖 *${P()}${c.nome}*\n\n${c.desc}\n${c.uso ? `\n✍️ Esempio: *${P()}${c.nome} ${c.uso}*` : ''}${c.alias.length ? `\n🔁 Vale anche: ${c.alias.map(a => P() + a).join(', ')}` : ''}${c.owner ? '\n👑 Solo proprietario' : c.admin ? '\n🛡️ Solo admin' : ''}${c.privato ? '\n🤫 Si usa in privato' : ''}`)
  bot.cmd(['aiuto', 'come'], { ...I, desc: 'Spiega un comando', uso: 'quiz' }, m => { const c = bot.alias.get(pulisci(m.arg[0] || '').replace(/^\W+/, '')); if (!c || c.owner && !m.owner) stop(`Esempio: *${P()}aiuto quiz*`); return spiega(m, c) })
  for (const [n, k] of [['menuadmin', 'admin'], ['menugruppo', 'gruppo'], ['menugiochi', 'giochi'], ['menuowner', 'proprietario']]) bot.cmd(n === 'menuadmin' ? [n, 'menuadm', 'admin'] : [n], { ...I, desc: `Scorciatoia per il menu ${k}` }, m => { const i = cerca(m, k); if (i < 0) stop('🔒 Non è per te.'); return apri(m, i) })
  bot.cmd(['ping', 'stato', 'info', 'botinfo', 'speed'], { ...I, pausa: 5, desc: 'Se il bot è sveglio e come sta' }, async m => { const t = Date.now(); await m.reagisci('🏓'); return m.rispondi(`🏓 *${Date.now() - t} ms*\n⏱️ Acceso da ${durata(Date.now() - bot.avvio)}\n👥 Gruppi: ${bot.gruppi.size}\n💬 Messaggi letti: ${num(bot.conta.messaggi)}\n⚡ Comandi eseguiti: ${num(bot.conta.comandi)}\n🧠 IA: ${bot.ai?.attiva ? 'accesa' : 'spenta'}\n💾 Memoria: ${Math.round(process.memoryUsage().rss / 1048576)} MB`) })
  bot.cmd(['funzionitotali', 'functions'], { ...I, desc: 'Quanti comandi ha il bot' }, m => m.rispondi(`⚡ *${bot.comandi.size}* comandi, più ${bot.alias.size - bot.comandi.size} nomi alternativi.`))
  bot.cmd(['supporto', 'creatore'], { ...I, desc: 'Chi gestisce il bot' }, m => m.rispondi(`👑 *${bot.cfg.nome}* è gestito da *${bot.cfg.creatore}*.\nPer un problema: *${P()}ticket messaggio*`))
  bot.cmd(['ticket'], { ...I, pausa: 300, desc: 'Scrivi al proprietario', uso: 'non funziona il quiz' }, async m => { if (m.resto.length < 5) stop('Descrivi il problema.'); await bot.avvisaOwner(`🎫 *Ticket* da ${m.nome}${m.gruppo ? ' in ' + bot.gruppi.get(m.chat)?.subject : ''}\n\n${m.resto.slice(0, 800)}`); await m.rispondi('🎫 Inviato, grazie!') })
  bot.cmd(['id', 'gcid'], { ...I, desc: 'Codice interno del gruppo o di una persona' }, m => m.rispondi(m.persona(false) || m.chat))
}
