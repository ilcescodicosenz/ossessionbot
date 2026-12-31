// Comandi +18, spenti di base: in un gruppo li accende un admin (.hot on) solo se sono tutti maggiorenni. Niente consenso singolo da dare prima: li usa o li riceve chi ha età da maggiorenne in scheda, salvo chi ha detto no (.hotconsenso off) o non vuole tag. Nei gruppi ragazzi/scuola non si accendono mai. In privato valgono solo su se stessi.
import { stop } from '../core.js'
import { tag, tra, scegli, barra, pulisci } from '../util.js'

const FIRMA = '_Solo maggiorenni, chi dice no resta fuori_'
const sleep = ms => new Promise(r => setTimeout(r, ms))

export default bot => {
  const P = () => bot.cfg.prefisso, d = '\u{1F48E}', H = { cat: 'divertimento', pausa: 4 }

  const punti = (u, n = 10) => { u.hot = (u.hot || 0) + n; return n }
  /* età scritta nella scheda: ignota non basta, minorenne è fuori sempre */
  const eta = i => { const e = bot.db.leggi('utente', bot.id(i))?.profilo?.eta; return e === undefined || e === null || e === '' || !Number.isFinite(+e) ? null : +e }
  const adulto = i => eta(i) >= 18, minore = i => eta(i) !== null && eta(i) < 18
  /* niente consenso da dare prima: resta fuori solo chi ha detto no. hotConsenso=false è il vecchio «off»: vale ancora come no finché non riattiva. */
  const dettoNo = i => { const u = bot.db.leggi('utente', bot.id(i)); return u?.hotNo === true || u?.hotConsenso === false }
  const noTag = i => !!bot.db.leggi('utente', bot.id(i))?.noTag
  const fuori = i => dettoNo(i) || noTag(i)
  const vietatoQui = m => !!(m.gruppo && (m.c?.ragazzi || m.c?.tipo === 1))

  /* il cancello, uguale per tutti i comandi +18: niente eccezioni per admin o proprietario */
  const cancello = m => {
    if (vietatoQui(m)) stop('🔞 Qui niente +18: è un gruppo ragazzi o scuola.')
    if (m.gruppo && !m.c?.hotOn) stop(`🔞 Qui i comandi +18 sono spenti. Solo in un gruppo di soli maggiorenni un admin può accenderli: *${P()}hot on*`)
    if (minore(m.chi)) stop('🔞 Solo per maggiorenni.')
    if (!adulto(m.chi)) stop(`🔞 Per i comandi +18 serve la scheda con l’età da maggiorenne: *${P()}iosono*`)
    if (dettoNo(m.chi)) stop(`🔞 Hai detto no ai comandi +18, quindi su di te non partono. Per riattivarli: *${P()}hotconsenso on*`)
  }
  /* chi viene tirato in mezzo: in privato nessuno, in gruppo solo un maggiorenne che non ha detto no e non ha chiesto di non essere taggato */
  const bersaglio = (m, i) => {
    if (!i || bot.isIo(i)) stop('Scegli una persona del gruppo.')
    if (i === m.chi) return i
    if (!m.gruppo) stop('🔞 In privato i comandi +18 valgono solo su te stesso: niente altre persone.')
    if (minore(i) || !adulto(i) || fuori(i)) stop(`🔞 Su *${bot.nome(i)}* non parte: serve un maggiorenne in scheda che non abbia detto no e non abbia chiesto di non essere taggato.`)
    return i
  }
  const chi = m => bersaglio(m, m.persona(false) || m.chi)
  const altro = m => bersaglio(m, m.persona())

  bot.cmd(['hotconsenso', 'consensohot'], { ...H, desc: '+18: dì no per restare fuori, on per rientrare (non serve darlo prima)', uso: 'on/off' }, m => {
    const a = pulisci(m.arg[0] || '')
    if (/^(off|no|disattiva|togli|via)$/.test(a)) { m.u.hotConsenso = false; m.u.hotNo = true; bot.db.tocca('utente', m.chi); return m.rispondi('🔞 Ok, hai detto no: i comandi +18 su di te non partono più. Per rientrare: *' + P() + 'hotconsenso on*') }
    if (/^(on|si|attiva|do)$/.test(a)) {
      if (minore(m.chi)) stop('🔞 Solo per maggiorenni.')
      if (!adulto(m.chi)) stop(`🔞 Prima serve la scheda con l’età da maggiorenne: *${P()}iosono*`)
      m.u.hotConsenso = true; m.u.hotNo = false; bot.db.tocca('utente', m.chi)
      return m.rispondi(`🔞 Ok, sei dentro. Non dovevi darlo prima: vale dove un admin ha acceso *${P()}hot on* in un gruppo di maggiorenni.${m.u.noTag ? `\n🤫 Hai attivo il «non taggarmi»: finché resta, gli altri non possono tirarti in mezzo. Per toglierlo: *${P()}nontaggarmi*` : ''}\nPer dire no quando vuoi: *${P()}hotconsenso off*`)
    }
    return m.rispondi(dettoNo(m.chi)
      ? `🔞 Hai detto no ai comandi +18: su di te non partono. Per rientrare: *${P()}hotconsenso on*`
      : `🔞 Comandi +18: nessun consenso da dare prima. Se sei maggiorenne in scheda e un admin ha acceso *${P()}hot on*, puoi usarli.\nPer restare fuori: *${P()}hotconsenso off*`)
  })
  bot.cmd(['pene'], { ...H, desc: 'Stima i centimetri (scherzo +18)', uso: '@persona' }, m => {
    cancello(m); const i = chi(m), cm = tra(1, 45)
    const v = cm >= 30 ? 'leggenda' : cm >= 20 ? 'rispettabile' : cm >= 12 ? 'nella media' : 'modestia è virtù'
    return m.rispondi(`CALCOLO\n\n${tag(i)} → *${cm} cm*\n${barra(cm, 45)}\n_${v}_\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['tette'], { ...H, desc: 'Stima la taglia (scherzo +18)', uso: '@persona' }, m => {
    cancello(m); const i = chi(m), t = scegli(['prima', 'seconda', 'terza', 'quarta', 'quinta', 'sesta', 'settima', 'ottava'])
    return m.rispondi(`TAGLIA\n\n${tag(i)} → *${t}*\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['culo'], { ...H, desc: 'Verdetto sul culo (scherzo +18)', uso: '@persona' }, m => {
    cancello(m); const i = chi(m), t = scegli(['sodo', 'piatto', 'palestrato', 'morbido', 'da copertina', 'invidiabile', 'discreto', 'atomico'])
    return m.rispondi(`VERDETTO\n\n${tag(i)} ha il culo *${t}*\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['figa'], { ...H, desc: 'Misura scherzosa +18', uso: '@persona' }, m => {
    cancello(m); const i = chi(m), cm = tra(1, 20)
    return m.rispondi(`MISURA\n\n${tag(i)} → *${cm} cm*\n${barra(cm, 20)}\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['ditalino'], { ...H, pausa: 8, desc: 'Sequenza ditalino +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    cancello(m); const i = altro(m)
    const step = [
      `1 dito: ${tag(i)} inizia a sentire qualcosa`,
      `2 dita: accelera`,
      `3 dita: non riesce a stare ferma/o`,
      `*${bot.nome(i)}* è venuta/o.`
    ]
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}\n${FIRMA}`)
  })

  bot.cmd(['sega'], { ...H, pausa: 8, desc: 'Sequenza sega +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    cancello(m); const i = altro(m)
    const step = [
      `Su: ${tag(i)} chiude gli occhi`,
      `Giù: ritmo costante`,
      `Su e giù: più veloce`,
      `*${bot.nome(i)}* ha finito.`
    ]
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}\n${FIRMA}`)
  })

  bot.cmd(['pompino'], { ...H, pausa: 8, desc: 'Sequenza pompino +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    cancello(m); const i = altro(m)
    const step = [
      `${tag(i)} si avvicina`,
      `Lento`,
      `Più a fondo, non si ferma`,
      `*${bot.nome(i)}* ha finito.`
    ]
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}\n${FIRMA}`)
  })

  bot.cmd(['lecca'], { ...H, pausa: 5, desc: 'Lecca qualcuno (scherzo +18)', uso: '@persona' }, async m => {
    cancello(m); const i = altro(m)
    await m.scrivi(`${m.tag} sta leccando ${tag(i)}`, { menziona: [m.chi, i] })
    await sleep(1200)
    await m.scrivi(`${tag(i)} non sa più dove guardare.\n${FIRMA}`, { menziona: [i] })
    punti(m.u, 8)
  })

  /* si chiama scopahot, non scopa: «scopa» resta libera per le carte */
  bot.cmd(['scopahot', 'scenahot'], { ...H, pausa: 6, desc: 'Scena hot +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    cancello(m); const i = altro(m)
    const scene = [
      `${m.tag} e ${tag(i)} spariscono un attimo. Il gruppo finge di non vedere.`,
      `${m.tag} tira ${tag(i)} da parte. Si sente solo il gruppo che ride.`
    ]
    await m.scrivi(`${scegli(scene)}\n\n${FIRMA}`, { menziona: [m.chi, i] })
    const bonus = punti(m.u, 12); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}`)
  })

  bot.cmd(['threesome', 'trisome'], { ...H, gruppo: 1, pausa: 8, desc: 'Threesome +18: tagga due persone', uso: '@a @b' }, async m => {
    cancello(m)
    const l = [...new Set(m.citati.filter(i => !bot.isIo(i) && i !== m.chi))]
    if (l.length < 2) stop(`Tagga due persone: *${P()}threesome @uno @due*`)
    const [a, b] = l; bersaglio(m, a); bersaglio(m, b)
    await m.scrivi(`${m.tag}, ${tag(a)} e ${tag(b)} chiudono la porta.\n\n${FIRMA}`, { menziona: [m.chi, a, b] })
    const bonus = punti(m.u, 20); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}`)
  })

  /* ---------- nuovi: maliziosi ma non grafici, solo tra maggiorenni che non hanno detto no ---------- */
  bot.cmd(['complimentohot'], { ...H, desc: 'Complimento malizioso elegante +18', uso: '@persona' }, m => {
    cancello(m); const i = chi(m)
    const f = scegli([
      'hai quel modo di guardare che fa perdere il filo anche a chi il filo lo tiene stretto',
      'sei il tipo di distrazione per cui uno cambia strada apposta',
      'hai una presenza che si nota prima ancora che tu parli, e dopo è peggio',
      'con te anche una conversazione normale sembra avere un secondo significato',
      'hai il sorriso di chi sa benissimo l’effetto che fa'
    ])
    punti(m.u, 5)
    return m.rispondi(`💋 ${tag(i)}, ${f}.\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['domandahot'], { ...H, desc: 'Domanda audace +18, si può passare', uso: '@persona' }, m => {
    cancello(m); const i = chi(m)
    const q = scegli([
      'qual è il complimento che ti ha fatto arrossire di più?',
      'cosa ti fa perdere la testa nei primi cinque minuti?',
      'il bacio più bello che ti hanno dato: dove eravate?',
      'qual è la tua mossa quando ti piace qualcuno?',
      'cosa guardi per prima cosa in una persona? Sii onesto/a.',
      'qual è il messaggio più audace che hai mandato?'
    ])
    punti(m.u, 5)
    return m.rispondi(`🔥 ${tag(i)}, domanda audace: ${q}\n_Puoi anche passare, senza spiegazioni._\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['votobacio'], { ...H, desc: 'Voto scherzoso al bacio +18', uso: '@persona' }, m => {
    cancello(m); const i = chi(m), v = tra(1, 10)
    const giudizio = v >= 9 ? 'da film, e non di quelli noiosi' : v >= 7 ? 'molto convincente' : v >= 5 ? 'promosso, con margine di miglioramento' : 'c’è da allenarsi, ma con impegno'
    punti(m.u, 5)
    return m.rispondi(`💋 VOTO BACIO\n\n${tag(i)} → *${v}/10*\n${barra(v, 10)}\n_${giudizio}_\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['rimorchiohot'], { ...H, desc: 'Frase da rimorchio elegante +18', uso: '@persona' }, m => {
    cancello(m); const i = chi(m)
    const f = scegli([
      'Scusa, stavo cercando una scusa per parlarti e ho deciso di essere onesto: volevo parlarti.',
      'Non credo nel colpo di fulmine, ma tu mi stai facendo cambiare idea con calma.',
      'Se ti offro qualcosa da bere, prometto di essere più interessante del bicchiere.',
      'Hai l’aria di chi rende migliore una serata solo restando un po’ di più.',
      'Posso sedermi qui? Giuro che le mie intenzioni sono quasi tutte buone.'
    ])
    punti(m.u, 5)
    return m.rispondi(`😏 ${i === m.chi ? 'Frase pronta per te' : `Per ${tag(i)}`}:\n«${f}»\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['sfidasguardo'], { ...H, desc: 'Sfida di sguardi +18: chi guarda altrove perde', uso: '@persona' }, m => {
    cancello(m); const i = altro(m)
    if (i === m.chi) stop(`Scegli un’altra persona maggiorenne: *${P()}sfidasguardo @persona*`)
    const vince = scegli([m.chi, i])
    punti(m.u, 5)
    return m.rispondi(`👀 SFIDA DI SGUARDI\n\n${m.tag} contro ${tag(i)}: chi guarda altrove per primo, perde.\n\nHa ceduto *${bot.nome(vince === m.chi ? i : m.chi)}*. Vince *${bot.nome(vince)}*, che evidentemente non si lascia distrarre.\n\n${FIRMA}`, { menziona: [m.chi, i] })
  })

  bot.cmd(['classificahot', 'tophot'], { ...H, gruppo: 1, pausa: 10, desc: 'Classifica punti hot +18 del gruppo' }, m => {
    cancello(m)
    const l = bot.membri(m.chat).filter(i => adulto(i) && !fuori(i)).map(i => [i, bot.utente(i).hot || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10)
    const testo = l.length ? l.map(([i, n], k) => `${k + 1}. *${bot.nome(i)}* · ${n}`).join('\n') : `Ancora nessuno. Prova *${P()}complimentohot @persona*`
    return m.rispondi(`CLASSIFICA HOT\n\n${testo}\n\n${FIRMA}`)
  })

  const menu = m => {
    if (vietatoQui(m)) stop('🔞 Qui niente +18: è un gruppo ragazzi o scuola.')
    if (minore(m.chi)) stop('🔞 Solo per maggiorenni.')
    return m.rispondi([
      'MENU +18',
      'Solo maggiorenni, mai in gruppi ragazzi/scuola. Chi dice no resta fuori.',
      m.gruppo ? `Qui sono *${m.c?.hotOn ? 'accesi' : 'spenti'}*. Un admin accende o spegne: *${P()}hot on* · *${P()}hot off*` : 'In privato valgono solo su te stesso, niente altre persone.',
      '',
      'Prima di usarli',
      `1. Scheda con età da maggiorenne: ${P()}iosono`,
      `2. Nessun consenso da dare prima. Per restare fuori: ${P()}hotconsenso off (per rientrare: ${P()}hotconsenso on)`,
      'Minori, età sconosciuta, chi ha detto no e chi non vuole tag restano fuori.',
      '',
      'Misuratori',
      P() + 'pene @persona',
      P() + 'tette @persona',
      P() + 'culo @persona',
      P() + 'figa @persona',
      '',
      'Azioni',
      P() + 'ditalino @persona',
      P() + 'sega @persona',
      P() + 'pompino @persona',
      P() + 'lecca @persona',
      P() + 'scopahot @persona',
      P() + 'threesome @a @b',
      '',
      'Maliziosi, non grafici',
      P() + 'complimentohot @persona',
      P() + 'domandahot @persona',
      P() + 'votobacio @persona',
      P() + 'rimorchiohot @persona',
      P() + 'sfidasguardo @persona',
      '',
      'Extra',
      P() + 'classificahot',
      '',
      FIRMA
    ].join('\n'))
  }

  bot.cmd(['menu18', 'hot', 'menuhot'], { ...H, desc: 'Menu comandi +18, accensione .hot on/off per gli admin', uso: 'on/off' }, m => {
    const a = pulisci(m.arg[0] || '')
    if (/^(on|off|attiva|disattiva|si|no)$/.test(a)) {
      if (!m.gruppo) stop(`🔞 L’accensione vale solo nei gruppi: un admin scrive *${P()}hot on* lì dentro. In privato i comandi +18 valgono solo su te stesso, se sei maggiorenne in scheda.`)
      if (!m.vip) stop('🛡️ Questo lo decide un admin.')
      if (/^(off|disattiva|no)$/.test(a)) { m.c.hotOn = false; bot.db.tocca('chat', m.chat); return m.rispondi('🧊 Comandi +18 spenti in questo gruppo.') }
      if (vietatoQui(m)) stop('🔞 Qui non si accende: è un gruppo ragazzi o scuola. Se è sbagliato, rifate la configurazione del gruppo.')
      m.c.hotOn = true; bot.db.tocca('chat', m.chat)
      return m.rispondi(`🔞 *Accesi.* Accendendoli confermi che qui sono *tutti maggiorenni*.\n\nNessun consenso singolo da dare prima: li usa e li riceve chi ha l’età da maggiorenne in scheda. Chi non vuole scrive *${P()}hotconsenso off* e resta fuori.\nMenu: *${P()}menu18* · Per spegnerli: *${P()}hot off*`)
    }
    return menu(m)
  })
}
