// Le chat del numero del bot nella cartella «Archiviate» di WhatsApp: controlla quali lo sono già, archivia le altre, e lo rifà da solo.
import { stop } from '../core.js'
import { attendi, num, pulisci, taglia, tra } from '../util.js'
export default bot => {
  const P = () => bot.cfg.prefisso, O = { cat: 'proprietario', owner: 1 }, S = () => bot.db.doc('sistema', 'archivio'), MEZZORA = 18e5
  bot.attesaArchivio = [1500, 3000]
  /* niente stati, canali e liste; della community conta la bacheca, non il contenitore */
  const valida = j => /@(g\.us|lid|s\.whatsapp\.net)$/.test(j) && !/^(0|status)@/.test(j) && !bot.gruppi.get(j)?.isCommunity
  const X = j => bot.db.doc('posta', bot.id(j)), segna = (j, x) => { j = bot.norma(j); if (!valida(j)) return null; const d = X(j); d.j = j; Object.assign(d, x); return d }
  /** quello che dice WhatsApp: chat nuove, archiviate o tirate fuori */
  bot.chatViste = l => { for (const c of l || []) { if (!c?.id) continue; const x = {}; if (typeof c.archived === 'boolean') x.a = c.archived; segna(c.id, x) } }
  /** l'ultimo messaggio di ogni chat: WhatsApp lo vuole insieme alla richiesta */
  bot.chatScritta = raw => { const k = raw?.key; if (!k?.remoteJid || !k.id) return; const d = segna(k.remoteJid, { k: { remoteJid: k.remoteJid, id: k.id, fromMe: !!k.fromMe, ...(k.participant ? { participant: bot.norma(k.participant) } : {}) }, t: Number(raw.messageTimestamp) || Math.floor(Date.now() / 1000) }); /* con questa opzione del telefono, un messaggio nuovo tira fuori la chat */ if (d && bot.sock?.authState?.creds?.accountSettings?.unarchiveChats) d.a = false }
  /* il bot è passato su un altro numero: quello che era archiviato sul vecchio non vale più. Si riparte da zero, tenendo solo le chat in cui si è scritto adesso */
  const stessoNumero = () => {
    const n = String(bot.sock?.user?.id || bot.stato.io || '').split(/[:@]/)[0]; if (!n || S().io === n) return true
    const poco = Date.now() / 1000 - 7200; for (const [k, d] of bot.db.tutti('posta')) if ((d.t || 0) > poco) { d.a = false; d.ta = 0; bot.db.tocca('posta', k) } else bot.db.elimina('posta', k)
    Object.assign(S(), { io: n, letto: 0, ko: 0 }); bot.db.tocca('sistema', 'archivio'); bot.log('archivio', 'Numero nuovo: ricontrollo tutte le chat'); return false
  }
  const tutte = () => { for (const [id, g] of bot.gruppi) if (!g.isCommunity) segna(id, {}); return bot.db.tutti('posta').filter(([, d]) => d.j && valida(d.j) && (!d.j.endsWith('@g.us') || bot.gruppi.has(d.j) || d.a !== undefined || d.k)) }
  const nome = d => { const g = bot.gruppi.get(d.j)?.subject; if (g) return g.normalize('NFKC'); if (d.j.endsWith('@g.us')) return 'un vecchio gruppo'; const u = bot.db.leggi('utente', bot.id(d.j))?.nome, n = bot.numero(d.j); return u || (n ? '+' + n : 'una chat privata') }
  /** chiede a WhatsApp l'elenco vero, così sa cosa è già archiviato anche dal telefono */
  const leggi = async () => { const k = bot.sock?.authState?.keys; if (!k?.set || !bot.sock.resyncAppState) return false; S().letto = Date.now(); bot.db.tocca('sistema', 'archivio'); await k.set({ 'app-state-sync-version': { regular_low: null } }); await bot.sock.resyncAppState(['regular_low'], false); await attendi(bot.attesaArchivio[0]); return true }
  const una = async (d, si) => { d.ta = Date.now(); await bot.sock.chatModify({ archive: si, lastMessages: { lastMessageTimestamp: Math.max(d.t || 0, Math.floor(Date.now() / 1000)), messages: d.k ? [{ key: d.k, timestamp: d.t }] : [] } }, d.j); d.a = si; bot.db.tocca('posta', bot.id(d.j)) }
  /* chi c'è dentro: di una chat privata l'ultimo messaggio, di un gruppo solo nome e quanti sono */
  const riga = d => { const g = bot.gruppi.get(d.j); if (g) return `👥 *${taglia(nome(d), 40)}*, ${bot.membri(d.j).length} persone${bot.ioAdmin(d.j) ? ', sono admin' : ''}`; if (d.j.endsWith('@g.us')) return `👥 *${nome(d)}*`; const u = bot.db.leggi('utente', bot.id(d.j))?.nome, n = bot.numero(d.j), x = bot.ultimaLettera?.(d.j); return `👤 *${taglia(u || 'Senza nome', 30)}*${n ? ` +${n}` : ''}${x ? `\n     ${x}` : ''}` }
  let occupato = false
  /** una chat sola, quando lo chiede il proprietario */
  bot.archiviaChat = async j => { const d = segna(j, {}); if (!d) throw Error('chat non valida'); await una(d, true) }
  const giro = async (l, si) => { let ok = 0, ko = '', fila = 0; for (const [i, [, d]] of l.entries()) { if (i) await attendi(tra(...bot.attesaArchivio)); try { await una(d, si); ok++; fila = 0 } catch (e) { ko = e.message; bot.log('errore', 'archivio: ' + e.message); if (++fila >= 3) break } } return { ok, ko } }
  const perche = e => /state key/i.test(e) ? 'Il telefono del bot non ha ancora dato il permesso al bot. Apri WhatsApp su quel telefono, lascialo aperto un minuto e riprova.' : /429|rate|overlimit/i.test(e) ? 'WhatsApp mi chiede di rallentare. Le altre le faccio da solo più tardi.' : `WhatsApp ha risposto: ${taglia(e, 80)}. Ci riprovo da solo più tardi.`
  const stato = l => { const si = l.filter(([, d]) => d.a), no = l.filter(([, d]) => !d.a); return `🗄️ Già archiviate: *${num(si.length)}*\n📥 Ancora fuori: *${num(no.length)}*${no.length ? `\n${no.slice(0, 15).map(([, d]) => `▸ ${taglia(nome(d), 40)}`).join('\n')}${no.length > 15 ? `\n…e altre ${no.length - 15}` : ''}` : ''}` }

  bot.cmd(['archivia', 'archiviatutto', 'archivio'], { ...O, desc: 'Mette tutte le chat e i gruppi del bot in «Archiviate»', uso: 'stato (oppure on, off, togli)' }, async m => {
    const a = pulisci(m.arg[0]); if (['on', 'off'].includes(a)) { bot.cfg.archivia = a === 'on'; bot.salvaCfg(); return m.rispondi(a === 'on' ? '🗄️ Da adesso archivio da solo ogni chat nuova.' : '📥 Non archivio più da solo. Quelle già archiviate restano lì.') }
    if (a && !['stato', 'togli', 'tutto', 'tutte'].includes(a)) stop(`Così:\n*${P()}archivia* · archivia tutto adesso\n*${P()}archivia stato* · cosa è già archiviato\n*${P()}archivia togli* · le rimette fuori\n*${P()}archivia on* / *off* · da solo sì o no`)
    if (occupato) stop('⏳ Lo sto già facendo, finisco e ti dico.'); if (!bot.sock?.chatModify) stop('📵 Non sono collegato a WhatsApp.'); occupato = true
    try {
      stessoNumero(); let letto = false; try { letto = await leggi() } catch (e) { bot.log('errore', 'elenco archiviate: ' + e.message) } const l = tutte(), nota = letto ? '' : '\n\n⚠️ WhatsApp non mi ha dato l’elenco completo: vedo i gruppi e le chat in cui ho visto messaggi.'
      if (a === 'stato') return await m.rispondi(`${stato(l)}\n\nDa solo: *${bot.cfg.archivia === false ? 'no' : 'sì'}*${nota}`)
      const via = a === 'togli', da = l.filter(([, d]) => via ? d.a : !d.a); if (via) { bot.cfg.archivia = false; bot.salvaCfg() } if (!da.length) return await m.rispondi((via ? '📥 Non c’è niente da tirare fuori.' : `🗄️ Sono già tutte archiviate: *${l.length}*.`) + nota)
      if (da.length > 12) await m.rispondi(`🗄️ Ne ho *${da.length}* da ${via ? 'tirare fuori' : 'archiviare'}. Vado piano per non insospettire WhatsApp, ci metto circa ${Math.ceil(da.length * 2.5 / 60)} min.`)
      const r = await giro(da, !via); return await m.rispondi(`${via ? `📥 Tirate fuori: *${r.ok}*. Da adesso non archivio più da solo.` : `🗄️ Archiviate adesso: *${r.ok}*\n${da.filter(([, d]) => d.a).slice(0, 15).map(([, d]) => riga(d)).join('\n')}${r.ok > 15 ? `\n…e altre ${r.ok - 15}` : ''}\n\nErano già archiviate: *${l.length - da.length}*\n\n💌 Chi ha scritto e cosa: *${P()}posta*\n✍️ Per rispondere: *${P()}rispondi 1* e il testo`}${r.ok < da.length ? `\n⚠️ Non riuscite: *${da.length - r.ok}*. ${perche(r.ko)}` : ''}${nota}`)
    } finally { occupato = false; bot.db.salva() }
  })

  /* da solo: la prima volta legge l'elenco, poi archivia le chat nuove, poche per volta */
  let prima = 0; bot.archiviaDaSolo = async () => {
    if (bot.cfg.archivia === false || occupato || bot.stato.fase !== 'acceso' || !bot.sock?.chatModify) return; if (!prima) { prima = Date.now(); return } stessoNumero(); if ((S().ko || 0) > Date.now()) return; occupato = true
    try { if (Date.now() - (S().letto || 0) > 24 * 36e5) await leggi().catch(e => bot.log('errore', 'elenco archiviate: ' + e.message)); const l = tutte().filter(([, d]) => !d.a && Date.now() - (d.ta || 0) > MEZZORA).slice(0, 5); if (!l.length) return; const r = await giro(l, true); if (r.ok) bot.log('archivio', `Archiviate da solo: ${r.ok}`); if (r.ko) { S().ko = Date.now() + 2 * MEZZORA; bot.db.tocca('sistema', 'archivio') } } finally { occupato = false }
  }
  /* parte in sottofondo: non deve far aspettare gli altri lavori del minuto */
  /* numero cambiato: si presenta al proprietario, così la chat privata esiste e si vede subito se i messaggi gli arrivano */
  bot.ogniMinuto(() => { if (bot.stato.fase !== 'acceso' || !bot.pronto2 || stessoNumero()) return; const dove = [...bot.gruppi].filter(([c, g]) => !g.isCommunity && !bot.bacheca?.(c)), no = dove.filter(([c]) => !bot.ioAdmin(c)).length; return bot.avvisaOwner(`👋 *Sono ${bot.cfg.nome}* e adesso ti scrivo da questo numero: salvalo.\n\n👥 Gruppi: *${dove.length}*${no ? `, in *${no}* non sono admin` : ''}\n🤫 Le risposte dei giochi arrivano qui. Per controllare: *${P()}risposte stato*\n🗄️ Le chat le archivio da solo, poche per volta.`) })
  bot.ogniMinuto(() => { bot.archiviaDaSolo().catch(e => bot.guasto('archivio', e)) })
}
