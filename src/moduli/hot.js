// Comandi +18 per gruppi solo maggiorenni: misuratori e azioni a sequenza
import { stop } from '../core.js'
import { tag, tra, scegli, barra } from '../util.js'

const FIRMA = '_Solo maggiorenni_'
const sleep = ms => new Promise(r => setTimeout(r, ms))

export default bot => {
  const P = () => bot.cfg.prefisso, d = '\u{1F48E}', H = { cat: 'divertimento', pausa: 4 }

  const chi = m => m.persona(false) || m.chi
  const punti = (u, n = 10) => { u.hot = (u.hot || 0) + n; return n }

  bot.cmd(['pene'], { ...H, desc: 'Stima i centimetri (scherzo +18)', uso: '@persona' }, m => {
    const i = chi(m), cm = tra(1, 45)
    const v = cm >= 30 ? 'leggenda' : cm >= 20 ? 'rispettabile' : cm >= 12 ? 'nella media' : 'modestia \u00e8 virt\u00f9'
    return m.rispondi(`CALCOLO\n\n${tag(i)} \u2192 *${cm} cm*\n${barra(cm, 45)}\n_${v}_\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['tette'], { ...H, desc: 'Stima la taglia (scherzo +18)', uso: '@persona' }, m => {
    const i = chi(m), t = scegli(['prima', 'seconda', 'terza', 'quarta', 'quinta', 'sesta', 'settima', 'ottava'])
    return m.rispondi(`TAGLIA\n\n${tag(i)} \u2192 *${t}*\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['culo'], { ...H, desc: 'Verdetto sul culo (scherzo +18)', uso: '@persona' }, m => {
    const i = chi(m), t = scegli(['sodo', 'piatto', 'palestrato', 'morbido', 'da copertina', 'invidiabile', 'discreto', 'atomico'])
    return m.rispondi(`VERDETTO\n\n${tag(i)} ha il culo *${t}*\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['figa'], { ...H, desc: 'Misura scherzosa +18', uso: '@persona' }, m => {
    const i = chi(m), cm = tra(1, 20)
    return m.rispondi(`MISURA\n\n${tag(i)} \u2192 *${cm} cm*\n${barra(cm, 20)}\n\n${FIRMA}`, { menziona: [i] })
  })

  bot.cmd(['ditalino'], { ...H, pausa: 8, desc: 'Sequenza ditalino +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const step = [
      `1 dito: ${tag(i)} inizia a sentire qualcosa`,
      `2 dita: accelera`,
      `3 dita: non riesce a stare ferma/o`,
      `*${bot.nome(i)}* \u00e8 venuta/o.`
    ]
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}\n${FIRMA}`)
  })

  bot.cmd(['sega'], { ...H, pausa: 8, desc: 'Sequenza sega +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const step = [
      `Su: ${tag(i)} chiude gli occhi`,
      `Gi\u00f9: ritmo costante`,
      `Su e gi\u00f9: pi\u00f9 veloce`,
      `*${bot.nome(i)}* ha finito.`
    ]
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}\n${FIRMA}`)
  })

  bot.cmd(['pompino'], { ...H, pausa: 8, desc: 'Sequenza pompino +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const step = [
      `${tag(i)} si avvicina`,
      `Lento`,
      `Pi\u00f9 a fondo, non si ferma`,
      `*${bot.nome(i)}* ha finito.`
    ]
    for (const s of step) { await m.scrivi(s, { menziona: [i] }); await sleep(1400) }
    const bonus = punti(m.u, 15); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}\n${FIRMA}`)
  })

  bot.cmd(['lecca'], { ...H, pausa: 5, desc: 'Lecca qualcuno (scherzo +18)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    await m.scrivi(`${m.tag} sta leccando ${tag(i)}`, { menziona: [m.chi, i] })
    await sleep(1200)
    await m.scrivi(`${tag(i)} non sa pi\u00f9 dove guardare.\n${FIRMA}`, { menziona: [i] })
    punti(m.u, 8)
  })

  bot.cmd(['scopa'], { ...H, pausa: 6, desc: 'Scena hot +18 (tagga qualcuno)', uso: '@persona' }, async m => {
    const i = m.persona(); if (bot.isIo(i)) stop('Scegli una persona del gruppo.')
    const scene = [
      `${m.tag} e ${tag(i)} spariscono un attimo. Il gruppo finge di non vedere.`,
      `${m.tag} tira ${tag(i)} da parte. Si sente solo il gruppo che ride.`
    ]
    await m.scrivi(`${scegli(scene)}\n\n${FIRMA}`, { menziona: [m.chi, i] })
    const bonus = punti(m.u, 12); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}`)
  })

  bot.cmd(['threesome', 'trisome'], { ...H, gruppo: 1, pausa: 8, desc: 'Threesome +18: tagga due persone', uso: '@a @b' }, async m => {
    const l = m.citati.filter(i => !bot.isIo(i) && i !== m.chi)
    if (l.length < 2) stop(`Tagga due persone: *${P()}threesome @uno @due*`)
    const [a, b] = l
    await m.scrivi(`${m.tag}, ${tag(a)} e ${tag(b)} chiudono la porta.\n\n${FIRMA}`, { menziona: [m.chi, a, b] })
    const bonus = punti(m.u, 20); m.u.soldi += bonus
    await m.scrivi(`+${bonus} ${d}`)
  })

  bot.cmd(['classificahot', 'tophot'], { ...H, gruppo: 1, pausa: 10, desc: 'Classifica punti hot del gruppo' }, m => {
    const l = bot.membri(m.chat).map(i => [i, bot.utente(i).hot || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10)
    const testo = l.length ? l.map(([i, n], k) => `${k + 1}. *${bot.nome(i)}* \u00b7 ${n}`).join('\n') : `Ancora nessuno. Prova *${P()}sega @persona*`
    return m.rispondi(`CLASSIFICA HOT\n\n${testo}\n\n${FIRMA}`)
  })

  bot.cmd(['menu18', 'hot', 'menuhot'], { ...H, desc: 'Menu comandi +18' }, m => m.rispondi([
    'MENU +18',
    'Solo per gruppi maggiorenni',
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
    P() + 'scopa @persona',
    P() + 'threesome @a @b',
    '',
    'Extra',
    P() + 'classificahot',
    '',
    FIRMA
  ].join('\n')))
}
