// Le gemme infinite del proprietario: gioca, compra e regala quanto vuole, il portafoglio si riempie da solo. Gli altri non se ne accorgono dai furti, perché a lui non si ruba.
import { pulisci } from '../util.js'
const PIENO = 1e6
export default bot => {
  const P = () => bot.cfg.prefisso, d = '💎', ids = () => (bot.cfg.proprietari || []).map(n => bot.id(n + '@s.whatsapp.net'))
  bot.infinito = i => !!bot.cfg.infinito && !!i && bot.isOwner(i) && !bot.isIo(i)
  /* si riempie senza toccare la banca: gli interessi non devono impazzire */
  const riempi = i => { if (!bot.infinito(i)) return; const u = bot.utente(i); if (u.soldi < PIENO) { u.primaInf ??= u.soldi; u.soldi = PIENO; bot.db.tocca('utente', i) } }
  bot.ogniMessaggio(m => { if (m.owner && !m.raw.key.fromMe) riempi(m.chi) }, true); bot.ogniMinuto(() => { if (bot.cfg.infinito) for (const i of ids()) if (bot.db.leggi('utente', i)) riempi(i) })
  const allarme = bot.antifurto?.bind(bot); if (allarme) bot.antifurto = i => bot.infinito(i) || allarme(i)
  const c = bot.comandi.get('portafoglio'), f = c.fai; c.fai = m => { const i = m.persona(false) || m.chi; return bot.infinito(i) ? m.rispondi(`👛 *${bot.nome(i)}*\n\n♾️ *Gemme infinite* ${d}\nÈ il capo: qui i conti non si fanno.`) : f(m) }
  bot.cmd(['infinito', 'gemmeinfinite', 'soldiinfiniti', 'creditiinfiniti'], { cat: 'proprietario', owner: 1, desc: 'Gemme infinite per te: accese o spente', uso: 'on' }, m => {
    const a = pulisci(m.arg[0] || ''), si = /^(on|si|accendi|attiva)$/.test(a), no = /^(off|no|spegni|disattiva)$/.test(a)
    if (!si && !no) return m.rispondi(`♾️ Gemme infinite: *${bot.cfg.infinito ? 'accese' : 'spente'}*\n\n*${P()}infinito on* · *${P()}infinito off*`)
    if (si) { bot.cfg.infinito = true; bot.salvaCfg(); for (const i of new Set([...ids(), ...(m.raw.key.fromMe ? [] : [m.chi])])) riempi(i); return m.rispondi(`♾️ *GEMME INFINITE*\n\nIl tuo portafoglio si riempie da solo dopo ogni spesa, in tutti i gruppi.\nNessuno te le può rubare dalla tasca.\n\nPer tornare come prima: *${P()}infinito off*`) }
    for (const i of ids()) { const u = bot.db.leggi('utente', i); if (u?.primaInf !== undefined) { u.soldi = u.primaInf; delete u.primaInf; bot.db.tocca('utente', i) } } bot.cfg.infinito = false; bot.salvaCfg(); return m.rispondi('♾️ Spente. Hai di nuovo le gemme che avevi prima.')
  })
}
