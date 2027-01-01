import { INTERRUTTORI, stop } from '../core.js'
import { SINONIMI } from './vecchi.js'
import { tag, taglia, durata, pulisci, tra, mescola, num } from '../util.js'

/* dominio vero, con i suoi sottodomini e i link corti: «vt.tiktok.com» sì, «evilinstagram.com» e «instagram.com.evil.com» no.
   Vale anche senza https e senza la barra finale: «guarda instagram.com» è un link lo stesso. */
/* tempo per rispondere alla verifica d’ingresso: largo, così chi entra di notte o non guarda subito il telefono non viene buttato fuori. Intanto non può scrivere altro */
const TEMPO_VERIFICA = 12 * 36e5
const host = (...d) => new RegExp(`(?:^|[^a-z0-9.-])(?:https?://)?(?:[a-z0-9-]+\\.)*(?:${d.join('|')})(?:[/:?#\\s]|$)`, 'i')
const LINK = {
  antilink: host('chat\\.whatsapp\\.com/(?:invite/)?[a-z0-9]{10,}'),
  antitiktok: host('tiktok\\.com'),
  antiinsta: host('instagram\\.com', 'instagr\\.am', 'ig\\.me'),
  antitelegram: new RegExp(host('t\\.me', 'telegram\\.(?:me|dog|org)').source + '|tg://', 'i'),
  antiyoutube: host('youtube\\.com', 'youtube-nocookie\\.com', 'youtu\\.be'),
  antifacebook: host('facebook\\.com', 'facebook\\.watch', 'fb\\.(?:com|me|watch|gg)'),
  antitwitter: host('twitter\\.com', 'x\\.com', 't\\.co'),
  antidiscord: host('discord\\.gg', 'discord(?:app)?\\.com/invite'),
  antitwitch: host('twitch\\.tv'),
  antilinktutti: /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(?:com|it|net|org|me|gg|io|app|link|shop|xyz|online|site|info|ly|tv|eu|co|dev)(?:\/\S*)?(?=\s|$)/i,
}
/* i canali: non sono un altro gruppo, quindi niente cacciata, ma un avvertimento con scritto il perché */
const CANALE = host('whatsapp\\.com/channel', 'wa\\.me/channel'), daCanale = c => { for (const v of Object.values(c || {})) { const x = v?.contextInfo?.forwardedNewsletterMessageInfo; if (x) return { nome: String(x.newsletterName || '').replace(/[*_~`@\n]/g, ' ').replace(/https?:\S+|\S+\.\w{2,}\S*/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) } } return null }
const VOLGARI = / (?:cazz\w*|coglion\w*|stronz\w*|vaffan\w*|affanculo|fanculo|fancul\w*|puttan\w*|troi[ae]|zoccol[ae]|merd[ae]\w*|minchi\w*|figli[oa] di puttana|bastard[oaie]|porco d+io|dio cane|dio porco|porca madonna|froci[oa]?|ricchion[ei]|pompin\w*|rottincul\w*|testa di cazzo) /
const TIPI = { antiaudio: 'audioMessage', antisticker: 'stickerMessage', antifoto: 'imageMessage', antivideo: 'videoMessage', antifile: 'documentMessage' }
// toglie i trucchi per nascondere i link: caratteri invisibili, spazi attorno ai punti, "punto"
const smaschera = t => t.normalize('NFKC').replace(/[\u200b-\u200f\u2060-\u2064\ufeff\u00ad]/g, '')
const strizza = t => t.replace(/\s*(?:\(|\[)?(?:\bpunto\b|\bdot\b)(?:\)|\])?\s*/gi, '.').replace(/\s*([./])\s*/g, '$1')

const ACCORCIATI = host('bit\\.ly', 'tinyurl\\.com', 'cutt\\.ly', 'rebrand\\.ly', 'shorturl\\.at', 'rb\\.gy', 'is\\.gd', 'v\\.gd', 'ow\\.ly', 'buff\\.ly', 'goo\\.gl', 'lnkd\\.in', 's\\.id', 'trib\\.al', 'bl\\.ink')
/* Instagram vero si può mandare: solo instagram.com e sottodomini legittimi. I falsi (evilinstagram.com,
   instagram.com.evil.example) e gli accorciati non vengono tolti dal controllo, quindi restano bloccati. */
const INSTAGRAM_VERO = /(?<![a-z0-9.-])(?:https?:\/\/)?(?:[a-z0-9-]+\.)*instagram\.com(?=[\/:?#\s]|$)(?:\/\S*)?/gi
const senzaInstagram = t => String(t || '').replace(INSTAGRAM_VERO, ' ')
const FALSO_INSTAGRAM = /(?<![a-z0-9.-])(?:https?:\/\/)?(?:[a-z0-9-]+\.)*[a-z0-9-]*instagram[a-z0-9-]*(?:\.[a-z0-9-]+)+/i
const ADULTI = /\b(?:[\w-]+\.)*(?:pornhub|xvideos|xnxx|xhamster|redtube|youporn|onlyfans|chaturbate|stripchat|brazzers|spankbang|rule34|hentai\w*|\w*porn\w*)\.[a-z]{2,}\b/i
export default bot => {
  /* --- punizioni --- */
  bot.ammonisci = async (chat, id, motivo, da = 'bot') => {
    const c = bot.chat(chat), w = bot.membro(chat, id)
    w.warn = w.warn.filter(x => Date.now() - x.t < 30 * 864e5); w.warn.push({ t: Date.now(), motivo, da })
    bot.registraAdmin(chat, da, id, 'warn', motivo)
    /* un admin non si caccia da solo con gli avvertimenti: va in muto per un'ora */
    if (w.warn.length >= c.maxwarn && bot.ioAdmin(chat) && bot.isAdmin(chat, id) && !bot.isOwner(id)) { w.warn = []; (c.muti ??= {})[id] = Date.now() + 36e5; bot.db.tocca('chat', chat); bot.registraAdmin(chat, 'bot', id, 'mute', `${c.maxwarn} avvertimenti su ${c.maxwarn}: ${motivo}`); return bot.manda(chat, `🔇 ${tag(id)}, ${c.maxwarn} avvertimenti su ${c.maxwarn}: un’ora di silenzio, anche se è admin.\n📝 ${motivo}`, { menziona: [id] }) }
    if (w.warn.length >= c.maxwarn && bot.ioAdmin(chat) && !bot.isAdmin(chat, id)) {
      if (await bot.chiedePermesso(chat, da, id, 'kick', `${c.maxwarn} avvertimenti su ${c.maxwarn}. ${motivo}`)) { w.warn.pop(); return }
      w.warn = []; await bot.azione(chat, id, 'remove', `${c.maxwarn} avvertimenti su ${c.maxwarn}, l’ultimo: ${motivo}`); bot.log('espulso', `${bot.nome(id)}: ${motivo}`); bot.registraAdmin(chat, da, id, 'kick', `${c.maxwarn} avvertimenti su ${c.maxwarn}, l’ultimo: ${motivo}`)
      return bot.manda(chat, `🚫 ${tag(id)} rimosso: ${c.maxwarn} avvertimenti su ${c.maxwarn}.\n📝 Ultimo motivo: ${motivo}\n⚖️ Se è un errore, può scrivermi in privato *${bot.cfg.prefisso}contesta* entro 7 giorni.`, { menziona: [id] })
    }
    const prima = w.warn.slice(0, -1).slice(-3), resta = c.maxwarn - w.warn.length
    return bot.manda(chat, `⚠️ ${tag(id)} avvertimento *${w.warn.length}/${c.maxwarn}*\n📝 *Perché:* ${motivo}${prima.length ? `\n\nPrima: ${prima.map(x => taglia(x.motivo, 50)).join(' · ')}` : ''}${resta === 1 && !bot.isAdmin(chat, id) ? '\n\n🚨 *Al prossimo si esce dal gruppo.*' : ''}\n⚖️ Se è un errore: *${bot.cfg.prefisso}contesta*`, { menziona: [id] })
  }
  /* perché ho cancellato, detto una volta sola ogni dieci minuti per persona e motivo: chiaro, senza riempire il gruppo */
  const detti = new Map(), spiega = async (m, cosa) => { const k = m.chat + '|' + m.chi + '|' + cosa; if (Date.now() - (detti.get(k) || 0) < 6e5) return; detti.set(k, Date.now()); if (detti.size > 2000) detti.clear(); await bot.manda(m.chat, `🧹 ${m.tag} ${cosa}.`, { menziona: [m.chi] }).catch(() => { }) }
  /* il link di questo stesso gruppo non è pubblicità: si riconosce dal codice, anche se è scritto storto */
  const codiceMio = new Map(), codici = m => { const t = strizza(smaschera(`${m.testo || ''} ${m.cont?.extendedTextMessage?.matchedText || ''}`)), l = [...t.matchAll(/chat\.whatsapp\.com\/(?:invite\/)?([a-z0-9]{10,})/gi)].map(x => x[1]); if (m.cont?.groupInviteMessage?.inviteCode) l.push(m.cont.groupInviteMessage.inviteCode); return [...new Set(l)] }
  const mioLink = async m => { const l = codici(m); if (!l.length) return false; if (m.cont?.groupInviteMessage?.groupJid === m.chat && l.length === 1) return true; let mio = bot.gruppi.get(m.chat)?.inviteCode; if (!mio) { const v = codiceMio.get(m.chat); if (v?.fino > Date.now()) mio = v.c; else { mio = await bot.sock?.groupInviteCode?.(m.chat).catch(() => ''); codiceMio.set(m.chat, { c: mio, fino: Date.now() + 6e5 }) } } return !!mio && l.every(c => c === mio) }
  const avvisati = new Map(), avvisaLinkSpam = async (m, motivo, esito) => {
    const k = m.chat + '|' + m.chi + '|' + motivo + '|' + esito
    if (Date.now() - (avvisati.get(k) || 0) < 6e5) return
    avvisati.set(k, Date.now()); if (avvisati.size > 1000) avvisati.clear()
    const gruppo = bot.gruppi.get(m.chat)?.subject || 'un gruppo'
    await bot.avvisaOwner?.(`🚩 *Link spam fermato* in *${gruppo}*\n👤 ${m.nome || bot.nome(m.chi)}\n📝 Motivo: ${motivo}\n➡️ Esito: ${esito}\n\nNon ho ripubblicato il link: non aprirlo. Se è spam o virus, segnala e blocca la persona su WhatsApp. Dettagli in gruppo con *${bot.cfg.prefisso}logadmin*; se è un errore può contestare con *${bot.cfg.prefisso}contesta*. Se il link d’invito gira troppo, cambialo con *${bot.cfg.prefisso}nuovolink*.`).catch(() => { })
  }
  const LINK_SPAM = /link di un altro gruppo|link di un canale|inoltrato un messaggio da un canale|link a siti per adulti|link accorciato|i link non sono ammessi|link (?:TikTok|Instagram|Telegram|YouTube|Facebook|di X|Discord|Twitch)/
  const punisci = async (m, motivo) => {
    /* chi pubblica nello stato del gruppo in chat non lascia traccia: va detto, se no sembra che il bot se lo sia inventato */
    const dove = m.raw.isGroupStatus ? ', messo nello stato del gruppo: in chat non si vede' : ''
    bot.conta.bloccati++; bot.log('protezione', `${m.nome} in ${bot.gruppi.get(m.chat)?.subject || 'gruppo'}: ${motivo}`)
    await bot.cancella(m)
    const linkSpam = LINK_SPAM.test(motivo), nuovo = !!m.mb.entrato && Date.now() - m.mb.entrato < 864e5
    let volte = 0
    if (linkSpam && nuovo) {
      const s = m.mb.linkSpam && Date.now() - m.mb.linkSpam.t < 864e5 ? m.mb.linkSpam : { n: 0, t: Date.now() }
      s.n++; s.t = Date.now(); m.mb.linkSpam = s; volte = s.n; bot.db.tocca('membro', m.chat + '|' + m.chi)
    }
    const chiaro = /link di un altro gruppo|link di un canale|inoltrato un messaggio da un canale|link a siti per adulti|link accorciato/.test(motivo)
    /* niente approvazione e niente quarantena: si guarda il comportamento. Nuovo membro + link spam chiaro, oppure ripetizione: fuori, con motivo e contestazione.
       Il prefisso telefonico da solo non conta mai. Se gli admin hanno scelto punizione=elimina, resta solo cancellazione/avviso. */
    if (linkSpam && nuovo && m.c.punizione !== 'elimina' && (chiaro || volte >= 2)) {
      const perche = chiaro && volte < 2 ? 'entrato/a per spammare link' : 'link spam ripetuto da nuovo membro'
      const fatto = await bot.azione(m.chat, m.chi, 'remove', perche + ': ' + motivo + dove).then(() => true, () => false)
      if (fatto) {
        bot.registraAdmin(m.chat, 'bot', m.chi, 'kick', perche + ': ' + motivo + dove)
        await avvisaLinkSpam(m, motivo + dove, 'messaggio cancellato e persona rimossa')
        return bot.manda(m.chat, `🚫 ${m.tag} è entrato/a per spammare link${dove}: ${motivo}. Tolto/a dal bot.\n🚩 Non aprite link così: segnalate e bloccate su WhatsApp.\n⚖️ Se è un errore, può scrivermi in privato *${bot.cfg.prefisso}contesta* entro 7 giorni.`, { menziona: [m.chi] })
      }
    }
    if (/^ha (?:inoltrato un messaggio da|mandato il link di) un canale/.test(motivo)) { if (nuovo) await avvisaLinkSpam(m, motivo + dove, 'messaggio cancellato e avvertimento'); return bot.ammonisci(m.chat, m.chi, `${motivo}. Qui la pubblicità ai canali non si fa${dove}`) }
    if (m.c.punizione === 'kick') { await bot.azione(m.chat, m.chi, 'remove', motivo + dove).catch(() => { }); bot.registraAdmin(m.chat, 'bot', m.chi, 'kick', motivo + dove); if (linkSpam) await avvisaLinkSpam(m, motivo + dove, 'messaggio cancellato e persona rimossa'); return bot.manda(m.chat, `🚫 ${m.tag} rimosso: ${motivo}${dove}\n⚖️ Se è un errore, può scrivermi in privato *${bot.cfg.prefisso}contesta* entro 7 giorni.`, { menziona: [m.chi] }) }
    if (m.c.punizione === 'warn') { if (linkSpam && nuovo) await avvisaLinkSpam(m, motivo + dove, volte >= 2 ? 'messaggio cancellato, ripetizione registrata' : 'messaggio cancellato e avvertimento'); return bot.ammonisci(m.chat, m.chi, motivo + dove) }
    bot.registraAdmin(m.chat, 'bot', m.chi, 'protezione', motivo + dove)
    if (linkSpam && nuovo) await avvisaLinkSpam(m, motivo + dove, 'messaggio cancellato')
    return spiega(m, `ho cancellato il messaggio: ${motivo}${dove}`)
  }
  const raffica = bot.raffica = new Map()
  /* gancio antiporno: oggi nel bot non c’è un controllo immagini affidabile già configurato (l’IA foto serve a descrivere, con chiave facoltativa:
     non è una moderazione). Quindi resta spento e .attiva antiporno lo dice chiaro, senza fingere. Se un domani ci sarà un provider vero,
     basta assegnare bot.controllaImmagine = async ({ dati, tipo, chat, chi }) => ({ vietata: true, motivo: '…' }): la foto non viene salvata. */
  bot.controllaImmagine ??= null
  /** ritorna il motivo se il messaggio va fermato */
  const controlla = (m, salta = new Set()) => {
    const { on } = m.c, t = smaschera(m.testo)
    if (on.antitrava) {
      const segni = (m.testo.match(/[\u0300-\u036f\u0483-\u0489\u0e31-\u0e4e\u200e\u200f\u202a-\u202e\u2066-\u2069]/g) || []).length
      if (m.testo.length > 12000 || segni > 250 || m.citati.length > 1100) return 'messaggio blocca-telefono'
    }
    const url = [m.cont?.extendedTextMessage?.matchedText, m.cont?.groupInviteMessage && 'chat.whatsapp.com/invite/xxxxxxxxxxxx'].filter(Boolean).join(' ')
    if (on.antiadulti && ADULTI.test(t + ' ' + url)) return 'link a siti per adulti'
    if (on.anticanali && !m.c.esenti?.includes(m.chi)) { const x = daCanale(m.cont); if (x) return `ha inoltrato un messaggio da un canale${x.nome ? ` («${x.nome}»)` : ''}`; if (CANALE.test(t + ' ' + url) || CANALE.test(strizza(t))) return 'ha mandato il link di un canale' }
    if ((on.antilink || on.antilinktutti) && !m.c.esenti?.includes(m.chi) && (ACCORCIATI.test(t + ' ' + url) || ACCORCIATI.test(strizza(t)))) return 'link accorciato sospetto'
    if (!m.c.esenti?.includes(m.chi)) for (const k of ['antilink', 'antitiktok', 'antiinsta', 'antitelegram', 'antiyoutube', 'antifacebook', 'antitwitter', 'antidiscord', 'antitwitch', 'antilinktutti']) {
      /* con antiinsta spento Instagram passa anche se antilinktutti blocca gli altri link: tolgo solo gli Instagram veri dal testo generico,
         così un altro link nello stesso messaggio viene comunque fermato */
      const testo = k === 'antilinktutti' && !on.antiinsta ? senzaInstagram(strizza(t) + ' ' + url) : t + ' ' + url
      if (!salta.has(k) && on[k] && (LINK[k].test(testo) || k === 'antilinktutti' && !on.antiinsta && FALSO_INSTAGRAM.test(testo) || k !== 'antilinktutti' && LINK[k].test(strizza(t)))) return { antilink: 'link di un altro gruppo', antitiktok: 'link TikTok', antiinsta: 'link Instagram', antitelegram: 'link Telegram', antilinktutti: 'i link non sono ammessi (Instagram si può mandare)' }[k] || 'link ' + { antiyoutube: 'YouTube', antifacebook: 'Facebook', antitwitter: 'di X', antidiscord: 'Discord', antitwitch: 'Twitch' }[k]
    }
    if (on.antiparolacce && VOLGARI.test(' ' + pulisci(t).replace(/[0@1!34$5]/g, c => ({ 4: 'a', 0: 'o', '@': 'a', 1: 'i', '!': 'i', 3: 'e', $: 's', 5: 's' })[c]).replace(/[^a-z]+/g, ' ').replace(/([a-z])\1{2,}/g, '$1$1') + ' ')) return 'parolaccia'
    if (on.antiparole && m.c.parole.length) { const p = ' ' + pulisci(t).replace(/[^a-z0-9]+/g, ' ') + ' '; if (m.c.parole.some(x => p.includes(' ' + x + ' '))) return 'parola vietata' }
    if (on.antitagall && !m.c.esenti?.includes(m.chi) && (m.tuttiTaggati || m.citati.length > 15)) return 'troppi tag insieme'
    if (on.antibot && /^(BAE5|3EB0(?=.{0,14}$)|B24E|FELZ|NEK0|SUKI)/.test(m.raw.key.id || '') && !m.raw.key.fromMe) return 'altro bot'
  }
  bot.controlla = controlla
  /* il link di questo gruppo passa sempre, ma non fa da scudo agli altri link nello stesso messaggio */
  const motivoDi = async m => {
    let motivo = controlla(m)
    /* .riassumilink deve poter ricevere l'URL da riassumere anche con antilink forte:
       esenzione stretta, un solo URL e mai adulti/canali/altri gruppi/accorciati. */
    if (motivo && new RegExp('^' + bot.cfg.prefisso.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:riassumilink|riassumiurl)\\s+https?://\\S+\\s*$', 'i').test(String(m.testo || '').trim())
      && !/link di un altro gruppo|link di un canale|inoltrato un messaggio da un canale|link a siti per adulti|link accorciato/.test(motivo)) return null
    if (motivo && ['link di un altro gruppo', 'i link non sono ammessi'].includes(motivo) && await mioLink(m)) {
      const resto = strizza(smaschera(m.testo || '')).replace(/chat\.whatsapp\.com\/(?:invite\/)?[a-z0-9]{10,}/gi, ' ')
      motivo = m.c.on.antilinktutti && !m.c.esenti?.includes(m.chi) && LINK.antilinktutti.test(m.c.on.antiinsta ? resto : senzaInstagram(resto)) ? 'i link non sono ammessi (Instagram si può mandare)' : controlla(m, new Set(['antilink', 'antilinktutti']))
    }
    return motivo
  }
  bot.ogniMessaggio(async m => {
    if (!m.gruppo || m.raw.key.fromMe) return
    const { c } = m, posso = bot.ioAdmin(m.chat)
    if (!posso || m.vip) return
    const at = c.on.captcha ? c.attesa[m.chi] : null
    if (at) {
      const risposta = m.testo.trim().replace(/[.\s]/g, '')
      if (/^\d+$/.test(risposta) && +risposta === +at.r) {
        delete c.attesa[m.chi]; bot.db.tocca('chat', m.chat); await m.reagisci('✅')
        if (c.on.benvenuto && m.mb?.giaAccolto) await bot.manda(m.chat, `✅ Perfetto ${m.tag}, adesso puoi scrivere!\n\n🪪 *Presentati*: come ti chiami, di dove sei e cosa ti piace fare?\nSe vuoi il profilo: *${bot.cfg.prefisso}iosono*`, { menziona: [m.chi] }).catch(() => { })
        if (!c.on.benvenuto) await bot.manda(m.chat, `✅ ${m.tag} verifica superata, benvenuto/a! Puoi scrivere.`, { menziona: [m.chi] }).catch(() => { })
        await bot.emetti('entrato', m.chat, m.chi)
      } else if (/^\d+$/.test(risposta)) {
        at.tentativi = (at.tentativi || 0) + 1; bot.db.tocca('chat', m.chat); await m.reagisci('❌').catch(() => { }); await bot.cancella(m)
        if (at.tentativi >= 3) { delete c.attesa[m.chi]; bot.db.tocca('chat', m.chat); await bot.azione(m.chat, m.chi, 'remove', 'verifica d’ingresso sbagliata 3 volte').catch(() => { }); bot.registraAdmin(m.chat, 'bot', m.chi, 'kick', 'verifica d’ingresso sbagliata 3 volte'); await bot.manda(m.chat, `🚪 ${m.tag} rimosso: verifica d’ingresso sbagliata 3 volte. Può rientrare col link e riprovare.`, { menziona: [m.chi] }).catch(() => { }) }
        else await bot.manda(m.chat, `❌ ${m.tag} risposta sbagliata. Ti ${at.tentativi === 2 ? 'resta 1 tentativo' : 'restano 2 tentativi'}, entro ${durata(Math.max(6e4, at.fine - Date.now()))}. Scrivi solo il numero.`, { menziona: [m.chi] }).catch(() => { })
      } else {
        await bot.cancella(m)
        await spiega(m, `prima rispondi alla verifica d’ingresso: scrivi solo il numero, hai ancora ${durata(Math.max(6e4, at.fine - Date.now()))} e ${3 - (at.tentativi || 0)} tentativi`)
      }
      return false
    }
    const con = m.cont?.[m.tipo || Object.keys(m.cont || {})[0]] ?? m.cont?.extendedTextMessage, ctx = con?.contextInfo || m.cont?.extendedTextMessage?.contextInfo
    const vietato = c.on.antisondaggi && Object.keys(m.cont || {}).some(k => k.startsWith('pollCreationMessage')) ? 'qui i sondaggi non sono ammessi' : c.on.antivistasingola && (con?.viewOnce || Object.keys(m.raw.message || {}).some(k => k.startsWith('viewOnceMessage'))) ? 'qui le foto e i video che si vedono una volta non sono ammessi' : c.on.antiinoltri && ctx?.isForwarded ? 'qui i messaggi inoltrati non sono ammessi' : ''
    if (vietato) { await bot.cancella(m); await spiega(m, `ho cancellato il messaggio: ${vietato}`); return false }
    for (const k in TIPI) if (c.on[k] && m.tipo === TIPI[k]) { await bot.cancella(m); await spiega(m, `ho cancellato il messaggio: qui niente ${{ antiaudio: 'audio', antisticker: 'sticker', antifoto: 'foto', antivideo: 'video', antifile: 'documenti' }[k]}`); return false }
    if (c.slow && m.mb.ultimo && Date.now() - m.mb.ultimo < c.slow * 1000) { await bot.cancella(m); await spiega(m, `ho cancellato il messaggio: qui si scrive un messaggio ogni ${c.slow} secondi`); return false }
    const motivo = await motivoDi(m); if (motivo) { await punisci(m, motivo); return false }
    /* antiporno: solo foto, solo col provider vero (vedi gancio sopra). Se il controllo non risponde, la foto resta: niente cancellazioni a intuito */
    if (c.on.antiporno && m.tipo === 'imageMessage' && bot.controllaImmagine) {
      try {
        const f = await m.media()
        if (f?.dati?.length && f.dati.length <= 12e6) {
          let t; const esito = await Promise.race([bot.controllaImmagine({ dati: f.dati, tipo: f.tipo, chat: m.chat, chi: m.chi }), new Promise(r => { t = setTimeout(() => r(null), 15000); t.unref?.() })]).finally(() => clearTimeout(t))
          if (esito?.vietata) { await bot.cancella(m); bot.conta.bloccati++; bot.registraAdmin(m.chat, 'bot', m.chi, 'protezione', 'antiporno: ' + (esito.motivo || 'foto non adatta')); await spiega(m, `ho cancellato la foto: sembra non adatta (antiporno). Se è un errore scrivi ${bot.cfg.prefisso}contesta`); return false }
        }
      } catch (e) { bot.log('protezione', 'antiporno non riuscito: ' + e.message) }
    }
    if (c.on.antispam) {
      /* anti-flood dei messaggi (quello dei comandi sta in core): avviso al sesto, silenzio di 5 minuti all’ottavo. Admin e proprietario sono esenti */
      const k = m.chat + m.chi, r = raffica.get(k) || { t: [], ids: [] }, ora = Date.now(); raffica.set(k, r)
      r.t = r.t.filter(x => ora - x < 7000); r.t.push(ora)
      if (r.t.length === 6) await spiega(m, 'rallenta un attimo: troppi messaggi di fila, se continui ti tocca il silenzio di 5 minuti')
      if (r.t.length >= 8) {
        r.t = []; c.muti[m.chi] = ora + 5 * 6e4; bot.db.tocca('chat', m.chat); await bot.cancella(m); bot.conta.bloccati++; bot.registraAdmin(m.chat, 'bot', m.chi, 'mute', 'spam: troppi messaggi di fila')
        await bot.manda(m.chat, `🔇 ${m.tag} silenziato 5 minuti per spam.\n⚖️ Se è un errore: *${bot.cfg.prefisso}contesta*`, { menziona: [m.chi] }); return false
      }
      if (raffica.size > 3000) raffica.clear()
    }
  }, true)

  /* modificare un messaggio per infilarci un link non funziona */
  bot.su('modificato', async raw => {
    if (!raw.key.remoteJid?.endsWith('@g.us') || raw.key.fromMe) return
    const m = bot.prepara(raw); if (m.gruppo && !m.owner && m.c.muti?.[m.chi] > Date.now()) return void await bot.zittisci(m); if (!m.gruppo || m.vip || !bot.ioAdmin(m.chat)) return
    const motivo = await motivoDi(m); if (motivo) await punisci(m, motivo + ' (messaggio modificato)')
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
      if (fuori.length && bot.ioAdmin(id)) { await bot.azione(id, fuori, 'remove', banditi.length ? 'era bandito/a' : 'prefisso straniero'); bot.conta.bloccati += fuori.length; bot.log('protezione', `${fuori.length} ingressi rifiutati`); bot.registraAdmin(id, 'bot', fuori, 'kick', banditi.length ? 'ingresso rifiutato: era bandito/a' : 'ingresso rifiutato: prefisso non permesso') }
      for (const i of ids.filter(x => !fuori.includes(x) && !bot.isIo(x))) {
        bot.membro(id, i).entrato = Date.now()
        /* chi è aggiunto da un admin (o è il proprietario) non fa la verifica: l’ha già deciso una persona */
        if (c.on.captcha && bot.ioAdmin(id) && !bot.isOwner(i) && !(a && a !== i && bot.isAdmin(id, a))) {
          const x = tra(2, 9), y = tra(1, 9), r = String(x + y); c.attesa[i] = { r, t: Date.now(), x, y, fine: Date.now() + TEMPO_VERIFICA, tentativi: 0 }; bot.db.tocca('chat', id)
          /* prima il benvenuto di sempre, con le spiegazioni e l'invito a presentarsi; subito dopo la verifica */
          const w = bot.membro(id, i); delete w.giaAccolto; if (c.on.benvenuto && bot.accogli) { await bot.accogli(id, i); w.giaAccolto = 1 }
          await bot.manda(id, `${w.giaAccolto ? `🔐 ${tag(i)}, un’ultima cosa e poi ti presenti: dimostra che sei una persona.` : `👋 Ciao ${tag(i)}! Prima di scrivere dimostra che sei una persona:`}\n\n🧮 Quanto fa *${x} + ${y}*?\n\nScrivi solo il numero. Hai *${TEMPO_VERIFICA / 36e5} ore* e *3 tentativi*: se scade il tempo o li sbagli tutti, esci e puoi rientrare col link.`, { menziona: [i] })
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
        if (bot.ioAdmin(id)) try { await bot.azione(id, a, 'demote', 'antinuke: toglieva troppe persone'); bot.registraAdmin(id, 'bot', a, 'demote', 'antinuke: toglieva troppe persone'); c.chiusoFino = Date.now() + 9e5; await bot.sock.groupSettingUpdate(id, 'announcement'); bot.registraAdmin(id, 'bot', [], 'chiusura', 'antinuke'); { const g = bot.gruppi.get(id); if (g) g.announce = true } esito = 'poteri tolti e gruppo chiuso' + (bot.sempreAperto?.(id) ? ' per 15 minuti' : '') } catch { esito = 'ha creato il gruppo: WhatsApp non mi lascia fermarlo' }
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

  /* la verifica d'ingresso il proprietario non la vuole: spenta una volta in tutti i gruppi. Chi la rivuole la riaccende con .attiva captcha */
  bot.ogniMinuto(() => {
    const s = bot.db.doc('sistema', 'verifica'); if (!s.tolta) { s.tolta = 1; bot.db.tocca('sistema', 'verifica'); for (const [id, c] of bot.db.tutti('chat')) if (c.on?.captcha) { c.on.captcha = false; bot.db.tocca('chat', id) } }
    for (const [id, c] of bot.db.tutti('chat')) if (!c.on?.captcha && c.attesa && Object.keys(c.attesa).length) { c.attesa = {}; bot.db.tocca('chat', id) }
  })
  /* --- scadenze: captcha, silenziati, admin a tempo, orario notturno --- */
  bot.ogniMinuto(async () => {
    const ora = Date.now(), { ora: hm } = bot.oraLocale()
    for (const [id, c] of bot.db.tutti('chat')) {
      if (!bot.gruppi.has(id) || c.spento) continue
      /* un promemoria solo, dopo un'ora e mai di notte */
      const h = bot.oraLocale().h; if (h >= 9 && h < 23) for (const [i, a] of Object.entries(c.attesa || {})) if (a.x && !a.ricordato && ora - a.t > 36e5 && a.fine - ora > 18e5 && bot.parte(id, i)) { a.ricordato = 1; bot.db.tocca('chat', id); await bot.manda(id, `👋 ${tag(i)}, per scrivere qui manca solo una cosa: quanto fa *${a.x} + ${a.y}*?\nScrivi solo il numero. Hai ancora *${durata(a.fine - ora)}*.`, { menziona: [i] }) }
      for (const [i, a] of Object.entries(c.attesa || {})) if (a.fine < ora) { delete c.attesa[i]; bot.db.tocca('chat', id); if (bot.parte(id, i) && bot.ioAdmin(id)) { await bot.azione(id, i, 'remove', 'non ha risposto al controllo d’ingresso').catch(() => { }); bot.registraAdmin(id, 'bot', i, 'kick', 'verifica d’ingresso scaduta senza risposta'); await bot.manda(id, `🚪 ${tag(i)} rimosso: verifica d’ingresso scaduta senza risposta. Può rientrare col link e riprovare.`, { menziona: [i] }) } }
      for (const [i, f] of Object.entries(c.muti || {})) if (f < ora) { delete c.muti[i]; bot.db.tocca('chat', id) }
      for (const [i, f] of Object.entries(c.tempadmin || {})) if (f < ora) { delete c.tempadmin[i]; bot.db.tocca('chat', id); if (bot.isAdmin(id, i)) { await bot.azione(id, i, 'demote', 'admin a tempo scaduto').catch(() => { }); bot.registraAdmin(id, 'bot', i, 'demote', 'admin a tempo scaduto'); await bot.manda(id, `⌛ ${tag(i)} non è più admin: tempo scaduto.`, { menziona: [i] }) } }
      if (c.notte && bot.ioAdmin(id) && !bot.sempreAperto?.(id)) {
        const { chiudi, apri } = c.notte, dorme = chiudi < apri ? hm >= chiudi && hm < apri : hm >= chiudi || hm < apri
        if (c.notte.dorme !== dorme) {
          c.notte.dorme = dorme; bot.db.tocca('chat', id)
          await bot.sock.groupSettingUpdate(id, dorme ? 'announcement' : 'not_announcement'); bot.registraAdmin(id, 'bot', [], dorme ? 'chiusura' : 'apertura', 'orario notturno')
          await bot.manda(id, dorme ? `🌙 Il gruppo chiude. Si riapre alle *${apri}*. Buonanotte!` : '☀️ Buongiorno! Il gruppo è di nuovo aperto.')
        }
      }
    }
  })

  /* --- chiamate --- anticall è acceso di base, come il rifiuto che c’era già: si spegne con .disattiva anticall (vale per tutto il bot).
     Il pannello resta il comando generale: se lì il rifiuto è spento, anticall non lo riaccende. Le chiamate di gruppo e quelle del proprietario passano. */
  const chiamato = new Map()
  bot.su('chiamata', async call => {
    if (!bot.cfg.rifiutaChiamate || bot.db.leggi('sistema', 'chiamate')?.anticall === false || call.status !== 'offer' || call.isGroup) return
    const id = bot.id(call.from); if (bot.isOwner(id) || bot.isIo(id)) return
    await bot.sock.rejectCall(call.id, call.from); bot.log('chiamata', `rifiutata quella di ${bot.nome(id)} (anticall)`)
    if ((bot.cfg.privatoAltri || bot.apertoOra?.(call.from)) && Date.now() - (chiamato.get(id) || 0) > 36e5) { chiamato.set(id, Date.now()); await bot.manda(call.from, '📵 Sono un bot, non posso rispondere alle chiamate. Scrivimi pure!').catch(() => { }) }
  })

  /* --- comandi --- */
  const ALIAS_INTERRUTTORI = { antiinstagram: 'antiinsta', antiig: 'antiinsta', antix: 'antitwitter', antiyt: 'antiyoutube', antiwa: 'antilink', antiwhatsapp: 'antilink', antichiamate: 'anticall', antichiamata: 'anticall', antipornografia: 'antiporno', antiflood: 'antispam' }
  const cambia = v => async m => {
    const ks = m.arg.map(pulisci).map(k => ALIAS_INTERRUTTORI[k] || SINONIMI[k] || k).filter(k => Object.hasOwn(INTERRUTTORI, k))
    if (!m.arg.length) return bot.alias.get('funzioni').fai(m)
    if (!ks.length) stop(`Dimmi cosa ${v ? 'attivare' : 'disattivare'}. Esempio: *${bot.cfg.prefisso}${v ? 'attiva' : 'disattiva'} antilink*\nElenco completo: *${bot.cfg.prefisso}funzioni* · solo i link: *${bot.cfg.prefisso}protezioni*`)
    if (v && ks.includes('antiporno') && !bot.controllaImmagine) stop('🖼️ *Antiporno non si può accendere ancora:* manca un controllo immagini affidabile già configurato, e non accendo un interruttore che non fa niente.\nIntanto valgono *antifoto* (niente foto) e *antiadulti* (niente link a siti per adulti).')
    ks.forEach(k => { m.c.on[k] = v; bot.registraAdmin(m.chat, m.chi, [], 'protezione', `${k} ${v ? 'acceso' : 'spento'}`) })
    if (ks.includes('anticall')) { bot.db.doc('sistema', 'chiamate').anticall = v; for (const [, c] of bot.db.tutti('chat')) if (c.on) c.on.anticall = v }
    await m.rispondi(ks.map(k => `${v ? '🟢' : '🔴'} *${k}* ${v ? 'attivo' : 'spento'}\n${INTERRUTTORI[k][0]}`).join('\n\n') + (v && ks.some(k => k.startsWith('anti') || k === 'captcha' || k === 'soloprefissi') && !bot.ioAdmin(m.chat) ? '\n\n⚙️ Per funzionare devo essere admin.' : '') + (v && ks.some(k => k.startsWith('anti') && !['antinuke', 'antielimina', 'anticall'].includes(k)) ? '\n\nℹ️ Agli admin non si applica: se lo provi da admin non succede niente.' : '') + (ks.includes('anticall') ? `\n\n📵 Vale per tutto il bot, non solo per questo gruppo.${bot.cfg.rifiutaChiamate ? '' : '\n⚠️ Nel pannello il rifiuto chiamate è spento: finché resta spento, anticall non rifiuta niente.'}` : '') + (v && ks.includes('antielimina') ? '\n\n👁️ Avviso per tutti: da ora i messaggi cancellati vengono rimandati nel gruppo.' : ''))
  }
  const PIATTAFORME = [['antilink', 'altri gruppi WhatsApp'], ['anticanali', 'canali WhatsApp'], ['antitiktok', 'TikTok'], ['antiinsta', 'Instagram'], ['antitelegram', 'Telegram'], ['antiyoutube', 'YouTube'], ['antifacebook', 'Facebook'], ['antitwitter', 'X e Twitter'], ['antidiscord', 'Discord'], ['antitwitch', 'Twitch'], ['antilinktutti', 'qualsiasi altro link (Instagram permesso se antiinsta è spento)']]
  bot.cmd(['protezioni', 'linkpiattaforme'], { cat: 'protezioni', gruppo: 1, desc: 'Riepilogo anti-link per piattaforma, anticall, antiporno e captcha' }, m => m.rispondi(`🔐 *PROTEZIONI DEL GRUPPO*\n\n*Link cancellati*\n${PIATTAFORME.map(([k, n]) => `${m.c.on[k] ? '🟢' : '🔴'} *${k}* — ${n}`).join('\n')}\n\n*Altre*\n${[['anticall', 'chiamate al numero del bot rifiutate (tutto il bot)'], ['antispam', 'troppi messaggi di fila'], ['captcha', 'verifica per chi entra'], ['antiporno', bot.controllaImmagine ? 'foto non adatte' : 'foto non adatte (non ancora attivo: manca il controllo immagini)']].map(([k, n]) => `${m.c.on[k] ? '🟢' : '🔴'} *${k}* — ${n}`).join('\n')}\n\nPunizione: *${m.c.punizione}* · esenti dai link: *${(m.c.esenti || []).length}* (con *${bot.cfg.prefisso}whitelist @persona*)\nInstagram si può mandare se antiinsta è spento; un admin può bloccarlo con *${bot.cfg.prefisso}attiva antiinstagram*. Il link di questo gruppo passa sempre. Agli admin le protezioni non si applicano. Con antilink attivo anche i link accorciati sospetti vengono cancellati. Niente approvazione/quarantena imposte: captcha da link, comportamento e ripetizioni contano, non il prefisso telefonico.\n\nPer cambiare: *${bot.cfg.prefisso}attiva antitiktok* · *${bot.cfg.prefisso}disattiva antitiktok*\nRegistro e contestazioni: *${bot.cfg.prefisso}logadmin* · *${bot.cfg.prefisso}contesta*`))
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
