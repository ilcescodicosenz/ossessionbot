// La banca: conto con gli interessi, prestiti, salvadanaio, gemme vincolate, antifurto e colpi in banca. Solo gemme finte.
import { stop } from '../core.js'
import { ATTESA, manca, tag, tra, caso, num, durata, pulisci, taglia, barra } from '../util.js'
import { haPin, impostaPin, togliPin, sbloccaPin, verificaPin, soglie, confermaPin, annullaConferma, confermaInAttesa } from '../pinbanca.js'
const GIORNO = 864e5
/* nome, quanto costa, interessi al giorno in millesimi, massimo di interessi al giorno, prestito massimo, sicurezza contro gli scassi */
export const CONTI = [['🟤 Base', 0, 10, 300, 2000, 0], ['⚪ Argento', 5000, 14, 800, 5000, 6], ['🟡 Oro', 25000, 18, 2000, 12000, 12], ['💠 Diamante', 100000, 22, 5000, 30000, 18]]
const VINCOLI = { 3: 4, 7: 12, 30: 60 }
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', S = { cat: 'soldi' }, C = u => u.conto ??= { g: 0, t: Date.now(), mov: [] }, tipo = u => CONTI[C(u).g] || CONTI[0], salva = i => bot.db.tocca('utente', i)
  const cifra = (t, tetto, cosa) => { const s = pulisci(t).trim(), k = /^(\d+(?:[.,]\d+)?) ?(?:k|mila)$/.exec(s), n = /^(tutto|tutte|tutti)$/.test(s) ? tetto : /^meta$/.test(s) ? Math.floor(tetto / 2) : k ? Math.floor(+k[1].replace(',', '.') * 1000) : /^\d{1,9}$/.test(s.replace(/[. ]/g, '')) ? +s.replace(/[. ]/g, '') : 0; if (!(n > 0)) stop(cosa); return n }
  const segna = (u, c, q) => { if (!q) return; const m = C(u).mov ??= []; m.push([Date.now(), taglia(c, 24), q]); if (m.length > 30) m.splice(0, m.length - 30) }
  bot.segnaConto = (i, c, q) => { segna(bot.utente(i), c, q); salva(i) }

  /* gli interessi maturano da soli: si contano i giorni interi passati, al massimo sette */
  const matura = i => { const u = bot.utente(i), c = C(u), g = Math.min(7, Math.floor((Date.now() - c.t) / GIORNO)); if (g < 1) return 0; c.t = Date.now() - (Date.now() - c.t) % GIORNO; let n = 0; for (let k = 0; k < g; k++) n += Math.min(tipo(u)[3], Math.floor((u.banca + n) * tipo(u)[2] / 1000)); if (n) { u.banca += n; segna(u, 'interessi', n) } salva(i); return n }
  /* prestito scaduto: si riprende un po' alla volta da quello che si guadagna, mai tutto */
  const riscuoti = (u, guadagno) => { const p = C(u).prestito; if (!p || p.fino > Date.now() || guadagno < 20) return 0; const n = Math.min(p.q, Math.floor(guadagno / 2), u.soldi); if (n < 1) return 0; u.soldi -= n; p.q -= n; segna(u, 'rata del prestito', -n); if (p.q <= 0) delete C(u).prestito; return n }

  /* ogni comando che muove gemme finisce nell'estratto conto, col suo nome */
  const esegui = bot.esegui.bind(bot); bot.esegui = async m => {
    const u = m.u, prima = u ? (u.soldi || 0) + (u.banca || 0) : 0; if (u) matura(m.chi); const a = u ? u.soldi + u.banca : 0; void prima; const r = await esegui(m)
    if (u) { const q = u.soldi + u.banca - a, c = bot.alias.get(pulisci(m.testo.slice(P().length).trimStart().split(/\s/, 1)[0])); if (q && c && c.nome !== 'prestito' && c.nome !== 'ripaga') { segna(u, c.nome, q); const n = riscuoti(u, q); salva(m.chi); if (n) await m.rispondi(`🏦 Hai un prestito scaduto: ho trattenuto *${num(n)}* ${d}.${C(u).prestito ? ` Ne mancano *${num(C(u).prestito.q)}*.` : ' Adesso sei a posto!'}`) } }
    return r
  }

  const quadro = m => {
    const u = m.u, n = matura(m.chi), c = C(u), t = tipo(u), dopo = CONTI[c.g + 1], v = (c.vincoli || []), s = c.salva, domani = Math.min(t[3], Math.floor(u.banca * t[2] / 1000))
    return `🏦 *BANCA OSSESSION*\nConto *${t[0]}* di ${m.nome}\n\n👛 In tasca: *${num(u.soldi)}* ${d}${u.soldi >= 500 ? ' ⚠️ te le possono rubare' : ''}\n🏦 In banca: *${num(u.banca)}* ${d}\n📈 Interessi: *${(t[2] / 10).toString().replace('.', ',')}%* al giorno${domani ? `, domani *+${num(domani)}*` : ''}${n ? `\n✨ Appena maturati: *+${num(n)}*` : ''}${s ? `\n🐷 Salvadanaio «${s.n}»: *${num(s.q)}* su ${num(s.m)}\n${barra(s.q, s.m)}` : ''}${v.length ? `\n🔒 Vincolate: *${num(v.reduce((a, x) => a + x.q, 0))}* ${d}` : ''}${c.prestito ? `\n📄 Da restituire: *${num(c.prestito.q)}* ${d} ${c.prestito.fino > Date.now() ? `entro ${durata(c.prestito.fino - Date.now())}` : '⚠️ *scaduto*'}` : ''}${c.anti > Date.now() ? `\n🚨 Antifurto acceso ancora per ${durata(c.anti - Date.now())}` : ''}\n\n*Cosa puoi fare*\n▸ *${P()}deposita tutto* · al sicuro e con gli interessi\n▸ *${P()}prestito 1000* · fino a ${num(t[4])}\n▸ *${P()}vincolo 1000 7* · fermi una settimana, rendono di più\n▸ *${P()}salvadanaio 5000 motorino*\n▸ *${P()}antifurto* · protegge tasca e banca\n▸ *${P()}autodeposito on* · le gemme vanno in banca da sole\n▸ *${P()}presta @persona 1000* · presti tu, con gli interessi\n▸ *${P()}cercoprestito 1000* · lo chiedi al gruppo\n▸ *${P()}debiti* · chi deve a chi\n▸ *${P()}regala @persona 500* · un regalo con la dedica\n▸ *${P()}scassina @persona* · colpo al suo conto\n▸ *${P()}pinbanca* · PIN di sicurezza, nessun limite giornaliero\n▸ *${P()}estratto* · dove vanno le tue gemme${dopo ? `\n▸ *${P()}miglioraconto* · passi a ${dopo[0]} con ${num(dopo[1])} ${d}` : ''}`
  }
  bot.cmd(['banca', 'conto', 'mioconto', 'interessi', 'bancaossession'], { ...S, pausa: 4, desc: 'Il tuo conto: interessi, prestiti, salvadanaio e sicurezza' }, async m => {
    const t = quadro(m), u = m.u, c = C(u), tp = tipo(u)
    const f = await bot.carta?.bancaTelefono?.({
      nome: m.nome, conto: tp[0], tasca: u.soldi, banca: u.banca, totale: u.soldi + u.banca,
      interessi: `${(tp[2] / 10).toString().replace('.', ',')}% al giorno`,
      domani: Math.min(tp[3], Math.floor(u.banca * tp[2] / 1000)),
      prestito: c.prestito ? { q: c.prestito.q, scaduto: c.prestito.fino <= Date.now(), scadenza: durata(Math.max(0, c.prestito.fino - Date.now())) } : null,
      limitePrestito: tp[4], pin: haPin(u),
      vincolate: (c.vincoli || []).reduce((a, x) => a + x.q, 0),
      salvadanaio: c.salva || null,
      antifurto: c.anti > Date.now() ? durata(c.anti - Date.now()) : '',
      piede: `Deposita: ${P()}deposita tutto · Prestito: ${P()}prestito 1000 · Estratto: ${P()}estratto`
    }).catch(e => { bot.log('errore', 'banca: ' + e.message); return null })
    return m.rispondi(f ? { image: f, caption: `🏦 *Banca Ossession* · ${num(u.soldi + u.banca)} ${d}\n*${P()}deposita tutto* · *${P()}prestito* · *${P()}estratto*`, riserva: t, svelta: 20000 } : t)
  })
  bot.cmd(['estratto', 'estrattoconto', 'miemosse'], { ...S, pausa: 4, desc: 'Le ultime gemme entrate e uscite' }, m => { matura(m.chi); const l = (C(m.u).mov || []).slice(-14).reverse(); if (!l.length) return m.rispondi(`🧾 Ancora nessun movimento.\nComincia da qui: *${P()}paghetta*`); const s = Date.now() - 7 * GIORNO, z = (C(m.u).mov || []).filter(x => x[0] > s), e = z.filter(x => x[2] > 0).reduce((a, x) => a + x[2], 0), u = z.filter(x => x[2] < 0).reduce((a, x) => a - x[2], 0); return m.rispondi(`🧾 *I TUOI MOVIMENTI*\n\n${l.map(([t, c, q]) => `${q > 0 ? '🟢 +' : '🔴 −'}${num(Math.abs(q))} · ${c} · _${Date.now() - t < 6e4 ? 'adesso' : durata(Date.now() - t) + ' fa'}_`).join('\n')}\n\nUltimi movimenti: entrate *${num(e)}*, uscite *${num(u)}* ${d}`) })

  bot.cmd(['prestito', 'prestitobanca'], { ...S, pausa: 5, desc: 'La banca ti presta gemme: tre giorni per ridarle', uso: '1000' }, m => {
    const c = C(m.u), t = tipo(m.u); if (c.prestito) stop(`📄 Ne hai già uno: mancano *${num(c.prestito.q)}* ${d}.\nPer restituirle: *${P()}ripaga tutto*`); if (!m.resto) return m.rispondi(`📄 *PRESTITO*\nCon il conto ${t[0]} puoi chiedere fino a *${num(t[4])}* ${d}.\nHai tre giorni e restituisci il 10% in più.\n\nEsempio: *${P()}prestito 1000*`); if (manca(c.dopo) && !m.owner) stop(`⏳ Ne hai appena chiuso uno. Il prossimo tra *${durata(manca(c.dopo))}*.`)
    const n = cifra(m.resto, t[4], `Dimmi quanto: *${P()}prestito 1000*`); if (n < 100 || n > t[4]) stop(`Da 100 a *${num(t[4])}* ${d} con il tuo conto.`); const r = Math.ceil(n * 1.1); c.prestito = { q: r, fino: Date.now() + 3 * GIORNO }; m.u.soldi += n; segna(m.u, 'prestito', n); salva(m.chi); return m.rispondi(`📄 Eccoti *${num(n)}* ${d}, sono in tasca.\nEntro *tre giorni* ne restituisci *${num(r)}*: *${P()}ripaga tutto*\n\nSe scade, mi riprendo metà di quello che guadagni finché non siamo pari.`)
  })
  bot.cmd(['ripaga', 'restituisci', 'pagaprestito'], { ...S, desc: 'Restituisci il prestito, tutto o un pezzo', uso: 'tutto' }, m => { const c = C(m.u), p = c.prestito; if (!p) stop('👍 Non devi niente alla banca.'); const tot = m.u.soldi + m.u.banca, n = Math.min(p.q, cifra(m.resto || 'tutto', p.q, `Quanto? *${P()}ripaga 500* oppure *${P()}ripaga tutto*`), tot); if (n < 1) stop('💸 Non hai gemme, né in tasca né in banca.'); const b = Math.min(n, m.u.soldi); m.u.soldi -= b; m.u.banca -= n - b; p.q -= n; segna(m.u, 'prestito restituito', -n); if (p.q <= 0) { delete c.prestito; c.dopo = Date.now() + ATTESA } salva(m.chi); return m.rispondi(p.q > 0 ? `📄 Pagati *${num(n)}* ${d}. Ne mancano *${num(p.q)}*.` : `✅ Prestito chiuso. Sei una persona seria.`) })

  bot.cmd(['vincolo', 'vincola', 'investi'], { ...S, pausa: 4, desc: 'Gemme ferme per 3, 7 o 30 giorni: rendono di più', uso: '1000 7' }, m => {
    const c = C(m.u), l = c.vincoli ??= [], a = pulisci(m.resto); const pronti = l.filter(x => x.fino <= Date.now()); if (pronti.length) { c.vincoli = l.filter(x => x.fino > Date.now()); const q = pronti.reduce((s, x) => s + x.q + x.r, 0); m.u.banca += q; salva(m.chi); if (!a || /^ritira/.test(a)) return m.rispondi(`🔓 Vincolo finito: *${num(q)}* ${d} tornate in banca, di cui *${num(pronti.reduce((s, x) => s + x.r, 0))}* guadagnate.`) }
    if (/^(rompi|annulla)/.test(a)) { const x = c.vincoli.shift(); if (!x) stop('Non hai gemme vincolate.'); m.u.banca += Math.floor(x.q * .95); salva(m.chi); return m.rispondi(`🔨 Vincolo rotto prima del tempo: tornano *${num(Math.floor(x.q * .95))}* ${d}, il 5% resta alla banca.`) }
    const v = /^(.+?)\s+(?:per )?(3|7|30)(?: giorni| g)?$/.exec(a); if (!v) return m.rispondi(`🔒 *GEMME VINCOLATE*\n${c.vincoli.length ? c.vincoli.map(x => `▸ *${num(x.q)}* ${d}, diventano *${num(x.q + x.r)}* tra ${durata(x.fino - Date.now())}`).join('\n') : 'Non ne hai.'}\n\nLe tiri fuori dalla banca e non le tocchi per un po’:\n${Object.entries(VINCOLI).map(([g, p]) => `▸ *${g} giorni*: +${p}%`).join('\n')}\n\nEsempio: *${P()}vincolo 1000 7*\nPer riprenderle prima, perdendo il 5%: *${P()}vincolo rompi*`)
    if (c.vincoli.length >= 3) stop('🔒 Al massimo tre vincoli insieme.'); const n = cifra(v[1], Math.min(20000, m.u.banca), 'Quante gemme?'); if (n < 100) stop('Minimo 100 gemme.'); if (n > 20000) stop(`Al massimo *20.000* ${d} per volta.`); if (n > m.u.banca) stop(`🏦 In banca hai *${num(m.u.banca)}* ${d}. Prima mettile lì: *${P()}deposita tutto*`); const r = Math.floor(n * VINCOLI[v[2]] / 100); m.u.banca -= n; c.vincoli.push({ q: n, r, fino: Date.now() + v[2] * GIORNO }); salva(m.chi); return m.rispondi(`🔒 *${num(n)}* ${d} fermi per *${v[2]} giorni*.\nQuando finisce diventano *${num(n + r)}*. Per riprenderle: *${P()}vincolo*`)
  })

  bot.cmd(['salvadanaio', 'porcellino', 'risparmi'], { ...S, pausa: 3, desc: 'Metti da parte per un obiettivo: se ci arrivi c’è un premio', uso: '5000 motorino' }, m => {
    const c = C(m.u), a = pulisci(m.resto), s = c.salva; if (/^(rompi|spacca|svuota)/.test(a)) { if (!s) stop('🐷 Non hai un salvadanaio.'); m.u.soldi += s.q; delete c.salva; salva(m.chi); return m.rispondi(`🔨 *CRACK!* ${num(s.q)} ${d} tornate in tasca.${s.q < s.m ? ' Peccato, ci stavi arrivando.' : ''}`) }
    if (!s) { const x = /^(\S+)\s*(.*)$/s.exec(m.resto.trim()); if (!x) return m.rispondi(`🐷 *IL SALVADANAIO*\nScegli a quanto vuoi arrivare e per cosa:\n*${P()}salvadanaio 5000 motorino*\n\nPoi ci metti dentro qualcosa ogni tanto. Se arrivi in fondo dopo almeno tre giorni la banca aggiunge il *10%*. Nessuno te lo può rubare.`); const n = cifra(x[1], 0, `Così: *${P()}salvadanaio 5000 motorino*`); if (n < 500 || n > 100000) stop('Da 500 a 100.000 gemme.'); c.salva = { t: Date.now(), m: n, q: 0, n: taglia((x[2] || 'un sogno').replace(/[*_~`@\n]/g, ' ').trim(), 30) || 'un sogno' }; salva(m.chi); return m.rispondi(`🐷 Salvadanaio aperto per *${c.salva.n}*: si arriva a *${num(n)}* ${d}.\nPer metterci qualcosa: *${P()}salvadanaio metti 200*`) }
    const v = /^(?:metti|aggiungi|\+)?\s*(.+)$/.exec(a); if (!a) return m.rispondi(`🐷 *${s.n}*\n${num(s.q)} su ${num(s.m)} ${d}\n${barra(s.q, s.m)}\n\n*${P()}salvadanaio metti 200* · *${P()}salvadanaio rompi*`)
    const n = Math.min(cifra(v[1], m.u.soldi, `Così: *${P()}salvadanaio metti 200*`), s.m - s.q); if (n > m.u.soldi || !m.u.soldi) stop(`👛 In tasca hai *${num(m.u.soldi)}* ${d}.`); m.u.soldi -= n; s.q += n; if (s.q < s.m) { salva(m.chi); return m.rispondi(`🐷 +${num(n)}! *${num(s.q)}* su ${num(s.m)}\n${barra(s.q, s.m)}`) } const pr = Date.now() - s.t >= 3 * GIORNO ? Math.min(3000, Math.floor(s.m * .1)) : 0; m.u.banca += s.m + pr; delete c.salva; salva(m.chi); return m.scrivi(`🎉 ${m.tag} ha riempito il salvadanaio per *${s.n}*!\n*${num(s.m)}* ${d}${pr ? ` più *${num(pr)}* di premio` : ''}, tutto in banca.${pr ? '' : '\n_Troppo in fretta per il premio: servono almeno tre giorni._'}`, { menziona: [m.chi] })
  })

  bot.cmd(['miglioraconto', 'contooro', 'upgradeconto'], { ...S, desc: 'Un conto migliore: più interessi, prestiti e sicurezza' }, m => { const c = C(m.u), x = CONTI[c.g + 1]; if (!x) return m.rispondi('💠 Hai già il conto Diamante: più in alto non si va.'); if (!/^(si|ok|compra|vai)$/.test(pulisci(m.resto))) return m.rispondi(`🏦 *CONTI*\n${CONTI.map((y, k) => `${k === c.g ? '👉' : '▸'} *${y[0]}* · ${y[1] ? num(y[1]) + ' ' + d : 'gratis'}\n    interessi ${(y[2] / 10).toString().replace('.', ',')}%, prestito fino a ${num(y[4])}${y[5] ? `, più difficile da scassinare` : ''}`).join('\n')}\n\nPer passare a ${x[0]}: *${P()}miglioraconto si*`); if (m.u.soldi + m.u.banca < x[1]) stop(`Servono *${num(x[1])}* ${d}, ne hai *${num(m.u.soldi + m.u.banca)}*.`); matura(m.chi); const b = Math.min(x[1], m.u.banca); m.u.banca -= b; m.u.soldi -= x[1] - b; c.g++; salva(m.chi); return m.scrivi(`🏦 ${m.tag} adesso ha il conto *${x[0]}*! Complimenti.`, { menziona: [m.chi] }) })

  /* ---------- ladri e antifurto ---------- */
  const COSTO = u => Math.max(150, Math.min(3000, Math.floor((u.soldi + u.banca) * .02))); bot.antifurto = i => (bot.db.leggi('utente', i)?.conto?.anti || 0) > Date.now()
  bot.cmd(['antifurto', 'allarme'], { ...S, desc: 'Per 24 ore nessuno può rubarti niente' }, m => { const c = C(m.u), n = COSTO(m.u); if (c.anti > Date.now()) return m.rispondi(`🚨 È già acceso, ancora per *${durata(c.anti - Date.now())}*.`); if (m.u.soldi + m.u.banca < n) stop(`🚨 Costa *${num(n)}* ${d}.`); const b = Math.min(n, m.u.soldi); m.u.soldi -= b; m.u.banca -= n - b; c.anti = Date.now() + GIORNO; salva(m.chi); return m.rispondi(`🚨 *Antifurto acceso* per 24 ore, ti è costato *${num(n)}* ${d}.\nNiente furti in tasca e niente colpi al conto.\n\nSe rubi tu, si spegne.`) })
  const spegne = m => { const c = C(m.u); if (c.anti > Date.now()) { c.anti = 0; return '\n🔕 Il tuo antifurto si è spento.' } return '' }
  bot.spegneAntifurto = spegne
  bot.cmd(['scassina', 'svaligia', 'colpoconto'], { ...S, gruppo: 1, desc: 'Prova a entrare nel conto in banca di qualcuno', uso: '@persona' }, m => {
    const i = m.persona(); if (i === m.chi) stop('🏦 Per i tuoi soldi basta *preleva*.'); if (bot.isIo(i)) stop('🤖 Il mio conto è a prova di voi.'); const v = bot.utente(i), f = manca(m.u.cd.scassina); if (f && !m.owner) stop(`⏳ Ti stanno ancora cercando. Riprova tra *${durata(f)}*.`); if (v.banca < 500) stop(`🏦 *${bot.nome(i)}* in banca ha meno di 500 gemme: non vale il rischio.${v.soldi >= 100 ? `\nIn tasca però ne ha: *${P()}ruba* e lo tagghi.` : ''}`); if (m.u.soldi + m.u.banca < 300) stop(`Per provarci servono almeno 300 ${d}: se ti prendono paghi.`)
    m.u.cd.scassina = Date.now() + ATTESA; const t = { menziona: [i] }, off = spegne(m); if (bot.antifurto(i)) { const n = Math.min(300, m.u.soldi + m.u.banca), b = Math.min(n, m.u.soldi); m.u.soldi -= b; m.u.banca -= n - b; salva(m.chi); return m.rispondi(`🚨 *SUONA L’ALLARME!* ${tag(i)} aveva l’antifurto.\nScappi e perdi *${num(n)}* ${d}.${off}`, t) }
    if (caso(100) < 32 - tipo(v)[5]) { const n = Math.min(5000, Math.floor(v.banca * tra(4, 10) / 100)); v.banca -= n; m.u.soldi += n; bot.segnaConto(i, 'colpo in banca', -n); return m.rispondi(`🧨 *COLPO RIUSCITO!* Hai aperto la cassetta di ${tag(i)} e preso *${num(n)}* ${d}.\nSono in tasca tua: mettile al sicuro.${off}`, t) }
    const n = Math.min(m.u.soldi + m.u.banca, tra(300, 800)), b = Math.min(n, m.u.soldi); m.u.soldi -= b; m.u.banca -= n - b; v.banca += n; bot.segnaConto(i, 'risarcimento', n); salva(m.chi); return m.rispondi(`🚓 *Preso!* La cassaforte di ${tag(i)} non si è aperta.\nGli paghi *${num(n)}* ${d} di danni.${off}`, t)
  })

  /* ---------- banca sicura: PIN personale, conferma in privato, recupero del proprietario ---------- */
  const aiutoPin = m => {
    const { soglia, obbligo } = soglie(bot), p = m.u.pinbanca
    return `🔐 *BANCA SICURA*\nPIN: *${haPin(m.u) ? 'impostato' : 'non impostato'}*${p?.fino > Date.now() ? ` · 🔒 bloccato ancora per ${durata(p.fino - Date.now())}` : ''}\n\nSopra *${num(soglia)}* ${d} (bonifici, regali, prestiti a persone e prelievi) ti chiedo il PIN *in privato*: in gruppo non va mai scritto.\nSenza PIN, sopra *${num(obbligo)}* ${d} in una volta non si muove niente finché non lo imposti.\nVerso altre persone: *nessun limite giornaliero*, con il PIN mandi quanto vuoi, saldo permettendo.\n\nIn privato con me:\n▸ *${P()}pinbanca imposta 1234* · scegli il PIN (4-6 cifre)\n▸ *${P()}pinbanca cambia 1234 5678* · vecchio e nuovo\n▸ *${P()}pinbanca togli 1234* · lo togli col PIN attuale\n▸ *${P()}pinbanca stato* · come sei messo\n\nIl PIN non lo vedo e non lo salvo in chiaro: se lo dimentichi, il proprietario può azzerarlo e ne scegli uno nuovo.`
  }
  bot.cmd(['pinbanca', 'bancasicura', 'sicurezzabanca'], { ...S, pausa: 3, desc: 'PIN della banca: imposta, cambia, togli e stato (in privato)', uso: 'imposta 1234' }, async m => {
    const a = pulisci(m.arg[0] || 'stato')
    /* recupero del proprietario: solo lui, solo in privato, senza mai vedere il PIN di nessuno */
    if (a === 'recupero' || a === 'azzera' || a === 'sblocca') {
      if (!m.owner) stop('🔒 Questo lo può fare solo il proprietario del bot.')
      if (m.gruppo) stop('🔐 Fallo in privato con me, non nel gruppo.')
      const i = m.persona(false); if (!i) stop(`Chi? *${P()}pinbanca ${a} @persona* oppure il suo numero.`)
      if (!haPin(bot.utente(i))) return m.rispondi(`🔐 ${bot.nome(i)} non ha nessun PIN impostato.`)
      if (a === 'sblocca') { sbloccaPin(bot, i); return m.rispondi(`🔓 Sbloccato il PIN di *${bot.nome(i)}*: il PIN resta il suo, può riprovare subito.`) }
      togliPin(bot, i)
      return m.rispondi(`🔐 PIN di *${bot.nome(i)}* azzerato. Non l'ho mai visto e non te lo posso dire: digli di impostarne uno nuovo in privato con *${P()}pinbanca imposta*.`)
    }
    if (a === 'stato' || a === 'aiuto' || !m.arg.length) return m.rispondi(aiutoPin(m))
    if (!['imposta', 'cambia', 'togli', 'rimuovi'].includes(a)) stop(`Non ho capito. Guarda *${P()}pinbanca stato*`)
    if (m.gruppo) stop('🔐 Il PIN si imposta, si cambia e si toglie solo *in privato* con me, mai nel gruppo dove lo vedono tutti.\nSe hai appena scritto il tuo PIN qui, cambialo in privato appena puoi.')
    if (a === 'imposta') {
      if (haPin(m.u)) stop(`🔐 Hai già un PIN. Per cambiarlo: *${P()}pinbanca cambia* seguito dal PIN vecchio e da quello nuovo.`)
      impostaPin(bot, m, m.arg[1])
      await m.rispondi('🔐 *PIN impostato.* Da adesso, sopra la soglia, bonifici, regali, prestiti e prelievi si confermano qui in privato.\nNon dirlo a nessuno: nemmeno a me serve saperlo.')
      await bot.emetti?.('traguardo', m, 'cassaforte')
      return
    }
    if (!haPin(m.u)) stop(`🔐 Non hai nessun PIN. Impostalo con *${P()}pinbanca imposta* seguito da 4-6 cifre tue.`)
    verificaPin(bot, m, m.arg[1]) // sbagliato = tentativo contato, come per le conferme
    if (a === 'cambia') { impostaPin(bot, m, m.arg[2]); return m.rispondi('🔐 *PIN cambiato.* Quello vecchio non vale più.') }
    togliPin(bot, m.chi)
    return m.rispondi(`🔓 PIN tolto. Occhio: sopra *${num(soglie(bot).obbligo)}* ${d} in una volta ti chiederò di rimetterlo.`)
  })
  bot.cmd(['conferma'], { ...S, pausa: 2, desc: 'Confermi in privato, col PIN, un\'operazione sopra la soglia', uso: '1234' }, async m => {
    if (m.gruppo) stop('🔐 La conferma col PIN si fa *in privato* con me, mai nel gruppo.\nSe hai appena scritto il tuo PIN qui, cambialo in privato: *' + P() + 'pinbanca cambia*')
    const a = pulisci(m.arg[0] || '')
    if (a === 'annulla') return m.rispondi(annullaConferma(m) ? '🚫 Operazione annullata. Non si è mosso niente.' : 'Non c\'era niente da annullare.')
    if (!confermaInAttesa(m)) stop('🔐 Non c\'è nessuna operazione in attesa di conferma, o sono passati più di 5 minuti.\nRifai l\'operazione nel gruppo e poi conferma subito qui.')
    if (!/^\d{4,6}$/.test(m.arg[0] || '')) stop(`🔐 Scrivi *${P()}conferma* seguito dal tuo PIN di 4-6 cifre. Per annullare: *${P()}conferma annulla*`)
    return m.rispondi(await confermaPin(bot, m, m.arg[0]))
  })
}
