// Comandi +18 per gruppi solo maggiorenni: misuratori e azioni a sequenza
import { stop } from '../core.js'
import { tag, tra, scegli, barra, attendi } from '../util.js'

const FIRMA = '_🔞 Solo maggiorenni_'
const sleep = ms => new Promise(r => setTimeout(r, ms))

export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', H = { cat: 'divertimento', pausa: 4 }

  const chi = m => m.persona(false) || m.chi
  const punti = (u, n = 10) => { u.hot = (u.hot || 0) + n; return n }

  /* ---------- misuratori ---------- */
  bot.cmd(['pene'], { ...H, desc: 'Stima i centimetri (scherzo +18)', uso: '@persona' }, m => {
    const i = chi(m), cm = tra(1, 45)
    const v = cm >= 30 ? 'leggenda 🔥' : cm >= 20 ? 'rispettabile 😏' : cm >= 12 ? 'nella media' : 'modestia è virtù'
    return m.rispondi(`📏 *CALCOLO*\n\n${tag(i)} → *${cm} cm*\n${barra(cm, 45)}\n_${v}_\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['tette'], { ...H, desc: 'Stima la taglia (scherzo +18)', uso: '@persona' }, m => {
    const i = chi(m), t = scegli(['prima', 'seconda', 'terza', 'quarta', 'quinta', 'sesta', 'settima', 'ottava'])
    return m.rispondi(`🍒 *TAGLIA*\n\n${tag(i)} → *${t}*\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['culo'], { ...H, desc: 'Verdetto sul culo (scherzo +18)', uso: '@persona' }, m => {
    const i = chi(m), t = scegli(['sodo', 'piatto', 'palestrato', 'morbido', 'da copertina', 'invidiabile', 'discreto', 'atomico'])
    return m.rispondi(`🍑 *VERDETTO*\n\n${tag(i)} ha il culo *${t}*\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['figa'], { ...H, desc: 'Misura scherzosa +18', uso: '@persona' }, m => {
    const i = chi(m), cm = tra(1, 20)
    return m.rispondi(`📐 *MISURA*\n\n${tag(i)} → *${cm} cm*\n${barra(cm, 20)}\n\n${FIRMA}`, { menziona: [i] })
  })

  /* ---------- azioni a sequenza ---------- */
  bot.cmd(['ditalino'], { ...H, pausa: 8, desc: 'Sequenza ditalino +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const step = [
      `☝️ Un dito… ${tag(i)} inizia a sentire qualcosa`,
      `✌️ Due dita… accelera`,
      `🤟 Tre dita… non riesce a stare ferma/o`,
      `💦 *${bot.nome(i)}* è venuta/o. Il gruppo è bagnato.`
    ]
    await m.reagisci('🔞')
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d} hot\n${FIRMA}`)
  })

  bot.cmd(['sega'], { ...H, pausa: 8, desc: 'Sequenza sega +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const step = [
      `🖐️ Su… ${tag(i)} chiude gli occhi`,
      `👇 Giù… ritmo costante`,
      `🖐️ Su e giù… più veloce`,
      `💦 *${bot.nome(i)}* ha riempito il gruppo.`
    ]
    await m.reagisci('🔞')
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d} hot\n${FIRMA}`)
  })

  bot.cmd(['pompino'], { ...H, pausa: 8, desc: 'Sequenza pompino +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const step = [
      `😮 Bocca aperta… ${tag(i)} si avvicina`,
      `👅 Lecca… lento`,
      `🥵 Più a fondo… non si ferma`,
      `💦 *${bot.nome(i)}* ha finito. Applausi dal gruppo.`
    ]
    await m.reagisci('🔞')
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d} hot\n${FIRMA}`)
  })

  bot.cmd(['lecca'], { ...H, pausa: 5, desc: 'Lecca qualcuno (scherzo +18)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    await m.scrivi(`👅 ${m.tag} sta leccando ${tag(i)}…`, { menziona: [m.chi, i] })
    await sleep(1200)
    await m.scrivi(`😛 ${tag(i)} non sa più dove guardare.\n${FIRMA}`, { menziona: [i] })
    punti(m.u, 8)
  })

  bot.cmd(['scopa'], { ...H, pausa: 6, desc: 'Scena hot +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const scene = [
      `${m.tag} tira ${tag(i)} sul divano e inizia una sessione che fa tremare il gruppo.`,
      `${m.tag} e ${tag(i)} spariscono in bagno. Si sentono solo urla e risate.`,
      `${tag(i)} finisce sotto ${m.tag}. Il gruppo finge di non vedere.`
    ]
    await m.scrivi(`🔥 ${scegli(scene)}\n\n${FIRMA}`, { menziona: [m.chi, i] })
    const bonus = punti(m.u, 12); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}`)
  })

  bot.cmd(['threesome', 'trisome'], { ...H, gruppo: 1, pausa: 8, desc: 'Threesome +18: tagga due persone', uso: '@a @b' }, async m => {
    const l = m.citati.filter(i => !bot.isIo(i) && i !== m.chi)
    if (l.length < 2) stop(`Tagga due persone: *${P()}threesome @uno @due*`)
    const [a, b] = l
    await m.scrivi(`🔥 *THREESOME*\n\n${m.tag}, ${tag(a)} e ${tag(b)} chiudono la porta.\nIl gruppo sente tutto. Non chiede dettagli.\n\n${FIRMA}`, { menziona: [m.chi, a, b] })
    const bonus = punti(m.u, 20); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}`)
  })

  /* ---------- classifica e menu ---------- */
  bot.cmd(['classificahot', 'tophot'], { ...H, gruppo: 1, pausa: 10, desc: 'Classifica punti hot del gruppo' }, m => {
    const l = bot.membri(m.chat).map(i => [i, bot.utente(i).hot || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10)
    return m.rispondi(l.length
      ? `🏆 *CLASSIFICA HOT*\n\n${l.map(([i, n], k) => `${k + 1}. *${bot.nome(i)}* · ${n} 🔥`).join('\n')}\n\n${FIRMA}`
      : `Ancora nessuno. Prova *${P()}sega @persona* o *${P()}ditalino @persona*`)})

  bot.cmd(['menu18', 'hot', 'menuhot'], { ...H, desc: 'Menu comandi +18' }, m => m.rispondi(`╭━━━〔 🔞 *MENU +18* 〕━━━┈
┃ Solo per gruppi maggiorenni
╰━━━━━━━━━━━━━━━━┈

*Misuratori*
▸ ${P()}pene @persona
▸ ${P()}tette @persona
▸ ${P()}culo @persona
▸ ${P()}figa @persona

*Azioni (sequenza)*
▸ ${P()}ditalino @persona
▸ ${P()}sega @persona
▸ ${P()}pompino @persona
▸ ${P()}lecca @persona
▸ ${P()}scopa @persona
▸ ${P()}threesome @a @b

*Extra*
▸ ${P()}classificahot

${FIRMA}`)
}
