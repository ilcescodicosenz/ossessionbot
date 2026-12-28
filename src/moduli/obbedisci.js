// Se gli chiedi una cosa a parole, la fa: «mutami», «bot muta @luca 10 minuti», «bot tagga tutti». Chi può fare cosa lo decidono sempre le regole dei comandi.
import { INTERRUTTORI } from '../core.js'
import { pulisci, scegli, tag } from '../util.js'
const NUM = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, dieci: 10, quindici: 15, venti: 20, trenta: 30 }
/** i minuti detti a parole: «mezz'ora», «10 minuti», «un'ora», «10m» */
export function minuti(t) { if (/\bmezz\s?ora\b/.test(t)) return 30; const x = /\b(\d{1,3}|un|uno|una|due|tre|quattro|cinque|dieci|quindici|venti|trenta)\s*(minut[oi]|min|m|or[ae]|h|giorn[oi]|g)\b/.exec(t); if (!x) return 0; const n = NUM[x[1]] || +x[1]; return n * (/^(or|h)/.test(x[2]) ? 60 : /^g/.test(x[2]) ? 1440 : 1) }
const SMUTAMI = /\b(smutami|sbloccami|ridammi la parola|toglimi (?:il |dal )?mut[oe]|fammi (?:ri)?parlare|(?:mi )?puoi smutar(?:mi|e)|smutarmi)\b/
const MUTAMI = /\b(mutami|mutarmi|mi (?:puoi |potresti )?mut(?:i|are)|silenziami|silenziarmi|zittiscimi|zittirmi|toglimi la parola|mettimi in muto|mettimi il muto)\b/
const FUORI = /\b(cacciami|cacciarmi|buttami fuori|rimuovimi|rimuovermi|bannami|bannarmi|espellimi|toglimi dal gruppo)\b/
/* frase → comando su un'altra persona. conferma: prima chiede sì o no */
const SU = [
  [/\b(smut(?:a|alo|ala|are|arlo|arla)|togli(?:gli|le)? (?:il )?mut[oe]|(?:ridagli|ridalle|ridai) la parola)\b/, 'smuta', 'togliere il muto a'],
  [/\b(mut(?:a|alo|ala|are|arlo|arla)|silenzia(?:lo|la|re|rlo|rla)?|zittisci(?:lo|la)?|zittir(?:e|lo|la)|metti(?:lo|la)? in muto|togli(?:gli|le)? la parola)\b/, 'muta', 'mutare'],
  [/\b(perdona(?:lo|la)?|togli(?:gli|le)? (?:un |l |il )?(?:avvertimento|warn|ammonizione))\b/, 'unwarn', 'perdonare'],
  [/\b(ammonisci(?:lo|la)?|ammonir(?:e|lo|la)|avvertimento (?:a|per)|dai (?:un )?(?:avvertimento|warn)|warna(?:lo|la)?|cartellino (?:a|per))\b/, 'warn', 'ammonire'],
  [/\b(sbanna(?:lo|la|re)?|togli(?:gli|le)? il ban)\b/, 'unban', 'togliere il ban a'],
  [/\b(banna(?:lo|la|re|rlo|rla)?)\b/, 'ban', 'bannare', 1],
  [/\b(caccia(?:lo|la|re|rlo|rla)|caccia\b(?=.*(?:\d{6}|fuori|via))|butta(?:lo|la)? fuori|rimuovi(?:lo|la)?|rimuover(?:e|lo|la)|espelli(?:lo|la)?|manda(?:lo|la)? via)\b/, 'kick', 'rimuovere dal gruppo', 1],
  [/\b(togli(?:gli|le)? (?:da |l )?admin|retrocedi(?:lo|la)?|non (?:e|deve essere) piu admin)\b/, 'retrocedi', 'togliere da admin', 1],
  [/\b(promuovi(?:lo|la)?|promuovere|fa(?:i|llo|lla)? (?:diventare )?admin|metti(?:lo|la)? admin|rendi(?:lo|la)? admin)\b/, 'promuovi', 'fare admin', 1]
]
export default bot => {
  bot.vuoleParlare = t => SMUTAMI.test(pulisci(t).replace(/['’]/g, ' '))
  const P = () => bot.cfg.prefisso, attesa = new Map(), io = m => bot.ioAdmin(m.chat)
  /** cose vere su di lui, da dare all'IA: così non dice di non essere admin quando lo è */
  bot.fatti = chat => bot.gruppi.has(chat) ? ` FATTI VERI SU DI TE: in questo gruppo ${bot.ioAdmin(chat) ? 'SEI admin' : 'NON sei admin'}. Le azioni (mutare, ammonire, rimuovere, taggare) le fai solo quando te le chiedono in modo chiaro, per esempio «mutami» o «bot muta @nome»: se arrivi a rispondere a parole vuol dire che non l’hai fatta, quindi non dire mai che l’hai fatta e non dire che non puoi. Di’ in che modo chiedertela.` : ''
  const perLui = m => { const n = pulisci(bot.cfg.nome).split(' ')[0].replace(/\W/g, ''), t = pulisci(m.testo).replace(/['’]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); return { t, si: new RegExp(`\\b(bot|${n}|ossession\\w*)\\b`).test(t) || !!m.cit?.io || m.citati.some(i => bot.isIo(i)) } }
  const fai = (m, cmd, resto = '', chi) => { if (chi) m.citati = [chi]; m.testo = `${P()}${cmd}${chi ? ' @' + chi.split('@')[0] : ''}${resto ? ' ' + resto : ''}`; m.cit = chi ? undefined : m.cit; bot.log('capito', m.testo) }
  bot.ogniMessaggio(async m => {
    if (m.raw.key.fromMe || !m.gruppo || !m.testo || m.testo.startsWith(P()) || m.testo.length > 200 || bot.bacheca(m.chat) || m.c.spento || Date.now() - Number(m.raw.messageTimestamp) * 1000 > 12e4) return
    const { t, si } = perLui(m), k = m.chat + m.chi, a = attesa.get(k)
    if (a) { attesa.delete(k); if (Date.now() - a.t < 6e4) { if (/^(si|si si|sicuro|confermo|ok|certo|vai|si dai|si fallo)$/.test(t)) { if (a.fuori) { try { await bot.azione(m.chat, m.chi, 'remove') } catch (e) { await m.rispondi(e.message || '⚠️ Non ci sono riuscito.') } return false } fai(m, a.cmd, a.resto, a.chi); return } if (/^(no|annulla|lascia stare|scherzavo)$/.test(t)) { await m.rispondi('👌 Lascio stare.'); return false } } }
    /* da soli su di sé: basta una frase corta, il nome del bot non serve */
    const breve = t.split(' ').length <= 7, muto = (m.c.muti[m.chi] || 0) > Date.now(), scelto = m.c.mutiScelti?.[m.chi]
    if (SMUTAMI.test(t) && (breve || si)) { if (!muto) { if (!si) return; await m.rispondi('🔊 Ma tu puoi già parlare. Purtroppo.'); return false } if (!scelto && !m.owner) return; delete m.c.muti[m.chi]; if (m.c.mutiScelti) delete m.c.mutiScelti[m.chi]; await m.rispondi(scegli(['🔊 Bentornato. È stato bello finché è durato.', '🔊 Va bene, parla. Ma con calma.', '🔊 Libero. Il silenzio ti donava.'])); return false }
    if (muto) return
    if (/\bnon\b/.test(t) && !/\bnon (?:e|deve essere) piu admin\b/.test(t)) return
    if (MUTAMI.test(t) && (breve || si) && !/^(perche|chi|quando|come)\b/.test(t)) {
      if (!io(m)) { await m.rispondi('🔇 Lo farei volentieri, ma qui non sono admin. Fatemi admin e ne riparliamo.'); return false }
      const n = Math.min(60, minuti(t) || 5); m.c.muti[m.chi] = Date.now() + n * 6e4; (m.c.mutiScelti ??= {})[m.chi] = 1; bot.db.tocca('chat', m.chat); await m.rispondi(`🔇 ${scegli(['Fatto. L’hai chiesto tu.', 'Accontentato.', 'Finalmente una richiesta sensata.'])} *${n === 60 ? 'Un’ora' : n === 1 ? '1 minuto' : n + ' minuti'}* di silenzio: quello che scrivi lo cancello.\n\nTi sei già pentito? Scrivi *smutami*.`); return false
    }
    if (FUORI.test(t) && (breve || si)) { if (m.owner) { await m.rispondi('👑 Il proprietario non lo caccio. Poi chi mi spegne?'); return false } if (!io(m)) { await m.rispondi('🚪 Non sono admin, non posso. La porta però è aperta.'); return false } attesa.set(k, { fuori: 1, t: Date.now() }); await m.rispondi('🚪 Vuoi davvero che ti tolga dal gruppo? *sì* o *no*'); return false }
    if (!si) return
    if (/^(?:ma )?(?:tu )?(?:sei|saresti) (?:un )?admin\b/.test(t.replace(/\b(bot|ossession\w*)\b/g, '').trim())) { await m.rispondi(io(m) ? `🛡️ Sì, qui sono admin. Se mi dici *mutami* lo faccio davvero.` : '🛡️ No, qui non sono admin. Se mi ci mettete posso mutare, ammonire e rimuovere chi esagera.'); return false }
    if (/\b(fammi|mettimi|promuovimi|rendimi) ?(?:diventare )?(admin)?\b/.test(t) && /\badmin\b|promuovimi/.test(t)) { if (m.owner) return fai(m, 'promuovi', '', m.chi); await m.rispondi(scegli(['👑 Admin lo decide il fondatore, non io. E nemmeno tu.', '👑 Te lo devi guadagnare. Comincia offrendo un caffè a tutti.'])); return false }
    /* su un'altra persona */
    const altro = m.citati.find(i => !bot.isIo(i)) || (m.cit && !m.cit.io ? m.cit.chi : null)
    for (const [re, cmd, dice, conferma] of SU) {
      if (!re.test(t)) continue; if (!altro && /^(chi|perche|quando|come|cosa|ma chi)\b|\?\s*$/.test(m.testo.trim().toLowerCase())) return
      if (!m.vip) { if (!altro) return; await m.rispondi(scegli([`🛡️ Per *${dice}* qualcuno serve un admin. Tu puoi solo farti mutare: scrivi *mutami*.`, '🛡️ Questo lo decidono gli admin. Però apprezzo la cattiveria.'])); return false }
      if (!altro) { await m.rispondi(`👤 Chi devo ${dice.replace(/ (a|da admin)$/, '')}? Taggalo, oppure rispondi a un suo messaggio.`); return false }
      const n = cmd === 'muta' && minuti(t), resto = n ? n + 'm' : ''; if (conferma) { attesa.set(k, { cmd, resto, chi: altro, t: Date.now() }); await m.rispondi(`🤔 Devo *${dice}* ${tag(altro)}? *sì* o *no*`, { menziona: [altro] }); return false } return fai(m, cmd, resto, altro)
    }
    if (m.cit && !m.cit.io && /\b(cancella(?:lo)?|elimina(?:lo)?|togli) ?(?:questo|quel|il|sto)? ?(messaggio|schifo|roba)?$/.test(t)) { if (!m.vip) { await m.rispondi('🛡️ I messaggi degli altri li fanno cancellare solo gli admin.'); return false } m.testo = P() + 'elimina'; return }
    if (/\b(tagga|chiama|avvisa|sveglia) tutti\b/.test(t) || (m.cit || m.tipo) && /\btagga(lo|la)?\b( (quest[oa]|il|la|sto|sta)\b)?( (messaggio|foto|video|vocale|audio|sticker|sondaggio|post))?$/.test(t)) { if (!m.vip) { await m.rispondi('📢 Il tag a tutti lo decidono gli admin. Se no qui non dorme più nessuno.'); return false } const d = /(?:scriv\w*|dicendo|di che|e di|e dici)\s*:?\s+(.{2,200})$/i.exec(m.testo.trim()); return fai(m, 'hidetag', d ? d[1] : m.cit || m.tipo ? '' : m.owner ? '📢 Chi c’è?' : `📢 *${m.nome}* vi cerca tutti. Chi c’è?`) }
    if (/\b(apri|riapri) il gruppo\b/.test(t) && m.vip) return fai(m, 'apri')
    if (m.owner && /\b(aggiornati|fai l aggiornamento)\b/.test(t)) return fai(m, 'aggiorna'); if (m.owner && /\b(riavviati|riaccenditi)\b/.test(t)) return fai(m, 'riavvia')
    const s = /\b(accendi|attiva|spegni|disattiva)\s+(?:il |lo |la |le |i |gli |l )?([a-z]{3,20})\b/.exec(t); if (s && Object.hasOwn(INTERRUTTORI, s[2])) { if (!m.vip) { await m.rispondi('🛡️ Le funzioni le accendono e spengono gli admin.'); return false } return fai(m, /^(accendi|attiva)$/.test(s[1]) ? 'attiva' : 'disattiva', s[2]) }
  }, true)
  /* il muto chiesto da sé si dimentica quando scade */
  bot.ogniMinuto(() => { for (const [id, c] of bot.db.tutti('chat')) if (c.mutiScelti) { let v = 0; for (const i in c.mutiScelti) if (!((c.muti?.[i] || 0) > Date.now())) { delete c.mutiScelti[i]; v = 1 } if (v) bot.db.tocca('chat', id) } if (attesa.size > 100) attesa.clear() })
}
