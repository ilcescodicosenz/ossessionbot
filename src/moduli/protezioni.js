import { INTERRUTTORI, stop } from '../core.js'
import { SINONIMI } from './vecchi.js'
import { tag, taglia, durata, pulisci, tra, mescola, num } from '../util.js'

const LINK = {
  antilink: /(?:chat\.whatsapp\.com\/(?:invite\/)?[a-z0-9]{10,}|wa\.me\/join)/i,
  antitiktok: /(?:\b|\.)tiktok\.com\//i,
  antiinsta: /(?:instagram\.com|instagr\.am|ig\.me)\//i,
  antitelegram: /(?:\bt\.me|telegram\.me|telegram\.dog)\//i,
  antiyoutube: /(?:youtube\.com|youtu\.be)\//i,
  antifacebook: /(?:facebook\.com|fb\.(?:com|me|watch))\//i,
  antitwitter: /(?:\btwitter\.com|(?:^|[\s/.])x\.com)\//i,
  antidiscord: /(?:discord\.gg|discord(?:app)?\.com\/invite)\//i,
  antitwitch: /twitch\.tv\//i,
  antilinktutti: /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(?:com|it|net|org|me|gg|io|app|link|shop|xyz|online|site|info|ly|tv|eu)(?:\/\S*)?(?=\s|$)/i,
}
/* i canali: non sono un altro gruppo, quindi niente cacciata, ma un avvertimento con scritto il perché */
const CANALE = /(?:whatsapp\.com\/channel\/|wa\.me\/channel)/i, daCanale = c => { for (const v of Object.values(c || {})) { const x = v?.contextInfo?.forwardedNewsletterMessageInfo; if (x) return { nome: String(x.newsletterName || '').replace(/[*_~`@\n]/g, ' ').replace(/https?:\S+|\S+\.\w{2,}\S*/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) } } return null }
const VOLGARI = / (?:cazz\w*|coglion\w*|stronz\w*|vaffan\w*|affanculo|fanculo|fancul\w*|puttan\w*|troi[ae]|zoccol[ae]|merd[ae]\w*|minchi\w*|figli[oa] di puttana|bastard[oaie]|porco d+io|dio cane|dio porco|porca madonna|froci[oa]?|ricchion[ei]|pompin\w*|rottincul\w*|testa di cazzo) /
const TIPI = { antiaudio: 'audioMessage', antisticker: 'stickerMessage', antifoto: 'imageMessage', antivideo: 'videoMessage', antifile: 'documentMessage' }
// toglie i trucchi per nascondere i link: caratteri invisibili, spazi attorno ai punti, "punto"
const smaschera = t => t.normalize('NFKC').replace(/[\u200b-\u200f\u2060-\u2064\ufeff\u00ad]/g, '')
const strizza = t => t.replace(/\s*(?:\(|\[)?(?:\bpunto\b|\bdot\b)(?:\)|\])?\s*/gi, '.').replace(/\s*([./])\s*/g, '$1')

const ADULTI = /\b(?:[\w-]+\.)*(?:pornhub|xvideos|xnxx|xhamster|redtube|youporn|onlyfans|chaturbate|stripchat|brazzers|spankbang|rule34|hentai\w*|\w*porn\w*)\.[a-z]{2,}\b/i
export default bot => {
  /* --- punizioni --- */
  bot.ammonisci = async (chat, id, motivo, da = 'bot') => {
    const c = bot.chat(chat), w = bot.membro(chat, id)
    w.warn = w.warn.filter(x => Date.now() - x.t < 30 * 864e5); w.warn.push({ t: Date.now(), motivo, da })
    /* un admin non si caccia da solo con gli avvertimenti: va in muto per un'ora */
    if (w.warn.length >= c.maxwarn && bot.ioAdmin(chat) && bot.isAdmin(chat, id) && !bot.isOwner(id)) { w.warn = []; (c.muti ??= {})[id] = Date.now() + 36e5; bot.db.tocca('chat', chat); return bot.manda(chat, `🔇 ${tag(id)}, ${c.maxwarn} avvertimenti su ${c.maxwarn}: un’ora di silenzio, anche se è admin.\n📝 ${motivo}`, { menziona: [id] }) }
    if (w.warn.length >= c.maxwarn && bot.ioAdmin(chat) && !bot.isAdmin(chat, id)) {
      if (await bot.chiedePermesso(chat, da, id, 'kick', `${c.maxwarn} avvertimenti su ${c.maxwarn}. ${motivo}`)) { w.warn.pop(); return }
      w.warn = []; await bot.azione(chat, id, 'remove', `${c.maxwarn} avvertimenti su ${c.maxwarn}, l’ultimo: ${motivo}`); bot.log('espulso', `${bot.nome(id)}: ${motivo}`)
      return bot.manda(chat, `🚫 ${tag(id)} rimosso: ${c.maxwarn} avvertimenti su ${c.maxwarn}.\n📝 Ultimo motivo: ${motivo}`, { menziona: [id] })
    }
    const prima = w.warn.slice(0, -1).slice(-3), resta = c.maxwarn - w.warn.length
    return bot.manda(chat, `⚠️ ${tag(id)} avvertimento *${w.warn.length}/${c.maxwarn}*\n📝 *Perché:* ${motivo}${prima.length ? `\n\nPrima: ${prima.map(x => taglia(x.motivo, 50)).join(' · ')}` : ''}${resta === 1 && !bot.isAdmin(chat, id) ? '\n\n🚨 *Al prossimo si esce dal gruppo.*' : ''}`, { menziona: [id] })
  }
  /* perché ho cancellato, detto una volta sola ogni dieci minuti per persona e motivo: chiaro, senza riempire il gruppo */
  const detti = new Map(), spiega = async (m, cosa) => { const k = m.chat + '|' + m.chi + '|' + cosa; if (Date.now() - (detti.get(k) || 0) < 6e5) return; detti.set(k, Date.now()); if (detti.size > 2000) detti.clear(); await bot.manda(m.chat, `🧹 ${m.tag} ${cosa}.`, { menziona: [m.chi] }).catch(() => { }) }
  /* il link di questo stesso gruppo non è pubblicità: si riconosce dal codice, anche se è scritto storto */
  const codiceMio = new Map(), codici = m => { const t = strizza(smaschera(`${m.testo || ''} ${m.cont?.extendedTextMessage?.matchedText || ''}`)), l = [...t.matchAll(/chat\.whatsapp\.com\/(?:invite\/)?([a-z0-9]{10,})/gi)].map(x => x[1]); if (m.cont?.groupInviteMessage?.inviteCode) l.push(m.cont.groupInviteMessage.inviteCode); return [...new Set(l)] }
  const mioLink = async m => { const l = codici(m); if (!l.length) return false; if (m.cont?.groupInviteMessage?.groupJid === m.chat && l.length === 1) return true; let mio = bot.gruppi.get(m.chat)?.inviteCode; if (!mio) { const v = codiceMio.get(m.chat); if (v?.fino > Date.now()) mio = v.c; else { mio = await bot.sock?.groupInviteCode?.(m.chat).catch(() => ''); codiceMio.set(m.chat, { c: mio, fino: Date.now() + 6e5 }) } } return !!mio && l.every(c => c === mio) }
  const punisci = async (m, motivo) => {
    /* chi pubblica nello stato del gruppo in chat non lascia traccia: va detto, se no sembra che il bot se lo sia inventato */
    const dove = m.raw.isGroupStatus ? ', messo nello stato del gruppo: in chat non si vede' : ''
    bot.conta.bloccati++; bot.log('protezione', `${m.nome} in ${bot.gruppi.get(m.chat)?.subject || 'gruppo'}: ${motivo}`)
    await bot.cancella(m)
    if (/^ha (?:inoltrato un messaggio da|mandato il link di) un canale/.test(motivo)) return bot.ammonisci(m.chat, m.chi, `${motivo}. Qui la pubblicità ai canali non si fa${dove}`)
    /* chi è appena entrato e pubblicizza un altro gruppo è uno spammer: fuori subito, senza i tre avvertimenti */
    if (motivo === 'link di un altro gruppo' && m.c.punizione !== 'elimina' && bot.pattoAttivo?.(m.chat) && Date.now() - (m.mb.entrato || 0) < 864e5) { const fatto = await bot.azione(m.chat, m.chi, 'remove', 'entrato/a per spammare link' + dove).then(() => true, () => false); if (fatto) return bot.manda(m.chat, `🚫 ${m.tag} è entrato/a per spammare link${dove}. Tolto/a dal bot.`, { menziona: [m.chi] }) }
    if (m.c.punizione === 'kick') { await bot.azione(m.chat, m.chi, 'remove', motivo + dove).catch(() => { }); return bot.manda(m.chat, `🚫 ${m.tag} rimosso: ${motivo}${dove}`, { menziona: [m.chi] }) }
    if (m.c.punizione === 'warn') return bot.ammonisci(m.chat, m.chi, motivo + dove)
    return spiega(m, `ho cancellato il messaggio: ${motivo}${dove}`)
  }
  const raffica = bot.raffica = new Map()
  /** ritorna il motivo se il messaggio va fermato */
  const controlla = m => {
    const { on } = m.c, t = smaschera(m.testo)
    if (on.antitrava) {
      const segni = (m.testo.match(/[\u0300-\u036f\u0483-\u0489\u0e31-\u0e4e\u200e\u200f\u202a-\u202e\u2066-\u2069]/g) || []).length
      if (m.testo.length > 12000 || segni > 250 || m.citati.length > 1100) return 'messaggio blocca-telefono'
    }
    const url = [m.cont?.extendedTextMessage?.matchedText, m.cont?.groupInviteMessage && 'chat.whatsapp.com/invite/xxxxxxxxxxxx'].filter(Boolean).join(' ')
    if (on.antiadulti && ADULTI.test(t + ' ' + url)) return 'link a siti per adulti'
    if (on.anticanali && !m.c.esenti?.includes(m.chi)) { const x = daCanale(m.cont); if (x) return `ha inoltrato un messaggio da un canale${x.nome ? ` («${x.nome}»)` : ''}`; if (CANALE.test(t + ' ' + url) || CANALE.test(strizza(t))) return 'ha mandato il link di un canale' }
    if (!m.c.esenti?.includes(m.chi)) for (const k of ['antilink', 'antitiktok', 'antiinsta', 'antitelegram', 'antiyoutube', 'antifacebook', 'antitwitter', 'antidiscord', 'antitwitch', 'antilinktutti'])
      if (on[k] && (LINK[k].test(t + ' ' + url) || k !== 'antilinktutti' && LINK[k].test(strizza(t)))) return { antilink: 'link di un altro gruppo', antitiktok: 'link TikTok', antiinsta: 'link Instagram', antitelegram: 'link Telegram', antilinktutti: 'i link non sono ammessi' }[k] || 'link ' + { antiyoutube: 'YouTube', antifacebook: 'Facebook', antitwitter: 'di X', antidiscord: 'Discord', antitwitch: 'Twitch' }[k]
    if (on.antiparolacce && VOLGARI.test(' ' + pulisci(t).replace(/[0@1!34$5]/g, c => ({ 4: 'a', 0: 'o', '@': 'a', 1: 'i', '!': 'i', 3: 'e', $: 's', 5: 's' })[c]).replace(/[^a-z]+/g, ' ').replace(/([a-z])\1{2,}/g, '$1$1') + ' ')) return 'parolaccia'
    if (on.antiparole && m.c.parole.length) { const p = ' ' + pulisci(t).replace(/[^a-z0-9]+/g, ' ') + ' '; if (m.c.parole.some(x => p.includes(' ' + x + ' '))) return 'parola vietata' }
    if (on.antitagall && !m.c.esenti?.includes(m.chi) && (m.tuttiTaggati || m.citati.length > 15)) return 'troppi tag insieme'
    if (on.antibot && /^(BAE5|3EB0(?=.{0,14}$)|B24E|FELZ|NEK0|SUKI)/.test(m.raw.key.id || '') && !m.raw.key.fromMe) return 'altro bot'
  }
  bot.controlla = controlla
  bot.ogniMessaggio(async m => {
    if (!m.gruppo || m.raw.key.fromMe) return
    const { c } = m, posso = bot.ioAdmin(m.chat)
    if (!posso || m.vip) return
    const at = c.attesa[m.chi]
    if (at) {
      if (m.testo.trim() === at.r) { delete c.attesa[m.chi]; await m.reagisci('✅'); await bot.emetti('entrato', m.chat, m.chi) }
      else { await m.reagisci('❌').catch(() => { }); await bot.cancella(m) }
      return false
    }
    const con = m.cont?.[m.tipo || Object.keys(m.cont || {})[0]] ?? m.cont?.extendedTextMessage, ctx = con?.contextInfo || m.cont?.extendedTextMessage?.contextInfo
    const vietato = c.on.antisondaggi && Object.keys(m.cont || {}).some(k => k.startsWith('pollCreationMessage')) ? 'qui i sondaggi non sono ammessi' : c.on.antivistasingola && (con?.viewOnce || Object.keys(m.raw.message || {}).some(k => k.startsWith('viewOnceMessage'))) ? 'qui le foto e i video che si vedono una volta non sono ammessi' : c.on.antiinoltri && ctx?.isForwarded ? 'qui i messaggi inoltrati non sono ammessi' : ''
    if (vietato) { await bot.cancella(m); await spiega(m, `ho cancellato il messaggio: ${vietato}`); return false }
    for (const k in TIPI) if (c.on[k] && m.tipo === TIPI[k]) { await bot.cancella(m); await spiega(m, `ho cancellato il messaggio: qui niente ${{ antiaudio: 'audio', antisticker: 'sticker', antifoto: 'foto', antivideo: 'video', antifile: 'documenti' }[k]}`); return false }
    if (c.slow && m.mb.ultimo && Date.now() - m.mb.ultimo < c.slow * 1000) { await bot.cancella(m); await spiega(m, `ho cancellato il messaggio: qui si scrive un messaggio ogni ${c.slow} secondi`); return false }
    const motivo = controlla(m); if (motivo && !(motivo === 'link di un altro gruppo' && await mioLink(m))) { await punisci(m, motivo); return false }
    if (c.on.antispam) {
      const k = m.chat + m.chi, r = raffica.get(k) || { t: [], ids: [] }, ora = Date.now(); raffica.set(k, r)
      r.t = r.t.filter(x => ora - x < 7000); r.t.push(ora)
      if (r.t.length === 6) await spiega(m, 'rallenta un attimo: troppi messaggi di fila, al prossimo ti tocca il silenzio')
      if (r.t.length === 8) {
        c.muti[m.chi] = ora + 5 * 6e4; await bot.cancella(m); bot.conta.bloccati++
        await bot.manda(m.chat, `🔇 ${m.tag} silenziato 5 minuti per spam.`, { menziona: [m.chi] }); return false
      }
      if (raffica.size > 3000) raffica.clear()
    }
  }, true)

  /* modificare un messaggio per infilarci un link non funziona */
  bot.su('modificato', async raw => {
    if (!raw.key.remoteJid?.endsWith('@g.us') || raw.key.fromMe) return
    const m = bot.prepara(raw); if (m.gruppo && !m.owner && m.c.muti?.[m.chi] > Date.now()) return void await bot.zittisci(m); if (!m.gruppo || m.vip || !bot.ioAdmin(m.chat)) return
    const motivo = controlla(m); if (motivo && !(motivo === 'link di un altro gruppo' && await mioLink(m))) await punisci(m, motivo + ' (messaggio modificato)')
  })

  /* --- messaggi eliminati --- */
  const visti = new Map()
  bot.ogniMessaggio(async m => {
    if (!m.gruppo || !m.c.on.antielimina || m.raw.key.fromMe || m.cont.viewOnceMessage || !m.testo) return
    visti.set(m.raw.key.id, { chat: m.chat, chi: m.chi, testo: m.testo }); if (visti.size > 2000) visti.delete(visti.keys().next().value)
  })
  bot.su('eliminato', async (chiave, da) => {
    const v = visti.get(chiave.id); if (!v || !bot.chat(v.chat).on.antielimina) return
    visti.delete(chiave.id); if (da && bot.id(da) !== v.chi) return // cancellato da un admin: resta cancellato
    await bot.manda(v.chat, `🗑️ ${tag(v.chi)} ha cancellato:\n\n${v.testo}`, { menziona: [v.chi] })
  })

  /* --- ingressi, uscite, promozioni --- */
  const danni = new Map()
  bot.su('membri', async ({ id, author, participants, action }) => {
    const c = bot.chat(id), ids = participants.map(p => bot.id(p.id)), a = author && bot.id(author)
    if (c.spento || bot.bacheca(id)) return
    if (action === 'add') {
      const estranei = c.on.soloprefissi ? ids.filter(i => { const n = bot.numero(i); return n && !c.prefissi.some(p => n.startsWith(p)) && !bot.isOwner(i) && !bot.isIo(i) }) : []
      const banditi = ids.filter(i => bot.db.leggi('bandito', i) || c.ban?.[i])
      const fuori = [...new Set([...estranei, ...banditi])]
      if (fuori.length && bot.ioAdmin(id)) { await bot.azione(id, fuori, 'remove', banditi.length ? 'era bandito/a' : 'prefisso straniero'); bot.conta.bloccati += fuori.length; bot.log('protezione', `${fuori.length} ingressi rifiutati`) }
      for (const i of ids.filter(x => !fuori.includes(x) && !bot.isIo(x))) {
        bot.membro(id, i).entrato = Date.now()
        if (c.on.captcha && bot.ioAdmin(id) && !(a && a !== i && bot.isAdmin(id, a))) {
          const x = tra(2, 9), y = tra(1, 9), r = String(x + y); c.attesa[i] = { r, fine: Date.now() + 5 * 6e4 }
          await bot.manda(id, `👋 Ciao ${tag(i)}! Prima di scrivere dimostra che sei una persona:\n\n🧮 Quanto fa *${x} + ${y}*?\n\nHai 5 minuti.`, { menziona: [i] })
        } else await bot.emetti('entrato', id, i)
      }
    }
    if (action === 'remove') for (const i of ids) { delete c.attesa[i]; delete c.muti[i]; if (!a || !bot.isIo(a)) await bot.emetti('uscito', id, i) }
    if (c.on.avvisi && a && !bot.isIo(a) && (action === 'promote' || action === 'demote'))
      await bot.manda(id, `${action === 'promote' ? '👑 Nuovo admin' : '📉 Non è più admin'}: ${ids.map(tag).join(' ')}\nDeciso da ${tag(a)}`, { menziona: [...ids, a] })
    /* antinuke */
    if (c.on.antinuke && a && !ids.includes(a) && (action === 'remove' || action === 'demote') && !bot.isIo(a) && !bot.isOwner(a) && !(c.fidati || []).includes(a)) {
      const k = id + a, ora = Date.now(), d = (danni.get(k) || []).filter(x => ora - x < 6e4); ids.forEach(() => d.push(ora)); danni.set(k, d)
      if (d.length >= 5) {
        danni.delete(k); let esito = 'non sono admin e non posso fermarlo'
        if (bot.ioAdmin(id)) try { await bot.azione(id, a, 'demote', 'antinuke: toglieva troppe persone'); c.chiusoFino = Date.now() + 9e5; await bot.sock.groupSettingUpdate(id, 'announcement'); { const g = bot.gruppi.get(id); if (g) g.announce = true } esito = 'poteri tolti e gruppo chiuso' + (bot.sempreAperto?.(id) ? ' per 15 minuti' : '') } catch { esito = 'ha creato il gruppo: WhatsApp non mi lascia fermarlo' }
        bot.log('antinuke', `${bot.nome(a)}: ${esito}`)
        await bot.manda(id, `🚨 *ANTINUKE* 🚨\n${tag(a)} ha rimosso troppe persone in un minuto.\n➡️ ${esito}.\n\nPer riaprire: ${bot.cfg.prefisso}aperto`, { menziona: [a] })
        await bot.avvisaOwner(`🚨 Antinuke in *${bot.gruppi.get(id)?.subject}*: ${bot.nome(a)} — ${esito}`)
      }
    }
  })
  bot.avvisaOwner = async t => { for (const n of bot.cfg.proprietari.slice(0, 2)) await bot.manda(n + '@s.whatsapp.net', t).catch(() => { }) }

  /* la foto profilo: mai più di otto secondi, e per dieci minuti non la richiede. Se non arriva i giochi vanno avanti col disegno */
  const viste = new Map(); bot.foto = id => {
    const v = viste.get(id); if (v && v.t > Date.now()) return v.p
    let t; const p = Promise.race([(async () => { const u = await bot.sock.profilePictureUrl(id, 'image'); if (!u) return null; const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); return r.ok ? Buffer.from(await r.arrayBuffer()) : null })().catch(() => null), new Promise(r => { t = setTimeout(() => r(null), 8000) })]).finally(() => clearTimeout(t)), x = { p, t: Date.now() + 6e5 }
    viste.delete(id); viste.set(id, x); if (viste.size > 60) viste.delete(viste.keys().next().value); p.then(b => { if (!b) x.t = Date.now() + 6e4 }); return p
  }

  /* --- scadenze: captcha, silenziati, admin a tempo, orario notturno --- */
  bot.ogniMinuto(async () => {
    const ora = Date.now(), { ora: hm } = bot.oraLocale()
    for (const [id, c] of bot.db.tutti('chat')) {
      if (!bot.gruppi.has(id) || c.spento) continue
      for (const [i, a] of Object.entries(c.attesa || {})) if (a.fine < ora) { delete c.attesa[i]; bot.db.tocca('chat', id); if (bot.parte(id, i) && bot.ioAdmin(id)) { await bot.azione(id, i, 'remove', 'non ha risposto al controllo d’ingresso').catch(() => { }); await bot.manda(id, `🚪 ${tag(i)} rimosso: non ha risposto alla verifica.`, { menziona: [i] }) } }
      for (const [i, f] of Object.entries(c.muti || {})) if (f < ora) { delete c.muti[i]; bot.db.tocca('chat', id) }
      for (const [i, f] of Object.entries(c.tempadmin || {})) if (f < ora) { delete c.tempadmin[i]; bot.db.tocca('chat', id); if (bot.isAdmin(id, i)) { await bot.azione(id, i, 'demote', 'admin a tempo scaduto').catch(() => { }); await bot.manda(id, `⌛ ${tag(i)} non è più admin: tempo scaduto.`, { menziona: [i] }) } }
      if (c.notte && bot.ioAdmin(id) && !bot.sempreAperto?.(id)) {
        const { chiudi, apri } = c.notte, dorme = chiudi < apri ? hm >= chiudi && hm < apri : hm >= chiudi || hm < apri
        if (c.notte.dorme !== dorme) {
          c.notte.dorme = dorme; bot.db.tocca('chat', id)
          await bot.sock.groupSettingUpdate(id, dorme ? 'announcement' : 'not_announcement')
          await bot.manda(id, dorme ? `🌙 Il gruppo chiude. Si riapre alle *${apri}*. Buonanotte!` : '☀️ Buongiorno! Il gruppo è di nuovo aperto.')
        }
      }
    }
  })

  /* --- chiamate --- */
  const chiamato = new Map()
  bot.su('chiamata', async call => {
    if (!bot.cfg.rifiutaChiamate || call.status !== 'offer' || call.isGroup) return
    const id = bot.id(call.from); if (bot.isOwner(id)) return
    await bot.sock.rejectCall(call.id, call.from)
    if (bot.cfg.privatoAltri && Date.now() - (chiamato.get(id) || 0) > 36e5) { chiamato.set(id, Date.now()); await bot.manda(call.from, '📵 Sono un bot, non posso rispondere alle chiamate. Scrivimi pure!') }
  })

  /* --- comandi --- */
  const cambia = v => async m => {
    const ks = m.arg.map(pulisci).map(k => SINONIMI[k] || k).filter(k => Object.hasOwn(INTERRUTTORI, k))
    if (!m.arg.length) return bot.alias.get('funzioni').fai(m)
    if (!ks.length) stop(`Dimmi cosa ${v ? 'attivare' : 'disattivare'}. Esempio: *${bot.cfg.prefisso}${v ? 'attiva' : 'disattiva'} antilink*\nElenco completo: *${bot.cfg.prefisso}funzioni*`)
    ks.forEach(k => { m.c.on[k] = v })
    await m.rispondi(ks.map(k => `${v ? '🟢' : '🔴'} *${k}* ${v ? 'attivo' : 'spento'}\n${INTERRUTTORI[k][0]}`).join('\n\n') + (v && ks.some(k => k.startsWith('anti') || k === 'captcha' || k === 'soloprefissi') && !bot.ioAdmin(m.chat) ? '\n\n⚙️ Per funzionare devo essere admin.' : '') + (v && ks.some(k => k.startsWith('anti') && !['antinuke', 'antielimina'].includes(k)) ? '\n\nℹ️ Agli admin non si applica: se lo provi da admin non succede niente.' : '') + (v && ks.includes('antielimina') ? '\n\n👁️ Avviso per tutti: da ora i messaggi cancellati vengono rimandati nel gruppo.' : ''))
  }
  bot.cmd(['attiva', 'on', 'enable'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Accende una funzione', uso: 'antilink' }, cambia(true))
  bot.cmd(['disattiva', 'disabilita', 'off', 'disable'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Spegne una funzione', uso: 'antilink' }, cambia(false))
  bot.cmd(['funzioni', 'infostato', 'impostazioni'], { cat: 'protezioni', gruppo: 1, desc: 'Cosa è acceso e cosa è spento' }, m => m.rispondi(`⚙️ *FUNZIONI DEL GRUPPO*\n\n${Object.entries(INTERRUTTORI).map(([k, [d]]) => `${m.c.on[k] ? '🟢' : '🔴'} *${k}*\n     ${d}`).join('\n')}\n\nPer cambiare: *${bot.cfg.prefisso}attiva nome* oppure *${bot.cfg.prefisso}disattiva nome*`))
  bot.cmd(['punizione'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Cosa succede a chi sgarra: elimina, warn o kick', uso: 'warn' }, m => { const p = pulisci(m.arg[0]); if (!['elimina', 'warn', 'kick'].includes(p)) stop('Scegli: *elimina* (cancella e basta), *warn* (avvertimento) o *kick* (fuori subito).'); m.c.punizione = p; return m.rispondi(`✅ Punizione impostata: *${p}*`) })
  bot.cmd(['maxwarn'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Dopo quanti avvertimenti si viene rimossi', uso: '3' }, m => { const n = +m.arg[0]; if (!(n >= 1 && n <= 10)) stop('Scrivi un numero da 1 a 10.'); m.c.maxwarn = n; return m.rispondi(`✅ Fuori dopo *${n}* avvertimenti.`) })
  bot.cmd(['prefissi'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Prefissi telefonici ammessi', uso: '39 41' }, m => { const p = m.arg.map(a => a.replace(/\D/g, '')).filter(a => a && a.length < 5); if (p.length) m.c.prefissi = p; return m.rispondi(`🌍 Prefissi ammessi: ${m.c.prefissi.map(x => '+' + x).join(', ')}\n${m.c.on.soloprefissi ? '🟢 Controllo attivo' : `🔴 Controllo spento: accendilo con ${bot.cfg.prefisso}attiva soloprefissi`}`) })
  bot.cmd(['vieta', 'aggiungiparola'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Vieta una o più parole', uso: 'parola1 parola2' }, m => { if (!m.arg.length) stop('Scrivi le parole da vietare.'); m.c.parole = [...new Set([...m.c.parole, ...m.arg.map(a => pulisci(a).replace(/[^a-z0-9]/g, '')).filter(Boolean)])].slice(0, 300); m.c.on.antiparole = true; return m.rispondi(`🤐 Parole vietate: ${m.c.parole.length}. Il filtro è attivo.`) })
  bot.cmd(['permetti', 'togliparola'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Toglie una parola vietata', uso: 'parola' }, m => { const v = m.arg.map(pulisci); m.c.parole = m.c.parole.filter(p => !v.includes(p)); return m.rispondi('✅ Fatto. Restano ' + m.c.parole.length + ' parole vietate.') })
  bot.cmd(['parolevietate'], { cat: 'protezioni', gruppo: 1, admin: 1, desc: 'Elenco delle parole vietate' }, m => m.rispondi(m.c.parole.length ? '🤐 ' + m.c.parole.join(', ') : 'Nessuna parola vietata.'))
  bot.cmd(['fidato'], { cat: 'protezioni', gruppo: 1, owner: 1, desc: 'Admin che l’antinuke ignora (rifallo per toglierlo)', uso: '@persona' }, m => { const i = m.persona(), f = m.c.fidati ??= []; const x = f.indexOf(i); x < 0 ? f.push(i) : f.splice(x, 1); return m.rispondi(`${x < 0 ? '🤝 Ora mi fido di' : '✂️ Non mi fido più di'} ${tag(i)}`, { menziona: [i] }) })
}
