import { stop, INTERRUTTORI } from '../core.js'
import { tag, tra, scegli, mescola, num, pulisci, taglia } from '../util.js'
const BARZ = `Che cosa fa un gallo in chiesa? Il chicchirichetto.
Cosa ordina un pesce al bar? Un bicchier d'acqua.
Qual è il colmo per un elettricista? Non avere la corrente giusta con la moglie.
Dottore, mi fa male quando bevo il caffè! Provi a togliere il cucchiaino.
Qual è il colmo per un giardiniere? Piantare la fidanzata.
Perché il libro di matematica è triste? Ha troppi problemi.
Cosa fa un'ape in palestra? Ronza tra gli attrezzi.
Qual è il colmo per un idraulico? Avere un figlio che non capisce un tubo.
Come si chiama il boomerang che non torna? Bastone.
Due pomodori attraversano la strada. Uno dice: attento alla macchi… splat.`.split('\n')
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎'
  /* ---------- musica ---------- */
  const canzone = async q => (await bot.prendi('https://itunes.apple.com/search?country=IT&media=music&entity=song&limit=1&term=' + encodeURIComponent(q)))?.results?.[0]
  const scarica = async u => { try { if (!/^https:\/\/([a-z0-9-]+\.)*(mzstatic|ytimg|apple)\.com\//.test(u || '')) return null; const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); return r.ok ? Buffer.from(await r.arrayBuffer()) : null } catch { return null } }
  const html = s => String(s).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  /** ricerca ufficiale di YouTube: serve la chiave gratuita nel pannello */
  const tubo = async q => { if (!bot.cfg.youtube) return null; try { const r = await fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=1&regionCode=IT&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(bot.cfg.youtube), { signal: AbortSignal.timeout(12000) }); if (!r.ok) { bot.log('musica', 'YouTube risponde ' + r.status + (r.status === 403 ? ': chiave non attiva o limite del giorno finito' : '')); return null } const v = (await r.json()).items?.[0]; return v?.id?.videoId ? { id: v.id.videoId, titolo: html(v.snippet.title), canale: html(v.snippet.channelTitle), img: v.snippet.thumbnails?.high?.url } : null } catch (e) { bot.log('musica', 'YouTube non raggiungibile'); return null } }
  /** Deezer dà il link esatto del brano senza chiavi */
  const deezer = async q => { try { const r = (await bot.prendi('https://api.deezer.com/search?limit=1&q=' + encodeURIComponent(q)))?.data?.[0]; return r?.link && r.type === 'track' ? r : null } catch { return null } }
  const min = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
  bot.cmd(['play', 'musica', 'cercamusica', 'spotify', 'canzone'], { cat: 'musica', pausa: 8, desc: 'Cerca una canzone: copertina e link per ascoltarla intera', uso: 'artista titolo' }, async m => {
    if (!m.resto) stop(`🎵 Che canzone? Esempio: *${P()}play Lucio Battisti Il mio canto libero*`)
    await m.reagisci('🔎'); const [y, c, z] = await Promise.all([tubo(m.resto), canzone(m.resto).catch(() => null), deezer(m.resto)])
    const cerca = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(pulisci(q)).replace(/%20/g, '+')
    if (!y && !c && !z) return m.rispondi(`🎵 Non la trovo. Prova da qui:\n${cerca(m.resto)}`)
    const tit = c?.trackName || z?.title || y.titolo, art = c?.artistName || z?.artist?.name || y.canale, sec = c?.trackTimeMillis / 1000 || z?.duration
    const t = `🎵 *${tit}*\n👤 ${art}${sec ? ` · ⏱️ ${min(sec)}` : ''}\n\n▶️ *Apri il brano completo*\n${y ? 'https://youtu.be/' + y.id : cerca(art + ' ' + tit)}${!y && z ? `\n\n🎧 *Ascoltalo su Deezer*\n${z.link}` : ''}\n\n🎼 Audio completo con licenza libera: *${P()}playlibera ${taglia(`${art} ${tit}`, 70)}*\n⏱️ Estratto breve, solo se lo chiedi: *${P()}anteprima ${taglia(`${art} ${tit}`, 70)}*`
    const img = await scarica(c?.artworkUrl100?.replace('100x100', '600x600') || y?.img)
    await m.rispondi(img ? { image: img, caption: t } : t)
    if (!y && m.owner && !bot.db.leggi('sistema', 'dettoyt')) { bot.db.doc('sistema', 'dettoyt').t = Date.now(); await m.scrivi('💡 Con la chiave gratuita di YouTube (pannello, Impostazioni, Musica) qui arriva il video esatto: si tocca e parte intero dentro WhatsApp.') }
  })
  const HIT = 'Volare Domenico Modugno|Azzurro Adriano Celentano|Felicità Al Bano Romina|Sarà perché ti amo Ricchi e Poveri|Albachiara Vasco Rossi|Certe notti Ligabue|Caruso Lucio Dalla|La solitudine Laura Pausini|Più bella cosa Eros Ramazzotti|Gloria Umberto Tozzi|Zitti e buoni Maneskin|Soldi Mahmood|Notti magiche Bennato Nannini|Nel blu dipinto di blu|Con te partirò Andrea Bocelli|50 special Lunapop|Tanta voglia di lei Pooh|Il ballo del mattone Rita Pavone|Ti amo Umberto Tozzi|L’italiano Toto Cutugno|Sapore di sale Gino Paoli|Vita spericolata Vasco Rossi|Andamento lento Tullio De Piscopo|Occidentali’s karma Gabbani'.split('|')
  bot.cmd(['indovinacanzone', 'ica'], { cat: 'giochi', gruppo: 1, pausa: 15, desc: 'Ascolta 30 secondi e indovina il titolo' }, async m => {
    if (bot.partite.has(m.chat)) stop('🎮 C’è già una partita in corso.')
    const c = await canzone(scegli(HIT)), a = c && await scarica(c.previewUrl); if (!a) stop('🎵 Musica non disponibile ora, riprova tra poco.')
    const g = { da: m.chi }, s = x => pulisci(x).replace(/\(.*|\s-\s.*/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), tit = s(c.trackName); if (bot.partite.has(m.chat)) return; bot.partite.set(m.chat, g)
    g.testo = async x => { const t = s(x.testo); if (t.length < 3 || t !== tit && !(t.length >= 6 && t.includes(tit) && tit.length > 4) || bot.partite.get(m.chat) !== g) return; clearTimeout(g.timer); bot.partite.delete(m.chat); x.u.soldi += 200; await x.rispondi(`🎉 *${c.trackName}* di ${c.artistName}!\n+200 ${d}`); await bot.emetti('vittoria', x) }
    g.timer = setTimeout(() => { if (bot.partite.get(m.chat) === g) { bot.partite.delete(m.chat); bot.manda(m.chat, `⌛ Era *${c.trackName}* di ${c.artistName}`).catch(() => { }) } }, 60000); g.timer.unref?.()
    bot.dritta(m.chat, 'Canzone', `*${tit}*`); await m.scrivi('🎧 Che canzone è? Scrivete il titolo, avete 60 secondi!'); await m.scrivi({ audio: a, mimetype: 'audio/mp4' })
  })
  /* ---------- guida e protezione in un colpo ---------- */
  bot.cmd(['guida', 'istruzioni'], { cat: 'admin', desc: 'Come si usa il bot, passo per passo' }, m => m.rispondi(`📘 *GUIDA PER GLI ADMIN*\n\n*1.* Fai admin il bot, altrimenti non può cancellare né rimuovere.\n*2.* Scrivi *${P()}proteggi*: accende le protezioni consigliate.\n*3.* Per una funzione alla volta:\n   *${P()}attiva antilink*\n   *${P()}disattiva antilink*\n*4.* *${P()}funzioni* mostra cosa è acceso 🟢 e spento 🔴\n\n🌍 *Interprete*: nei gruppi nuovi è già acceso e traduce da solo chi scrive in un’altra lingua. Per spegnerlo: *${P()}lingue off*\n\n👤 *Sulle persone* (taggala o rispondi a un suo messaggio)\n   *${P()}warn* avvertimento, al terzo è fuori\n   *${P()}muta @persona 10m* non può scrivere\n   *${P()}kick* la rimuove · *${P()}ban* non rientra più\n   *${P()}p* la fa admin · *${P()}r* toglie admin\n\n👋 *Benvenuto*\n   *${P()}setbenvenuto Ciao {nome}!*\n   *${P()}provabenvenuto* per vederlo\n\n🌙 *${P()}notte 00:30 07:30* chiude e riapre da solo\n\nTutto il resto: *${P()}menu admin* e *${P()}menu protezioni*`))
  bot.cmd(['proteggi'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Accende tutte le protezioni consigliate' }, m => { const l = ['antilink', 'anticanali', 'antiadulti', 'antitelegram', 'antispam', 'antitrava', 'antibot', 'antinuke', 'antitagall', 'benvenuto', 'avvisi']; l.forEach(k => { m.c.on[k] = true }); return m.rispondi(`🔐 *GRUPPO PROTETTO*\n\n${l.map(k => `🟢 ${k}: ${INTERRUTTORI[k][0].toLowerCase()}`).join('\n')}${bot.ioAdmin(m.chat) ? '' : '\n\n⚠️ Manca una cosa: *fammi admin*, se no non posso intervenire.'}`) })
  bot.cmd(['whitelist', 'esente'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Persona esente da link, canali e troppi tag (rifallo per toglierla)', uso: '@persona' }, m => { const l = m.c.esenti ??= [], i = m.persona(false); if (!i) return m.rispondi(l.length ? '✅ Esenti da link, canali e troppi tag:\n' + l.map(x => '▸ ' + bot.nome(x)).join('\n') + '\n\nRestano valide le altre protezioni: siti per adulti, parolacce, parole vietate e spam.' : 'Nessuna persona esente.'); const x = l.indexOf(i); x < 0 ? l.push(i) : l.splice(x, 1); return m.rispondi(`${x < 0 ? '✅ Ora è esente da link, canali e troppi tag' : '🚫 Non è più esente'}: ${tag(i)}${x < 0 ? '\nRestano valide le altre protezioni: siti per adulti, parolacce, parole vietate e spam.' : ''}`, { menziona: [i] }) })
  /* ---------- registro admin ---------- */
  bot.su('membri', ({ id, author, participants, action }) => { if (!author || !['remove', 'promote', 'demote'].includes(action)) return; const a = bot.id(author), v = participants.map(p => bot.id(p.id)); if (v.length === 1 && v[0] === a) return; const c = bot.chat(id); (c.registro ??= []).unshift({ t: Date.now(), a, v: v.slice(0, 5), action }); c.registro.length = Math.min(c.registro.length, 40) })
  bot.cmd(['logadmin', 'registro'], { cat: 'admin', gruppo: 1, admin: 1, desc: 'Chi ha rimosso o promosso chi' }, m => m.rispondi((m.c.registro || []).slice(0, 15).map(r => `${{ remove: '🚪', promote: '👑', demote: '📉' }[r.action]} ${bot.oraLocale(r.t).g}/${bot.oraLocale(r.t).m} ${bot.oraLocale(r.t).ora} · *${bot.nome(r.a)}* → ${r.v.map(i => bot.nome(i)).join(', ')}`).join('\n') || 'Registro ancora vuoto.'))
  bot.cmd(['staff'], { cat: 'gruppo', gruppo: 1, desc: 'Elenco degli admin, senza disturbarli' }, m => m.rispondi('🛡️ *STAFF*\n\n' + bot.admin(m.chat).map(i => `▸ ${bot.isIo(i) ? bot.cfg.nome + ' 🤖' : bot.nome(i)}`).join('\n')))
  const fissa = si => async m => { if (!m.cit) stop('Rispondi al messaggio.'); await m.scrivi({ pin: m.cit.raw.key, type: si ? 1 : 2, time: si ? 604800 : undefined }); await m.reagisci('📌') }
  bot.cmd(['fissa', 'pin'], { cat: 'admin', gruppo: 1, admin: 1, ioAdmin: 1, desc: 'Fissa in alto un messaggio per 7 giorni (rispondendo)' }, fissa(true))
  bot.cmd(['defissa', 'unpin'], { cat: 'admin', gruppo: 1, admin: 1, ioAdmin: 1, desc: 'Toglie un messaggio fissato (rispondendo)' }, fissa(false))
  /* ---------- resoconto della giornata ---------- */
  const resoconto = (chat, g) => { const l = bot.membri(chat).map(i => [i, bot.db.leggi('membro', chat + '|' + i)]).filter(([, x]) => x?.giorno === g && x.oggi > 0).sort((a, b) => b[1].oggi - a[1].oggi); if (!l.length) return null; const tot = l.reduce((a, x) => a + x[1].oggi, 0); return `📊 *LA GIORNATA DEL GRUPPO*\n\n💬 ${num(tot)} messaggi\n👥 ${l.length} persone hanno scritto\n\n${l.slice(0, 5).map(([i, x], k) => `${['🥇', '🥈', '🥉', '4.', '5.'][k]} *${bot.nome(i)}* · ${num(x.oggi)}`).join('\n')}` }
  bot.cmd(['giornata', 'statsgiornaliere'], { cat: 'classifiche', gruppo: 1, pausa: 10, desc: 'I numeri di oggi' }, m => m.rispondi(resoconto(m.chat, bot.oraLocale().giorno) || 'Oggi silenzio totale.'))
  bot.ogniMinuto(async () => { const l = bot.oraLocale(); if (l.ora < '23:50') return; for (const id of bot.gruppi.keys()) { const c = bot.db.leggi('chat', id); if (!c?.on?.resoconto || c.spento || c.ultimoRes === l.giorno) continue; c.ultimoRes = l.giorno; bot.db.tocca('chat', id); const t = resoconto(id, l.giorno); if (t) await bot.manda(id, t) } })
  /* ---------- sport e risate ---------- */
  bot.cmd(['barzelletta'], { cat: 'divertimento', pausa: 5, desc: 'Una barzelletta' }, m => m.rispondi('😂 ' + scegli(BARZ)))
  const SPORT = { rigore: ['⚽', 'sinistra|centro|destra', 'GOL! Portiere spiazzato', 'Parato!'], basket: ['🏀', 'tre|due', 'CANESTRO!', 'Ferro…'], freccette: ['🎯', '', 'CENTRO!', 'Fuori bersaglio'], bowling: ['🎳', '', 'STRIKE!', 'Canaletta…'] }
  for (const [k, [e, sc, si, no]] of Object.entries(SPORT)) bot.cmd([k], { cat: 'giochi', pausa: 10, desc: { rigore: 'Tira un rigore', basket: 'Tira a canestro', freccette: 'Lancia una freccetta', bowling: 'Lancia la palla da bowling' }[k], uso: sc.split('|')[0] || undefined }, async m => {
    const o = sc ? sc.split('|') : [], s = pulisci(m.arg[0]); if (o.length && !o.includes(s)) stop(`${e} Scegli: ${o.map(x => `*${P()}${k} ${x}*`).join(' · ')}`)
    let v, p, x = ''; if (k === 'rigore') { const por = scegli(o); v = por !== s; p = 60; x = `Tiri a ${s}, il portiere va a ${por}.\n` } else if (k === 'basket') { v = tra(1, 100) <= (s === 'tre' ? 35 : 60); p = s === 'tre' ? 130 : 70 } else { const n = tra(0, 10); v = n === 10; p = v ? 250 : n * 8; x = k === 'bowling' ? `${n} birilli.\n` : `${n} punti.\n` }
    if (v || k === 'freccette' || k === 'bowling') m.u.soldi += p; else p = 0; await m.rispondi(`${e} ${x}*${v ? si : p ? 'Non male!' : no}*${p ? ` +${p} ${d}` : ''}`); if (v) await bot.emetti('vittoria', m)
  })
}
