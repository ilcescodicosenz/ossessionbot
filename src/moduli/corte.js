// Il bot entra nei gruppi a voce, il re per dieci minuti, la battaglia navale di tutti contro il bot la sfida rap e il mosaico delle facce.
import { stop } from '../core.js'
import { tag, tra, scegli, mescola, num, pulisci, taglia, vuole, attendi } from '../util.js'
import { leggiQR } from '../qr.js'
import { DELICATO } from './animatore.js'
const LINK = /chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{15,})/
const EMO = /\p{Extended_Pictographic}/u, lettere = t => t.replace(/[^\p{L}]/gu, '')
/* ogni legge: come si dice, e come si capisce che uno l'ha rispettata */
const LEGGI = [['Si parla al massimo con *tre parole* a messaggio', t => t.trim().split(/\s+/).length <= 3], ['È proibita la lettera *O*', t => !/[oòó]/i.test(t)], ['Ogni messaggio finisce con *maestà*', t => /maest[aà]['’]?[\s!?.…]*(\p{Extended_Pictographic}|\uFE0F|\s)*$/iu.test(t)], ['Si parla solo con *domande*', t => /\?[\s!?]*(\p{Extended_Pictographic}|\uFE0F|\s)*$/u.test(t)], ['Ogni messaggio deve avere *una faccina*', t => EMO.test(t)], ['Si scrive solo in *MAIUSCOLO*', t => t === t.toUpperCase()], ['Vietate le parole *io*, *no* e *che*', t => !/\b(io|no|che)\b/i.test(t)], ['Ogni messaggio comincia con *Udite*', t => /^\W*udite\b/i.test(t)]]
const STROFE = [['Arrivi nel gruppo e cala il silenzio,\nil tuo miglior messaggio sa di assenzio.\nScrivi due righe, poi sparisci un mese:\nsei come il Wi-Fi in certe case del paese.', 'Tu parli tanto ma non dici niente,\nsei la notifica che stanca la gente.\nIo con tre parole accendo la serata,\ntu con trecento l’hai addormentata.'], ['Metti le faccine perché non hai rime,\nsei sempre ultimo e ti credi tra i primi.\nLa tua battuta l’ho sentita ieri,\nla raccontavano già i carabinieri.', 'Mi sfidi a rima ma sei fuori tempo,\ncome la giacca pesante a settembre.\nPrendi appunti, siediti in un angolo,\nche questa sera ti faccio il fandango.'], ['Dici «arrivo» e sei ancora in pigiama,\naspettiamo te come si aspetta la fama.\nCinque minuti, giuri, sei per strada:\nintanto qui si è già freddata l’insalata.', 'Almeno io quando arrivo si vede,\ntu entri e chiedono: «quello chi lo diede?».\nTieniti il ritardo, tieniti la scusa,\nla porta del talento per te resta chiusa.']]
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', N = { cat: 'serate', gruppo: 1 }, U = { cat: 'unici', gruppo: 1 }, G = { cat: 'giochi', gruppo: 1 }
  const breve = c => (bot.gruppi.get(c)?.subject || 'gruppo').normalize('NFKC').split(/\s*[|•·]\s*/)[0].trim() || 'gruppo', dice = (m, t, men = []) => bot.manda(m.chat, t, { menziona: men, auto: true }), img = p => p?.catch(e => { bot.log('errore', 'grafica: ' + e.message); return null }), fresco = m => Date.now() - Number(m.raw.messageTimestamp) * 1000 < 12e4
  const fra = (g, sec, f) => { clearTimeout(g.timer); g.timer = setTimeout(() => { if (g.vivo()) Promise.resolve(f()).catch(e => { g.via(); bot.guasto('gioco', e) }) }, sec * 1000); g.timer.unref?.() }
  const manda = (m, i, t, men = []) => m.scrivi(i ? { image: i, caption: t, ...(men.length ? { mentions: men.map(x => bot.jidMenzione(m.chat, x)) } : {}) } : t, { menziona: men })

  /* ========== «ENTRA» ========== */
  const attesa = new Map(), inviti = () => bot.db.doc('sistema', 'inviti', { g: {} }).g, fuori = () => Object.entries(inviti()).filter(([id]) => !bot.gruppi.has(id))
  const trova = m => { const c = m.cont?.groupInviteMessage, q = m.cit?.cont?.groupInviteMessage, l = LINK.exec(m.testo)?.[1] || LINK.exec(m.cit?.testo || '')?.[1]; return c ? { carta: c, key: m.raw.key } : l ? { codice: l } : q ? { carta: q, key: m.cit.raw.key } : null }
  /* il link dentro la foto di un QR: null se non c'è una foto, stringa vuota se non si legge */
  bot.testoQR = async m => { const tipo = m.tipo || m.cit?.tipo || ''; if (!/image|sticker|document/i.test(tipo)) return null; const x = await m.media(); if (!x?.dati || x.dati.length > 15e6) return ''; try { return await leggiQR((await import('sharp')).default, x.dati) || '' } catch (e) { bot.log('errore', 'qr: ' + e.message); return '' } }
  const NOQR = '📷 In questa foto non riesco a leggere il QR.\nRimandala più vicina, dritta e senza riflessi, oppure mandami il link.', daQR = async m => { const t = await bot.testoQR(m); if (t === null) return null; const c = LINK.exec(t)?.[1]; return c ? { codice: c } : { no: t ? `📷 Il QR l’ho letto, ma non è l’invito di un gruppo WhatsApp:\n${taglia(t, 200)}` : NOQR } }
  bot.cmd(['leggiqr', 'scanqr', 'decodificaqr'], { cat: 'utilita', pausa: 12, desc: 'Legge un QR da una foto e ti dice cosa c’è dentro' }, async m => { const t = await bot.testoQR(m); if (t === null) stop(`Manda la foto del QR con scritto sotto *${P()}leggiqr*, o rispondi a una foto.`); return m.rispondi(t ? `📷 *Nel QR c’è scritto*\n${taglia(t, 900)}${/^https?:/i.test(t) ? '\n\n_Prima di aprire un link guarda bene l’indirizzo._' : ''}` : NOQR) })
  const perche = e => { const s = e?.output?.statusCode || e?.data; return s === 409 ? 'Ci sono già dentro.' : s === 401 || s === 403 ? 'WhatsApp non mi fa entrare: di solito succede se un admin mi ha tolto da lì. Fammi aggiungere a mano da un admin.' : [404, 406, 410].includes(s) ? 'Quel link non vale più. Fattene mandare uno nuovo.' : s === 419 ? 'Il gruppo è pieno.' : 'WhatsApp non mi ha fatto entrare. Riprova tra qualche minuto.' }
  bot.entraIn = async (m, x) => {
    let id, nome = x.carta?.groupName || ''; await m.reagisci('🚪'); if (x.codice) try { const i = await bot.sock.groupGetInviteInfo(x.codice); id = i.id; nome = i.subject || nome } catch { /* provo lo stesso */ }
    if (x.carta) id = x.carta.groupJid; if (id && bot.gruppi.has(id)) return m.rispondi(`👌 In *${bot.gruppi.get(id).subject}* ci sono già.`)
    try { const r = x.carta ? await bot.sock.groupAcceptInviteV4(x.key, x.carta) : await bot.sock.groupAcceptInvite(x.codice); if (typeof r === 'string' && r.endsWith('@g.us')) id = r } catch (e) { bot.log('errore', 'entrata: ' + e.message); return m.rispondi('🚪 ' + perche(e)) }
    await attendi(bot.attesaEntra ?? 3000); let g = null; if (id) try { g = await bot.gruppo(id, true) } catch { /* serve l'approvazione */ } if (g && !bot.gruppi.has(id)) g = null
    if (!g) return m.rispondi(`⏳ Richiesta mandata${nome ? ` a *${nome}*` : ''}. Se per entrare serve l’approvazione, un admin mi deve accettare.`)
    if (!bot.bacheca(id) && !g.announce) await bot.emetti('gruppoNuovo', id); return m.rispondi(`✅ Sono dentro *${g.subject}*, siete in *${g.participants?.length || '?'}*.\n\nFammi admin, così posso proteggerlo.`)
  }
  bot.cmd(['entra', 'join', 'vieni'], { cat: 'proprietario', owner: 1, desc: 'Fa entrare il bot in un gruppo: basta il link, o la foto del QR', uso: 'link' }, async m => {
    const x = trova(m) || await daQR(m); if (x?.no) return m.rispondi(x.no); if (x) return bot.entraIn(m, x); const l = fuori(), s = l[m.arg[0] - 1]; if (s) return bot.entraIn(m, { codice: s[1].c })
    attesa.set(m.chi, Date.now() + 3e5); return m.rispondi(`🚪 *Dove entro?*\nMandami il *link* del gruppo, l’invito o la *foto del QR*.${l.length ? `\n\nOppure torno in uno di questi:\n${l.slice(0, 9).map(([, v], i) => `*${P()}entra ${i + 1}* ${v.n}`).join('\n')}` : ''}`)
  })
  /* al fondatore basta scrivere «entra» e il link, anche senza punto; se manda solo un invito in privato, il bot chiede */
  bot.ogniMessaggio(async m => {
    if (m.raw.key.fromMe || !bot.isFondatore?.(m.chi) || !fresco(m) || m.testo.startsWith(P())) return; const t = pulisci(m.testo), a = attesa.get(m.chi), ok = (a?.t ?? a) > Date.now(); let x = trova(m)
    /* foto del QR: con scritto «entra», oppure da sola quando ho appena chiesto dove */
    if (!x && /image|document/i.test(m.tipo || m.cit?.tipo || '') && (/^(entra|entraci|vieni|unisciti)\b/.test(t) || !m.gruppo && ok && !a?.x && m.tipo)) { x = await daQR(m); if (x) { attesa.delete(m.chi); if (x.no) await m.rispondi(x.no); else await bot.entraIn(m, x); return false } }
    if (/^(entra|entraci|vieni|unisciti)\b/.test(t) && (x || !m.gruppo && t.split(' ').length <= 3)) { if (x) { attesa.delete(m.chi); await bot.entraIn(m, x) } else { attesa.set(m.chi, Date.now() + 3e5); const l = fuori(); await m.rispondi(`🚪 Dove entro? Mandami il *link* del gruppo.${l.length ? `\n\nPosso anche tornare in:\n${l.slice(0, 9).map(([, v], i) => `*${P()}entra ${i + 1}* ${v.n}`).join('\n')}` : ''}`) } return false }
    if (m.gruppo) return; if (a?.x && ok && /^(si|ok|vai|certo|entra)$/.test(t)) { attesa.delete(m.chi); await bot.entraIn(m, a.x); return false } if (a?.x && ok && /^no\b/.test(t)) { attesa.delete(m.chi); await m.rispondi('👌 Resto fuori.'); return false }
    const c = m.cont?.groupInviteMessage ? { carta: m.cont.groupInviteMessage, key: m.raw.key } : LINK.test(m.testo) ? { codice: LINK.exec(m.testo)[1] } : null; if (!c) return; if (ok && !a?.x) { attesa.delete(m.chi); await bot.entraIn(m, c); return false } if (m.testo.replace(/https?:\/\/\S+/, '').trim().length > 12) return
    attesa.set(m.chi, { x: c, t: Date.now() + 3e5 }); await m.rispondi('🚪 È l’invito di un gruppo. Vuoi che ci entri? *sì* o *no*'); return false
  }, true)
  /* si ricorda i link dei gruppi in cui è admin, per poterci tornare */
  bot.ogniMinuto(async () => { const g = inviti(); for (const [id, v] of bot.gruppi) { if (bot.bacheca(id) || !bot.ioAdmin(id) || Date.now() - (g[id]?.t || 0) < 3 * 864e5) continue; g[id] = { ...g[id], n: v.subject, t: Date.now() }; try { g[id].c = await bot.sock.groupInviteCode(id) } catch { /* riprovo tra tre giorni */ } if (!g[id].c) delete g[id]; bot.db.tocca('sistema', 'inviti'); return } })

  /* ========== IL RE ========== */
  const regni = bot.regni = new Map()
  bot.cmd(['re', 'regina', 'trono'], { ...N, pausa: 30, desc: 'Uno di voi diventa re per 10 minuti e decide una legge' }, async m => {
    if (regni.has(m.chat)) stop(`👑 Regna già ${bot.nome(regni.get(m.chat).re)}. Aspettate che cada.`); const p = new Set(), g = bot.gara(m, bot.ENTRATA, async () => {
      if (p.size < 3) { g.via(); return dice(m, '👑 Servono almeno tre persone: un re senza popolo è solo uno col cappello.') } const re = scegli([...p]), l = mescola(LEGGI).slice(0, 4); g.fase = 1; const regna = async k => { g.via(); await inizia(m, re, l[k]) }
      g.testo = async (x, t) => { if (x.chi === re && /^[1-4]$/.test(t) && g.vivo()) await regna(t - 1) }; await dice(m, `👑 Il trono va a ${tag(re)}!\n\nMaestà, scelga la legge:\n${l.map((x, i) => `*${i + 1}.* ${x[0]}`).join('\n')}\n\nHa 60 secondi.`, [re]); fra(g, 60, () => regna(tra(0, 3)))
    }); Object.assign(g, { nome: 're', fase: 0, apre: () => !g.fase }); if (!bot.isIo(m.chi)) p.add(m.chi); g.testo = async (x, t) => { if (!vuole(t)) return; p.add(x.chi); await x.reagisci('👑') }
    g.annuncio = (await m.scrivi(`👑 *IL TRONO È VUOTO*\nScrivi *io* per candidarti. Tra ${bot.ENTRATA} secondi ne incorono uno a caso.\n\nIl re decide una legge che vale *10 minuti*. Chi la viola paga lui.`))?.key?.id; bot.richiamo(m.chat, g, () => p, '👑')
  })
  const inizia = async (m, re, legge) => {
    const R = { re, legge, multe: {}, parlato: {}, cassa: 0, react: 0 }; regni.set(m.chat, R); R.fine = async () => { if (regni.get(m.chat) !== R) return; clearTimeout(R.timer); regni.delete(m.chat); const c = Object.entries(R.multe).sort((a, b) => b[1] - a[1]), buoni = Object.keys(R.parlato).filter(i => R.parlato[i] >= 3 && !R.multe[i] && i !== re); buoni.forEach(i => { bot.utente(i).soldi += 150 }); await dice(m, `🏚️ *Il regno di ${bot.nome(re)} è finito.*\nTasse incassate: *${num(R.cassa)}* ${d}${c.length ? `\n\n🚨 Più ricercati:\n${c.slice(0, 3).map(([i, n]) => `▸ ${bot.nome(i)}: ${n} ${n === 1 ? 'multa' : 'multe'}`).join('\n')}` : '\nNemmeno una multa. Popolo noioso.'}${buoni.length ? `\n\n🎖️ Sudditi modello, +150 ${d}: ${buoni.slice(0, 15).map(tag).join(' ')}` : ''}`, buoni.slice(0, 15)) }
    R.timer = setTimeout(() => R.fine().catch(e => bot.guasto('re', e)), 6e5); R.timer.unref?.(); await dice(m, `📜 *EDITTO DI ${bot.nome(re).toUpperCase()}*\n\n${legge[0]}.\n\nVale 10 minuti da adesso. Ogni sgarro costa *20* ${d}, che vanno al re. Lui può fare come vuole, è il re.`)
  }
  bot.ogniMessaggio(async m => { const R = m.gruppo && regni.get(m.chat); if (!R || m.raw.key.fromMe || m.tipo && !/^(conversation|extendedTextMessage)$/.test(m.tipo) || !lettere(m.testo) && !m.testo.trim() || m.testo.startsWith(P()) || m.chi === R.re || bot.partite.has(m.chat) || !fresco(m)) return; R.parlato[m.chi] = (R.parlato[m.chi] || 0) + 1; const t = m.testo.replace(/@\d+/g, '').replace(/https?:\/\/\S+/g, '').trim(); if (!t || R.legge[1](t) || (R.multe[m.chi] || 0) >= 10) return; const q = Math.min(20, m.u.soldi); R.multe[m.chi] = (R.multe[m.chi] || 0) + 1; m.u.soldi -= q; bot.utente(R.re).soldi += q; R.cassa += q; if (Date.now() - R.react > 5000) { R.react = Date.now(); await m.reagisci('🚨') } })

  /* ========== BATTAGLIA NAVALE: UNO CONTRO UNO O CONTRO IL BOT ==========
     Mare 8×8, quattro navi a testa piazzate dal bot (niente fase di piazzamento:
     in gruppo le posizioni si vedrebbero). Se colpisci spari ancora. Le navi
     avversarie non si vedono: si vedono solo i colpi. Contro il bot si vede
     anche la propria flotta. */
  const navaleSfida = async (m, avversario) => {
    const LATI = 8, NAVI = [[4, 'ammiraglia'], [3, 'incrociatore'], [3, 'cacciatorpediniere'], [2, 'pattugliatore']], solo = avversario === 'bot'
    const giocatori = [m.chi, avversario], nome = i => i === 'bot' ? (bot.cfg.nome || 'Bot di Cesco') : bot.nome(i), chi = i => i === 'bot' ? `*${nome(i)}*` : tag(i)
    const flotta = () => { const mare = Array(LATI * LATI).fill(-1), navi = []; for (const [k, [L]] of NAVI.entries()) for (; ;) { const o = tra(0, 1), x = tra(0, o ? LATI - L : LATI - 1), y = tra(0, o ? LATI - 1 : LATI - L), c = Array.from({ length: L }, (_, i) => o ? y * LATI + x + i : (y + i) * LATI + x); if (c.some(i => mare[i] >= 0)) continue; c.forEach(i => { mare[i] = k }); navi.push({ c, vive: L, nome: NAVI[k][1] }); break } return { mare, navi } }
    const flotte = [flotta(), flotta()], spari = [new Map(), new Map()], coord = i => 'ABCDEFGH'[i % LATI] + (Math.floor(i / LATI) + 1)
    let turno = 0, finita = false
    const restano = k => flotte[k].navi.filter(x => x.vive).length
    /* vista dei colpi del giocatore k sul mare avversario; con leNavi mostra anche le navi sane (solo la propria flotta) */
    const vista = (k, leNavi) => { const f = flotte[1 - k], s = spari[k]; return '⬛' + 'ABCDEFGH'.split('').map(c => c).join('') + '\n' + Array.from({ length: LATI }, (_, y) => `${y + 1}️⃣` + Array.from({ length: LATI }, (_, x) => { const i = y * LATI + x, v = s.get(i); if (v === 'affondata') return '💥'; if (v === 'preso') return '🔥'; if (v === 'acqua') return '💧'; return leNavi && f.mare[i] >= 0 ? '🚢' : '⬜' }).join('')).join('\n') }
    const quadro = () => solo ? `🌊 *Il mare di ${nome('bot')}*\n${vista(0)}\n\n🚢 *Le tue navi*\n${vista(1, true)}` : `🎯 *Colpi di ${nome(giocatori[0])}*\n${vista(0)}\n\n🎯 *Colpi di ${nome(giocatori[1])}*\n${vista(1)}`
    const g = bot.gara(m, 600, () => chiudi('⌛ Tempo finito: la battaglia resta senza vincitore.')); g.nome = 'navale'; g.g = giocatori.filter(i => i !== 'bot')
    const chiudi = async testo => { if (finita) return; finita = true; g.via(); await dice(m, `${quadro()}\n\n${testo}`, g.g) }
    const vinci = async k => { const w = giocatori[k], premio = solo ? 250 : 300; if (w !== 'bot') { const u = bot.utente(w); u.soldi += premio; u.xp += 25; bot.db.tocca('utente', w); await bot.emetti('vittoria', { ...m, chi: w, u, nome: nome(w) }) } await chiudi(w === 'bot' ? `😎 *Ho affondato tutta la tua flotta.* Rivincita: *${P()}navale bot*` : `🏆 *${nome(w)} affonda tutta la flotta avversaria!* +${premio} ${d}`) }
    /* un colpo del giocatore k: torna 'acqua', 'preso' o 'affondata' */
    const spara = (k, i) => { const f = flotte[1 - k], n = f.mare[i]; if (n < 0) { spari[k].set(i, 'acqua'); return 'acqua' } const nave = f.navi[n]; nave.vive--; if (nave.vive) { spari[k].set(i, 'preso'); return 'preso' } nave.c.forEach(j => spari[k].set(j, 'affondata')); return 'affondata' }
    /* il bot spara a caso, ma dopo un colpo cerca intorno finché non affonda */
    const bersagli = []
    const colpoBot = () => { for (; ;) { let i; if (bersagli.length) i = bersagli.shift(); else { const libere = Array.from({ length: LATI * LATI }, (_, j) => j).filter(j => !spari[1].has(j)); i = scegli(libere) } if (i === undefined || spari[1].has(i)) continue; const esito = spara(1, i); if (esito === 'preso') for (const j of [i - 1, i + 1, i - LATI, i + LATI]) if (j >= 0 && j < LATI * LATI && Math.abs(j % LATI - i % LATI) <= 1 && !spari[1].has(j)) bersagli.push(j); if (esito === 'affondata') bersagli.length = 0; return { i, esito } } }
    g.testo = async (x, t) => {
      if (finita || !g.vivo() || !giocatori.includes(x.chi)) return
      if (/^(resa|mi arrendo|arrendo)$/.test(t)) { const k = giocatori.indexOf(x.chi); await chiudi(`🏳️ ${nome(x.chi)} si arrende: vince ${nome(giocatori[1 - k])}.`); return }
      if (x.chi !== giocatori[turno]) return x.reagisci('✋')
      const r = /^([a-h])\s?([1-8])$/.exec(t); if (!r) return
      const i = (r[2] - 1) * LATI + r[1].charCodeAt(0) - 97; if (spari[turno].has(i)) return x.reagisci('🔁')
      fra(g, 600, () => chiudi('⌛ Tempo finito: la battaglia resta senza vincitore.'))
      const esito = spara(turno, i), affondata = esito === 'affondata' ? flotte[1 - turno].navi.find(n => !n.vive && n.c.includes(i)) : null
      if (!restano(1 - turno)) return vinci(turno)
      if (!solo) { if (esito === 'acqua') turno ^= 1; return dice(m, `${quadro()}\n\n${esito === 'acqua' ? `💧 ${nome(x.chi)}: acqua in *${coord(i)}*.` : esito === 'preso' ? `🔥 ${nome(x.chi)} colpisce in *${coord(i)}*! Spara ancora.` : `💥 ${nome(x.chi)} affonda ${affondata.nome} in *${coord(i)}*! Spara ancora.`}\nTocca a ${chi(giocatori[turno])}: scrivi la casella, per esempio *B7*. Navi rimaste: ${nome(giocatori[0])} ${restano(0)}, ${nome(giocatori[1])} ${restano(1)}.`, giocatori) }
      if (esito !== 'acqua') return dice(m, `${quadro()}\n\n${esito === 'preso' ? `🔥 Colpita in *${coord(i)}*! Spara ancora.` : `💥 Hai affondato ${affondata.nome} in *${coord(i)}*! Spara ancora.`}\nMi restano *${restano(1)}* navi.`, [m.chi])
      const miei = []; for (; ;) { const c = colpoBot(); miei.push(`${coord(c.i)} ${c.esito === 'acqua' ? '💧' : c.esito === 'preso' ? '🔥' : '💥'}`); if (!restano(0)) return vinci(1); if (c.esito === 'acqua') break }
      return dice(m, `${quadro()}\n\n💧 Acqua in *${coord(i)}*. Io sparo: ${miei.join(' · ')}\nTocca a te: scrivi la casella. Le tue navi rimaste: *${restano(0)}*, le mie: *${restano(1)}*.`, [m.chi])
    }
    return dice(m, `🚢 *BATTAGLIA NAVALE* ${solo ? `contro ${nome('bot')}` : `${nome(giocatori[0])} contro ${nome(giocatori[1])}`}\n\n${quadro()}\n\nQuattro navi a testa (${NAVI.map(n => `${n[1]} da ${n[0]}`).join(', ')}), già piazzate e nascoste.\n${chi(giocatori[0])} inizia: scrivi la casella, per esempio *B7*. Se colpisci spari ancora. Per arrenderti scrivi *resa*.`, g.g)
  }

  /* ========== BATTAGLIA NAVALE: TUTTI CONTRO IL BOT ========== */
  bot.cmd(['navale', 'battaglianavale', 'navalesolo'], { ...G, pausa: 30, desc: 'Battaglia navale: tutti insieme, contro qualcuno o contro il bot', uso: '@persona, oppure bot' }, async m => {
    const resto = pulisci(m.resto)
    if (m.usato === 'navalesolo' || /^(bot|solo|contro (il )?bot|contro di te)$/.test(resto) || m.citati?.some(i => bot.isIo(i))) return navaleSfida(m, 'bot')
    const av = m.persona(false)
    if (av) { if (av === m.chi || bot.isIo(av)) stop('🚢 Scegli un avversario vero.'); if (!bot.parte(m.chat, av)) stop('🚢 Non è nel gruppo.'); if (bot.db.leggi('utente', av)?.noTag) stop('🚢 Ha chiesto di non essere taggato/a.'); return navaleSfida(m, av) }
    const NAVI = [4, 3, 3, 2, 2], mare = Array(100).fill(-1), navi = [], px = Array(100).fill(''), colpi = new Map(), cd = new Map(); let n = 0
    for (const [k, L] of NAVI.entries()) for (; ;) { const o = tra(0, 1), x = tra(0, o ? 10 - L : 9), y = tra(0, o ? 9 : 10 - L), c = Array.from({ length: L }, (_, i) => o ? y * 10 + x + i : (y + i) * 10 + x); if (c.some(i => mare[i] >= 0)) continue; c.forEach(i => { mare[i] = k }); navi.push({ c, vive: L }); break }
    const vista = t => img(bot.carta?.tela(breve(m.chat), 10, 10, px, n, { sotto: t, piede: 'Scrivete per esempio: B7', fondo: '#dcecf5' })), restano = () => navi.filter(x => x.vive).length
    const finita = async vinto => { g.via(); navi.forEach(x => x.c.forEach(i => { if (!px[i]) px[i] = '#f0b429' })); const top = [...colpi].sort((a, b) => b[1] - a[1]), chi = [...cd.keys()]; if (vinto) chi.forEach(i => { bot.utente(i).soldi += 250; bot.utente(i).xp += 25 }); await manda(m, await vista(vinto ? 'Flotta affondata' : 'In giallo, le navi salve'), vinto ? `🏆 *FLOTTA AFFONDATA* con ${n} colpi!\n${chi.slice(0, 20).map(tag).join(' ')} +250 ${d} a testa${top[0] ? `\n🎯 Miglior mira: ${bot.nome(top[0][0])}, ${top[0][1]} a segno` : ''}` : `🌊 *Ho vinto io.* Mi restano *${restano()}* navi. In giallo, dove stavano.`, vinto ? chi.slice(0, 20) : []) }
    const g = bot.gara(m, 600, () => finita(false)); g.nome = 'navale'
    g.testo = async (x, t) => { const r = /^([a-j])\s?(10|[1-9])$/.exec(t); if (!r || !g.vivo()) return; if ((cd.get(x.chi) || 0) > Date.now()) return x.reagisci('⏳'); const i = (r[2] - 1) * 10 + r[1].charCodeAt(0) - 97; if (px[i]) return x.reagisci('🔁'); cd.set(x.chi, Date.now() + 6000); n++; const k = mare[i]
      if (k < 0) { px[i] = '#6fb1d6'; if (n >= 45) return finita(false); await x.reagisci('💧'); if (n % 9 === 0) await manda(m, await vista(`${45 - n} colpi rimasti`), `🌊 Colpi rimasti: *${45 - n}*. Navi in mare: *${restano()}*.`); return } px[i] = '#d9342b'; colpi.set(x.chi, (colpi.get(x.chi) || 0) + 1); x.u.soldi += 30; navi[k].vive--
      if (navi[k].vive) { await x.reagisci('🔥'); return n >= 45 ? finita(false) : undefined } navi[k].c.forEach(j => { px[j] = '#1a1c22' }); x.u.soldi += 100; if (!restano()) return finita(true); if (n >= 45) return finita(false); await manda(m, await vista(`${45 - n} colpi rimasti`), `💥 *${x.nome}* ne affonda una da ${navi[k].c.length}! +100 ${d}\nNavi in mare: *${restano()}* · colpi: *${45 - n}*`) }
    bot.dritta(m.chat, 'Battaglia navale', navi.map(x => x.c.map(i => 'ABCDEFGHIJ'[i % 10] + (Math.floor(i / 10) + 1)).join(' ')).join('\n')); return manda(m, await vista('Cinque navi nascoste, 45 colpi'), `🚢 *BATTAGLIA NAVALE*\nHo nascosto cinque navi. Avete *45 colpi in tutto*, tutti insieme.\n\nPer sparare scrivi la casella: *B7*\n🔥 preso · 💧 acqua`)
  })

  /* ========== SFIDA RAP ========== */
  bot.cmd(['rap', 'sfidarap'], { ...N, pausa: 30, desc: 'Due di voi si sfidano a rime, scritte sul momento. Votate voi', uso: '@persona' }, async m => {
    const b = m.citati.find(i => !bot.isIo(i) && i !== m.chi) || (m.cit && !m.cit.io && m.cit.chi !== m.chi ? m.cit.chi : null); if (!b) stop(`🎤 Chi sfidi? *${P()}rap @persona*`); if (!bot.parte(m.chat, b)) stop('🎤 Non è nel gruppo.'); if (bot.db.leggi('utente', b)?.noTag) stop('🎤 Ha chiesto di non essere taggato/a.'); const A = m.nome, B = bot.nome(b), voti = new Map(); let s = null
    let g; const conta = async () => { g.via(); const v = [1, 2].map(k => [...voti.values()].filter(y => y === k).length); if (!voti.size) return dice(m, '🎤 Nessuno ha votato. Il pubblico era al bar.'); if (v[0] === v[1]) return dice(m, `🎤 Pari, *${v[0]}* a *${v[1]}*. Serve la bella.`); const w = v[0] > v[1] ? m.chi : b; bot.utente(w).soldi += 300; await dice(m, `🏆 Vince ${tag(w)}, *${Math.max(...v)}* a *${Math.min(...v)}*! +300 ${d}`, [w]) }; g = bot.gara(m, 120, conta); await m.reagisci('🎤')
    if (bot.ai?.attiva) try { const t = await Promise.race([bot.ai.chiedi([{ role: 'system', content: 'Scrivi una sfida rap originale in italiano tra due amici dello stesso gruppo WhatsApp di adulti. Quattro versi a testa, in rima, ironici e taglienti, solo in italiano. Prendi in giro abitudini da chat: ritardi, messaggi lunghi, visualizzato senza risposta. Mai aspetto fisico, origine, salute, famiglia, orientamento, sesso, reati. Non copiare canzoni esistenti. Rispondi solo con JSON: {"a":"quattro versi separati da \\n","b":"quattro versi separati da \\n"}' }, { role: 'user', content: `a = ${taglia(A, 20)}, b = ${taglia(B, 20)}` }], { max: 320, caldo: 1 }), attendi(12000).then(() => '')]), j = JSON.parse(/\{[\s\S]*\}/.exec(t)?.[0] || 'null'); if (j?.a && j?.b && !DELICATO.test(j.a + j.b)) s = [j.a, j.b].map(y => taglia(String(y).replace(/[@*]/g, ''), 400)) } catch { /* uso le strofe pronte */ } if (!g.vivo()) return
    s ||= bot.freschi(m.chat, 'rap', STROFE); g.testo = async (x, t) => { if (!/^[12]$/.test(t) || voti.has(x.chi)) return; if (x.chi === m.chi || x.chi === b) return x.reagisci('🤐'); voti.set(x.chi, +t); await x.reagisci('🎤') }
    await dice(m, `🎤 *${A.toUpperCase()} CONTRO ${B.toUpperCase()}*\n\n*1. ${A}*\n${s[0]}\n\n*2. ${B}*\n${s[1]}\n\nChi ha spaccato? Votate *1* o *2*, avete 80 secondi. ${tag(b)}, difenditi.`, [b]); fra(g, bot.ENTRATA, conta)
  })

  /* ========== MOSAICO ========== */
  bot.cmd(['mosaico', 'tuttenoi', 'facce'], { ...U, pausa: 600, desc: 'Le facce di chi tiene vivo il gruppo, in un’immagine sola' }, async m => {
    const l = bot.membri(m.chat).filter(i => !bot.isIo(i) && !bot.db.leggi('utente', i)?.noTag).map(i => [i, bot.db.leggi('membro', m.chat + '|' + i)?.msg || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 30); if (l.length < 4) stop('🖼️ Servono almeno quattro persone che hanno scritto.'); await m.reagisci('⏳')
    const f = []; for (const [i] of l) { f.push({ id: i, nome: bot.nome(i), foto: await Promise.race([bot.foto(i).catch(() => null), attendi(bot.attesaFoto ?? 2500).then(() => null)]) }); await attendi(bot.attesaFoto ? 0 : 350) }
    const i = await img(bot.carta?.mosaico(breve(m.chat), f)); if (!i) stop('🖼️ Oggi l’immagine non mi riesce. Riprova più tardi.'); return m.scrivi({ image: i, caption: `🖼️ *Siamo noi.*\n${f.length} facce, quelle che scrivono di più. Chi manca sa cosa fare.` })
  })
}
