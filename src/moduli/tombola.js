// La tombola con la smorfia: ognuno la sua cartella, il bot estrae, segna e paga.
import { stop } from '../core.js'
import { tag, mescola, num, vuole } from '../util.js'
const S = 'l’Italia|la bambina|la gatta|il maiale|la mano|occhi bassi|il vaso|la Madonna|la figliata|i fagioli|i topolini|il soldato|Sant’Antonio|l’ubriaco|il ragazzo|il sedere|la disgrazia|il sangue|la risata|la festa|la donna|il pazzo|lo scemo|le guardie|Natale|Nannina|il pitale|la scollatura|il padre dei bambini|le palle del tenente|il padrone di casa|il capitone|gli anni di Cristo|la testa|l’uccellino|le nacchere|il monaco|le botte|la corda al collo|la noia|il coltello|il caffè|la donna al balcone|la prigione|il vino buono|i soldi|il morto|il morto che parla|la carne|il pane|il giardino|la mamma|il vecchio|il cappello|la musica|la caduta|il gobbo|il pacco|i peli|il lamento|il cacciatore|il morto ammazzato|la sposa|la marsina|il pianto|le due zitelle|il totano nella chitarra|la zuppa cotta|sottosopra|il palazzo|l’uomo da poco|la meraviglia|l’ospedale|la grotta|Pulcinella|la fontana|le gambe delle donne|la bella figliola|il ladro|la bocca|i fiori|la tavola imbandita|il maltempo|la chiesa|le anime del purgatorio|la bottega|i pidocchi|i caciocavalli|la vecchia|la paura'.split('|')
const PREMI = [['Ambo', 2, .1], ['Terno', 3, .15], ['Quaterna', 4, .2], ['Cinquina', 5, .25], ['Tombola', 15, .3]]
/** una cartella vera: 3 righe da 5 numeri, colonne per decina, numeri in ordine */
export function cartella() {
  for (; ;) {
    const righe = [0, 1, 2].map(() => new Set(mescola([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5))), c = [[], [], []]
    if ([0, 1, 2, 3, 4, 5, 6, 7, 8].some(k => !righe.some(r => r.has(k)))) continue
    for (let k = 0; k < 9; k++) { const da = k ? k * 10 : 1, a = k === 8 ? 90 : k * 10 + 9, q = righe.map((r, i) => r.has(k) ? i : -1).filter(i => i >= 0), n = mescola(Array.from({ length: a - da + 1 }, (_, i) => da + i)).slice(0, q.length).sort((x, y) => x - y); q.forEach((i, j) => { c[i][k] = n[j] }) }
    return c.map(r => Array.from({ length: 9 }, (_, k) => r[k] || 0))
  }
}
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', COSTO = 100
  bot.tombolaPausa = 13000
  const testo = (c, u) => '```' + c.map(r => r.map(n => n ? (u.has(n) ? '●'.padStart(2) : String(n).padStart(2)) : ' ·').join(' ')).join('\n') + '```'
  bot.cmd(['tombola', 'tombolata'], { cat: 'serate', gruppo: 1, pausa: 20, desc: 'La tombola con la smorfia: ambo, terno e via' }, async m => {
    const g = bot.gara(m, bot.ENTRATA, () => inizia()), gio = new Map(), offerti = new Set(), tardi = new Set(), usciti = new Set(); let sacco = mescola(Array.from({ length: 90 }, (_, i) => i + 1)), fase = 0, piatto = 500, partita = false
    const entra = x => { if (gio.has(x.chi)) return false; if (gio.size >= 80) return null; if (x.u.soldi < COSTO) offerti.add(x.chi); else { x.u.soldi -= COSTO; piatto += COSTO } gio.set(x.chi, cartella()); return true }
    const vedi = async x => { const c = gio.get(x.chi); if (!c) return; const img = await bot.carta?.tombola(x.nome, c, usciti).catch(() => null), t = `🎟️ *Cartella di ${x.nome}*`; await x.rispondi(img ? { image: img, caption: t } : `${t}\n${testo(c, usciti)}`) }
    g.testo = async (x, t) => { 
      const mia = /^(la |una |mia |la mia |voglio la )*cartella$/.test(t); if (gio.has(x.chi)) { if (mia) { if (!bot.troppoSvelto?.(x, 'cartella')) await vedi(x) } else if (!partita && vuole(t)) await x.reagisci('🎟️'); return } if (!vuole(t) && !mia) return
      /* finché nessuno ha fatto ambo si entra ancora */
      if (partita && fase > 0) { if (tardi.has(x.chi)) return; tardi.add(x.chi); return x.rispondi(`🎟️ Hanno già fatto ambo: questa è partita. Alla prossima sei dentro, *${P()}tombola*`) }
      const r = entra(x); if (r === null) return x.rispondi('🎟️ Cartelle finite, siete tantissimi. Alla prossima!'); if (partita) sacco = bot.sacco(g, m.chat, gio, sacco, usciti, fase); await x.reagisci('🎟️'); if (offerti.has(x.chi)) await x.rispondi(`🎟️ Non hai ${COSTO} ${d}: questa cartella te la offre il banco.`); if (mia || partita || gio.size <= 8) await vedi(x)
    }
    g.rifai = () => { if (partita && fase < PREMI.length) sacco = g.regia === null ? mescola(sacco) : sacco; if (partita && fase < PREMI.length) sacco = bot.sacco(g, m.chat, gio, sacco, usciti, fase) }; g.gio = gio; g.usciti = usciti; g.inCorso = () => partita; g.siede = entra; g.puntate = () => [...gio.keys()].filter(i => !offerti.has(i)).map(i => [i, COSTO])
    g.nome = 'tombola'; g.apre = () => !partita || fase === 0
    g.fine = () => { clearTimeout(g.timer) }
    async function inizia() { if (gio.size < 2) { for (const i of gio.keys()) if (!offerti.has(i)) bot.utente(i).soldi += COSTO; g.via(); return bot.manda(m.chat, '🎟️ Tombola annullata: servono almeno due persone. Gemme restituite.') } partita = true; sacco = bot.sacco(g, m.chat, gio, sacco, usciti); await bot.manda(m.chat, `🎟️ *SI PARTE!* ${gio.size} cartelle, piatto da *${num(piatto)}* ${d}\n\n🎟️ ${[...gio.keys()].map(tag).join(' ')}\n\nOra non devi scrivere niente: i numeri li segno io.\n▸ Per rivedere la tua cartella scrivi *cartella*\n▸ Non sei nella lista? Scrivi *io*, sei ancora in tempo`, { menziona: [...gio.keys()], auto: true }); prossimo() }
    const prossimo = () => { g.timer = setTimeout(() => { if (g.vivo()) estrai().catch(e => { g.via(); bot.guasto('tombola', e) }) }, bot.tombolaPausa + (g.extra ? g.extra - 4000 : 0)); g.timer.unref?.() }
    async function estrai() {
      const n = [], vinti = []
      for (let i = 0; i < 5 && sacco.length && fase < PREMI.length; i++) {
        const x = sacco.pop(); usciti.add(x); n.push(x)
        for (; fase < PREMI.length;) { const [nome, q, quota] = PREMI[fase], v = [...gio].filter(([, c]) => q === 15 ? c.flat().every(z => !z || usciti.has(z)) : c.some(r => r.filter(z => z && usciti.has(z)).length >= q)).map(z => z[0]); if (!v.length) break; const p = Math.floor(piatto * quota / v.length); v.forEach(z => { bot.utente(z).soldi += p }); vinti.push([nome, v, p]); (g.presi ||= {})[nome.toLowerCase()] = v; if (q === 15) g.vincitori = v; fase++; if (q !== 15) break }
      }
      const fine = fase >= PREMI.length; if (fine) g.via()
      const V = g.senza ? null : await bot.videoTombola?.(n, n.map(x => S[x - 1]), usciti.size, fine ? 'finita' : PREMI[fase][0].toLowerCase()); if (!V || V.lento) g.senza = true; if (!fine && !g.vivo()) return
      const men = vinti.flatMap(x => x[1]), con = t => V ? { video: V.video, mimetype: 'video/mp4', caption: t, ...(men.length ? { mentions: men.map(i => bot.jidMenzione(m.chat, i)) } : {}) } : t; g.extra = V ? Math.min(12000, V.tot * 1000) : 0
      await bot.manda(m.chat, con(`🔢 ${n.map(x => `*${x}* ${S[x - 1]}`).join('\n🔢 ')}${vinti.length ? '\n\n' + vinti.map(([nome, v, p]) => `🎉 *${nome.toUpperCase()}!* ${v.map(tag).join(' ')} · +${num(p)} ${d}${v.length > 1 ? ' a testa' : ''}`).join('\n') : ''}\n\n${fine ? `🏁 Finita in ${usciti.size} numeri. Rivincita? *${P()}tombola*` : `Usciti ${usciti.size}, si gioca per: *${PREMI[fase][0].toLowerCase()}*`}`), { menziona: vinti.flatMap(x => x[1]), auto: true }); if (!fine) prossimo()
    }
    if (!bot.isIo(m.chi)) entra(m); bot.chiediPosto(m.chat, 'Tombola', 'Che premio vuoi? Scrivi *solo ambo*, *solo quaterna*, *ambo e tombola*, *tutto*… Prendi solo quelli che dici.', { tombola: true })
    const avviso = setTimeout(() => { if (g.vivo() && !partita) bot.manda(m.chat, `🎟️ Mancano 30 secondi. ${gio.size === 1 ? 'Dentro c’è solo' : `Dentro siete *${gio.size}*:`} ${[...gio.keys()].map(i => bot.nome(i)).join(', ') || 'nessuno'}.\nPer giocare basta scrivere *io*.`).catch(() => { }) }, (bot.ENTRATA - 30) * 1000); avviso.unref?.()
    g.annuncio = (await m.scrivi(`🎟️ *TOMBOLA!* Apre ${m.nome}\n\n👉 *Vuoi giocare? Scrivi solo:* io\n\nNon serve altro. La cartella te la do io, i numeri li segno io e se vinci te lo dico io.\n\n⏱️ Si comincia tra *${bot.ENTRATA} secondi*. Quando parte lo scrivo qui.\n🎲 Vuoi puntare su qualcuno? *${P()}scommetto @persona vince 500*\n😈 Chi perde paga pegno? *${P()}penitenza*\n\n_Costa ${COSTO} ${d}: se non li hai, offre il banco._`))?.key?.id; if (!bot.isIo(m.chi)) await vedi(m)
  })
}
